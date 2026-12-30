// F9 · Pestaña "Calidad" (vista para gerencia, enfoque QA). Solo work items [DEMO] con la etiqueta hackathon-ia y PR [DEMO]
// de los repos Hackathon-*. Nadie registra nada extra: sale del historial de estados, de los casos y resultados del Test Plan,
// de los bugs vinculados y de los hilos del agente. Sin métricas de productividad ni ranking de personas.
'use strict';
const fs = require('fs');
const path = require('path');

const CFG = JSON.parse(fs.readFileSync(path.join(__dirname, 'calidad.config.json'), 'utf8'));
const DIA = 86_400_000;
const MARCAS = ['<!-- trazabilidad:revision-pr -->', '<!-- trazabilidad:matriz -->', '<!-- trazabilidad:e2e -->'];
const HECHO = new Set(['Done', 'Closed', 'Removed']);
const dias = (a, b) => (new Date(b) - new Date(a)) / DIA;
const r1 = (x) => (x == null ? null : Math.round(x * 10) / 10);
const mediana = (xs) => { if (!xs.length) return null; const s = [...xs].sort((a, b) => a - b); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const prom = (xs) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : null);
const sinDemo = (t) => String(t).replace(/^\[DEMO\]\s*/, '');
const nombre = (n) => (n ? CFG.personas[n] ?? n.split(' ')[0] : null);

function transiciones(updates) {
  return updates.filter((u) => u.fields?.['System.State'])
    .map((u) => ({ de: u.fields['System.State'].oldValue ?? null, a: u.fields['System.State'].newValue, fecha: u.fields['System.ChangedDate']?.newValue ?? u.revisedDate }))
    .sort((x, y) => x.fecha.localeCompare(y.fecha));
}

async function calcular({ get, post, ahora = new Date(), estadoDir, reglasErs = {} }) {
  const hoy = ahora.toISOString();
  // ── Work items [DEMO]
  const q = await post('wit/wiql?api-version=7.1', { query:
    "SELECT [System.Id] FROM WorkItems WHERE [System.TeamProject] = @project AND [System.Title] CONTAINS '[DEMO]' AND [System.Tags] CONTAINS 'hackathon-ia' ORDER BY [System.Id]" });
  const ids = q.workItems.map((w) => w.id);
  const wis = [];
  for (let i = 0; i < ids.length; i += 100) wis.push(...(await get(`wit/workitems?ids=${ids.slice(i, i + 100).join(',')}&$expand=relations&api-version=7.1`)).value);
  const demo = wis.filter((w) => String(w.fields['System.Title']).startsWith('[DEMO]'));
  const porId = new Map(demo.map((w) => [w.id, w]));
  const hist = new Map();
  await Promise.all(demo.filter((w) => ['Product Backlog Item', 'Task', 'Bug'].includes(w.fields['System.WorkItemType']))
    .map(async (w) => hist.set(w.id, transiciones((await get(`wit/workitems/${w.id}/updates?api-version=7.1`)).value))));
  const tipo = (w) => w.fields['System.WorkItemType'];
  const rel = (w, r) => (w.relations ?? []).filter((x) => x.rel === r).map((x) => Number(String(x.url).split('/').pop())).filter((id) => porId.has(id));
  const prsDe = (w) => (w.relations ?? []).filter((x) => x.rel === 'ArtifactLink' && /PullRequestId/i.test(x.url)).map((x) => Number(decodeURIComponent(x.url).split('/').pop()));

  // ── Resultados de los casos en los Test Plans [DEMO]
  const resultado = new Map(); // id del caso -> { outcome, fecha }
  const planes = (await get('testplan/plans?api-version=7.1')).value.filter((p) => p.name.startsWith('[DEMO]'));
  for (const p of planes) for (const s of (await get(`testplan/Plans/${p.id}/suites?api-version=7.1`)).value) {
    for (const pt of (await get(`testplan/Plans/${p.id}/Suites/${s.id}/TestPoint?api-version=7.1`)).value) {
      const out = String(pt.results?.outcome ?? '').toLowerCase();
      if (out && !['unspecified', 'none', 'notapplicable'].includes(out))
        resultado.set(Number(pt.testCaseReference.id), { outcome: out, fecha: pt.results?.lastResultDetails?.dateCompleted ?? pt.lastUpdatedDate ?? null });
    }
  }

  // ── PR [DEMO] de los repos Hackathon-* (los PR sin [DEMO] no se muestran)
  const repos = (await get('git/repositories?api-version=7.1')).value.filter((r) => r.name.startsWith('Hackathon-'));
  const prs = [];
  for (const repo of repos) for (const p of (await get(`git/repositories/${repo.id}/pullrequests?searchCriteria.status=all&$top=200&api-version=7.1`)).value) {
    if (!String(p.title).startsWith('[DEMO]')) continue;
    const hilos = (await get(`git/repositories/${repo.id}/pullRequests/${p.pullRequestId}/threads?api-version=7.1`)).value
      .filter((h) => !h.isDeleted && MARCAS.some((m) => h.comments?.[0]?.content?.includes(m)));
    const activos = hilos.filter((h) => h.status === 'active' || h.status === 1).length;
    prs.push({ id: p.pullRequestId, repo: repo.name, titulo: sinDemo(p.title), autor: nombre(p.createdBy?.displayName), estado: p.status, destino: p.targetRefName.replace('refs/heads/', ''),
      creado: p.creationDate, cerrado: p.closedDate ?? null, hilosAgente: hilos.length, hilosActivos: activos });
  }

  // ── Bugs (encontrados por QA)
  const bugs = demo.filter((w) => tipo(w) === 'Bug').map((w) => {
    const t = hist.get(w.id) ?? [], f = w.fields;
    const reaperturas = t.filter((x) => x.de === 'Done' && !HECHO.has(x.a)).length;
    const cerrado = HECHO.has(f['System.State']) ? [...t].reverse().find((x) => x.a === 'Done')?.fecha ?? null : null;
    const req = rel(w, 'System.LinkTypes.Related').find((id) => tipo(porId.get(id)) === 'Product Backlog Item') ?? rel(w, 'System.LinkTypes.Hierarchy-Reverse')[0] ?? null;
    return { id: w.id, titulo: sinDemo(f['System.Title']), estado: f['System.State'], asignado: nombre(f['System.AssignedTo']?.displayName), req, abierto: f['System.CreatedDate'],
      cerrado, reaperturas, abiertoAhora: !HECHO.has(f['System.State']), dias: r1(dias(f['System.CreatedDate'], cerrado ?? hoy)), transiciones: t };
  });

  // ── Requerimientos: reglas con prueba, casos, bugs, tiempos de QA y veredicto
  const casosTodos = demo.filter((w) => tipo(w) === 'Test Case');
  const requerimientos = demo.filter((w) => tipo(w) === 'Product Backlog Item').map((w) => {
    const f = w.fields, t = hist.get(w.id) ?? [];
    const codigo = /\b(RF-[A-Z]{3}-\d+)\b/.exec(f['System.Title'])?.[1] ?? null;
    const desc = String(f['System.Description'] ?? '').replace(/<[^>]+>/g, '\n');
    const reglas = reglasErs[codigo] ?? [...desc.matchAll(/(RF-[A-Z]{3}-\d+\.\d+)\s+([^\n]+)/g)].map((m) => ({ regla: m[1], nombre: m[2].trim() }));
    const casoIds = new Set(rel(w, 'Microsoft.VSTS.Common.TestedBy-Forward').filter((id) => tipo(porId.get(id)) === 'Test Case'));
    for (const c of casosTodos) if (codigo && c.fields['System.Title'].includes(`(${codigo}.`)) casoIds.add(c.id);
    const casos = [...casoIds].map((id) => { const c = porId.get(id); const r = resultado.get(id);
      return { id, titulo: sinDemo(c.fields['System.Title']), regla: /\((RF-[A-Z]{3}-\d+\.\d+)/.exec(c.fields['System.Title'])?.[1] ?? null, resultado: r?.outcome ?? 'sin ejecutar', fecha: r?.fecha ?? null }; });
    const cobertura = reglas.map((r) => ({ ...r, casos: casos.filter((c) => c.regla === r.regla).map((c) => c.id) }));
    const sinPrueba = cobertura.filter((r) => !r.casos.length).map((r) => r.regla);
    const hijos = rel(w, 'System.LinkTypes.Hierarchy-Forward').map((id) => porId.get(id)).filter((x) => x && tipo(x) === 'Task');
    const qa = hijos.find((h) => /^\[DEMO\] QA\b/.test(h.fields['System.Title']));
    const tQa = qa ? hist.get(qa.id) ?? [] : [];
    const susPrs = prs.filter((p) => prsDe(w).includes(p.id));
    const merge = (rama, desde) => susPrs.filter((p) => p.estado === 'completed' && p.destino === rama && (!desde || p.cerrado >= desde)).map((p) => p.cerrado).sort()[0] ?? null;
    const llegada = tQa.find((x) => x.a === 'In Progress')?.fecha ?? merge('certificacion');
    const salida = qa ? (HECHO.has(qa.fields['System.State']) ? [...tQa].reverse().find((x) => x.a === 'Done')?.fecha ?? null : null) : (llegada ? merge('produccion', llegada) : null);
    const desarrollo = hijos.filter((h) => h !== qa).map((h) => (hist.get(h.id) ?? []).find((x) => x.a === 'In Progress')?.fecha).filter(Boolean).sort()[0] ?? t.find((x) => x.a === 'Committed')?.fecha ?? null;
    const susBugs = bugs.filter((b) => b.req === w.id);
    const n = (o) => casos.filter((c) => c.resultado === o).length;
    const cuenta = { pasados: n('passed'), fallidos: n('failed') + n('blocked'), sinEjecutar: n('sin ejecutar') };
    const abiertos = susBugs.filter((b) => b.abiertoAhora);
    // Veredicto: una persona decide; esto solo resume la evidencia.
    let veredicto, motivos = [];
    if (!llegada) { veredicto = 'PENDIENTE'; motivos.push(`aún no llega a QA${casos.length ? ` (${casos.length} casos diseñados)` : ''}`); }
    else {
      if (!casos.length) motivos.push('sin casos de prueba');
      if (sinPrueba.length && casos.length) motivos.push(`${sinPrueba.length} regla(s) sin caso: ${sinPrueba.join(', ')}`);
      if (cuenta.fallidos) motivos.push(`${cuenta.fallidos} caso(s) fallido(s)`);
      if (abiertos.length) motivos.push(`${abiertos.length} bug(s) abierto(s)${abiertos.some((b) => b.reaperturas) ? ', con reaperturas' : ''}`);
      if (motivos.length) veredicto = 'NO APTO';
      else if (cuenta.sinEjecutar) { veredicto = 'PENDIENTE'; motivos.push(`${cuenta.sinEjecutar} caso(s) sin ejecutar`); }
      else { veredicto = 'APTO'; motivos.push('todas las reglas con caso, todos los casos pasados y sin bugs abiertos'); }
    }
    const hitos = [
      ...(llegada ? [{ fecha: llegada, tipo: 'qa', texto: 'Llega a QA (certificación)' }] : []),
      ...(salida ? [{ fecha: salida, tipo: 'certificado', texto: qa ? 'QA certifica' : 'Pase a producción aprobado' }] : []),
      ...susBugs.flatMap((b) => [{ fecha: b.abierto, tipo: 'bug', texto: `Bug ${b.id} abierto: ${b.titulo}` },
        ...b.transiciones.filter((x) => x.de === 'Done' && !HECHO.has(x.a)).map((x) => ({ fecha: x.fecha, tipo: 'bug', texto: `Bug ${b.id} reabierto` })),
        ...b.transiciones.filter((x) => x.a === 'Done').map((x) => ({ fecha: x.fecha, tipo: 'bug-cerrado', texto: `Bug ${b.id} cerrado` }))]),
      ...casos.filter((c) => c.fecha && c.resultado === 'failed').map((c) => ({ fecha: c.fecha, tipo: 'fallo', texto: `Falla ${c.titulo}` })),
    ].sort((a, b) => a.fecha.localeCompare(b.fecha));
    return {
      id: w.id, codigo, titulo: sinDemo(f['System.Title']), estado: f['System.State'], datosDemo: /datos-demo/.test(f['System.Tags'] ?? ''),
      reglas: cobertura, reglasConPrueba: cobertura.length - sinPrueba.length, sinPrueba, casos, ...cuenta,
      bugs: { total: susBugs.length, abiertos: abiertos.length, reabiertos: susBugs.filter((b) => b.reaperturas).length, ids: susBugs.map((b) => b.id) },
      fechas: { ers: f['System.CreatedDate'], desarrollo, qa: llegada, certificado: salida },
      diasQa: llegada ? r1(dias(llegada, salida ?? hoy)) : null, enQa: !!llegada && !salida,
      veredicto, motivos, prs: susPrs.map((p) => p.id), hitos,
    };
  });

  // ── Por autor (calidad de lo que entrega, no productividad): bugs que QA encontró, reaperturas, corrección y alertas del agente
  const autores = [...new Set([...bugs.map((b) => b.asignado), ...prs.map((p) => p.autor)].filter(Boolean))].sort();
  const porAutor = autores.map((a) => {
    const susBugs = bugs.filter((b) => b.asignado === a), susPrs = prs.filter((p) => p.autor === a && p.destino === 'desarrollo');
    const tot = susPrs.reduce((s, p) => s + p.hilosAgente, 0), act = susPrs.reduce((s, p) => s + p.hilosActivos, 0);
    return { nombre: a, rol: CFG.roles[a] ?? '', bugsQa: susBugs.length, bugsAbiertos: susBugs.filter((b) => b.abiertoAhora).length, reabiertos: susBugs.filter((b) => b.reaperturas).length,
      correccionDias: r1(mediana(susBugs.filter((b) => b.cerrado).map((b) => b.dias))), prs: susPrs.length, alertas: { total: tot, resueltas: tot - act } };
  });

  // ── Alertas de calidad
  const U = CFG.umbrales, alertas = [];
  for (const r of requerimientos) {
    const lugar = r.codigo ?? `PBI ${r.id}`;
    if (r.fechas.qa && !r.casos.length) alertas.push({ nivel: 'critical', id: r.id, texto: `${lugar} está en QA sin casos de prueba` });
    if (r.fallidos) alertas.push({ nivel: 'critical', id: r.id, texto: `${lugar}: ${r.fallidos} caso(s) fallido(s)` });
    if (r.sinPrueba.length && r.casos.length && r.fechas.desarrollo) alertas.push({ nivel: 'warning', id: r.id, texto: `${lugar}: regla(s) sin caso de prueba: ${r.sinPrueba.join(', ')}` });
    if (r.enQa && r.diasQa > U.diasEnQa) alertas.push({ nivel: 'warning', id: r.id, texto: `${lugar} lleva ${Math.floor(r.diasQa)} días en QA sin certificar` });
    if (r.fechas.qa && r.sinEjecutar) alertas.push({ nivel: 'warning', id: r.id, texto: `${lugar}: ${r.sinEjecutar} caso(s) sin ejecutar` });
  }
  for (const b of bugs.filter((x) => x.abiertoAhora)) {
    const r = requerimientos.find((x) => x.id === b.req);
    if (b.reaperturas) alertas.push({ nivel: 'critical', id: b.id, texto: `Bug ${b.id} reabierto ${b.reaperturas === 1 ? "1 vez" : b.reaperturas + " veces"} y sigue abierto (${r?.codigo ?? 'sin requerimiento'})` });
    else if (b.dias > U.diasBugAbierto) alertas.push({ nivel: 'warning', id: b.id, texto: `Bug ${b.id} lleva ${Math.floor(b.dias)} días abierto (${r?.codigo ?? 'sin requerimiento'})` });
  }

  const enQaOCert = requerimientos.filter((r) => r.fechas.qa);
  const c = {
    generado: hoy, datosDemo: true, requerimientos, alertas, porAutor,
    bugs: bugs.map(({ transiciones: _, ...b }) => ({ ...b, req: requerimientos.find((r) => r.id === b.req)?.codigo ?? null })),
    totales: {
      aptos: requerimientos.filter((r) => r.veredicto === 'APTO').length, evaluados: enQaOCert.length, requerimientos: requerimientos.length,
      reglas: requerimientos.reduce((s, r) => s + r.reglas.length, 0), reglasConPrueba: requerimientos.reduce((s, r) => s + r.reglasConPrueba, 0),
      pasados: requerimientos.reduce((s, r) => s + r.pasados, 0), fallidos: requerimientos.reduce((s, r) => s + r.fallidos, 0), sinEjecutar: requerimientos.reduce((s, r) => s + r.sinEjecutar, 0),
      bugsAbiertos: bugs.filter((b) => b.abiertoAhora).length, bugsReabiertos: bugs.filter((b) => b.reaperturas).length,
      diasQaCertificados: r1(prom(requerimientos.filter((r) => r.fechas.certificado && r.diasQa != null).map((r) => r.diasQa))),
      correccionDias: r1(mediana(bugs.filter((b) => b.cerrado).map((b) => b.dias))),
    },
  };
  if (estadoDir) {
    fs.mkdirSync(path.join(estadoDir, 'calidad'), { recursive: true });
    fs.writeFileSync(path.join(estadoDir, 'calidad', 'metricas.json'), JSON.stringify(c, null, 2), 'utf8');
  }
  return c;
}

function ultimoResumen(estadoDir) {
  const dir = path.join(estadoDir, 'calidad');
  if (!fs.existsSync(dir)) return null;
  const f = fs.readdirSync(dir).filter((n) => /^resumen-\d{4}-S\d{2}\.json$/.test(n)).sort().pop();
  return f ? JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')) : null;
}

module.exports = { calcular, ultimoResumen };
