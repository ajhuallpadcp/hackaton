// F9 · Datos de DEMOSTRACIÓN para la pestaña "Calidad": work items [DEMO] ficticios (etiqueta hackathon-ia) que cuentan
// historias de calidad (bug reabierto, casos fallidos, requerimiento sin pruebas, tiempo en QA), con historial fechado en
// diciembre de 2026 (bypassRules=true) y resultados de casos en el Test Plan [DEMO] 13975 (una suite por requerimiento).
//   node scripts\f9-datos-demo.js              -> solo muestra el plan (no escribe nada)
//   node scripts\f9-datos-demo.js --ejecutar   -> crea todo (requiere el OK de Alexander)
// Idempotente: no repite work items [DEMO] con el mismo título ni suites con el mismo nombre.
'use strict';
const { execSync } = require('child_process');
const ORG = 'dcpperu', PROY = 'DCP - Punto de Venta Comercial ERPSCOP';
const API = `https://dev.azure.com/${ORG}/${encodeURIComponent(PROY)}/_apis`;
const EJECUTAR = process.argv.includes('--ejecutar');
const PLAN = 13975, SUITE_RAIZ = 13976;
const ALEXANDER = 'ajhuallpa@dcp.pe', FRANK = 'fpaz@dcp.pe'; // Andrea no está en la organización: etiqueta responsable:Andrea
const d = (s) => `2026-${s}:00Z`;
const AVISO = '<p><b>Datos de demostración (ficticios)</b> para la vista de Calidad de la Hackathon IA.</p>';

const REQS = [
  { k: 'P1', titulo: 'RF-VTA-14 · Reimpresión de comprobante desde el historial', hist: [['New', '11-25T15:00'], ['Approved', '11-28T16:00'], ['Committed', '12-01T14:00'], ['Done', '12-23T22:00']],
    reglas: ['RF-VTA-14.1 La reimpresión conserva el número del comprobante.', 'RF-VTA-14.2 Solo se reimprimen comprobantes del turno de caja abierto.', 'RF-VTA-14.3 Queda registrado quién reimprimió y cuándo.'],
    historia: 'Apto tras un bug reabierto: 13 días en QA.' },
  { k: 'P2', titulo: 'RF-VTA-13 · Descuento por volumen en Nueva Venta', hist: [['New', '12-02T15:00'], ['Approved', '12-05T16:00'], ['Committed', '12-09T14:00']],
    reglas: ['RF-VTA-13.1 Desde 10 unidades del mismo producto se aplica 5 % de descuento.', 'RF-VTA-13.2 El descuento se ve en la línea y en el total del comprobante.', 'RF-VTA-13.3 El descuento no se acumula con otras promociones.'],
    historia: 'No apto: 2 casos fallidos, 2 bugs abiertos (uno reabierto) y la regla 13.3 sin caso.' },
  { k: 'P3', titulo: 'RF-CAJ-04 · Cierre de caja con arqueo ciego', hist: [['New', '12-04T15:00'], ['Approved', '12-09T16:00'], ['Committed', '12-14T14:00']],
    reglas: ['RF-CAJ-04.1 El cajero declara el efectivo sin ver el total esperado.', 'RF-CAJ-04.2 Si la diferencia supera S/ 10 se pide la clave del supervisor.'],
    historia: 'No apto: llegó a QA sin casos de prueba.' },
  { k: 'P4', titulo: 'RF-INV-07 · Alerta de stock mínimo en el buscador', hist: [['New', '12-14T15:00'], ['Approved', '12-18T16:00'], ['Committed', '12-22T14:00']],
    reglas: ['RF-INV-07.1 El buscador avisa cuando el stock está bajo el mínimo.', 'RF-INV-07.2 El aviso no bloquea la venta.'],
    historia: 'Pendiente: sigue en desarrollo; casos diseñados y sin ejecutar.' },
];
// Tareas (desarrollo = Frank, QA = Alexander: el QA en curso marca la llegada a certificación) y bugs encontrados por QA
const TRABAJO = [
  { tipo: 'Task', req: 'P1', titulo: 'Desarrollo RF-VTA-14 (backend y frontend)', resp: FRANK, hist: [['To Do', '12-01T15:00'], ['In Progress', '12-02T14:00'], ['Done', '12-09T22:00']] },
  { tipo: 'Task', req: 'P1', titulo: 'QA RF-VTA-14: certificación', resp: ALEXANDER, hist: [['To Do', '12-09T22:30'], ['In Progress', '12-10T14:00'], ['Done', '12-23T21:00']] },
  { tipo: 'Bug', req: 'P1', titulo: 'La reimpresión genera un correlativo nuevo', resp: FRANK, hist: [['New', '12-11T16:00'], ['Committed', '12-12T14:00'], ['Done', '12-15T22:00'], ['Committed', '12-17T15:00'], ['Done', '12-22T20:00']],
    repro: 'Datos ficticios. 1) Emitir una boleta. 2) Reimprimirla. Esperado: mismo número. Obtenido: correlativo nuevo. Reabierto el 17/12: falla al reimprimir dos veces seguidas.' },
  { tipo: 'Task', req: 'P2', titulo: 'Desarrollo RF-VTA-13 (regla de descuento)', resp: FRANK, hist: [['To Do', '12-09T15:00'], ['In Progress', '12-10T14:00'], ['Done', '12-18T22:00']] },
  { tipo: 'Task', req: 'P2', titulo: 'QA RF-VTA-13: certificación', resp: ALEXANDER, hist: [['To Do', '12-18T22:30'], ['In Progress', '12-19T14:00']] },
  { tipo: 'Bug', req: 'P2', titulo: 'El descuento no aparece en el total del comprobante', resp: FRANK, hist: [['New', '12-20T16:00'], ['Committed', '12-20T19:00'], ['Done', '12-22T21:00'], ['Committed', '12-26T15:00']],
    repro: 'Datos ficticios. 1) Agregar 12 unidades de un producto. 2) Ver el total. Esperado: total con 5 % de descuento. Obtenido: descuento solo en la línea. Reabierto el 26/12: persiste en boletas.' },
  { tipo: 'Bug', req: 'P2', titulo: 'Con exactamente 10 unidades no se aplica el descuento', resp: FRANK, hist: [['New', '12-21T15:00'], ['Committed', '12-22T14:00']],
    repro: 'Datos ficticios (valor límite). 1) Agregar 10 unidades. Esperado: 5 % de descuento. Obtenido: sin descuento (la condición usa > 10 en vez de >= 10).' },
  { tipo: 'Task', req: 'P3', titulo: 'Desarrollo RF-CAJ-04 (arqueo ciego)', resp: FRANK, hist: [['To Do', '12-14T15:00'], ['In Progress', '12-15T14:00'], ['Done', '12-23T22:00']] },
  { tipo: 'Task', req: 'P3', titulo: 'QA RF-CAJ-04: certificación', resp: ALEXANDER, hist: [['To Do', '12-23T22:30'], ['In Progress', '12-24T14:00']] },
  { tipo: 'Task', req: 'P4', titulo: 'Desarrollo RF-INV-07 (aviso en el buscador)', resp: FRANK, hist: [['To Do', '12-22T15:00'], ['In Progress', '12-23T14:00']] },
];
// Casos de prueba (título con la regla entre paréntesis) y su resultado en el Test Plan
const CASOS = [
  { req: 'P1', titulo: 'CP-141 · Reimprimir conserva el número (RF-VTA-14.1)', fecha: '12-10T15:00', resultado: 'passed' },
  { req: 'P1', titulo: 'CP-142 · Reimprimir dos veces seguidas conserva el número (RF-VTA-14.1)', fecha: '12-17T16:00', resultado: 'passed' },
  { req: 'P1', titulo: 'CP-143 · No se reimprime un comprobante de un turno cerrado (RF-VTA-14.2)', fecha: '12-10T15:30', resultado: 'passed' },
  { req: 'P1', titulo: 'CP-144 · Se registra quién reimprimió (RF-VTA-14.3)', fecha: '12-10T16:00', resultado: 'passed' },
  { req: 'P2', titulo: 'CP-131 · Con 10 unidades se aplica el descuento (RF-VTA-13.1)', fecha: '12-19T15:00', resultado: 'failed' },
  { req: 'P2', titulo: 'CP-132 · Con 9 unidades no hay descuento (RF-VTA-13.1)', fecha: '12-19T15:30', resultado: 'passed' },
  { req: 'P2', titulo: 'CP-133 · El descuento se ve en la línea (RF-VTA-13.2)', fecha: '12-19T16:00', resultado: 'passed' },
  { req: 'P2', titulo: 'CP-134 · El descuento se ve en el total del comprobante (RF-VTA-13.2)', fecha: '12-19T16:30', resultado: 'failed' },
  { req: 'P4', titulo: 'CP-071 · Aviso de stock bajo el mínimo (RF-INV-07.1)', fecha: '12-23T15:00', resultado: null },
  { req: 'P4', titulo: 'CP-072 · El aviso no bloquea la venta (RF-INV-07.2)', fecha: '12-23T15:30', resultado: null },
];

function plan() {
  console.log('Requerimientos (PBI, responsable:Andrea):');
  for (const r of REQS) console.log(`  [DEMO] ${r.titulo} · ${r.hist.map(([s, f]) => `${s} ${f.slice(0, 5)}`).join(' → ')}\n      reglas: ${r.reglas.map((x) => x.split(' ')[0]).join(', ')} · ${r.historia}`);
  console.log('Tareas y bugs:');
  for (const t of TRABAJO) console.log(`  ${t.tipo.padEnd(4)} [DEMO] ${t.titulo} · ${t.resp.split('@')[0]} · ${t.hist.map(([s, f]) => `${s} ${f.slice(0, 5)}`).join(' → ')}`);
  console.log('Casos de prueba (Tested By + suite en el Test Plan 13975):');
  for (const c of CASOS) console.log(`  [DEMO] ${c.titulo} · ${c.resultado ?? 'sin ejecutar'}`);
  console.log(`Total: ${REQS.length + TRABAJO.length + CASOS.length} work items + ${new Set(CASOS.map((c) => c.req)).size} suites. Área e iteración raíz; sin sprints reales.`);
}

async function main() {
  plan();
  if (!EJECUTAR) { console.log('\n(Solo plan: agrega --ejecutar para crearlos.)'); return; }
  const token = execSync('az account get-access-token --resource 499b84ac-1321-427f-aa17-267ca6975798 --query accessToken -o tsv', { windowsHide: true }).toString().trim();
  const llamar = async (metodo, ruta, cuerpo, tipo = 'application/json') => {
    const r = await fetch(`${API}/${ruta}`, { method: metodo, headers: { Authorization: `Bearer ${token}`, 'Content-Type': tipo }, body: cuerpo ? JSON.stringify(cuerpo) : undefined });
    if (!r.ok) throw new Error(`${metodo} ${ruta.split('?')[0]} -> ${r.status} ${(await r.text()).slice(0, 300)}`);
    return r.status === 204 ? null : r.json();
  };
  const parche = (m, ruta, ops) => llamar(m, ruta, ops, 'application/json-patch+json');
  const q = await llamar('POST', 'wit/wiql?api-version=7.1', { query: "SELECT [System.Id] FROM WorkItems WHERE [System.TeamProject] = @project AND [System.Title] CONTAINS '[DEMO]' AND [System.Tags] CONTAINS 'hackathon-ia'" });
  const existentes = new Map();
  for (let i = 0; i < q.workItems.length; i += 200) {
    const ids = q.workItems.slice(i, i + 200).map((w) => w.id).join(',');
    for (const w of (await llamar('GET', `wit/workitems?ids=${ids}&fields=System.Title&api-version=7.1`)).value) existentes.set(w.fields['System.Title'], w.id);
  }
  const urlWi = (id) => `https://dev.azure.com/${ORG}/_apis/wit/workItems/${id}`;
  async function crear(tipo, titulo, campos, hist, relaciones = []) {
    const t = `[DEMO] ${titulo}`;
    if (existentes.has(t)) { console.log(`  ya existe ${existentes.get(t)} · ${t}`); return existentes.get(t); }
    const [s0, f0] = hist[0];
    const w = await parche('POST', `wit/workitems/$${encodeURIComponent(tipo)}?bypassRules=true&api-version=7.1`, [
      { op: 'add', path: '/fields/System.Title', value: t }, { op: 'add', path: '/fields/System.State', value: s0 },
      { op: 'add', path: '/fields/System.CreatedDate', value: d(f0) }, { op: 'add', path: '/fields/System.ChangedDate', value: d(f0) },
      ...campos, ...relaciones.map(([rel, id]) => ({ op: 'add', path: '/relations/-', value: { rel, url: urlWi(id) } }))]);
    for (const [s, f] of hist.slice(1))
      await parche('PATCH', `wit/workitems/${w.id}?bypassRules=true&api-version=7.1`, [
        { op: 'add', path: '/fields/System.State', value: s }, { op: 'add', path: '/fields/System.ChangedDate', value: d(f) }]);
    console.log(`  creado ${w.id} · ${t}`);
    return w.id;
  }
  const tag = (extra = []) => ({ op: 'add', path: '/fields/System.Tags', value: ['hackathon-ia', 'datos-demo', ...extra].join('; ') });
  const asignar = (u) => ({ op: 'add', path: '/fields/System.AssignedTo', value: u });
  const ids = {};
  for (const r of REQS) ids[r.k] = await crear('Product Backlog Item', r.titulo, [tag(['responsable:Andrea']),
    { op: 'add', path: '/fields/System.Description', value: `${AVISO}<p>Reglas del ERS:</p><ul>${r.reglas.map((x) => `<li>${x}</li>`).join('')}</ul>` }], r.hist);
  for (const t of TRABAJO) await crear(t.tipo, t.titulo, [tag(), asignar(t.resp),
    ...(t.repro ? [{ op: 'add', path: '/fields/Microsoft.VSTS.TCM.ReproSteps', value: t.repro }] : [])], t.hist,
    [[t.tipo === 'Bug' ? 'System.LinkTypes.Related' : 'System.LinkTypes.Hierarchy-Reverse', ids[t.req]]]);
  const casoId = {};
  for (const c of CASOS) casoId[c.titulo] = await crear('Test Case', c.titulo, [tag(), asignar(ALEXANDER)], [['Design', c.fecha]], [['Microsoft.VSTS.Common.TestedBy-Reverse', ids[c.req]]]);

  // Suites en el Test Plan [DEMO] 13975 y resultados de los casos
  const suites = (await llamar('GET', `testplan/Plans/${PLAN}/suites?api-version=7.1`)).value;
  for (const r of REQS) {
    const casos = CASOS.filter((c) => c.req === r.k);
    if (!casos.length) continue;
    const nombre = `[DEMO] ${r.titulo.split(' · ')[0]} · datos de demostración`;
    let s = suites.find((x) => x.name === nombre);
    if (!s) { s = await llamar('POST', `testplan/Plans/${PLAN}/suites?api-version=7.1`, { suiteType: 'staticTestSuite', name: nombre, parentSuite: { id: SUITE_RAIZ } }); console.log(`  suite ${s.id} · ${nombre}`); }
    const enSuite = new Set((await llamar('GET', `testplan/Plans/${PLAN}/Suites/${s.id}/TestCase?api-version=7.1`)).value.map((x) => x.workItem.id));
    const faltan = casos.filter((c) => !enSuite.has(casoId[c.titulo]));
    if (faltan.length) await llamar('POST', `testplan/Plans/${PLAN}/Suites/${s.id}/TestCase?api-version=7.1`, faltan.map((c) => ({ workItem: { id: casoId[c.titulo] } })));
    const puntos = (await llamar('GET', `testplan/Plans/${PLAN}/Suites/${s.id}/TestPoint?api-version=7.1`)).value;
    const cambios = puntos.map((p) => ({ p, c: casos.find((c) => casoId[c.titulo] === Number(p.testCaseReference.id)) }))
      .filter(({ p, c }) => c?.resultado && String(p.results?.outcome ?? '').toLowerCase() !== c.resultado)
      .map(({ p, c }) => ({ id: p.id, results: { outcome: c.resultado } }));
    if (cambios.length) await llamar('PATCH', `testplan/Plans/${PLAN}/Suites/${s.id}/TestPoint?api-version=7.1`, cambios);
    console.log(`  resultados en la suite ${s.id}: ${cambios.length} actualizados`);
  }
  console.log('Listo.');
}
main().catch((e) => { console.error('Error:', e.message); process.exit(1); });
