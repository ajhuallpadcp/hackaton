import { app, HttpRequest, HttpResponseInit, InvocationContext, output } from "@azure/functions";
import { timingSafeEqual } from "node:crypto";
import { join } from "node:path";
import { config } from "../lib/config";
import { claveRevision, guardarEvento, reservar } from "../lib/estado";
import type { TrabajoPr } from "../lib/contexto";

// Carpeta eventos/ en la raíz del proyecto (dist/src/functions -> ../../../eventos)
const CARPETA_EVENTOS = join(__dirname, "..", "..", "..", "eventos");
const EVENTOS_PR = new Set(["git.pullrequest.created", "git.pullrequest.updated"]);

export const colaRevisiones = output.storageQueue({ queueName: "revisiones", connection: "AzureWebJobsStorage" });
export const colaPruebas = output.storageQueue({ queueName: "pruebas", connection: "AzureWebJobsStorage" });   // F4
export const colaMatrices = output.storageQueue({ queueName: "matrices", connection: "AzureWebJobsStorage" }); // F5

function secretoValido(recibido: string | null): boolean {
  const esperado = process.env.HOOK_SECRET ?? "";
  if (!esperado || !recibido) return false;
  const a = Buffer.from(recibido);
  const b = Buffer.from(esperado);
  return a.length === b.length && timingSafeEqual(a, b);
}

const sinCaracteresInvalidos = (s: string) => s.replace(/[^a-zA-Z0-9._-]/g, "_");
const responder = (motivo: string, extra: Record<string, unknown> = {}): HttpResponseInit =>
  ({ status: 200, jsonBody: { ok: true, motivo, ...extra } });

export async function devopsEvento(req: HttpRequest, ctx: InvocationContext): Promise<HttpResponseInit> {
  if (!secretoValido(req.headers.get("x-hook-secret"))) {
    return { status: 401, jsonBody: { error: "No autorizado" } };
  }

  let cuerpo: any;
  try {
    cuerpo = await req.json();
  } catch {
    return { status: 400, jsonBody: { error: "El cuerpo no es JSON válido" } };
  }

  const eventType: string = cuerpo?.eventType ?? "desconocido";
  const r = cuerpo?.resource ?? {};
  const id = r.pullRequestId ?? r.id ?? r.workItemId ?? "sin-id";
  const titulo = r.title ?? r.fields?.["System.Title"] ?? r.revision?.fields?.["System.Title"] ?? "sin título";
  ctx.log(`Evento recibido: ${eventType} · ${id} · ${titulo}`);

  const fechaHora = new Date().toISOString().replace(/[:.]/g, "-");
  try {
    await guardarEvento(`${fechaHora}-${sinCaracteresInvalidos(eventType)}.json`, cuerpo, CARPETA_EVENTOS);
  } catch (e: any) { ctx.warn(`No se pudo guardar el evento: ${e?.message ?? e}`); }

  // ── Filtro: qué PR se revisan (las respuestas son siempre 200 para que Azure DevOps no reintente)
  if (!EVENTOS_PR.has(eventType)) return responder("evento no revisable");
  const repo: string = r.repository?.name ?? "";
  if (!repo.startsWith(config.prefijoRepos)) return responder("repositorio fuera de la demo");
  const pr = Number(r.pullRequestId);
  const repoId: string = r.repository?.id;
  const proyecto = r.repository?.project?.id ?? r.repository?.project?.name;

  // ── F4: PR completado hacia certificacion -> pruebas E2E (una vez por commit de merge)
  if (r.status === "completed" && r.targetRefName === config.ramaCertificacion) {
    const merge: string | undefined = r.lastMergeCommit?.commitId;
    if (!merge) return responder("PR completado sin commit de merge");
    const clave = `e2e:${repoId}/${pr}@${merge}`;
    if (!(await reservar(clave, pr, repo))) return responder("pruebas ya ejecutadas o en cola", { clave });
    ctx.extraOutputs.set(colaPruebas, { proyecto, repoId, repo, pr, titulo, commit: merge, clave });
    ctx.log(`Encolado E2E: PR ${pr} @ ${merge.slice(0, 7)}`);
    return responder("pruebas encoladas", { clave });
  }

  if (r.status && r.status !== "active") return responder(`PR en estado ${r.status}`);
  if (r.isDraft) return responder("PR en borrador");
  const commit: string | undefined = r.lastMergeSourceCommit?.commitId;
  if (!commit) return responder("sin commit de origen");

  // ── F5: PR hacia produccion -> matriz de trazabilidad y notas de versión (no se revisa ni se completa)
  if (r.targetRefName === config.ramaExcluida) {
    const clave = `matriz:${repoId}/${pr}@${commit}`;
    if (!(await reservar(clave, pr, repo))) return responder("matriz ya generada o en cola", { clave });
    ctx.extraOutputs.set(colaMatrices, { proyecto, repoId, repo, pr, titulo, commit, clave });
    ctx.log(`Encolada matriz: PR ${pr} @ ${commit.slice(0, 7)}`);
    return responder("matriz encolada", { clave });
  }

  const trabajo: TrabajoPr = {
    proyecto: r.repository?.project?.id ?? r.repository?.project?.name,
    repoId: r.repository.id, repo, pr: Number(r.pullRequestId), commit, titulo,
    clave: claveRevision(r.repository.id, Number(r.pullRequestId), commit),
  };

  // ── Deduplicar por commit: el mismo commit no se revisa dos veces
  if (!(await reservar(trabajo.clave, trabajo.pr, repo))) {
    ctx.log(`Duplicado: ${trabajo.clave} ya revisado o en cola`);
    return responder("commit ya revisado o en cola", { clave: trabajo.clave });
  }

  ctx.extraOutputs.set(colaRevisiones, trabajo);
  ctx.log(`Encolado: PR ${trabajo.pr} @ ${commit.slice(0, 7)}`);
  return responder("encolado", { clave: trabajo.clave });
}

// En los jobs (MODO_TRABAJO=worker) este módulo no se carga; igual se protege.
if (config.modoTrabajo === "todo" || config.modoTrabajo === "encolar") app.http("devops-evento", {
  methods: ["POST"],
  authLevel: "anonymous", // la autenticación es la cabecera x-hook-secret
  route: "devops-evento",
  extraOutputs: [colaRevisiones, colaPruebas, colaMatrices],
  handler: devopsEvento,
});
