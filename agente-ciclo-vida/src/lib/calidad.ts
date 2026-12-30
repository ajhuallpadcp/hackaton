// F9 · Pestaña "Calidad": regenera el dashboard (métricas de calidad) y, una vez por semana, el resumen con IA para el
// gerente sobre el estado de calidad y qué falta probar. Tope USD 0,30; se guarda en estado/calidad/resumen-AAAA-Sxx.json.
import { execFile } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { ejecutarClaude } from "./claude";
import { CARPETA_ESTADO, guardarArchivo } from "./estado";

const ejecutar = promisify(execFile);
// dist/src/lib -> raíz del proyecto (en el PC y en la imagen /app)
export const GENERADOR = join(__dirname, "..", "..", "..", "dashboard", "generar.js");
export const PRESUPUESTO_RESUMEN_USD = process.env.PRESUPUESTO_RESUMEN_USD ?? "0.30";

export type ResumenCalidad = { semana: string; generado: string; estado: string[]; faltaProbar: string[]; riesgos: string[]; costoUsd: number; segundos: number; modelo: string };

/** Semana ISO en hora de Lima, p. ej. "2026-S53". */
export function semanaIso(fecha = new Date()): string {
  const lima = new Date(fecha.getTime() - 5 * 3_600_000);
  const d = new Date(Date.UTC(lima.getUTCFullYear(), lima.getUTCMonth(), lima.getUTCDate()));
  d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
  const semana = Math.ceil(((d.getTime() - Date.UTC(d.getUTCFullYear(), 0, 1)) / 86_400_000 + 1) / 7);
  return `${d.getUTCFullYear()}-S${String(semana).padStart(2, "0")}`;
}

/** Regenera dashboard/index.html (pestañas Trazabilidad y Calidad) y estado/calidad/metricas.json. */
export async function regenerarDashboard(): Promise<string> {
  const { stdout } = await ejecutar(process.execPath, [GENERADOR], { windowsHide: true, timeout: 5 * 60_000 });
  return stdout.trim();
}

/** Lo justo para el resumen: veredicto, cobertura de reglas, casos, bugs y tiempos de QA por requerimiento. */
function datosParaResumen(c: any) {
  return {
    fecha: c.generado, totales: c.totales,
    requerimientos: c.requerimientos.map((r: any) => ({
      codigo: r.codigo, titulo: r.titulo, veredicto: r.veredicto, motivos: r.motivos, reglasSinPrueba: r.sinPrueba,
      casos: { pasados: r.pasados, fallidos: r.fallidos, sinEjecutar: r.sinEjecutar, fallidosDetalle: r.casos.filter((x: any) => x.resultado === "failed").map((x: any) => x.titulo),
        sinEjecutarDetalle: r.casos.filter((x: any) => x.resultado === "sin ejecutar").map((x: any) => x.titulo) },
      bugs: r.bugs, diasEnQa: r.diasQa, enQa: r.enQa, llegaAQa: r.fechas.qa, certificado: r.fechas.certificado,
    })),
    bugsAbiertos: c.bugs.filter((b: any) => b.abiertoAhora).map((b: any) => ({ id: b.id, titulo: b.titulo, requerimiento: b.req, dias: b.dias, reaperturas: b.reaperturas })),
    alertas: c.alertas.map((a: any) => a.texto),
  };
}

const PROMPT = `Eres el asistente de QA que informa al gerente de desarrollo. Con las métricas de calidad de abajo (JSON; proyecto de demo con datos ficticios) escribe el resumen semanal de calidad.
Reglas:
- Solo hechos que estén en los datos, con números concretos (casos, reglas, bugs, días). No inventes causas.
- Enfoque en calidad: qué está apto o no para producción y por qué, qué falta probar (reglas sin caso, casos sin ejecutar, requerimientos sin pruebas) y los riesgos antes de producción.
- No hables de productividad ni compares personas; no califiques a nadie.
- Máximo 3 viñetas por sección y 30 palabras por viñeta, en español neutro y simple.
Responde SOLO con este JSON, sin texto adicional:
{"estado": ["..."], "faltaProbar": ["..."], "riesgos": ["..."]}

Métricas:
`;

/** Genera el resumen de la semana si no existe (o si se fuerza). Devuelve null si ya existía. */
export async function generarResumenSemanal(forzar = false, log: (s: string) => void = console.log): Promise<ResumenCalidad | null> {
  const semana = semanaIso();
  if (existsSync(join(CARPETA_ESTADO, "calidad", `resumen-${semana}.json`)) && !forzar) { log(`Resumen ${semana}: ya existe`); return null; }
  const metricas = join(CARPETA_ESTADO, "calidad", "metricas.json");
  if (!existsSync(metricas)) throw new Error("No hay métricas: primero se regenera el dashboard");
  const datos = datosParaResumen(JSON.parse(readFileSync(metricas, "utf8")));
  const dir = mkdtempSync(join(tmpdir(), "resumen-"));
  try {
    const r = await ejecutarClaude<{ estado: string[]; faltaProbar: string[]; riesgos: string[] }>(dir, PROMPT + JSON.stringify(datos),
      (j) => Array.isArray(j.estado) && Array.isArray(j.faltaProbar) && Array.isArray(j.riesgos), { presupuestoUsd: PRESUPUESTO_RESUMEN_USD });
    const res: ResumenCalidad = { semana, generado: new Date().toISOString(), estado: r.json.estado.slice(0, 3), faltaProbar: r.json.faltaProbar.slice(0, 3),
      riesgos: r.json.riesgos.slice(0, 3), costoUsd: r.costoUsd, segundos: r.segundos, modelo: r.modelo };
    guardarArchivo(`calidad/resumen-${semana}.json`, JSON.stringify(res, null, 2));
    log(`Resumen ${semana}: ${r.segundos} s · USD ${r.costoUsd.toFixed(2)}`);
    return res;
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

/** Tarea diaria: métricas -> resumen semanal (si falta) -> dashboard con el resumen. */
export async function tareaCalidad(forzarResumen = false, log: (s: string) => void = console.log): Promise<void> {
  log(await regenerarDashboard());
  const r = await generarResumenSemanal(forzarResumen, log);
  if (r) log(await regenerarDashboard());
}
