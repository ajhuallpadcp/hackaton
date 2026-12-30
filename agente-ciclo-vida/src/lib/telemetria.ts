// F11 · Telemetría mínima de los Container Apps Jobs hacia Application Insights (API de ingesta, sin SDK).
// Cada ejecución deja un "request" (nombre del job, duración, éxito) y sus líneas de log como "traces",
// con operation_Id común para verlas juntas en App Insights. Si no hay cadena de conexión, no hace nada.
import { randomBytes } from "node:crypto";

const cadena = process.env.APPLICATIONINSIGHTS_CONNECTION_STRING ?? "";
const partes = Object.fromEntries(cadena.split(";").filter(Boolean).map((p) => { const i = p.indexOf("="); return [p.slice(0, i), p.slice(i + 1)]; }));
const iKey = partes.InstrumentationKey ?? "";
const ingesta = (partes.IngestionEndpoint ?? "").replace(/\/+$/, "");
export const operacion = randomBytes(16).toString("hex");
const pendientes: object[] = [];
const rol = process.env.CONTAINER_APP_JOB_NAME ?? process.env.COLA ?? "worker";

function sobre(tipo: string, base: string, datos: object) {
  return {
    name: `Microsoft.ApplicationInsights.${iKey.replace(/-/g, "")}.${tipo}`, time: new Date().toISOString(), iKey,
    tags: { "ai.cloud.role": rol, "ai.operation.id": operacion, "ai.operation.name": rol },
    data: { baseType: base, baseData: { ver: 2, ...datos } },
  };
}

export function traza(mensaje: string, nivel: 1 | 2 | 3 = 1, props: Record<string, string> = {}) {
  if (!iKey) return;
  pendientes.push(sobre("Message", "MessageData", { message: mensaje.slice(0, 32000), severityLevel: nivel, properties: props }));
}

export function solicitud(nombre: string, ms: number, exito: boolean, props: Record<string, string> = {}) {
  if (!iKey) return;
  const d = new Date(ms); const dur = `00.${String(d.getUTCHours()).padStart(2, "0")}:${String(d.getUTCMinutes()).padStart(2, "0")}:${String(d.getUTCSeconds()).padStart(2, "0")}.${String(d.getUTCMilliseconds()).padStart(3, "0")}`;
  pendientes.push(sobre("Request", "RequestData", { id: operacion.slice(0, 16), name: nombre, duration: dur, responseCode: exito ? "0" : "1", success: exito, properties: props }));
}

export async function enviar(): Promise<void> {
  if (!iKey || !ingesta || !pendientes.length) return;
  const lote = pendientes.splice(0);
  try {
    const r = await fetch(`${ingesta}/v2/track`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(lote) });
    if (!r.ok) console.error(`telemetría: App Insights respondió ${r.status}`);
  } catch (e: any) { console.error(`telemetría: ${e?.message ?? e}`); }
}
