// F9 · Ejecución manual de la pestaña Calidad:  node dist/src/calidad.js [--forzar]
//   --forzar  vuelve a generar el resumen semanal con IA aunque ya exista el de esta semana (tope USD 0,30).
import { tareaCalidad } from "./lib/calidad";

tareaCalidad(process.argv.includes("--forzar"))
  .then(() => process.exit(0))
  .catch((e) => { console.error(`Pestaña Calidad: ${e?.message ?? e}`); process.exit(1); });
