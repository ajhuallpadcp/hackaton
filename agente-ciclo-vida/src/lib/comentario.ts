import { config } from "./config";
import type { ResultadoClaude } from "./claude";
import { devops } from "./devops";
import type { TrabajoPr } from "./contexto";

const ICONO: Record<string, string> = { VERDE: "🟢", AMARILLO: "🟡", ROJO: "🔴", "N/A": "⚪" };
const celda = (s = "") => s.replace(/\|/g, "\\|").replace(/\r?\n/g, " ");

export function armarComentario(t: TrabajoPr, r: ResultadoClaude, wis: { id: number; tipo: string }[]): string {
  const v = r.revision;
  // "PBI 13963 · tareas 13964, 13965": se agrupa por tipo para no llamar PBI a una tarea
  const etiqueta: Record<string, string> = { "Product Backlog Item": "PBI", Task: "tareas", Bug: "bugs" };
  const grupos = new Map<string, number[]>();
  for (const w of wis) {
    const k = etiqueta[w.tipo] ?? w.tipo;
    grupos.set(k, [...(grupos.get(k) ?? []), w.id]);
  }
  const vinculos = [...grupos].map(([k, ids]) => `${k} ${ids.join(", ")}`).join(" · ");
  const lineas = [
    config.marca,
    `### ${ICONO[v.semaforo_global]} ${v.semaforo_global} · ${config.rotulo}`,
    "",
    `**Commit** \`${t.commit.slice(0, 7)}\` · ${v.requisito ?? "requisito sin identificar"}` +
      `${v.version_ers ? ` (ERS ${v.version_ers})` : ""} · ${grupos.has("PBI") ? vinculos : `**sin PBI vinculado**${vinculos ? ` (${vinculos})` : ""}`}`,
    "",
    v.resumen,
    "",
    "| Regla | Estado | Evidencia | Nota |",
    "|---|---|---|---|",
    ...v.reglas.map((x) => `| ${celda(x.regla)} | ${ICONO[x.estado] ?? ""} ${celda(x.estado)} | ${celda((x.evidencia ?? []).map((e) => `\`${e}\``).join(", "))} | ${celda(x.nota)} |`),
  ];
  if (v.impacto) {
    lineas.push("", "**Impacto**", "", "| Capa | Nivel | Nota |", "|---|---|---|");
    for (const [capa, i] of Object.entries(v.impacto)) lineas.push(`| ${capa.toUpperCase()} | ${celda(i.nivel)} | ${celda(i.nota)} |`);
  }
  if (v.alertas?.length) lineas.push("", "**Alertas**", ...v.alertas.map((a) => `- ${a}`));
  if (v.preguntas?.length) lineas.push("", "**Preguntas para quien aprueba**", ...v.preguntas.map((p) => `- ${p}`));
  lineas.push("", `<sub>Revisado ${new Date().toISOString().slice(0, 16).replace("T", " ")} UTC · ${r.segundos} s · USD ${r.costoUsd.toFixed(2)}. ` +
    "Este comentario se actualiza con cada commit nuevo. El agente no aprueba: si alguna regla queda en ROJO, el estado trazabilidad/revision queda en failed hasta que haya evidencia o una persona haga un override justificado.</sub>");
  return lineas.join("\n");
}

/** Publica un solo comentario por PR: si ya existe (por la marca), lo actualiza. */
export async function publicarComentario(t: Pick<TrabajoPr, "proyecto" | "repoId" | "pr">, texto: string, marca = config.marca, reactivar = false):
  Promise<{ accion: "publicado" | "actualizado"; threadId: number }> {
  const rp = `git/repositories/${t.repoId}/pullRequests/${t.pr}/threads`;
  const hilos = (await devops.json(t.proyecto, `${rp}?api-version=7.1`)).value ?? [];
  const existente = hilos.find((h: any) => !h.isDeleted && h.comments?.[0]?.content?.includes(marca));
  if (existente) {
    await devops.patch(t.proyecto, `${rp}/${existente.id}/comments/${existente.comments[0].id}?api-version=7.1`, { content: texto });
    // F9 · Si alguien lo había resuelto y el commit nuevo sigue con alertas, se reactiva (la política exige resolverlo).
    if (reactivar && existente.status !== "active") await devops.patch(t.proyecto, `${rp}/${existente.id}?api-version=7.1`, { status: 1 });
    return { accion: "actualizado", threadId: existente.id };
  }
  const h = await devops.post(t.proyecto, `${rp}?api-version=7.1`,
    { comments: [{ parentCommentId: 0, content: texto, commentType: 1 }], status: 1 });
  return { accion: "publicado", threadId: h.id };
}
