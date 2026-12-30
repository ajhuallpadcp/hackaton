// F5 · Matriz de trazabilidad para un PR hacia produccion: reúne la evidencia (work items, PR, Test Plan,
// revisiones del agente y documentos) en una carpeta temporal, la pasa a la skill matriz-release y arma el comentario.
import { copyFileSync, existsSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { config } from "./config";
import { devops } from "./devops";
import { leerRegistro } from "./estado";

export type TrabajoMatriz = { proyecto: string; repoId: string; repo: string; pr: number; commit: string; titulo: string; clave: string };

export type Matriz = {
  requisito: string; version_ers?: string; version: string; semaforo_global: "VERDE" | "AMARILLO" | "ROJO"; resumen: string;
  reglas: { regla: string; nombre: string; criterios: string[]; casos: string[]; casos_test_plan?: string[]; codigo: string[]; resultado: string; estado: string; falta?: string }[];
  cobertura: { reglas: number; verde: number; amarillo: number; rojo: number };
  brechas?: string[]; aprobaciones?: { pr: number; aprobadores: string[] }[];
  notas_version: { nuevas: string[]; correcciones: string[]; problemas_conocidos: string[] };
  preguntas?: string[];
};

const guardar = (dir: string, nombre: string, datos: unknown) =>
  writeFileSync(join(dir, nombre), typeof datos === "string" ? datos : JSON.stringify(datos, null, 2), "utf8");

function copiarRecurso(dir: string, prefijo: string, destino: string) {
  const f = readdirSync(config.recursosDir).find((n) => n.startsWith(prefijo) && n.endsWith(".md"));
  if (f) copyFileSync(join(config.recursosDir, f), join(dir, destino));
}

const idDePrLink = (url: string) => Number(decodeURIComponent(url).split("/").pop());

export async function prepararContextoMatriz(t: TrabajoMatriz): Promise<{ dir: string; workItems: number[]; prs: number[] }> {
  const dir = mkdtempSync(join(tmpdir(), "matriz-"));
  const p = t.proyecto;

  // PR hacia producción + sus commits
  const pr = await devops.json(p, `git/repositories/${t.repoId}/pullRequests/${t.pr}?api-version=7.1`);
  const commits = (await devops.json(p, `git/repositories/${t.repoId}/pullRequests/${t.pr}/commits?api-version=7.1`)).value ?? [];
  guardar(dir, "pr.json", {
    id: pr.pullRequestId, titulo: pr.title, descripcion: pr.description, origen: pr.sourceRefName, destino: pr.targetRefName,
    creadoPor: pr.createdBy?.displayName, fecha: pr.creationDate,
    commits: commits.map((c: any) => ({ id: String(c.commitId).slice(0, 7), mensaje: c.comment, autor: c.author?.name, fecha: c.author?.date })),
  });

  // Work items del PR, sus hijos (tareas) y bugs relacionados; PR vinculados a cada uno
  const wiPr = (await devops.json(p, `git/repositories/${t.repoId}/pullRequests/${t.pr}/workitems?api-version=7.1`)).value ?? [];
  const ids = new Set<number>(wiPr.map((w: any) => Number(w.id)));
  const leerWis = async (lista: number[]) => lista.length
    ? (await devops.json(p, `wit/workitems?ids=${lista.join(",")}&$expand=relations&api-version=7.1`)).value as any[] : [];
  let wis = await leerWis([...ids]);
  for (const w of wis) for (const r of w.relations ?? [])
    if (["System.LinkTypes.Hierarchy-Forward", "System.LinkTypes.Related", "Microsoft.VSTS.Common.TestedBy-Forward"].includes(r.rel)) {
      const id = Number(String(r.url).split("/").pop());
      if (Number.isFinite(id)) ids.add(id);
    }
  wis = await leerWis([...ids].slice(0, 50));
  const prIds = new Set<number>();
  const trabajo = wis
    .filter((w) => String(w.fields["System.Title"] ?? "").startsWith("[DEMO]")) // solo work items de la demo
    .map((w) => {
      const prs = (w.relations ?? []).filter((r: any) => r.rel === "ArtifactLink" && /PullRequestId/i.test(r.url)).map((r: any) => idDePrLink(r.url));
      prs.forEach((x: number) => prIds.add(x));
      return { id: w.id, tipo: w.fields["System.WorkItemType"], titulo: w.fields["System.Title"], estado: w.fields["System.State"], prs };
    });
  const prs = [];
  for (const id of [...prIds].sort((a, b) => a - b)) {
    try {
      const x = await devops.json(p, `git/pullrequests/${id}?api-version=7.1`);
      if (!String(x.repository?.name ?? "").startsWith(config.prefijoRepos)) continue;
      prs.push({
        id, repo: x.repository?.name, titulo: x.title, origen: x.sourceRefName, destino: x.targetRefName, estado: x.status,
        commitMerge: String(x.lastMergeCommit?.commitId ?? "").slice(0, 7), cerrado: x.closedDate ?? null,
        aprobadores: (x.reviewers ?? []).filter((v: any) => v.vote >= 5).map((v: any) => v.displayName),
        completadoPor: x.closedBy?.displayName ?? null,
      });
    } catch { /* PR de otro proyecto o sin acceso */ }
  }
  guardar(dir, "trabajo.json", { workItems: trabajo, prs });

  // Test Plan: último resultado por caso + runs recientes
  const pts = (await devops.json(p, `testplan/Plans/${config.planId}/Suites/${config.suiteId}/TestPoint?api-version=7.1`)).value ?? [];
  const runs = (await devops.json(p, `test/runs?planId=${config.planId}&includeRunDetails=true&$top=50&api-version=7.1`)).value ?? [];
  const runPorId = new Map<number, any>(runs.map((r: any) => [Number(r.id), r]));
  const tcIds = pts.map((x: any) => Number(x.testCaseReference.id));
  const tcs = await leerWis(tcIds);
  const bugsTc = new Map<number, number[]>(tcs.map((w) => [w.id,
    (w.relations ?? []).filter((r: any) => r.rel === "Microsoft.VSTS.Common.TestedBy-Reverse").map((r: any) => Number(String(r.url).split("/").pop()))]));
  const bugIds = [...new Set([...bugsTc.values()].flat())];
  const bugs = new Map<number, any>((await leerWis(bugIds)).map((w) => [w.id, { id: w.id, titulo: w.fields["System.Title"], estado: w.fields["System.State"] }]));
  guardar(dir, "testplan.json", {
    plan: config.planId, suite: config.suiteId,
    casos: pts.map((x: any) => {
      const run = runPorId.get(Number(x.results?.lastTestRunId));
      return {
        caso: /CP-\d{3}/.exec(x.testCaseReference.name)?.[0], testCase: Number(x.testCaseReference.id), nombre: x.testCaseReference.name,
        ultimo: { resultado: x.results?.outcome ?? "sin ejecutar", run: Number(x.results?.lastTestRunId) || null, nombreRun: run?.name ?? null,
          fecha: x.results?.lastResultDetails?.dateCompleted ?? run?.completedDate ?? null },
        bugs: (bugsTc.get(Number(x.testCaseReference.id)) ?? []).map((b) => bugs.get(b) ?? { id: b }),
      };
    }),
    runsRecientes: runs.slice(-10).map((r: any) => ({ id: r.id, nombre: r.name, fecha: r.completedDate, estado: r.state,
      total: r.totalTests, pasaron: r.passedTests, noPasaron: (r.totalTests ?? 0) - (r.passedTests ?? 0) })),
  });

  // Revisiones del agente (F2/F3) de los PR vinculados
  const revisiones = (await leerRegistro("revisiones.jsonl"))
    .filter((x) => prIds.has(Number(x.pr)) || Number(x.pr) === t.pr)
    .map((x) => ({ pr: x.pr, commit: x.commit, semaforo: x.semaforo, resultado: x.resultado, fecha: x.fecha }));
  guardar(dir, "revisiones.json", revisiones);

  copiarRecurso(dir, "01-historia-", "historia.md");
  copiarRecurso(dir, "02-ers-", "ers.md");
  copiarRecurso(dir, "03-diseno-", "diseno.md");
  copiarRecurso(dir, "04-casos-", "casos.md");
  copiarRecurso(dir, "05-reporte-qa-", "reporte-qa.md");
  return { dir, workItems: trabajo.map((w) => w.id), prs: prs.map((x) => x.id) };
}

const ICONO: Record<string, string> = { VERDE: "🟢", AMARILLO: "🟡", ROJO: "🔴" };
const celda = (s: unknown) => String(s ?? "").replace(/\|/g, "\\|").replace(/\n/g, " ");

export function armarComentarioMatriz(t: TrabajoMatriz, m: Matriz, meta: { segundos: number; costoUsd: number }): string {
  const l: string[] = [
    config.marcaMatriz,
    `### ${ICONO[m.semaforo_global] ?? ""} ${m.semaforo_global} · ${config.rotuloMatriz}`,
    "",
    `**${m.requisito}** (ERS ${m.version_ers ?? "?"}) · PR ${t.pr} \`${t.commit.slice(0, 7)}\` · Cobertura: ${m.cobertura.reglas} reglas — ` +
      `🟢 ${m.cobertura.verde} · 🟡 ${m.cobertura.amarillo} · 🔴 ${m.cobertura.rojo}`,
    "",
    m.resumen,
    "",
    "#### Matriz de trazabilidad",
    "",
    "| Regla ERS | Criterio | Casos | PR / commit | Resultado QA | Estado |",
    "|---|---|---|---|---|---|",
    ...m.reglas.map((r) => {
      const estado = `${ICONO[r.estado] ?? ""} ${r.estado}${r.falta ? `<br><sub>${celda(r.falta)}</sub>` : ""}`;
      const regla = r.estado === "ROJO" ? `**${celda(r.regla)}** ${celda(r.nombre)}` : `${celda(r.regla)} ${celda(r.nombre)}`;
      return `| ${regla} | ${celda(r.criterios.join(", "))} | ${celda(r.casos.join(", "))} | ${celda(r.codigo.join(", ") || "—")} | ${celda(r.resultado)} | ${estado} |`;
    }),
    "",
  ];
  if (m.brechas?.length) l.push("**Brechas**", ...m.brechas.map((b) => `- ${b}`), "");
  if (m.aprobaciones?.length)
    l.push("**Quién aprobó**", ...m.aprobaciones.map((a) => `- PR ${a.pr}: ${a.aprobadores.length ? a.aprobadores.join(", ") : "sin aprobación registrada"}`), "");
  l.push(`#### Notas de versión · ${m.version}`, "");
  const sec = (titulo: string, xs: string[]) => { if (xs?.length) l.push(`**${titulo}**`, ...xs.map((x) => `- ${x}`), ""); };
  sec("Nuevas funcionalidades", m.notas_version.nuevas);
  sec("Correcciones", m.notas_version.correcciones);
  sec("Problemas conocidos", m.notas_version.problemas_conocidos);
  if (m.preguntas?.length) l.push("**Preguntas para quien aprueba el pase**", ...m.preguntas.map((q) => `- ${q}`), "");
  l.push(`<sub>Generado ${new Date().toISOString().slice(0, 16).replace("T", " ")} UTC · ${meta.segundos} s · USD ${meta.costoUsd.toFixed(2)}. ` +
    "Este comentario se actualiza con cada commit nuevo del PR. El agente no aprueba ni completa el pase a producción; si una regla queda sin evidencia (ROJO), el estado trazabilidad/revision queda en failed.</sub>");
  return l.join("\n");
}
