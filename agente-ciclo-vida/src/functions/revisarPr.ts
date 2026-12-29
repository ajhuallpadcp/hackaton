import { app, InvocationContext } from "@azure/functions";
import { rmSync } from "node:fs";
import { revisarConClaude } from "../lib/claude";
import { armarComentario, publicarComentario } from "../lib/comentario";
import { config } from "../lib/config";
import { prepararContexto, TrabajoPr } from "../lib/contexto";
import { guardarArchivo, marcar, registrarRevision } from "../lib/estado";

export async function revisarPr(mensaje: unknown, ctx: InvocationContext): Promise<void> {
  const t = mensaje as TrabajoPr;
  const base = { repo: t.repo, pr: t.pr, commit: t.commit.slice(0, 7), titulo: t.titulo, dryRun: config.dryRun };
  let dir = "";
  try {
    ctx.log(`Revisando PR ${t.pr} @ ${t.commit.slice(0, 7)}`);
    const c = await prepararContexto(t);
    dir = c.dir;
    const r = await revisarConClaude(dir);
    const texto = armarComentario(t, r, c.pbis);

    let accion = "dry-run", threadId: number | null = null, archivo: string | null = null;
    if (config.dryRun) {
      archivo = guardarArchivo(`comentarios/PR${t.pr}-${t.commit.slice(0, 7)}.md`, texto);
    } else {
      const p = await publicarComentario(t, texto);
      accion = p.accion; threadId = p.threadId;
    }
    await marcar(t.clave, "revisado", accion);
    registrarRevision({ ...base, resultado: accion, semaforo: r.revision.semaforo_global, segundos: r.segundos,
      costoUsd: r.costoUsd, turnos: r.turnos, modelo: r.modelo, threadId, archivo, pbis: c.pbis });
    ctx.log(`PR ${t.pr}: ${r.revision.semaforo_global} · ${accion} · ${r.segundos} s · USD ${r.costoUsd.toFixed(2)}`);
  } catch (e: any) {
    // Sin reintento automático (cuidado con el costo): queda registrado como error para revisarlo a mano.
    await marcar(t.clave, "error", String(e?.message ?? e).slice(0, 500));
    registrarRevision({ ...base, resultado: "error", error: String(e?.message ?? e).slice(0, 500) });
    ctx.error(`PR ${t.pr}: error en la revisión: ${e?.message ?? e}`);
  } finally {
    if (dir) try { rmSync(dir, { recursive: true, force: true }); } catch { /* se limpia luego */ }
  }
}

// En Azure (MODO_TRABAJO=encolar) la cola la procesa el job "job-revision-pr" (src/worker.ts).
if (config.modoTrabajo === "todo" || config.modoTrabajo === "pc") app.storageQueue("revisar-pr", {
  queueName: "revisiones",
  connection: "AzureWebJobsStorage",
  handler: revisarPr,
});
