// F7 · Punto de entrada de los Container Apps Jobs. Cada ejecución del job (disparada por KEDA cuando hay mensajes)
// toma UN mensaje de su cola, lo procesa con el mismo código que usa la Function en local y termina.
//   COLA=revisiones -> revisarPr · COLA=pruebas -> ejecutarE2e · COLA=matrices -> generarMatriz
// Requiere MODO_TRABAJO=worker (las funciones no se registran en el host de Functions) y STORAGE_ACCOUNT.
import type { InvocationContext } from "@azure/functions";
import { QueueClient } from "@azure/storage-queue";
import { esperarPendientes } from "./lib/estado";
import { credencialAzure, enNube } from "./lib/nube";
import { enviar, solicitud, traza } from "./lib/telemetria";

const MAX_INTENTOS = 2;          // como maxDequeueCount del host.json: sin más reintentos (costo de IA)
const VISIBILIDAD_S = 30 * 60;   // el mensaje queda oculto mientras se procesa (más que el timeout del job)

type Manejador = (mensaje: unknown, ctx: InvocationContext) => Promise<void>;

async function manejador(cola: string): Promise<Manejador> {
  // Import diferido: cada job carga solo lo que usa.
  switch (cola) {
    case "revisiones": return (await import("./functions/revisarPr")).revisarPr;
    case "pruebas": return (await import("./functions/ejecutarE2e")).ejecutarE2e;
    case "matrices": return (await import("./functions/generarMatriz")).generarMatriz;
    default: throw new Error(`COLA desconocida: ${cola}`);
  }
}

/** Contexto mínimo compatible con lo que usan los manejadores (log / warn / error). */
function contexto(cola: string): InvocationContext {
  const p = `[${cola}]`;
  const t = (nivel: 1 | 2 | 3) => (...a: unknown[]) => traza(a.map(String).join(" "), nivel, { cola });
  return {
    log: (...a: unknown[]) => { console.log(p, ...a); t(1)(...a); },
    info: (...a: unknown[]) => { console.log(p, ...a); t(1)(...a); },
    warn: (...a: unknown[]) => { console.warn(p, ...a); t(2)(...a); },
    error: (...a: unknown[]) => { console.error(p, ...a); t(3)(...a); },
  } as unknown as InvocationContext;
}

/** El binding de salida de Functions guarda el mensaje en base64; también se acepta JSON plano. */
function decodificar(texto: string): unknown {
  try { return JSON.parse(texto); } catch { /* base64 */ }
  return JSON.parse(Buffer.from(texto, "base64").toString("utf8"));
}

/** F11/F12 · Vista de Calidad: baja el estado de Blob, genera métricas + resumen semanal + dashboard, lo sube a Blob
 *  y publica la página «Calidad del proyecto» en la Wiki. La usa el job programado y, al final, cada job de cola. */
async function actualizarVistaCalidad(log: (s: string) => void): Promise<void> {
  const { readFileSync, existsSync, readdirSync } = await import("node:fs");
  const { join } = await import("node:path");
  const { CARPETA_ESTADO } = await import("./lib/estado");
  const { descargarPrefijos, subirBlob } = await import("./lib/nube");
  const { tareaCalidad } = await import("./lib/calidad");
  const { markdownCalidad, publicarPagina, PAGINA_CALIDAD } = await import("./lib/wiki");
  const n = await descargarPrefijos(["revisiones.jsonl", "actividad.jsonl", "matrices/", "calidad/"], CARPETA_ESTADO);
  log(`${n} archivos de estado bajados de Blob`);
  await tareaCalidad(process.env.FORZAR_RESUMEN === "true", log);
  const salida = process.env.DASHBOARD_SALIDA ?? "/tmp/dashboard";
  for (const [archivo, tipo] of [["index.html", "text/html; charset=utf-8"], ["datos.json", "application/json; charset=utf-8"]]) {
    const p = join(salida, archivo);
    if (existsSync(p)) await subirBlob(`dashboard/${archivo}`, readFileSync(p), tipo);
  }
  const rutaMetricas = join(CARPETA_ESTADO, "calidad", "metricas.json");
  if (existsSync(rutaMetricas)) await subirBlob("calidad/metricas.json", readFileSync(rutaMetricas));
  await esperarPendientes();
  log("dashboard subido a Blob (estado/dashboard/index.html)");
  if (!existsSync(rutaMetricas)) { log("Wiki: sin métricas, no se publica"); return; }
  const dirCal = join(CARPETA_ESTADO, "calidad");
  const ultimoResumen = readdirSync(dirCal).filter((f) => /^resumen-\d{4}-S\d{2}\.json$/.test(f)).sort().pop();
  const datosJson = join(salida, "datos.json");
  const md = markdownCalidad({
    metricas: JSON.parse(readFileSync(rutaMetricas, "utf8")),
    resumen: ultimoResumen ? JSON.parse(readFileSync(join(dirCal, ultimoResumen), "utf8")) : undefined,
    datos: existsSync(datosJson) ? JSON.parse(readFileSync(datosJson, "utf8")) : undefined,
    dashboardUrl: process.env.DASHBOARD_DEVOPS_URL || undefined,
  });
  log(`Wiki «${PAGINA_CALIDAD}»: ${await publicarPagina(PAGINA_CALIDAD, md)}`);
}

async function calidad(): Promise<number> {
  await actualizarVistaCalidad((s) => { console.log(`[calidad] ${s}`); traza(`[calidad] ${s}`, 1, { cola: "calidad" }); });
  return 0;
}

/** F11 · Job programado de barrido: mismo código que el timer barrido-pr del PC; encola en base64 como la Function. */
async function barrido(): Promise<number> {
  const { barridoPr } = await import("./functions/barridoPr");
  const salidas = new Map<string, unknown[]>();
  const ctx = Object.assign(contexto("barrido"), {
    extraOutputs: { set: (o: { queueName?: string }, v: unknown[]) => salidas.set(String(o.queueName ?? (o as any).name), v) },
  }) as unknown as InvocationContext;
  await barridoPr({} as any, ctx);
  let n = 0;
  for (const [cola, trabajos] of salidas) {
    const q = new QueueClient(`https://${process.env.STORAGE_ACCOUNT}.queue.core.windows.net/${cola}`, credencialAzure());
    for (const t of trabajos) { await q.sendMessage(Buffer.from(JSON.stringify(t), "utf8").toString("base64")); n++; }
  }
  await esperarPendientes();
  console.log(`[barrido] ${n} trabajos encolados`);
  return 0;
}

async function main(): Promise<number> {
  const cola = process.env.COLA ?? "";
  if (!enNube) throw new Error("Falta STORAGE_ACCOUNT (el worker solo corre en Azure).");
  if (process.env.MODO_TRABAJO !== "worker") throw new Error("MODO_TRABAJO debe ser 'worker' en los jobs.");
  if (cola === "calidad") return calidad();
  if (cola === "barrido") return barrido();
  const q = new QueueClient(`https://${process.env.STORAGE_ACCOUNT}.queue.core.windows.net/${cola}`, credencialAzure());
  const fn = await manejador(cola);
  const ctx = contexto(cola);

  const { receivedMessageItems: msgs } = await q.receiveMessages({ numberOfMessages: 1, visibilityTimeout: VISIBILIDAD_S });
  if (!msgs.length) { ctx.log("Cola vacía: nada que hacer."); return 0; }
  const m = msgs[0];

  if (m.dequeueCount > MAX_INTENTOS) {
    ctx.error(`Mensaje ${m.messageId} descartado tras ${m.dequeueCount - 1} intentos (se movería a poison en Functions).`);
    await q.deleteMessage(m.messageId, m.popReceipt);
    return 0;
  }
  let datos: unknown;
  try { datos = decodificar(m.messageText); }
  catch { ctx.error(`Mensaje ${m.messageId} ilegible: se descarta.`); await q.deleteMessage(m.messageId, m.popReceipt); return 0; }

  // Los manejadores capturan sus propios errores y los registran (no relanzan): el mensaje se borra siempre.
  const d = datos as { pr?: number; commit?: string; repo?: string };
  const props = { cola, pr: String(d?.pr ?? ""), commit: String(d?.commit ?? "").slice(0, 7), repo: String(d?.repo ?? ""), modoIa: process.env.MODO_IA ?? "claude" };
  const inicio = Date.now();
  traza(`Inicio ${cola}: PR ${props.pr} @ ${props.commit}`, 1, props);
  await fn(datos, ctx);
  await esperarPendientes();
  await q.deleteMessage(m.messageId, m.popReceipt);
  solicitud(`job ${cola}`, Date.now() - inicio, true, props);
  // F12 · Tras cada evento de PR se refresca la vista de Calidad (dashboard en Blob + página de la Wiki). Si falla, no
  // afecta al trabajo ya hecho: queda como aviso en App Insights.
  if (process.env.CALIDAD_TRAS_EVENTO !== "false") {
    try { await actualizarVistaCalidad((s) => ctx.log(`[calidad] ${s}`)); }
    catch (e: any) { ctx.warn(`[calidad] no se pudo actualizar la vista de Calidad: ${e?.message ?? e}`); }
  }
  return 0;
}

const inicioJob = Date.now();
main().then(async (c) => {
  if (process.env.COLA === "calidad" || process.env.COLA === "barrido") solicitud(`job ${process.env.COLA}`, Date.now() - inicioJob, true, { cola: process.env.COLA });
  await enviar();
  process.exit(c);
}).catch(async (e) => {
  console.error(`worker: ${e?.message ?? e}`);
  traza(`worker: ${e?.message ?? e}`, 3, { cola: process.env.COLA ?? "" });
  solicitud(`job ${process.env.COLA ?? ""}`, Date.now() - inicioJob, false, { cola: process.env.COLA ?? "" });
  try { await esperarPendientes(); } catch { /* nada */ }
  await enviar();
  process.exit(1);
});
