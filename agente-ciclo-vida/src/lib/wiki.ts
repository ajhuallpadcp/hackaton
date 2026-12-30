// F12 · Vista de Calidad en la Wiki del proyecto (para gerencia, sin PC ni archivos).
// Arma la página «Calidad del proyecto» en Markdown nativo de la Wiki a partir de lo que ya calcula el dashboard
// (estado/calidad/metricas.json, resumen semanal y dashboard/datos.json) y la publica con la API de Wiki.
// Solo toca UNA página: /[DEMO] Hackathon IA - Trazabilidad Viva/Calidad del proyecto. Solo datos [DEMO].
import { config } from "./config";
import { autorizacion } from "./devops";

export const PAGINA_PADRE = "/[DEMO] Hackathon IA - Trazabilidad Viva";
export const PAGINA_CALIDAD = `${PAGINA_PADRE}/Calidad del proyecto`;

const WEB = () => `https://dev.azure.com/${config.organizacion}/${encodeURIComponent(config.proyectoNombre)}`;
const celda = (s: unknown) => String(s ?? "").replace(/\|/g, "\\|").replace(/\r?\n/g, " ");
const dias = (n: number | null | undefined) => (n === null || n === undefined ? "—" : `${String(Math.round(n * 10) / 10).replace(".", ",")} d`);
const fechaLima = (iso?: string) => (iso ? new Date(iso).toLocaleString("es-PE", { timeZone: "America/Lima", dateStyle: "short", timeStyle: "short" }) : "—");
const VEREDICTO: Record<string, string> = { "APTO": "🟢 APTO", "NO APTO": "🔴 NO APTO", "PENDIENTE": "🟡 PENDIENTE" };
const SEMAFORO: Record<string, string> = { VERDE: "🟢 VERDE", AMARILLO: "🟡 AMARILLO", ROJO: "🔴 ROJO" };

export type DatosWiki = { metricas: any; resumen?: any; datos?: any; dashboardUrl?: string };

export function markdownCalidad({ metricas: m, resumen, datos, dashboardUrl }: DatosWiki): string {
  const W = WEB();
  const wi = (id: number, txt: string) => `[${celda(txt)}](${W}/_workitems/edit/${id})`;
  const t = m.totales;
  const l: string[] = [];
  l.push(`> ⚠️ **Datos de demostración.** Requerimientos, casos y bugs **[DEMO]** ficticios de la Hackathon IA (etiqueta \`hackathon-ia\`). ` +
    `No son datos de producción.`, ``);
  l.push(`_Página actualizada automáticamente por el agente de trazabilidad (job \`hktraz-job-calidad\` en Azure) cada día y después de cada evento de PR. ` +
    `Última actualización: **${fechaLima(m.generado)}** (hora de Lima). No editar a mano: se sobrescribe._`, ``);
  if (dashboardUrl) l.push(`📊 Dashboard de Azure DevOps: [\\[DEMO\\] Calidad - Hackathon IA](${dashboardUrl})`, ``);

  l.push(`## Resumen`, ``,
    `| Requerimientos aptos | Reglas con prueba | Casos pasados | Casos fallidos | Casos sin ejecutar | Bugs abiertos | Bugs reabiertos |`,
    `|:-:|:-:|:-:|:-:|:-:|:-:|:-:|`,
    `| **${t.aptos} de ${t.evaluados}** evaluados | ${t.reglasConPrueba} de ${t.reglas} | 🟢 ${t.pasados} | ${t.fallidos ? "🔴" : "🟢"} ${t.fallidos} | ${t.sinEjecutar ? "🟡" : "🟢"} ${t.sinEjecutar} | ${t.bugsAbiertos ? "🔴" : "🟢"} ${t.bugsAbiertos} | ${t.bugsReabiertos ? "🟡" : "🟢"} ${t.bugsReabiertos} |`, ``);

  l.push(`## ¿Está apto para producción?`, ``,
    `| Requerimiento | Veredicto | Motivo | Reglas con prueba | Casos 🟢 / 🔴 / sin ejecutar | Bugs abiertos | Días en QA |`,
    `|---|---|---|:-:|:-:|:-:|:-:|`);
  for (const r of m.requerimientos) {
    const bugs = r.bugs.ids.length ? r.bugs.ids.map((id: number) => `[${id}](${W}/_workitems/edit/${id})`).join(", ") : "—";
    l.push(`| ${wi(r.id, r.titulo || r.codigo)} | ${VEREDICTO[r.veredicto] ?? celda(r.veredicto)} | ${celda(r.motivos.join("; "))} | ${r.reglasConPrueba} de ${r.reglas.length} | ` +
      `${r.pasados} / ${r.fallidos} / ${r.sinEjecutar} | ${r.bugs.abiertos} (${bugs}) | ${r.enQa ? `${dias(r.diasQa)} (en QA)` : dias(r.diasQa)} |`);
  }
  l.push(``, `Criterio: **APTO** = todas las reglas del ERS con caso, todos los casos pasados y sin bugs abiertos. **PENDIENTE** = aún no llega a QA.`, ``);

  if (m.alertas?.length) {
    l.push(`## Alertas de calidad`, ``);
    for (const a of m.alertas) l.push(`- ${a.nivel === "critical" ? "🔴" : "🟡"} ${celda(a.texto)}`);
    l.push(``);
  }

  l.push(`## Tiempos de QA`, ``, `| Indicador | Valor |`, `|---|:-:|`,
    `| Llegada a certificación → certificado (promedio) | ${dias(t.diasQaCertificados)} |`,
    `| Bug abierto → cerrado (mediana) | ${dias(t.correccionDias)} |`, ``);

  l.push(`## Calidad por autor del PR`, ``,
    `_Orden alfabético. **No es un ranking ni mide productividad**: muestra qué encontró QA y cuánto tardó la corrección._`, ``,
    `| Autor | Rol | PR [DEMO] | Bugs que encontró QA | Reaperturas | Bugs abiertos | Tiempo de corrección | Alertas del agente resueltas antes de QA |`,
    `|---|---|:-:|:-:|:-:|:-:|:-:|:-:|`);
  for (const a of [...(m.porAutor ?? [])].sort((x: any, y: any) => String(x.nombre).localeCompare(String(y.nombre)))) {
    l.push(`| ${celda(a.nombre)} | ${celda(a.rol)} | ${a.prs} | ${a.bugsQa} | ${a.reabiertos} | ${a.bugsAbiertos} | ${dias(a.correccionDias)} | ${a.alertas.resueltas} de ${a.alertas.total} |`);
  }
  l.push(``);

  if (resumen) {
    l.push(`## Resumen semanal con IA (semana ${celda(resumen.semana)})`, ``);
    for (const [titulo, lista] of [["Estado de calidad", resumen.estado], ["Qué falta probar", resumen.faltaProbar], ["Riesgos", resumen.riesgos]] as const) {
      l.push(`**${titulo}**`, ``);
      for (const x of lista ?? []) l.push(`- ${celda(x)}`);
      l.push(``);
    }
    l.push(`_Generado con IA el ${fechaLima(resumen.generado)}. Es una ayuda: lo valida una persona._`, ``);
  }

  const runs = (datos?.runs ?? []).slice().reverse();
  if (runs.length) {
    l.push(`## Últimos runs de Test Plans (plan 13975)`, ``, `| Run | Nombre | Fecha | Resultado |`, `|---|---|---|:-:|`);
    for (const r of runs) {
      const invalido = /NO válido/i.test(r.comentario ?? "");
      const res = invalido ? `⚪ ${r.pasaron}/${r.total} (no válido)` : `${r.pasaron === r.total ? "🟢" : "🔴"} ${r.pasaron}/${r.total}`;
      l.push(`| [${r.id}](${W}/_testManagement/runs?_a=runCharts&runId=${r.id}) | ${celda(r.nombre)} | ${fechaLima(r.fecha)} | ${res} |`);
    }
    l.push(``);
  }

  const prs = (datos?.prs ?? []).filter((p: any) => /^\[DEMO\]/.test(p.titulo ?? "") && p.estado !== "abandoned").slice().reverse().slice(0, 12);
  if (prs.length) {
    l.push(`## Pull requests [DEMO] (activos y completados)`, ``, `| PR | Repositorio | Destino | Estado | Revisión del agente |`, `|---|---|---|---|:-:|`);
    for (const p of prs) {
      const est = p.estado === "completed" ? "✅ completado" : "🔵 activo";
      l.push(`| [${p.id} · ${celda(p.titulo)}](${W}/_git/${p.repo}/pullrequest/${p.id}) | ${celda(p.repo)} | ${celda(p.destino)} | ${est} | ${SEMAFORO[p.semaforo] ?? "—"} |`);
    }
    l.push(``);
  }

  if (m.bugs?.length) {
    l.push(`## Bugs [DEMO]`, ``, `| Bug | Requerimiento | Estado | Reaperturas | Días abierto |`, `|---|---|---|:-:|:-:|`);
    for (const b of m.bugs) {
      l.push(`| ${wi(b.id, `${b.id} · ${b.titulo}`)} | ${celda(b.req)} | ${b.abiertoAhora ? "🔴" : "🟢"} ${celda(b.estado)} | ${b.reaperturas} | ${dias(b.dias)} |`);
    }
    l.push(``);
  }

  l.push(`## Enlaces`, ``,
    `- [Test Plan 13975 · \\[DEMO\\] RF-VTA-12](${W}/_testPlans/define?planId=13975&suiteId=13977)`,
    `- [Bugs y work items \\[DEMO\\] (etiqueta hackathon-ia)](${W}/_workitems/recentlyupdated/)`,
    `- [Pull requests de Hackathon-Back-PV](${W}/_git/Hackathon-Back-PV/pullrequests?_a=active) · [Hackathon-Front-PV](${W}/_git/Hackathon-Front-PV/pullrequests?_a=active)`,
    ...(dashboardUrl ? [`- [Dashboard \\[DEMO\\] Calidad - Hackathon IA](${dashboardUrl})`] : []), ``,
    `---`, `_El agente solo comenta y registra: nunca aprueba, completa PR ni despliega. Decide una persona._`);
  return l.join("\n");
}

async function wikiDelProyecto(): Promise<string | null> {
  const r = await fetch(`https://dev.azure.com/${config.organizacion}/${encodeURIComponent(config.proyectoNombre)}/_apis/wiki/wikis?api-version=7.1`,
    { headers: { Authorization: await autorizacion() } });
  if (!r.ok) throw new Error(`Wiki: listar ${r.status}`);
  const w = ((await r.json()).value ?? []).find((x: any) => x.type === "projectWiki");
  return w?.id ?? null;
}

/** Crea o actualiza UNA página (reintenta una vez si otro job la cambió al mismo tiempo). */
export async function publicarPagina(ruta: string, contenido: string, comentario = "Actualización automática (agente de trazabilidad)"): Promise<string> {
  const id = await wikiDelProyecto();
  if (!id) return "sin Wiki del proyecto: no se publica";
  const u = `https://dev.azure.com/${config.organizacion}/${encodeURIComponent(config.proyectoNombre)}/_apis/wiki/wikis/${id}/pages` +
    `?path=${encodeURIComponent(ruta)}&comment=${encodeURIComponent(comentario)}&api-version=7.1`;
  for (let intento = 1; intento <= 2; intento++) {
    const auth = await autorizacion();
    const g = await fetch(u, { headers: { Authorization: auth } });
    const etag = g.ok ? g.headers.get("etag") : null;
    if (g.ok && (await g.json()).content === contenido) return "sin cambios";
    const p = await fetch(u, {
      method: "PUT",
      headers: { Authorization: auth, "Content-Type": "application/json", ...(etag ? { "If-Match": etag } : {}) },
      body: JSON.stringify({ content: contenido }),
    });
    if (p.ok) return etag ? "actualizada" : "creada";
    if (p.status !== 412 || intento === 2) throw new Error(`Wiki: publicar ${ruta} -> ${p.status} ${(await p.text()).slice(0, 200)}`);
  }
  return "sin cambios";
}
