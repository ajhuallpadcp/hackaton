import { execFile } from "node:child_process";
import { copyFileSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { promisify } from "node:util";
import { config } from "./config";
import { devops } from "./devops";

const run = promisify(execFile);
const MAX_ARCHIVOS = 40;
const MAX_BYTES = 60_000;
const MAX_DESTINO = 25;        // archivos de la rama destino relacionados con el requisito
const MAX_BYTES_DESTINO = 40_000;

/** Nombres de archivo/carpeta que el diseño menciona entre comillas invertidas (p. ej. `{Back}.API/Controllers/X/XController.cs`). */
function nombresDelDiseno(diseno: string): string[] {
  const nombres = new Set<string>();
  for (const m of diseno.matchAll(/`([^`\n]+)`/g)) {
    const s = m[1].trim();
    if (!/[\/.]/.test(s) || /\s/.test(s)) continue;
    // solo el último segmento (archivo o carpeta final), no las carpetas intermedias
    const base = (s.split("/").filter(Boolean).pop() ?? "").replace(/\.(cs|ts|html|scss|sql)$/i, "");
    if (/^[A-Za-z][A-Za-z0-9-]{5,}$/.test(base)) nombres.add(base);
  }
  return [...nombres];
}

/** Código ya existente en la rama destino que el diseño relaciona con el requisito (solo lectura). */
async function codigoDestino(t: TrabajoPr, destino: string, dir: string, yaIncluidos: Set<string>): Promise<string[]> {
  const f = readdirSync(config.recursosDir).find((d) => d.startsWith("03-diseno-") && d.endsWith(".md"));
  if (!f || !destino) return [];
  // Prioridad: nombres que comparten palabras (CamelCase, >= 5 letras) con los archivos que cambia el PR
  const palabras = new Set([...yaIncluidos].flatMap((r) => (r.split("/").pop() ?? "").replace(/\.[^.]+$/, "").match(/[A-Z][a-z]{4,}/g) ?? [])
    .filter((w) => !/^(Controller|Service|Handler|Command|Query|Repository|Configuration|Validator)$/.test(w)));
  const puntos = (n: string) => [...palabras].filter((w) => n.includes(w)).length;
  const nombres = nombresDelDiseno(readFileSync(join(config.recursosDir, f), "utf8"))
    .map((n, i) => ({ n, i, p: puntos(n) })).sort((a, b) => b.p - a.p || a.i - b.i).map((x) => x.n);
  const arbol = (await devops.json(t.proyecto, `git/repositories/${t.repoId}/items?scopePath=/&recursionLevel=Full` +
    `&versionDescriptor.version=${destino}&versionDescriptor.versionType=commit&api-version=7.1`)).value ?? [];
  const elegidos: string[] = [];
  for (const nombre of nombres) {
    for (const it of arbol) {
      if (it.isFolder || elegidos.length >= MAX_DESTINO) continue;
      const ruta: string = it.path;
      const base = ruta.split("/").pop()!.replace(/\.[^.]+$/, "");
      if ((base === nombre || ruta.includes(`/${nombre}/`)) && !yaIncluidos.has(ruta) && !elegidos.includes(ruta)) elegidos.push(ruta);
    }
  }
  for (const ruta of elegidos) {
    const txt = await devops.archivo(t.proyecto, t.repoId, ruta, destino);
    if (txt === null) continue;
    const p = join(dir, "destino", ruta.replace(/^\//, ""));
    mkdirSync(dirname(p), { recursive: true });
    writeFileSync(p, txt.slice(0, MAX_BYTES_DESTINO), "utf8");
  }
  return elegidos;
}

/** Último resultado de cada caso en la suite del Test Plan (evidencia de ejecución). */
async function resultadosTestPlan(t: TrabajoPr) {
  try {
    const pts = (await devops.json(t.proyecto, `testplan/Plans/${config.planId}/Suites/${config.suiteId}/TestPoint?api-version=7.1`)).value ?? [];
    return pts.map((x: any) => ({ caso: /CP-\d{3}/.exec(x.testCaseReference.name)?.[0], testCase: x.testCaseReference.id,
      nombre: x.testCaseReference.name, ultimoResultado: x.results?.outcome ?? "sin ejecutar", run: x.results?.lastTestRunId ?? null }));
  } catch { return []; }
}

export type TrabajoPr = {
  proyecto: string; repoId: string; repo: string; pr: number; commit: string; titulo: string; clave: string;
};

/** Arma la carpeta que lee la skill revision-pr. Solo lectura sobre Azure DevOps. */
export async function prepararContexto(t: TrabajoPr): Promise<{ dir: string; pbis: { id: number; tipo: string }[] }> {
  const dir = join(tmpdir(), "revision-pr", `${t.pr}-${t.commit.slice(0, 7)}-${Date.now()}`);
  const rp = `git/repositories/${t.repoId}/pullrequests/${t.pr}`;
  mkdirSync(join(dir, "cambios"), { recursive: true });

  const pr = await devops.json(t.proyecto, `${rp}?api-version=7.1`);
  const destino: string = pr.lastMergeTargetCommit?.commitId;
  const commits = (await devops.json(t.proyecto, `${rp}/commits?api-version=7.1`)).value ?? [];
  const its = (await devops.json(t.proyecto, `${rp}/iterations?api-version=7.1`)).value ?? [];
  const cambios = ((await devops.json(t.proyecto, `${rp}/iterations/${its[its.length - 1].id}/changes?api-version=7.1`))
    .changeEntries ?? []).filter((c: any) => c.item?.path && !c.item?.isFolder);
  const wis: { id: string }[] = (await devops.json(t.proyecto, `${rp}/workitems?api-version=7.1`)).value ?? [];

  const archivos: { ruta: string; cambio: string }[] = [];
  const omitidos: string[] = [];
  for (const c of cambios.slice(0, MAX_ARCHIVOS)) {
    const ruta: string = c.item.path, tipo = String(c.changeType);
    archivos.push({ ruta, cambio: tipo });
    const rel = ruta.replace(/^\//, "");
    let nuevo = /delete/i.test(tipo) ? null : await devops.archivo(t.proyecto, t.repoId, ruta, t.commit);
    const viejo = /add/i.test(tipo) || !destino ? null : await devops.archivo(t.proyecto, t.repoId, ruta, destino);
    if (nuevo && nuevo.length > MAX_BYTES) { omitidos.push(`${ruta} (recortado a ${MAX_BYTES} bytes)`); nuevo = nuevo.slice(0, MAX_BYTES); }
    for (const [carpeta, txt] of [["cambios", nuevo], ["base", viejo]] as const) {
      if (txt === null) continue;
      const p = join(dir, carpeta, rel);
      mkdirSync(dirname(p), { recursive: true });
      writeFileSync(p, txt, "utf8");
    }
  }
  if (cambios.length > MAX_ARCHIVOS) omitidos.push(`${cambios.length - MAX_ARCHIVOS} archivos más no incluidos`);

  // Código relacionado que ya existe en la rama destino y resultados del Test Plan
  const enDestino = await codigoDestino(t, destino, dir, new Set(archivos.map((a) => a.ruta)));
  const testplan = await resultadosTestPlan(t);
  writeFileSync(join(dir, "testplan.json"), JSON.stringify({ plan: config.planId, suite: config.suiteId, casos: testplan }, null, 2), "utf8");

  // diff unificado; si git no está disponible quedan base/ y cambios/ para comparar
  mkdirSync(join(dir, "base"), { recursive: true });
  try {
    const r = await run("git", ["-c", "core.autocrlf=false", "diff", "--no-index", "--no-color", "-U3", "base", "cambios"],
      { cwd: dir, maxBuffer: 20_000_000, windowsHide: true });
    writeFileSync(join(dir, "diff.patch"), r.stdout, "utf8");
  } catch (e: any) {
    // git diff --no-index sale con código 1 cuando hay diferencias: es lo normal
    if (e?.stdout) writeFileSync(join(dir, "diff.patch"), e.stdout, "utf8");
  }

  // PBI vinculado
  let pbi = "";
  const pbis: { id: number; tipo: string }[] = [];
  for (const w of wis) {
    const it = await devops.json(t.proyecto, `wit/workitems/${w.id}?api-version=7.1`);
    const f = it.fields ?? {};
    pbis.push({ id: Number(w.id), tipo: String(f["System.WorkItemType"] ?? "") });
    pbi += `# ${f["System.WorkItemType"]} ${w.id} - ${f["System.Title"]}\n\n${f["System.Description"] ?? ""}\n\n` +
      `## Criterios de aceptación\n${f["Microsoft.VSTS.Common.AcceptanceCriteria"] ?? "(sin criterios)"}\n\n---\n`;
  }
  if (pbi) writeFileSync(join(dir, "pbi.md"), pbi, "utf8");

  writeFileSync(join(dir, "pr.json"), JSON.stringify({
    pullRequestId: t.pr, repositorio: t.repo, titulo: pr.title, descripcion: pr.description,
    ramaOrigen: pr.sourceRefName, ramaDestino: pr.targetRefName, esBorrador: pr.isDraft,
    commitOrigen: t.commit, commitDestino: destino,
    commits: commits.map((c: any) => ({ id: String(c.commitId).slice(0, 7), mensaje: c.comment })),
    archivos, omitidos, codigoEnDestino: enDestino, workItems: wis.map((w: any) => ({ id: w.id })),
  }, null, 2), "utf8");

  // Documentos del requisito (hoy un solo RF de demo; con más RF se elegiría por el PBI)
  const docs = readdirSync(config.recursosDir);
  for (const [prefijo, destinoNombre] of [["02-ers-", "ers.md"], ["03-diseno-", "diseno.md"], ["04-casos-", "casos.md"]]) {
    const f = docs.find((d) => d.startsWith(prefijo) && d.endsWith(".md"));
    if (f) copyFileSync(join(config.recursosDir, f), join(dir, destinoNombre));
  }
  copyFileSync(config.agentsMd, join(dir, "AGENTS.md"));
  return { dir, pbis };
}
