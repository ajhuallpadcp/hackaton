// F9 · Quality gate: el agente publica el estado del PR "trazabilidad/revision".
//   succeeded = ninguna regla en ROJO (sin evidencia o contradice el ERS) · failed = hay reglas en ROJO
//   pending   = revisión en curso · error = la revisión falló (lo decide una persona)
// Una política de rama "Status" (solo repos Hackathon-*) lo exige. La IA no aprueba: solo bloquea por falta de evidencia;
// una persona con permiso de "omitir directivas" puede completar con una justificación (override).
import { config } from "./config";
import { devops, webProyecto } from "./devops";

export const CONTEXTO_ESTADO = { genre: "trazabilidad", name: "revision" } as const;
export type EstadoPr = "pending" | "succeeded" | "failed" | "error";
type Pr = { proyecto: string; repoId: string; repo: string; pr: number };

/** Decide el estado a partir de las reglas devueltas por la IA (revisión de PR o matriz). */
export function decidirEstado(reglas: { regla: string; estado: string }[]): { estado: EstadoPr; descripcion: string; rojas: string[] } {
  const rojas = reglas.filter((r) => String(r.estado).toUpperCase() === "ROJO").map((r) => r.regla);
  if (rojas.length) return { estado: "failed", rojas, descripcion: `${rojas.length} regla(s) en ROJO sin evidencia: ${rojas.join(", ")}`.slice(0, 250) };
  return { estado: "succeeded", rojas, descripcion: "Sin reglas en ROJO: hay evidencia para cada regla tocada (una persona revisa el detalle)" };
}

/** Publica el estado en la última iteración del PR (con la política "invalidar al actualizar", un push nuevo lo deja pendiente). */
export async function publicarEstadoPr(t: Pr, estado: EstadoPr, descripcion: string, threadId?: number | null): Promise<void> {
  if (config.dryRun) return;
  const base = `git/repositories/${t.repoId}/pullRequests/${t.pr}`;
  const iteraciones = (await devops.json(t.proyecto, `${base}/iterations?api-version=7.1`)).value ?? [];
  const iterationId = iteraciones.at(-1)?.id;
  const targetUrl = `${webProyecto(t.proyecto)}/_git/${encodeURIComponent(t.repo)}/pullrequest/${t.pr}${threadId ? `?discussionId=${threadId}` : ""}`;
  await devops.post(t.proyecto, `${base}/statuses?api-version=7.1`, {
    state: estado, description: descripcion, context: CONTEXTO_ESTADO, targetUrl, ...(iterationId ? { iterationId } : {}),
  });
}

/** Igual que publicarEstadoPr pero nunca interrumpe al agente (el comentario es lo principal). */
export async function publicarEstadoSeguro(t: Pr, estado: EstadoPr, descripcion: string, threadId?: number | null, log?: (s: string) => void) {
  try { await publicarEstadoPr(t, estado, descripcion, threadId); log?.(`Estado trazabilidad/revision = ${estado}`); }
  catch (e: any) { log?.(`No se pudo publicar el estado del PR: ${e?.message ?? e}`); }
}
