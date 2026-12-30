// F5 · Al crear (o actualizar) un PR hacia produccion: publica la matriz de trazabilidad y las notas de versión.
// Nunca aprueba ni completa el PR.
import { app, InvocationContext } from "@azure/functions";
import { rmSync } from "node:fs";
import { join } from "node:path";
import { ejecutarClaude, promptSkill } from "../lib/claude";
import { publicarComentario } from "../lib/comentario";
import { config } from "../lib/config";
import { guardarArchivo, marcar, registrarEvento } from "../lib/estado";
import { decidirEstado, publicarEstadoSeguro } from "../lib/estadoPr";
import { armarComentarioMatriz, Matriz, prepararContextoMatriz, TrabajoMatriz } from "../lib/matriz";

const SKILL_MATRIZ = process.env.SKILL_MATRIZ ?? join(config.skillRevisionPr, "..", "..", "matriz-release", "SKILL.md");

export async function generarMatriz(mensaje: unknown, ctx: InvocationContext): Promise<void> {
  const t = mensaje as TrabajoMatriz;
  const base = { tipo: "matriz", repo: t.repo, pr: t.pr, commit: t.commit.slice(0, 7), titulo: t.titulo, dryRun: config.dryRun };
  let dir = "";
  try {
    ctx.log(`Matriz: PR ${t.pr} hacia produccion @ ${t.commit.slice(0, 7)}`);
    await publicarEstadoSeguro(t, "pending", "Matriz de trazabilidad en curso", null, (s) => ctx.log(s)); // F9
    const c = await prepararContextoMatriz(t);
    dir = c.dir;
    const r = await ejecutarClaude<Matriz>(dir,
      promptSkill(SKILL_MATRIZ, "Arma la matriz del PR hacia producción cuya información está en la carpeta actual."),
      (j) => ["VERDE", "AMARILLO", "ROJO"].includes(j.semaforo_global) && Array.isArray(j.reglas) && !!j.notas_version);
    const texto = armarComentarioMatriz(t, r.json, { segundos: r.segundos, costoUsd: r.costoUsd });
    guardarArchivo(`matrices/PR${t.pr}-${t.commit.slice(0, 7)}.json`, JSON.stringify(r.json, null, 2));

    let accion = "dry-run", threadId: number | null = null, archivo: string | null = null;
    if (config.dryRun) archivo = guardarArchivo(`comentarios/MATRIZ-PR${t.pr}-${t.commit.slice(0, 7)}.md`, texto);
    else { const p = await publicarComentario(t, texto, config.marcaMatriz, r.json.semaforo_global !== "VERDE"); accion = p.accion; threadId = p.threadId; }
    // F9 · Quality gate: en el PR a producción, ROJO = regla sin evidencia -> failed.
    const gate = decidirEstado(r.json.reglas);
    await publicarEstadoSeguro(t, gate.estado, gate.descripcion, threadId, (s) => ctx.log(s));

    await marcar(t.clave, "revisado", accion);
    registrarEvento({ ...base, resultado: accion, semaforo: r.json.semaforo_global, cobertura: r.json.cobertura,
      reglas: r.json.reglas.map((x) => ({ regla: x.regla, estado: x.estado })), segundos: r.segundos, costoUsd: r.costoUsd,
      turnos: r.turnos, modelo: r.modelo, threadId, archivo, workItems: c.workItems, prs: c.prs });
    ctx.log(`Matriz PR ${t.pr}: ${r.json.semaforo_global} · ${accion} · ${r.segundos} s · USD ${r.costoUsd.toFixed(2)}`);
  } catch (e: any) {
    await marcar(t.clave, "error", String(e?.message ?? e).slice(0, 500));
    registrarEvento({ ...base, resultado: "error", error: String(e?.message ?? e).slice(0, 500) });
    await publicarEstadoSeguro(t, "error", "La matriz automática falló: revisar a mano", null, (s) => ctx.log(s));
    ctx.error(`Matriz PR ${t.pr}: ${e?.message ?? e}`);
  } finally {
    if (dir) try { rmSync(dir, { recursive: true, force: true }); } catch { /* temporal */ }
  }
}

// En Azure la cola la procesa el job "job-matriz" (src/worker.ts).
if (config.modoTrabajo === "todo" || config.modoTrabajo === "pc") app.storageQueue("generar-matriz", {
  queueName: "matrices",
  connection: "AzureWebJobsStorage",
  handler: generarMatriz,
});
