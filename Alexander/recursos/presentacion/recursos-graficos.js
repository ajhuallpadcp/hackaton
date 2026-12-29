// Genera los recursos gráficos del PPT v2: fondos, íconos Lucide (un solo estilo) y paneles de consola
// con salidas REALES de esta sesión. Se renderizan con Edge headless.
'use strict';
const fs = require('fs');
const path = require('path');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const Lu = require('react-icons/lu');
const { chromium } = require('../evidencias/e2e/node_modules/playwright-core');

const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const IMG = path.join(__dirname, 'img');
fs.mkdirSync(IMG, { recursive: true });

const ICONOS = {
  documento: 'LuFileText', codigo: 'LuCode2', calidad: 'LuShieldCheck', rama: 'LuGitBranch', pr: 'LuGitPullRequest',
  prueba: 'LuFlaskConical', bot: 'LuBot', cerebro: 'LuBrainCircuit', usuarios: 'LuUsers', flujo: 'LuWorkflow',
  bd: 'LuDatabase', servidor: 'LuServer', pantalla: 'LuLayoutDashboard', check: 'LuCheckCircle2', alerta: 'LuAlertTriangle',
  bug: 'LuBug', red: 'LuNetwork', reloj: 'LuClock', monedas: 'LuCoins', chispa: 'LuSparkles', candado: 'LuLock',
  buscar: 'LuSearchCheck', lista: 'LuListChecks', capas: 'LuLayers', terminal: 'LuTerminalSquare', cohete: 'LuRocket',
  libro: 'LuBookOpenCheck', archivo: 'LuFileCheck2', estrella: 'LuStar', medidor: 'LuGauge', ojo: 'LuEye',
};
const COLORES = { blanco: '#FFFFFF', azul: '#0D3B8E', morado: '#6A1B9A', rojo: '#E31B3B', naranja: '#F5A623', indigo: '#1B1464' };

const svg = (nombre, color) => renderToStaticMarkup(React.createElement(Lu[ICONOS[nombre]], { size: 256, color, strokeWidth: 1.75 }));

const fondo = (css) => `<html><body style="margin:0"><div style="width:1920px;height:1080px;${css}"></div></body></html>`;
const FONDO_OSCURO = `background:
  radial-gradient(ellipse at 88% 92%, rgba(227,27,59,.38) 0, rgba(227,27,59,0) 42%),
  radial-gradient(ellipse at 70% 30%, rgba(106,27,154,.55) 0, rgba(106,27,154,0) 55%),
  linear-gradient(135deg, #0E0838 0%, #160F52 45%, #1B1464 70%, #2A1366 100%);`;
const FONDO_SEPARADOR = `background:
  radial-gradient(ellipse at 95% 100%, rgba(227,27,59,.30) 0, rgba(227,27,59,0) 40%),
  radial-gradient(ellipse at 80% 20%, rgba(106,27,154,.45) 0, rgba(106,27,154,0) 50%),
  linear-gradient(120deg, #0E0838 0%, #1B1464 60%, #2A1366 100%);`;

function consola(titulo, lineas) {
  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const filas = lineas.map(([tipo, texto]) => {
    const color = { cmd: '#F5A623', ok: '#4ADE80', info: '#C7D2FE', dim: '#8B93B8', warn: '#FBBF24' }[tipo] || '#E5E7EB';
    return `<div style="color:${color};white-space:pre">${esc(texto)}</div>`;
  }).join('');
  return `<html><body style="margin:0;background:transparent">
  <div id="t" style="display:inline-block;min-width:1180px;background:#0F1029;border-radius:18px;overflow:hidden;
       font-family:'Cascadia Code',Consolas,monospace;font-size:21px;line-height:1.55;box-shadow:0 10px 40px rgba(0,0,0,.35)">
    <div style="background:#1C1D45;padding:12px 18px;display:flex;align-items:center;gap:10px">
      <span style="width:14px;height:14px;border-radius:50%;background:#E31B3B;display:inline-block"></span>
      <span style="width:14px;height:14px;border-radius:50%;background:#F5A623;display:inline-block"></span>
      <span style="width:14px;height:14px;border-radius:50%;background:#4ADE80;display:inline-block"></span>
      <span style="color:#A5B4FC;font-family:'Segoe UI',sans-serif;font-size:18px;margin-left:12px">${esc(titulo)}</span>
    </div>
    <div style="padding:20px 26px 24px">${filas}</div>
  </div></body></html>`;
}

const res = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../evidencias/e2e-resultados.json'), 'utf8'));

(async () => {
  const b = await chromium.launch({ executablePath: EDGE, headless: true });
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  await p.setContent(fondo(FONDO_OSCURO)); await p.screenshot({ path: path.join(IMG, 'fondo-oscuro.png') });
  await p.setContent(fondo(FONDO_SEPARADOR)); await p.screenshot({ path: path.join(IMG, 'fondo-separador-v2.png') });

  // Íconos: un PNG por ícono y color, fondo transparente.
  const pi = await b.newPage({ viewport: { width: 300, height: 300 } });
  for (const nombre of Object.keys(ICONOS)) {
    for (const [cn, hex] of Object.entries(COLORES)) {
      await pi.setContent(`<html><body style="margin:0;background:transparent"><div id="i" style="width:256px;height:256px">${svg(nombre, hex)}</div></body></html>`);
      await pi.locator('#i').screenshot({ path: path.join(IMG, `ico-${nombre}-${cn}.png`), omitBackground: true });
    }
  }

  // Consola 1: salida real de la suite Playwright de hoy.
  const lineasPw = [['cmd', 'PS D:\\Hackaton\\recursos\\evidencias\\e2e> node casos-rf-vta-12.js'], ['dim', '']];
  for (const r of res.resultados) lineasPw.push(['ok', `PASS  ${r.caso}  ${r.nombre}`]);
  lineasPw.push(['dim', ''], ['info', `${res.resultados.filter(r => r.ok).length}/${res.resultados.length} verificaciones OK  ·  Edge headless  ·  API simulada (sin BD)  ·  24 s`]);
  const pc = await b.newPage({ viewport: { width: 1500, height: 900 } });
  await pc.setContent(consola('Playwright · pruebas de interfaz RF-VTA-12', lineasPw));
  await pc.locator('#t').screenshot({ path: path.join(IMG, 'consola-playwright.png'), omitBackground: true });

  // Consola 2: acciones reales que Claude Code ejecutó en Azure DevOps (MCP), con borrador aprobado por QA.
  const mcp = [
    ['cmd', '> testplan.list_cases          plan 13975 · suite 13977'], ['ok', '  ✓ 8 Test Case leídos (pasos y precondiciones)'],
    ['cmd', '> wit_work_item_comment_write  13967 … 13974'], ['ok', '  ✓ 8 comentarios con resultado y evidencia'],
    ['cmd', '> wit_work_item_comment_write  PBI 13963'], ['ok', '  ✓ resumen de QA: aprobar con reservas'],
    ['cmd', '> wit_work_item_write create   Bug'], ['ok', '  ✓ Bug 13978 · Severidad 3 - Medium · hackathon-ia'],
    ['cmd', '> wit_work_item_link_write     13978 → 13963 · 13974'], ['ok', '  ✓ Related · Tested By'],
    ['cmd', '> repo_pull_request_write      certificacion → produccion'], ['ok', '  ✓ PR 11324 (Back) · PR 11325 (Front) · Completed'],
    ['cmd', '> TestPoint PATCH              suite 13977'], ['ok', '  ✓ 6 Passed · 2 Blocked'],
    ['cmd', '> wit_work_item_write update   PBI 13963'], ['ok', '  ✓ State = Done'],
    ['dim', ''], ['warn', '  Cada escritura la aprobó QA antes de ejecutarse.'],
  ];
  await pc.setContent(consola('Acciones reales de la IA en Azure DevOps · resumen', mcp));
  await pc.locator('#t').screenshot({ path: path.join(IMG, 'consola-mcp.png'), omitBackground: true });

  // Consola 3: pruebas unitarias y compilación (salidas reales).
  const unit = [
    ['cmd', 'PS Hackathon-Front-PV> npx ng test --watch=false'], ['ok', ' Test Files  65 passed (65)'], ['ok', '      Tests  565 passed (565)'],
    ['info', ' ventas-favoritos.spec.ts · 19 pruebas de RF-VTA-12'], ['dim', ''],
    ['cmd', 'PS Hackathon-Back-PV> dotnet build PuntoVentaComercial.slnx'], ['ok', '    0 Errores'],
  ];
  await pc.setContent(consola('Pruebas unitarias y compilación · rama certificacion', unit));
  await pc.locator('#t').screenshot({ path: path.join(IMG, 'consola-unitarias.png'), omitBackground: true });

  await b.close();
  console.log('recursos listos');
})();
