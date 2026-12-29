// Gráficos extra de la sección de Alexander: íconos de herramientas y el fragmento real del script Playwright.
'use strict';
const path = require('path');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const Lu = require('react-icons/lu');
const { chromium } = require('../evidencias/e2e/node_modules/playwright-core');

const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const IMG = path.join(__dirname, 'img');
const ICONOS = { claude: 'LuSparkles', claudecode: 'LuTerminalSquare', mcp: 'LuPlug', playwright: 'LuMonitorCheck', vitest: 'LuZap', testplans: 'LuFlaskConical', clic: 'LuMousePointerClick', camara: 'LuCamera' };

const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const codigo = [
  ['c', '// 1. Se simula la API: ninguna llamada llega a la base de datos'],
  ['k', "await page.route(/\\/api\\//, route => api.handle(route));"],
  ['', ''],
  ['c', '// 2. El simulador aplica la regla RF-VTA-12.3 (máximo 5)'],
  ['k', 'if (lista.length >= 5)'],
  ['k', "  return json({ status: 409, detail: 'Máximo 5 favoritos. Quita uno para agregar otro.' }, 409);"],
  ['', ''],
  ['c', '// 3. La prueba actúa como el cajero…'],
  ['k', "await page.getByRole('button', { name: 'Marcar como favorito: Atún en lata 170 g' }).click();"],
  ['c', '// 4. …y verifica lo que aparece en pantalla'],
  ['k', "await page.locator('.toast').filter({ hasText: 'Máximo 5 favoritos' }).waitFor();"],
];
const html = `<html><body style="margin:0;background:transparent">
<div id="t" style="display:inline-block;width:1180px;background:#0F1029;border-radius:18px;overflow:hidden;font-family:Consolas,monospace;font-size:19.5px;line-height:1.6">
  <div style="background:#1C1D45;padding:12px 18px;display:flex;align-items:center;gap:10px">
    <span style="width:14px;height:14px;border-radius:50%;background:#E31B3B;display:inline-block"></span>
    <span style="width:14px;height:14px;border-radius:50%;background:#F5A623;display:inline-block"></span>
    <span style="width:14px;height:14px;border-radius:50%;background:#4ADE80;display:inline-block"></span>
    <span style="color:#A5B4FC;font-family:'Segoe UI',sans-serif;font-size:18px;margin-left:12px">casos-rf-vta-12.js · fragmento real (simplificado)</span>
  </div>
  <div style="padding:18px 26px 22px">${codigo.map(([tp, l]) => `<div style="white-space:pre;color:${tp === 'c' ? '#8B93B8' : '#E5E7EB'}">${esc(l) || '&nbsp;'}</div>`).join('')}</div>
</div></body></html>`;

(async () => {
  const b = await chromium.launch({ executablePath: EDGE, headless: true });
  const p = await b.newPage({ viewport: { width: 1300, height: 900 } });
  await p.setContent(html.replace(/'Atún'/g, "'Atún'"));
  // resalta palabras clave
  await p.evaluate(() => {
    for (const d of document.querySelectorAll('#t div div')) {
      if (d.style.color !== 'rgb(229, 231, 235)') continue;
      d.innerHTML = d.innerHTML
        .replace(/(&#39;[^&]*?&#39;|'[^']*')/g, '<span style="color:#86EFAC">$1</span>')
        .replace(/\b(await|return|if)\b/g, '<span style="color:#F5A623">$1</span>')
        .replace(/\b(page\.route|getByRole|locator|filter|waitFor|click)\b/g, '<span style="color:#93C5FD">$1</span>');
    }
  });
  await p.locator('#t').screenshot({ path: path.join(IMG, 'codigo-playwright.png'), omitBackground: true });
  const pi = await b.newPage({ viewport: { width: 300, height: 300 } });
  for (const [n, comp] of Object.entries(ICONOS)) {
    const svg = renderToStaticMarkup(React.createElement(Lu[comp], { size: 256, color: '#FFFFFF', strokeWidth: 1.75 }));
    await pi.setContent(`<html><body style="margin:0;background:transparent"><div id="i" style="width:256px;height:256px">${svg}</div></body></html>`);
    await pi.locator('#i').screenshot({ path: path.join(IMG, `ico-${n}-blanco.png`), omitBackground: true });
  }
  await b.close();
  console.log('gráficos QA listos');
})();
