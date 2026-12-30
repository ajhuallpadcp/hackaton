// F9 · Timer diario del worker (07:00 hora de Lima = 12:00 UTC): regenera la pestaña Calidad del dashboard y, si aún no
// existe el de esta semana, el resumen de calidad con IA (tope USD 0,30). Tras cada evento de PR el dashboard también se
// regenera (estado.ts -> actualizarDashboard), pero sin llamar a la IA.
import { app, InvocationContext, Timer } from "@azure/functions";
import { config } from "../lib/config";
import { tareaCalidad } from "../lib/calidad";

export async function calidadDiaria(_timer: Timer, ctx: InvocationContext): Promise<void> {
  try { await tareaCalidad(false, (s) => ctx.log(s)); }
  catch (e: any) { ctx.error(`Pestaña Calidad: ${e?.message ?? e}`); }
}

if (config.modoTrabajo === "todo" || config.modoTrabajo === "pc") app.timer("calidad-diaria", {
  schedule: process.env.CALIDAD_CRON ?? "0 0 12 * * *",
  runOnStartup: false,
  handler: calidadDiaria,
});
