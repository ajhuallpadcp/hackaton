// F9 · Quality gate en los repos Hackathon-* (nunca en otros repos):
//   a) política "Comment requirements" (resolver comentarios) obligatoria en desarrollo, certificacion y produccion
//   b) política "Status" que exige trazabilidad/revision = succeeded (lo publica el agente), obligatoria en las mismas ramas
//   c) permiso "Omitir directivas al completar PR" para Alexander SOLO en esos dos repos (override justificado)
//   node scripts\f9-politicas.js              -> solo muestra el plan y lo que ya existe
//   node scripts\f9-politicas.js --ejecutar   -> crea lo que falte (requiere el OK de Alexander)
'use strict';
const { execSync } = require('child_process');
const ORG = 'dcpperu', PROY = 'DCP - Punto de Venta Comercial ERPSCOP';
const API = `https://dev.azure.com/${ORG}/${encodeURIComponent(PROY)}/_apis`;
const EJECUTAR = process.argv.includes('--ejecutar');
const REPOS = { 'Hackathon-Back-PV': 'ee721347-651b-4afc-85b5-a5565b8f12c2', 'Hackathon-Front-PV': '895768c0-5d47-4eea-b2a5-b2f9c6f6bbcf' };
const RAMAS = ['desarrollo', 'certificacion', 'produccion'];
const TIPO_COMENTARIOS = 'c6a1889d-b943-4856-b76f-9e46bb6b0df2';
const TIPO_ESTADO = 'cbdc66da-9728-4af8-aada-9a5a32e4a226';
const NS_GIT = '2e9eb7ed-3c0a-47d4-87c1-0ffdd275fd87', BIT_BYPASS_PR = 32768; // PullRequestBypassPolicy

async function main() {
  const token = execSync('az account get-access-token --resource 499b84ac-1321-427f-aa17-267ca6975798 --query accessToken -o tsv', { windowsHide: true }).toString().trim();
  const llamar = async (metodo, url, cuerpo) => {
    const r = await fetch(url.startsWith('http') ? url : `${API}/${url}`, { method: metodo, headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: cuerpo ? JSON.stringify(cuerpo) : undefined });
    if (!r.ok) throw new Error(`${metodo} ${url.split('?')[0]} -> ${r.status} ${(await r.text()).slice(0, 300)}`);
    return r.json();
  };
  const proyecto = await llamar('GET', `https://dev.azure.com/${ORG}/_apis/projects/${encodeURIComponent(PROY)}?api-version=7.1`);
  // Seguridad: los ids corresponden a repos Hackathon-*
  for (const [nombre, id] of Object.entries(REPOS)) {
    const r = await llamar('GET', `git/repositories/${id}?api-version=7.1`);
    if (r.name !== nombre || !r.name.startsWith('Hackathon-')) throw new Error(`El repo ${id} no es ${nombre}: me detengo.`);
  }
  const tipos = (await llamar('GET', 'policy/types?api-version=7.1')).value;
  for (const t of [TIPO_COMENTARIOS, TIPO_ESTADO]) if (!tipos.some((x) => x.id === t)) throw new Error(`Tipo de política ${t} no existe`);
  const existentes = (await llamar('GET', 'policy/configurations?api-version=7.1')).value;
  const ya = (tipo, repo, rama) => existentes.find((c) => c.type.id === tipo && c.settings?.scope?.some((s) => s.repositoryId === repo && s.refName === `refs/heads/${rama}`));

  const plan = [];
  for (const [nombre, repo] of Object.entries(REPOS)) for (const rama of RAMAS) {
    const scope = [{ repositoryId: repo, refName: `refs/heads/${rama}`, matchKind: 'Exact' }];
    plan.push({ desc: `${nombre} · ${rama} · Resolver comentarios (obligatoria)`, existe: ya(TIPO_COMENTARIOS, repo, rama),
      cuerpo: { isEnabled: true, isBlocking: true, type: { id: TIPO_COMENTARIOS }, settings: { scope } } });
    plan.push({ desc: `${nombre} · ${rama} · Estado trazabilidad/revision (obligatoria)`, existe: ya(TIPO_ESTADO, repo, rama),
      cuerpo: { isEnabled: true, isBlocking: true, type: { id: TIPO_ESTADO }, settings: {
        statusGenre: 'trazabilidad', statusName: 'revision', defaultDisplayName: 'Trazabilidad: ninguna regla del ERS en ROJO',
        invalidateOnSourceUpdate: true, policyApplicability: null, scope } } });
  }
  console.log('Políticas de rama (solo repos Hackathon-*):');
  for (const p of plan) console.log(`  ${p.existe ? 'ya existe' : 'crear    '} · ${p.desc}`);

  // Descriptor de Alexander (para el permiso de override)
  const ident = await llamar('GET', `https://vssps.dev.azure.com/${ORG}/_apis/identities?searchFilter=MailAddress&filterValue=ajhuallpa%40dcp.pe&api-version=7.1`);
  const desc = ident.value?.[0]?.descriptor;
  if (!desc) throw new Error('No encontré la identidad de Alexander');
  const permisos = [];
  for (const [nombre, repo] of Object.entries(REPOS)) {
    const tokenSeg = `repoV2/${proyecto.id}/${repo}`;
    const tiene = (await llamar('GET', `https://dev.azure.com/${ORG}/_apis/permissions/${NS_GIT}/${BIT_BYPASS_PR}?tokens=${tokenSeg}&api-version=7.1`)).value[0];
    permisos.push({ nombre, tokenSeg, tiene });
    console.log(`Permiso "Omitir directivas al completar PR" para Alexander en ${nombre}: ${tiene ? 'ya lo tiene' : 'otorgar'}`);
  }
  if (!EJECUTAR) { console.log('\n(Solo plan: agrega --ejecutar para aplicarlo.)'); return; }

  for (const p of plan.filter((x) => !x.existe)) {
    const c = await llamar('POST', 'policy/configurations?api-version=7.1', p.cuerpo);
    console.log(`  creada ${c.id} · ${p.desc}`);
  }
  for (const p of permisos.filter((x) => !x.tiene)) {
    await llamar('POST', `https://dev.azure.com/${ORG}/_apis/accesscontrolentries/${NS_GIT}?api-version=7.1`,
      { token: p.tokenSeg, merge: true, accessControlEntries: [{ descriptor: desc, allow: BIT_BYPASS_PR, deny: 0 }] });
    console.log(`  permiso otorgado en ${p.nombre}`);
  }
  console.log('Listo.');
}
main().catch((e) => { console.error('Error:', e.message); process.exit(1); });
