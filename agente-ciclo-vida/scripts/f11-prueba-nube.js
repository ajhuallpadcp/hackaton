// F11 · Prueba de punta a punta del agente 100 % en Azure (sin el PC).
// Crea en Hackathon-Back-PV la rama demo/f11-nube-<fecha> desde desarrollo con un archivo de notas (sin código ni datos reales)
// y abre 3 PR [DEMO] desde esa rama: -> desarrollo (revisión), -> certificacion (revisión + E2E) y -> produccion (matriz).
// NO completa ningún PR. Usa la sesión de Azure CLI (az login) solo para crear la rama, el commit y los PR.
// Uso: node scripts\f11-prueba-nube.js
'use strict';
const { execSync } = require('child_process');
const ORG = 'dcpperu', PROYECTO = 'DCP - Punto de Venta Comercial ERPSCOP';
const REPO = 'ee721347-651b-4afc-85b5-a5565b8f12c2';
const API = `https://dev.azure.com/${ORG}/${encodeURIComponent(PROYECTO)}/_apis/git/repositories/${REPO}`;
const token = execSync('az account get-access-token --resource 499b84ac-1321-427f-aa17-267ca6975798 --query accessToken -o tsv', { windowsHide: true }).toString().trim();
const llamar = async (metodo, ruta, cuerpo) => {
  const r = await fetch(`${API}/${ruta}`, { method: metodo, headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: cuerpo ? JSON.stringify(cuerpo) : undefined });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`${metodo} ${ruta} -> ${r.status} ${j.message ?? ''}`);
  return j;
};

(async () => {
  const sello = new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '');
  const rama = `demo/f11-nube-${sello}`;
  const base = (await llamar('GET', 'refs?filter=heads/desarrollo&api-version=7.1')).value[0].objectId;
  const push = await llamar('POST', 'pushes?api-version=7.1', {
    refUpdates: [{ name: `refs/heads/${rama}`, oldObjectId: '0000000000000000000000000000000000000000' }],
    commits: [{
      comment: '[DEMO] F11: nota de la prueba del agente 100 % en Azure',
      parents: [base], // sin esto el commit queda huérfano (sin el resto del repo)
      changes: [{ changeType: 'add', item: { path: `/docs/demo/f11-nube-${sello}.md` }, newContent: { contentType: 'rawtext', content:
        `# [DEMO] Prueba F11 · agente 100 % en Azure\n\nArchivo de prueba sin código ni datos reales. Sirve para disparar la revisión,\n` +
        `las pruebas E2E y la matriz con los Container Apps Jobs, sin el PC del equipo.\n\n- Requisito de referencia: RF-VTA-12 (Favoritos en Nueva Venta).\n- Fecha: ${new Date().toISOString()}\n` } }],
    }],
  });
  const commit = push.commits[0].commitId;
  console.log(`Rama ${rama} @ ${commit.slice(0, 7)} (desde desarrollo ${base.slice(0, 7)})`);
  for (const [destino, que] of [['desarrollo', 'revisión'], ['certificacion', 'revisión + E2E'], ['produccion', 'matriz']]) {
    const pr = await llamar('POST', 'pullrequests?api-version=7.1', {
      sourceRefName: `refs/heads/${rama}`, targetRefName: `refs/heads/${destino}`,
      title: `[DEMO] F11: agente 100 % en Azure → ${destino} (${que})`,
      description: `Prueba de punta a punta del agente en Azure (Container Apps Jobs + Azure OpenAI), sin el PC.\n\n**No completar este PR.** Solo agrega una nota en docs/demo.`,
      workItemRefs: [{ id: '13963' }], labels: [{ name: 'hackathon-ia' }],
    });
    console.log(`PR ${pr.pullRequestId} -> ${destino} (${que}) creado ${pr.creationDate}`);
  }
})().catch((e) => { console.error(e.message); process.exit(1); });
