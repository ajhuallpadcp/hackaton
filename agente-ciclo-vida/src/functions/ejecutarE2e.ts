// F4 · Al completarse un PR hacia certificacion: corre la suite E2E (Playwright + API simulada),
// registra un Test Run nuevo en el Test Plan con scripts\registrar-run.ps1 y comenta el resultado en el PR.
import { app, InvocationContext } from "@azure/functions";
import { readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { publicarComentario } from "../lib/comentario";
import { config } from "../lib/config";
import { devops, webProyecto } from "../lib/devops";
import { ejecutarSuite, mapaSuite, registrarRun, ResultadoCaso, TrabajoE2e } from "../lib/e2e";
import { CARPETA_ESTADO, guardarArchivo, marcar, registrarEvento } from "../lib/estado";

const PROYECTO_NOMBRE = "DCP - Punto de Venta Comercial ERPSCOP";

async function subirCapturas(t: TrabajoE2e, rutas: string[]): Promise<Map<string, string>> {
  const urls = new Map<string, string>();
  for (const ruta of rutas) {
    const nombre = `${t.commit.slice(0, 7)}-${basename(ruta)}`;
    const r = await devops.binario(t.proyecto,
      `git/repositories/${t.repoId}/pullRequests/${t.pr}/attachments/${encodeURIComponent(nombre)}?api-version=7.1-preview.1`, readFileSync(ruta));
    urls.set(ruta, r.url);
  }
  return urls;
}

function armarComentario(t: TrabajoE2e, casos: (ResultadoCaso & { tc?: number; bug?: number })[], extra: {
  runId: number | null; commitFront: string; permiso: string; segundos: number; urls: Map<string, string>;
}): string {
  const pasan = casos.filter((c) => c.ok).length;
  const icono = pasan === casos.length ? "🟢" : "🔴";
  const run = extra.runId
    ? `[run ${extra.runId}](${webProyecto(PROYECTO_NOMBRE)}/_testManagement/runs?runId=${extra.runId}&_a=runCharts)`
    : "sin run (DRY_RUN)";
  const l: string[] = [
    config.marcaE2e,
    `### ${icono} ${pasan}/${casos.length} casos · ${config.rotuloE2e}`,
    "",
    `**Back** \`${t.commit.slice(0, 7)}\` (certificacion) · **Front** \`${extra.commitFront}\` (certificacion) · Test Plan ${config.planId} / Suite ${config.suiteId} · ${run}`,
    "",
    "| Caso | Test Case | Resultado | Qué se verificó |",
    "|---|---|---|---|",
    ...casos.map((c) => `| ${c.caso} | ${c.tc ?? "—"} | ${c.ok ? "✅ Passed" : "❌ Failed"}${c.bug ? ` · Bug ${c.bug}` : ""} | ${c.detalles.join("<br>")} |`),
    "",
  ];
  const conCaptura = casos.filter((c) => c.capturas.some((r) => extra.urls.has(r)));
  if (conCaptura.length) {
    l.push("<details><summary>Capturas (tarjetas de evidencia)</summary>", "");
    for (const c of conCaptura) for (const r of c.capturas) if (extra.urls.has(r)) l.push(`**${c.caso}** — ${basename(r)}`, "", `![${c.caso}](${extra.urls.get(r)})`, "");
    l.push("</details>", "");
  }
  l.push(`> La API es simulada (datos ficticios, sin BD). Regla de permiso del buscador tomada del Back en este commit: **${extra.permiso}**.`);
  l.push("", `<sub>Ejecutado ${new Date().toISOString().slice(0, 16).replace("T", " ")} UTC · ${extra.segundos} s · USD 0.00 (sin IA). El agente no aprueba ni completa PR.</sub>`);
  return l.join("\n");
}

export async function ejecutarE2e(mensaje: unknown, ctx: InvocationContext): Promise<void> {
  const t = mensaje as TrabajoE2e;
  const inicio = Date.now();
  const base = { tipo: "e2e", repo: t.repo, pr: t.pr, commit: t.commit.slice(0, 7), titulo: t.titulo, dryRun: config.dryRun };
  try {
    ctx.log(`E2E: PR ${t.pr} completado en certificacion @ ${t.commit.slice(0, 7)}`);
    const salida = join(CARPETA_ESTADO, "e2e", `PR${t.pr}-${t.commit.slice(0, 7)}`);
    const s = await ejecutarSuite(t, salida, (m) => ctx.log(m));
    const { mapa, bugs } = await mapaSuite(t.proyecto);

    const casos = s.casos.map((c) => {
      const tc = mapa.get(c.caso)?.id;
      const bug = !c.ok && tc ? bugs.get(tc)?.[0] : undefined;
      return { ...c, tc, bug };
    });
    const resultados: Record<number, string> = {}, bugsRun: Record<number, number> = {}, coment: Record<number, string> = {}, adj: Record<number, string> = {};
    for (const c of casos) {
      if (!c.tc) continue;
      resultados[c.tc] = c.ok ? "Passed" : "Failed";
      if (c.bug) bugsRun[c.tc] = c.bug;
      coment[c.tc] = `${c.detalles.join(" / ")} · Back ${t.commit.slice(0, 7)} · Front ${s.commitFront} · API simulada · PR ${t.pr}`.slice(0, 500);
      if (c.capturas.length) adj[c.tc] = c.capturas.join("|");
    }

    let runId: number | null = null, threadId: number | null = null, archivo: string | null = null;
    let urls = new Map<string, string>();
    const nombreRun = `[DEMO] E2E certificación RF-VTA-12 · PR ${t.pr} @ ${t.commit.slice(0, 7)}`;
    if (config.dryRun) {
      archivo = guardarArchivo(`comentarios/E2E-PR${t.pr}-${t.commit.slice(0, 7)}.md`,
        armarComentario(t, casos, { runId, commitFront: s.commitFront, permiso: s.permiso, segundos: Math.round((Date.now() - inicio) / 1000), urls }));
    } else {
      runId = (await registrarRun(nombreRun, resultados, bugsRun, coment, adj)).runId;
      urls = await subirCapturas(t, casos.flatMap((c) => c.capturas));
      const texto = armarComentario(t, casos, { runId, commitFront: s.commitFront, permiso: s.permiso, segundos: Math.round((Date.now() - inicio) / 1000), urls });
      threadId = (await publicarComentario(t, texto, config.marcaE2e)).threadId;

      // Bugs vinculados a un caso que ahora pasa: el agente lo avisa en el bug (no lo cierra: una persona decide).
      for (const c of casos.filter((x) => x.ok && x.tc)) {
        for (const b of bugs.get(c.tc!) ?? []) {
          await devops.post(t.proyecto, `wit/workItems/${b}/comments?api-version=7.1-preview.4`, {
            text: `<p><b>Verificación automática (agente de trazabilidad).</b> ${c.caso} (Test Case ${c.tc}) pasó en el run ${runId}, ` +
              `Back <code>${t.commit.slice(0, 7)}</code> en certificacion (PR ${t.pr}), con API simulada. ` +
              `Falta la confirmación con BD real. Una persona decide si cierra el bug.</p>`,
          });
        }
      }
    }

    const segundos = Math.round((Date.now() - inicio) / 1000);
    await marcar(t.clave, "revisado", runId ? `run ${runId}` : "dry-run");
    registrarEvento({ ...base, resultado: runId ? "registrado" : "dry-run", runId, threadId, archivo, segundos, costoUsd: 0,
      commitFront: s.commitFront, permisoBuscador: s.permiso,
      casos: casos.map((c) => ({ caso: c.caso, testCase: c.tc, ok: c.ok, bug: c.bug ?? null })) });
    ctx.log(`E2E PR ${t.pr}: ${casos.filter((c) => c.ok).length}/${casos.length} · run ${runId ?? "-"} · ${segundos} s`);
  } catch (e: any) {
    await marcar(t.clave, "error", String(e?.message ?? e).slice(0, 500));
    registrarEvento({ ...base, resultado: "error", error: String(e?.message ?? e).slice(0, 500) });
    ctx.error(`E2E PR ${t.pr}: ${e?.message ?? e}`);
  }
}

// En Azure la cola la procesa el job "job-e2e" (src/worker.ts).
if (config.modoTrabajo === "todo" || config.modoTrabajo === "pc") app.storageQueue("ejecutar-e2e", {
  queueName: "pruebas",
  connection: "AzureWebJobsStorage",
  handler: ejecutarE2e,
});
