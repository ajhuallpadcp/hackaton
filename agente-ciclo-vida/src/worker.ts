// F7 · Punto de entrada de los Container Apps Jobs. Cada ejecución del job (disparada por KEDA cuando hay mensajes)
// toma UN mensaje de su cola, lo procesa con el mismo código que usa la Function en local y termina.
//   COLA=revisiones -> revisarPr · COLA=pruebas -> ejecutarE2e · COLA=matrices -> generarMatriz
// Requiere MODO_TRABAJO=worker (las funciones no se registran en el host de Functions) y STORAGE_ACCOUNT.
import type { InvocationContext } from "@azure/functions";
import { QueueClient } from "@azure/storage-queue";
import { esperarPendientes } from "./lib/estado";
import { credencialAzure, enNube } from "./lib/nube";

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
  return {
    log: (...a: unknown[]) => console.log(p, ...a),
    info: (...a: unknown[]) => console.log(p, ...a),
    warn: (...a: unknown[]) => console.warn(p, ...a),
    error: (...a: unknown[]) => console.error(p, ...a),
  } as unknown as InvocationContext;
}

/** El binding de salida de Functions guarda el mensaje en base64; también se acepta JSON plano. */
function decodificar(texto: string): unknown {
  try { return JSON.parse(texto); } catch { /* base64 */ }
  return JSON.parse(Buffer.from(texto, "base64").toString("utf8"));
}

async function main(): Promise<number> {
  const cola = process.env.COLA ?? "";
  if (!enNube) throw new Error("Falta STORAGE_ACCOUNT (el worker solo corre en Azure).");
  if (process.env.MODO_TRABAJO !== "worker") throw new Error("MODO_TRABAJO debe ser 'worker' en los jobs.");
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
  await fn(datos, ctx);
  await esperarPendientes();
  await q.deleteMessage(m.messageId, m.popReceipt);
  return 0;
}

main().then((c) => process.exit(c)).catch(async (e) => {
  console.error(`worker: ${e?.message ?? e}`);
  try { await esperarPendientes(); } catch { /* nada */ }
  process.exit(1);
});
