// F6 · Dashboard de trazabilidad: lee estado\ (revisiones, actividad, matrices), recursos\ (ERS, casos) y Azure DevOps
// (Test Plan, runs, PR y aprobaciones) y escribe dashboard\index.html autocontenido (los datos van dentro del HTML).
// Uso: node dashboard\generar.js        (sin PAT: usa la sesión de Azure CLI; solo lectura)
'use strict';
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const calidad = require('./calidad');

const RAIZ = path.resolve(__dirname, '..');
const ESTADO = process.env.ESTADO_DIR || path.join(RAIZ, 'estado');
// F11: en el job de Calidad (contenedor) la salida va a una carpeta escribible y luego a Blob.
const SALIDA = process.env.DASHBOARD_SALIDA || __dirname;
const RECURSOS = process.env.RECURSOS_DIR || 'D:\\Hackaton\\recursos';
const ORG = 'dcpperu', PROYECTO = 'DCP - Punto de Venta Comercial ERPSCOP';
const PLAN = Number(process.env.TEST_PLAN_ID || 13975), SUITE = Number(process.env.TEST_SUITE_ID || 13977);
const REPO_ID = 'ee721347-651b-4afc-85b5-a5565b8f12c2';
const API = `https://dev.azure.com/${ORG}/${encodeURIComponent(PROYECTO)}/_apis`;
const WEB = `https://dev.azure.com/${ORG}/${encodeURIComponent(PROYECTO)}`;

const jsonl = (f) => fs.existsSync(f) ? fs.readFileSync(f, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : [];
const recurso = (prefijo) => { const f = fs.readdirSync(RECURSOS).find((n) => n.startsWith(prefijo) && n.endsWith('.md')); return f ? fs.readFileSync(path.join(RECURSOS, f), 'utf8') : ''; };

async function main() {
  // F11: en Azure (job de Calidad) el PAT llega como secreto de Key Vault; en el PC, la sesión de Azure CLI.
  const auth = process.env.ADO_PAT
    ? `Basic ${Buffer.from(`:${process.env.ADO_PAT}`).toString('base64')}`
    : `Bearer ${execSync('az account get-access-token --resource 499b84ac-1321-427f-aa17-267ca6975798 --query accessToken -o tsv', { windowsHide: true }).toString().trim()}`;
  const get = async (ruta) => { const r = await fetch(`${API}/${ruta}`, { headers: { Authorization: auth } }); if (!r.ok) throw new Error(`${ruta} -> ${r.status}`); return r.json(); };
  // Solo consultas: WIQL es POST pero no modifica nada.
  const post = async (ruta, cuerpo) => { const r = await fetch(`${API}/${ruta}`, { method: 'POST', headers: { Authorization: auth, 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) }); if (!r.ok) throw new Error(`${ruta} -> ${r.status}`); return r.json(); };

  // ── Documentos: reglas, criterios y casos
  const ers = recurso('02-ers-'), casosMd = recurso('04-casos-');
  const reglas = [...ers.matchAll(/\*\*(RF-VTA-12\.\d+) ([^*]+?)\.\*\*/g)].map((m) => ({ regla: m[1], nombre: m[2] }));
  const criterios = {}; for (const m of ers.matchAll(/^\| (CA-\d+)[^|]*\| (RF-VTA-12\.\d+) \|/gm)) (criterios[m[2]] ??= []).push(m[1]);
  const casosRegla = {}; for (const m of casosMd.matchAll(/^\| (RF-VTA-12\.\d+) \| ((?:CP-\d+,? ?)+) \|/gm)) casosRegla[m[1]] = m[2].split(/,\s*/).map((s) => s.trim());
  const version = /ERS[^\n]*?(v\d+\.\d+)/.exec(ers)?.[1] ?? '';

  // ── Estado local del agente
  const revisiones = jsonl(path.join(ESTADO, 'revisiones.jsonl'));
  const actividad = jsonl(path.join(ESTADO, 'actividad.jsonl'));
  const dirM = path.join(ESTADO, 'matrices');
  const ultMatriz = fs.existsSync(dirM) ? fs.readdirSync(dirM).map((f) => path.join(dirM, f)).sort((a, b) => fs.statSync(a).mtimeMs - fs.statSync(b).mtimeMs).pop() : null;
  const matriz = ultMatriz ? JSON.parse(fs.readFileSync(ultMatriz, 'utf8')) : null;
  const matrizPr = ultMatriz ? Number(/PR(\d+)/.exec(path.basename(ultMatriz))?.[1]) : null;

  // ── Azure DevOps: Test Plan (último resultado por caso) y runs
  const pts = (await get(`testplan/Plans/${PLAN}/Suites/${SUITE}/TestPoint?api-version=7.1`)).value;
  const runs = (await get(`test/runs?planId=${PLAN}&includeRunDetails=true&$top=50&api-version=7.1`)).value;
  const runPorId = new Map(runs.map((r) => [r.id, r]));
  const casosTp = {};
  for (const p of pts) {
    const cp = /CP-\d{3}/.exec(p.testCaseReference.name)?.[0];
    const run = runPorId.get(Number(p.results?.lastTestRunId));
    casosTp[cp] = { tc: Number(p.testCaseReference.id), resultado: p.results?.outcome ?? 'sin ejecutar', run: run?.id ?? null, fechaRun: run?.completedDate ?? null };
  }

  // ── PR: los que tocó el agente y los de la matriz
  const prIds = new Set([...revisiones.map((r) => Number(r.pr)), ...actividad.map((a) => Number(a.pr)), ...(actividad.filter((a) => a.tipo === 'matriz').flatMap((a) => a.prs ?? []))]);
  const prs = [];
  for (const id of [...prIds].filter(Boolean).sort((a, b) => a - b)) {
    try {
      const x = await get(`git/pullrequests/${id}?api-version=7.1`);
      if (!String(x.repository?.name).startsWith('Hackathon-')) continue;
      const revs = revisiones.filter((r) => Number(r.pr) === id && r.resultado !== 'error');
      const act = actividad.filter((a) => Number(a.pr) === id && a.resultado !== 'error');
      // 1.ª respuesta real del agente (sin pruebas en dry-run, que se lanzaron a mano después)
      const primera = [...revs, ...act].filter((r) => !r.dryRun).map((r) => r.fecha).sort()[0];
      prs.push({
        id, repo: x.repository.name, titulo: x.title, origen: x.sourceRefName.replace('refs/heads/', ''), destino: x.targetRefName.replace('refs/heads/', ''),
        estado: x.status, creado: x.creationDate, cerrado: x.closedDate ?? null, autor: x.createdBy?.displayName,
        aprobadores: (x.reviewers ?? []).filter((v) => v.vote >= 5).map((v) => v.displayName), completadoPor: x.status === 'completed' ? (x.closedBy?.displayName ?? null) : null,
        semaforo: revs.at(-1)?.semaforo ?? act.filter((a) => a.semaforo).at(-1)?.semaforo ?? null,
        revisiones: revs.length, costo: [...revs, ...act].reduce((s, r) => s + (r.costoUsd ?? 0), 0),
        respuestaSeg: primera ? Math.round((new Date(primera) - new Date(x.creationDate)) / 1000) : null,
        e2e: act.find((a) => a.tipo === 'e2e') ?? null, matriz: act.find((a) => a.tipo === 'matriz') ?? null,
      });
    } catch { /* sin acceso */ }
  }

  // ── Filas regla → criterio → caso → PR → resultado
  const filas = reglas.map((r) => {
    const m = matriz?.reglas?.find((x) => x.regla === r.regla);
    const casos = (casosRegla[r.regla] ?? []).map((c) => ({ caso: c, ...(casosTp[c] ?? {}) }));
    return { ...r, criterios: criterios[r.regla] ?? m?.criterios ?? [], casos, codigo: m?.codigo ?? [], resultado: m?.resultado ?? '', estado: m?.estado ?? 'ROJO', falta: m?.falta ?? 'Sin matriz generada' };
  });

  const todo = [...revisiones, ...actividad];
  // Solo los runs de RF-VTA-12 (los de la pestaña Calidad son datos de demostración de otros requerimientos)
  const runsResumen = runs.filter((r) => !/datos de demostración/i.test(r.name)).slice(-8).map((r) => ({ id: r.id, nombre: r.name, fecha: r.completedDate, total: r.totalTests, pasaron: r.passedTests, comentario: r.comment ?? '' }));

  // ── F9 · Pestaña Calidad (si falla, el resto del dashboard sigue)
  let vistaCalidad = null;
  try {
    vistaCalidad = await calidad.calcular({ get, post, estadoDir: ESTADO, reglasErs: { 'RF-VTA-12': reglas } });
    vistaCalidad.resumen = calidad.ultimoResumen(ESTADO);
  } catch (e) { console.error('Pestaña Calidad:', e.message); }
  const datos = {
    generado: new Date().toISOString(), requisito: matriz?.requisito ?? 'RF-VTA-12', version, web: WEB, matrizPr, semaforo: matriz?.semaforo_global ?? null,
    resumen: matriz?.resumen ?? '', notas: matriz?.notas_version ?? null, filas, prs,
    runs: runsResumen, calidad: vistaCalidad,
    actividad: todo.sort((a, b) => a.fecha.localeCompare(b.fecha)).map((r) => ({ fecha: r.fecha, tipo: r.tipo ?? 'revision', pr: r.pr, commit: r.commit, resultado: r.resultado,
      semaforo: r.semaforo ?? null, segundos: r.segundos ?? null, costo: r.costoUsd ?? 0, runId: r.runId ?? null, error: r.error ?? null })),
    totales: {
      costo: todo.reduce((s, r) => s + (r.costoUsd ?? 0), 0), eventos: todo.length, errores: todo.filter((r) => r.resultado === 'error').length,
      segRevision: (() => { const x = revisiones.filter((r) => r.segundos); return x.length ? x.reduce((s, r) => s + r.segundos, 0) / x.length : 0; })(),
    },
  };
  const plantilla = fs.readFileSync(path.join(__dirname, 'plantilla.html'), 'utf8');
  const html = plantilla.replace('/*__DATOS__*/null', JSON.stringify(datos).replace(/</g, '\\u003c'));
  fs.mkdirSync(SALIDA, { recursive: true });
  fs.writeFileSync(path.join(SALIDA, 'index.html'), html, 'utf8');
  fs.writeFileSync(path.join(SALIDA, 'datos.json'), JSON.stringify(datos, null, 2), 'utf8');
  console.log(`Dashboard: ${path.join(SALIDA, 'index.html')} · ${filas.length} reglas · ${prs.length} PR · ${datos.actividad.length} eventos · USD ${datos.totales.costo.toFixed(2)}${vistaCalidad ? ` · calidad: ${vistaCalidad.requerimientos.length} requerimientos, ${vistaCalidad.totales.aptos} aptos, ${vistaCalidad.alertas.length} alertas` : ''}`);
}
main().catch((e) => { console.error('Error generando el dashboard:', e.message); process.exit(1); });
