// F12 · Dashboard de Azure DevOps "[DEMO] Calidad - Hackathon IA" (nuevo; no modifica dashboards existentes) con widgets
// nativos y consultas compartidas nuevas en "Shared Queries/[DEMO] Hackathon IA". Usa la sesión de Azure CLI.
// Uso: node scripts\f12-dashboard.js <urlPaginaWiki>
'use strict';
const { execSync } = require('child_process');
const ORG = 'dcpperu', PROYECTO = 'DCP - Punto de Venta Comercial ERPSCOP';
const TEAM = 'f89ed7ed-a5e3-42de-9b16-180127500c05';
const P = `https://dev.azure.com/${ORG}/${encodeURIComponent(PROYECTO)}`;
const API = `${P}/_apis`;
const REPOS = { 'Hackathon-Back-PV': 'ee721347-651b-4afc-85b5-a5565b8f12c2', 'Hackathon-Front-PV': '895768c0-5d47-4eea-b2a5-b2f9c6f6bbcf' };
const NOMBRE = '[DEMO] Calidad - Hackathon IA';
const CARPETA = '[DEMO] Hackathon IA';
const tok = execSync('az account get-access-token --resource 499b84ac-1321-427f-aa17-267ca6975798 --query accessToken -o tsv', { windowsHide: true }).toString().trim();
const H = { Authorization: `Bearer ${tok}`, 'Content-Type': 'application/json' };
const llamar = async (m, u, b) => { const r = await fetch(u, { method: m, headers: H, body: b ? JSON.stringify(b) : undefined }); const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(`${m} ${u.split('_apis/')[1]} -> ${r.status} ${j.message ?? ''}`); return j; };

const BASE = "FROM WorkItems WHERE [System.TeamProject] = @project AND [System.WorkItemType] = 'Bug' AND [System.Tags] CONTAINS 'hackathon-ia' " +
  "AND [System.Title] CONTAINS '[DEMO]' AND [System.State] NOT IN ('Done', 'Removed')";
const SEL = 'SELECT [System.Id], [System.Title], [System.State], [System.AssignedTo], [System.Tags] ';
const CONSULTAS = [
  { name: '[DEMO] Bugs abiertos (hackathon-ia)', wiql: `${SEL}${BASE} ORDER BY [System.Id]` },
  { name: '[DEMO] Bugs reabiertos (hackathon-ia)', wiql: `${SEL}${BASE} AND EVER [System.State] = 'Done' ORDER BY [System.Id]` },
];

(async () => {
  const wikiUrl = process.argv[2];
  if (!wikiUrl) throw new Error('Falta la URL de la página de la Wiki');
  // 1. Carpeta y consultas (solo se crean si no existen)
  const raiz = await llamar('GET', `${API}/wit/queries/Shared%20Queries?$depth=2&api-version=7.1`);
  let carpeta = (raiz.children ?? []).find((c) => c.name === CARPETA);
  if (!carpeta) carpeta = await llamar('POST', `${API}/wit/queries/Shared%20Queries?api-version=7.1`, { name: CARPETA, isFolder: true });
  const existentes = (await llamar('GET', `${API}/wit/queries/${carpeta.id}?$depth=1&api-version=7.1`)).children ?? [];
  const q = {};
  for (const c of CONSULTAS) {
    q[c.name] = existentes.find((e) => e.name === c.name) ?? await llamar('POST', `${API}/wit/queries/${carpeta.id}?api-version=7.1`, c);
    const n = (await llamar('GET', `${API}/wit/wiql/${q[c.name].id}?api-version=7.1`)).workItems.length;
    console.log(`Consulta «${c.name}»: ${n} bugs`);
  }
  const abiertos = q[CONSULTAS[0].name], reabiertos = q[CONSULTAS[1].name];

  // 2. Dashboard nuevo del equipo (si ya existe con ese nombre, no se toca)
  const base = `${P}/${TEAM}/_apis/dashboard/dashboards`;
  const lista = (await llamar('GET', `${base}?api-version=7.1-preview.3`)).value ?? [];
  if (lista.some((d) => d.name === NOMBRE)) { const d = lista.find((x) => x.name === NOMBRE); console.log(`Ya existe: ${P}/_dashboards/dashboard/${d.id}`); return; }

  const v = { major: 1, minor: 0, patch: 0 };
  const w = (nombre, tipo, fila, col, filas, cols, settings) => ({ name: nombre, contributionId: `ms.vss-dashboards-web.Microsoft.VisualStudioOnline.Dashboards.${tipo}`,
    position: { row: fila, column: col }, size: { rowSpan: filas, columnSpan: cols }, settings: typeof settings === 'string' ? settings : JSON.stringify(settings), settingsVersion: v });
  const tile = (query, color) => ({ queryId: query.id, queryName: query.name, lastArtifactName: query.name,
    colorRules: [{ isEnabled: true, backgroundColor: color, thresholdCount: 0, operator: '>' }, { isEnabled: true, backgroundColor: '#339933', thresholdCount: 0, operator: '=' }] });
  const markdown = [
    `## [DEMO] Calidad · Hackathon IA`,
    `**Datos de demostración** (work items y PR [DEMO], etiqueta hackathon-ia).`, ``,
    `👉 **[Vista de Calidad en la Wiki](${wikiUrl})**: ¿qué está apto para producción y por qué? Se actualiza sola cada día y tras cada evento de PR.`, ``,
    `- [Test Plan 13975](${P}/_testPlans/define?planId=13975&suiteId=13977)`,
    `- PR: [Hackathon-Back-PV](${P}/_git/Hackathon-Back-PV/pullrequests?_a=active) · [Hackathon-Front-PV](${P}/_git/Hackathon-Front-PV/pullrequests?_a=active)`, ``,
    `_El agente solo comenta y registra: decide una persona._`,
  ].join('\n');
  const widgets = [
    w('Vista de Calidad (Wiki)', 'MarkdownWidget', 1, 1, 2, 4, markdown),
    w('Bugs [DEMO] abiertos', 'QueryScalarWidget', 1, 5, 1, 1, tile(abiertos, '#e60017')),
    w('Bugs [DEMO] reabiertos', 'QueryScalarWidget', 2, 5, 1, 1, tile(reabiertos, '#fbbc3d')),
    w('Test Plan 13975 · resultados', 'TcmChartWidget', 1, 6, 2, 3, {
      chartDataSettings: { testPlanId: 13975, testSuiteIds: [13977], dataSource: 'testResults', groupBy: 'Outcome', chartType: 'pieChart' } }),
    w('Bugs [DEMO] abiertos y reabiertos', 'WitViewWidget', 3, 1, 3, 5, {
      query: { queryId: abiertos.id, queryName: abiertos.name }, lastArtifactName: abiertos.name,
      selectedColumns: [{ name: 'ID', referenceName: 'System.Id' }, { name: 'Title', referenceName: 'System.Title' }, { name: 'State', referenceName: 'System.State' }, { name: 'Tags', referenceName: 'System.Tags' }],
      sortColumns: [] }),
    ...Object.entries(REPOS).map(([nombre, id], i) => w(`PR · ${nombre}`, 'PullrequestsWidget', 3 + i * 3, 6, 3, 3, {
      repositoryId: id, repo: { id, name: nombre }, query: 3 })),
  ];
  const d = await llamar('POST', `${base}?api-version=7.1-preview.3`, { name: NOMBRE, description: 'Datos de demostración · Hackathon IA · vista de calidad para gerencia', widgets });
  console.log(`Dashboard creado: ${P}/_dashboards/dashboard/${d.id} (${d.widgets.length} widgets)`);
})().catch((e) => { console.error(e.message); process.exit(1); });
