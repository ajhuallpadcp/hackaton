// Consulta KQL de solo lectura sobre hktraz-log (App Insights está basado en ese workspace: AppRequests, AppTraces;
// y los logs de consola de los jobs: ContainerAppConsoleLogs_CL). Usa la sesión de Azure CLI.
// Uso: node scripts\consultar-logs.js "AppTraces | take 10"
'use strict';
const { execSync } = require('child_process');
const az = (c) => execSync(`az ${c}`, { windowsHide: true }).toString().trim();
(async () => {
  const ws = az('monitor log-analytics workspace show -g rg-hackathon-trazabilidad -n hktraz-log --query customerId -o tsv');
  const tok = az('account get-access-token --resource https://api.loganalytics.io --query accessToken -o tsv');
  const r = await fetch(`https://api.loganalytics.io/v1/workspaces/${ws}/query`, {
    method: 'POST', headers: { Authorization: `Bearer ${tok}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ query: process.argv[2] }),
  });
  const j = await r.json();
  if (!r.ok) { console.error(r.status, j.error?.message, j.error?.innererror?.message ?? ''); process.exit(1); }
  const t = j.tables[0];
  for (const fila of t.rows) console.log(fila.map((v) => (v === null ? '' : String(v))).join(' | '));
})();
