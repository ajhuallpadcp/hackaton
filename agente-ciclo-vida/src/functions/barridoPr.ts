// Barrido de respaldo de los Service Hooks: el worker no depende solo de que Azure DevOps entregue el evento.
// Si un hook queda en "Enabled (restricted)" (onProbation) tras algunos fallos, Azure DevOps retrasa o retiene las
// entregas. Cada BARRIDO_CRON (por defecto, cada 2 min) y al arrancar, este timer lista los PR activos de los repos
// Hackathon-* y encola los commits que aún no tienen revisión (o matriz, si el PR va a produccion).
// Deduplica con la misma clave que la Function (reservar): si el evento retrasado llega después, se descarta.
// Solo mira commits recientes (BARRIDO_HORAS, 6 h por defecto) para no revisar PR viejos que nunca se revisaron,
// y encola como máximo BARRIDO_MAX trabajos por pasada (tope de costo).
import { app, InvocationContext, Timer } from "@azure/functions";
import { config } from "../lib/config";
import { devops } from "../lib/devops";
import { claveRevision, reservar } from "../lib/estado";
import type { TrabajoPr } from "../lib/contexto";
import { colaMatrices, colaRevisiones } from "./devopsEvento";

const HORAS = Number(process.env.BARRIDO_HORAS ?? "6");
const MAX = Number(process.env.BARRIDO_MAX ?? "3");

export async function barridoPr(_timer: Timer, ctx: InvocationContext): Promise<void> {
  const proyecto = config.proyectoNombre;
  const desde = Date.now() - HORAS * 3_600_000;
  const revisiones: TrabajoPr[] = [];
  const matrices: Record<string, unknown>[] = [];
  try {
    const repos = (await devops.json<any>(proyecto, "git/repositories?api-version=7.1")).value
      .filter((r: any) => String(r.name).startsWith(config.prefijoRepos));
    for (const repo of repos) {
      const prs = (await devops.json<any>(proyecto,
        `git/repositories/${repo.id}/pullrequests?searchCriteria.status=active&$top=50&api-version=7.1`)).value;
      for (const p of prs) {
        if (revisiones.length + matrices.length >= MAX) break;
        const commit: string | undefined = p.lastMergeSourceCommit?.commitId;
        if (p.isDraft || !commit) continue;
        // Solo commits recientes: los PR antiguos sin revisión no se tocan.
        const c = await devops.json<any>(proyecto, `git/repositories/${repo.id}/commits/${commit}?api-version=7.1`);
        const fecha = Date.parse(c?.committer?.date ?? c?.author?.date ?? "");
        if (!(fecha >= desde)) continue;

        const pr = Number(p.pullRequestId), titulo = p.title ?? "sin título";
        if (p.targetRefName === config.ramaExcluida) {
          const clave = `matriz:${repo.id}/${pr}@${commit}`;
          if (!(await reservar(clave, pr, repo.name))) continue;
          matrices.push({ proyecto: repo.project?.id ?? proyecto, repoId: repo.id, repo: repo.name, pr, titulo, commit, clave });
          ctx.log(`Barrido: matriz encolada PR ${pr} @ ${commit.slice(0, 7)} (el evento no llegó)`);
        } else {
          const clave = claveRevision(repo.id, pr, commit);
          if (!(await reservar(clave, pr, repo.name))) continue;
          revisiones.push({ proyecto: repo.project?.id ?? proyecto, repoId: repo.id, repo: repo.name, pr, commit, titulo, clave });
          ctx.log(`Barrido: revisión encolada PR ${pr} @ ${commit.slice(0, 7)} (el evento no llegó)`);
        }
      }
    }
  } catch (e: any) {
    ctx.warn(`Barrido de PR: ${e?.message ?? e}`);
  }
  if (revisiones.length) ctx.extraOutputs.set(colaRevisiones, revisiones);
  if (matrices.length) ctx.extraOutputs.set(colaMatrices, matrices);
}

if ((config.modoTrabajo === "todo" || config.modoTrabajo === "pc") && process.env.BARRIDO_ACTIVO !== "false") app.timer("barrido-pr", {
  schedule: process.env.BARRIDO_CRON ?? "0 */2 * * * *",
  runOnStartup: true,
  extraOutputs: [colaRevisiones, colaMatrices],
  handler: barridoPr,
});
