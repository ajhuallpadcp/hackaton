// F12 · Crea (solo si no existe) la Wiki del proyecto y las páginas [DEMO]:
//   /[DEMO] Hackathon IA - Trazabilidad Viva                       (padre, texto fijo)
//   /[DEMO] Hackathon IA - Trazabilidad Viva/Calidad del proyecto  (la actualiza el job hktraz-job-calidad)
// Usa la sesión de Azure CLI. No toca ninguna otra página. Uso: node scripts\f12-wiki-inicial.js [urlDashboard]
'use strict';
const { execSync } = require('child_process');
const fs = require('fs'); const path = require('path'); const os = require('os');
const ORG = 'dcpperu', PROYECTO = 'DCP - Punto de Venta Comercial ERPSCOP', PROYECTO_ID = '4e801189-a75c-427f-b4dd-5d200fe2ac80';
const API = `https://dev.azure.com/${ORG}/${encodeURIComponent(PROYECTO)}/_apis`;
const WEB = `https://dev.azure.com/${ORG}/${encodeURIComponent(PROYECTO)}`;
const tok = execSync('az account get-access-token --resource 499b84ac-1321-427f-aa17-267ca6975798 --query accessToken -o tsv', { windowsHide: true }).toString().trim();
const H = { Authorization: `Bearer ${tok}`, 'Content-Type': 'application/json' };
const { markdownCalidad, PAGINA_PADRE, PAGINA_CALIDAD } = require('../dist/src/lib/wiki');
const blob = (n) => { const f = path.join(os.tmpdir(), `wiki-${path.basename(n)}`); execSync(`az storage blob download --account-name hktrazstdcp26 --auth-mode login -c estado -n "${n}" -f "${f}" --no-progress -o none`, { windowsHide: true, stdio: 'ignore' }); const j = JSON.parse(fs.readFileSync(f, 'utf8')); fs.rmSync(f); return j; };

(async () => {
  const dashboardUrl = process.argv[2];
  let wiki = ((await (await fetch(`${API}/wiki/wikis?api-version=7.1`, { headers: H })).json()).value ?? []).find((w) => w.type === 'projectWiki');
  if (!wiki) {
    const r = await fetch(`${API}/wiki/wikis?api-version=7.1`, { method: 'POST', headers: H, body: JSON.stringify({ name: `${PROYECTO}.wiki`, projectId: PROYECTO_ID, type: 'projectWiki' }) });
    wiki = await r.json();
    if (!r.ok) throw new Error(`crear Wiki -> ${r.status} ${wiki.message}`);
    console.log(`Wiki del proyecto creada: ${wiki.name}`);
  } else console.log(`Wiki del proyecto ya existe: ${wiki.name}`);

  const poner = async (ruta, contenido) => {
    const u = `${API}/wiki/wikis/${wiki.id}/pages?path=${encodeURIComponent(ruta)}&comment=${encodeURIComponent('[DEMO] página del agente de trazabilidad')}&api-version=7.1`;
    const g = await fetch(u, { headers: H });
    const etag = g.ok ? g.headers.get('etag') : null;
    const p = await fetch(u, { method: 'PUT', headers: { ...H, ...(etag ? { 'If-Match': etag } : {}) }, body: JSON.stringify({ content: contenido }) });
    const j = await p.json();
    if (!p.ok) throw new Error(`${ruta} -> ${p.status} ${j.message}`);
    console.log(`${etag ? 'Actualizada' : 'Creada'}: ${ruta} -> ${j.remoteUrl}`);
  };

  await poner(PAGINA_PADRE, [
    `> ⚠️ **Datos de demostración** · Hackathon IA de Data Consulting (diciembre 2026). Solo contenido [DEMO] ficticio.`, ``,
    `**Trazabilidad Viva** es un agente de IA que acompaña el ciclo de vida del software en Azure DevOps: revisa cada PR contra el ERS, ` +
    `corre las pruebas al pasar a certificación, arma la matriz de trazabilidad al pasar a producción y resume la calidad para gerencia. ` +
    `Corre 100 % en Azure. **Nunca aprueba, completa PR ni despliega: decide una persona.**`, ``,
    `## Páginas`, ``, `- [Calidad del proyecto](/${encodeURIComponent('[DEMO] Hackathon IA - Trazabilidad Viva')}/Calidad-del-proyecto): ¿qué está apto para producción y por qué? Se actualiza sola cada día y tras cada evento de PR.`,
    ...(dashboardUrl ? [`- [Dashboard \\[DEMO\\] Calidad - Hackathon IA](${dashboardUrl})`] : []), ``,
    `## Enlaces`, ``, `- [Test Plan 13975](${WEB}/_testPlans/define?planId=13975&suiteId=13977)`,
    `- [Pull requests Hackathon-Back-PV](${WEB}/_git/Hackathon-Back-PV/pullrequests?_a=active) · [Hackathon-Front-PV](${WEB}/_git/Hackathon-Front-PV/pullrequests?_a=active)`,
  ].join('\n'));

  const metricas = blob('calidad/metricas.json');
  const datos = blob('dashboard/datos.json');
  let resumen; try { resumen = blob('calidad/resumen-2026-S53.json'); } catch { resumen = undefined; }
  await poner(PAGINA_CALIDAD, markdownCalidad({ metricas, datos, resumen, dashboardUrl }));
})().catch((e) => { console.error(e.message); process.exit(1); });
