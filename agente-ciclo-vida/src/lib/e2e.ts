// F4 · Pruebas E2E de certificación: compila el Front de la rama certificacion, lo sirve en un puerto local,
// corre la suite Playwright de RF-VTA-12 contra la API simulada y devuelve el resultado por caso.
import { exec, spawn } from "node:child_process";
import { createReadStream, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { createServer, Server } from "node:http";
import { tmpdir } from "node:os";
import { basename, extname, join, normalize } from "node:path";
import { promisify } from "node:util";
import { config } from "./config";
import { autorizacion, devops } from "./devops";
import { usaIdentidad } from "./nube";

const sh = promisify(exec);

export type TrabajoE2e = {
  proyecto: string; repoId: string; repo: string; pr: number; titulo: string;
  commit: string;        // commit de merge en certificacion (lastMergeCommit)
  clave: string;
};

export type ResultadoCaso = { caso: string; regla: string; ok: boolean; detalles: string[]; capturas: string[] };

const MIME: Record<string, string> = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css",
  ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".ico": "image/x-icon",
  ".woff": "font/woff", ".woff2": "font/woff2", ".ttf": "font/ttf", ".webmanifest": "application/manifest+json",
};

/** Servidor estático mínimo con fallback a index.html (rutas de Angular). Solo escucha en 127.0.0.1. */
function servir(dir: string, puerto: number): Promise<Server> {
  const server = createServer((req, res) => {
    const ruta = decodeURIComponent((req.url ?? "/").split("?")[0]);
    let archivo = normalize(join(dir, ruta));
    if (!archivo.startsWith(normalize(dir))) { res.writeHead(403).end(); return; }
    if (!existsSync(archivo) || statSync(archivo).isDirectory()) archivo = join(dir, "index.html");
    res.writeHead(200, { "Content-Type": MIME[extname(archivo).toLowerCase()] ?? "application/octet-stream" });
    createReadStream(archivo).pipe(res);
  });
  return new Promise((ok, mal) => { server.once("error", mal); server.listen(puerto, "127.0.0.1", () => ok(server)); });
}

function correr(cmd: string, args: string[], opciones: { cwd: string; env?: NodeJS.ProcessEnv; timeoutMs: number }): Promise<{ codigo: number; salida: string }> {
  return new Promise((ok) => {
    const p = spawn(cmd, args, { cwd: opciones.cwd, env: { ...process.env, ...opciones.env }, windowsHide: true });
    let salida = "";
    p.stdout.on("data", (d) => (salida += d));
    p.stderr.on("data", (d) => (salida += d));
    const t = setTimeout(() => {
      if (!p.pid) return;
      if (process.platform === "win32") exec(`taskkill /pid ${p.pid} /T /F`);
      else try { p.kill("SIGKILL"); } catch { /* ya terminó */ }
    }, opciones.timeoutMs);
    p.on("close", (codigo) => { clearTimeout(t); ok({ codigo: codigo ?? -1, salida }); });
  });
}

/** Regla de permiso del buscador según el código del Back en el commit bajo prueba (para la API simulada). */
async function permisoBuscador(t: TrabajoE2e): Promise<"corregido" | "anterior"> {
  const fuente = await devops.archivo(t.proyecto, t.repoId,
    "/src/DataConsulting.PuntoVentaComercial.API/Controllers/ArticuloVenta/ArticuloVentaController.cs", t.commit);
  const bloque = fuente?.split("SearchArticulos(")[1]?.split("return Forbid();")[0] ?? "";
  return /EPoliticaPOS\.CrearFactura/.test(bloque) ? "corregido" : "anterior";
}

/** Local: worktree D:\HACKATON\_wt-front en origin/certificacion (node_modules es un enlace a la copia principal). */
async function worktreeLocal() {
  const wt = config.frontWorktree;
  await sh(`git -C "${wt}" fetch origin certificacion -q`, { windowsHide: true, timeout: 120_000 });
  await sh(`git -C "${wt}" checkout --detach -q origin/certificacion`, { windowsHide: true, timeout: 60_000 });
  return { wt, limpiar: () => undefined };
}

/** Azure: clona Hackathon-Front-PV (rama certificacion) con el token de la identidad administrada e instala dependencias.
 *  El token va por variables GIT_CONFIG_* (no queda en la línea de comandos ni en .git/config). */
async function clonarFront(t: TrabajoE2e, log: (s: string) => void) {
  const dir = mkdtempSync(join(tmpdir(), "front-"));
  const limpiar = () => { try { rmSync(dir, { recursive: true, force: true }); } catch { /* temporal */ } };
  try {
    const url = `https://dev.azure.com/${config.organizacion}/${encodeURIComponent(config.proyectoNombre)}/_git/${config.frontRepo}`;
    const envGit = { GIT_CONFIG_COUNT: "1", GIT_CONFIG_KEY_0: "http.extraheader", GIT_CONFIG_VALUE_0: `AUTHORIZATION: ${await autorizacion()}`, GIT_TERMINAL_PROMPT: "0" };
    const git = await correr("git", ["clone", "--depth", "1", "--branch", "certificacion", "--single-branch", url, dir], { cwd: tmpdir(), env: envGit, timeoutMs: 3 * 60_000 });
    if (git.codigo !== 0) throw new Error(`git clone del Front falló (código ${git.codigo}): ${git.salida.replace(/(bearer|basic) \S+/gi, "$1 ***").slice(-400)}`);
    log("Front clonado; instalando dependencias (npm ci)…");
    const npm = await correr("npm", ["ci", "--include=dev", "--no-audit", "--no-fund", "--loglevel=error"], { cwd: dir, timeoutMs: 8 * 60_000 });
    if (npm.codigo !== 0) throw new Error(`npm ci del Front falló: ${npm.salida.slice(-600)}`);
    return { wt: dir, limpiar };
  } catch (e) { limpiar(); throw e; }
}

/** Prepara el Front de certificacion, corre la suite y devuelve los resultados agrupados por caso. */
export async function ejecutarSuite(t: TrabajoE2e, salida: string, log: (s: string) => void) {
  // 1. Front en el último commit de certificacion
  const { wt, limpiar } = usaIdentidad ? await clonarFront(t, log) : await worktreeLocal();
  try {
    const commitFront = (await sh(`git -C "${wt}" rev-parse --short HEAD`, { windowsHide: true })).stdout.trim();
    log(`Front certificacion @ ${commitFront}: compilando…`);
    const build = join(tmpdir(), `front-cert-${Date.now()}`);
    const ng = await correr(process.execPath, [join(wt, "node_modules", "@angular", "cli", "bin", "ng.js"), "build",
      "--configuration", "development", "--output-path", build], { cwd: wt, timeoutMs: 8 * 60_000, env: { NG_CLI_ANALYTICS: "false" } });
    const raiz = join(build, "browser");
    if (ng.codigo !== 0 || !existsSync(join(raiz, "index.html"))) throw new Error(`Build del Front falló: ${ng.salida.slice(-600)}`);

    // 2. Servir y correr la suite
    const permiso = await permisoBuscador(t);
    log(`Permiso del buscador en el Back @ ${t.commit.slice(0, 7)}: ${permiso}`);
    const server = await servir(raiz, config.e2ePuerto);
    let suite: { codigo: number; salida: string };
    try {
      suite = await correr(process.execPath, ["casos-rf-vta-12.js"], {
        cwd: config.e2eDir, timeoutMs: 5 * 60_000,
        env: { E2E_BASE: `http://localhost:${config.e2ePuerto}`, E2E_SALIDA: salida, FRONT_DIR: wt, E2E_RAMA: "certificacion", E2E_PERMISO_BUSCADOR: permiso },
      });
    } finally {
      server.close();
      try { rmSync(build, { recursive: true, force: true }); } catch { /* temporal */ }
    }
    return leerResultados(salida, suite, commitFront, permiso);
  } finally { limpiar(); }
}
async function leerResultados(salida: string, suite: { codigo: number; salida: string }, commitFront: string, permiso: string) {
  const json = join(salida, "e2e-resultados.json");
  if (suite.codigo > 1 || !existsSync(json)) throw new Error(`La suite no terminó (código ${suite.codigo}): ${suite.salida.slice(-600)}`);

  // 3. Agrupar verificaciones por caso (un caso pasa si pasan todas sus verificaciones)
  const datos = JSON.parse(readFileSync(json, "utf8"));
  const casos = new Map<string, ResultadoCaso>();
  for (const r of datos.resultados as { caso: string; nombre: string; ok: boolean; detalle?: string }[]) {
    const c = casos.get(r.caso) ?? { caso: r.caso, regla: "", ok: true, detalles: [], capturas: [] };
    c.ok = c.ok && r.ok;
    c.detalles.push(`${r.ok ? "✔" : "✘"} ${r.nombre}`);
    casos.set(r.caso, c);
  }
  const caps = join(salida, "capturas");
  for (const c of casos.values()) {
    c.capturas = existsSync(caps)
      ? readdirSync(caps).filter((f: string) => f.startsWith(c.caso)).map((f: string) => join(caps, f))
      : [];
  }
  return { casos: [...casos.values()], commitFront, permiso, salidaSuite: suite.salida };
}

/** Caso (CP-xxx) -> id del Test Case en la suite, y bugs vinculados ("Tested By") a cada Test Case. */
export async function mapaSuite(proyecto: string) {
  const pts = await devops.json(proyecto, `testplan/Plans/${config.planId}/Suites/${config.suiteId}/TestPoint?api-version=7.1`);
  const mapa = new Map<string, { id: number; nombre: string }>();
  for (const p of pts.value) {
    const cp = /CP-\d{3}/.exec(p.testCaseReference.name)?.[0];
    if (cp) mapa.set(cp, { id: Number(p.testCaseReference.id), nombre: p.testCaseReference.name });
  }
  const ids = [...mapa.values()].map((v) => v.id);
  const bugs = new Map<number, number[]>();
  if (ids.length) {
    const wis = await devops.json(proyecto, `wit/workitems?ids=${ids.join(",")}&$expand=relations&api-version=7.1`);
    for (const w of wis.value) {
      const rel = (w.relations ?? []).filter((r: any) => r.rel === "Microsoft.VSTS.Common.TestedBy-Reverse");
      bugs.set(w.id, rel.map((r: any) => Number(String(r.url).split("/").pop())));
    }
  }
  return { mapa, bugs };
}

/** Llama a scripts\registrar-run.ps1 (el mismo script que se usó a mano en F1) y devuelve el id del run. */
export async function registrarRun(nombre: string, resultados: Record<number, string>, bugs: Record<number, number>,
  comentarios: Record<number, string>, adjuntos: Record<number, string>): Promise<{ runId: number; salida: string }> {
  if (usaIdentidad) return registrarRunApi(nombre, resultados, bugs, comentarios, adjuntos);
  const q = (s: string) => `'${s.replace(/'/g, "''")}'`;
  const tabla = (o: Record<number, string | number>) =>
    "@{" + Object.entries(o).map(([k, v]) => `${k}=${typeof v === "number" ? v : q(v)}`).join(";") + "}";
  const comando = `& ${q(config.registrarRun)} -PlanId ${config.planId} -SuiteId ${config.suiteId} -Nombre ${q(nombre)} ` +
    `-Resultados ${tabla(resultados)} -Bugs ${tabla(bugs)} -Comentarios ${tabla(comentarios)} -Adjuntos ${tabla(adjuntos)}`;
  const r = await correr("powershell.exe", ["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-Command", comando],
    { cwd: tmpdir(), timeoutMs: 4 * 60_000 });
  const runId = Number(/Run creado: (\d+)/.exec(r.salida)?.[1] ?? 0);
  if (r.codigo !== 0 || !runId) throw new Error(`registrar-run.ps1 falló (código ${r.codigo}): ${r.salida.slice(-600)}`);
  return { runId, salida: r.salida };
}

/** Mismo flujo que scripts\registrar-run.ps1, con la API REST y el token de la identidad administrada (Azure). */
async function registrarRunApi(nombre: string, resultados: Record<number, string>, bugs: Record<number, number>,
  comentarios: Record<number, string>, adjuntos: Record<number, string>): Promise<{ runId: number; salida: string }> {
  const p = config.proyectoNombre;
  const pts = await devops.json(p, `testplan/Plans/${config.planId}/Suites/${config.suiteId}/TestPoint?api-version=7.1`);
  const punto = new Map<number, number>(pts.value.map((x: any) => [Number(x.testCaseReference.id), Number(x.id)]));
  const casos = Object.keys(resultados).map(Number);
  const faltan = casos.filter((c) => !punto.has(c));
  if (faltan.length) throw new Error(`Casos que no están en la suite ${config.suiteId}: ${faltan.join(", ")}`);

  const run = await devops.post(p, "test/runs?api-version=7.1",
    { name: nombre, plan: { id: config.planId }, pointIds: casos.map((c) => punto.get(c)), automated: false });
  const res = await devops.json(p, `test/runs/${run.id}/results?api-version=7.1`);
  const porPunto = new Map<number, any>(res.value.map((r: any) => [Number(r.testPoint.id), r]));

  await devops.patch(p, `test/runs/${run.id}/results?api-version=7.1`, casos.map((c) => {
    const r = porPunto.get(punto.get(c)!);
    return {
      id: r.id, outcome: resultados[c], state: "Completed",
      ...(comentarios[c] ? { comment: comentarios[c] } : {}),
      ...(bugs[c] ? { associatedBugs: [{ id: bugs[c] }] } : {}),
    };
  }));
  for (const [c, rutas] of Object.entries(adjuntos)) {
    const r = porPunto.get(punto.get(Number(c))!);
    for (const ruta of rutas.split("|").filter((x) => x && existsSync(x))) {
      await devops.post(p, `test/Runs/${run.id}/Results/${r.id}/attachments?api-version=7.1-preview.1`, {
        stream: readFileSync(ruta).toString("base64"), fileName: basename(ruta), comment: "Evidencia automática", attachmentType: "GeneralAttachment",
      });
    }
  }
  await devops.patch(p, `test/runs/${run.id}?api-version=7.1`, { state: "Completed" });
  return { runId: Number(run.id), salida: `Run creado: ${run.id}` };
}