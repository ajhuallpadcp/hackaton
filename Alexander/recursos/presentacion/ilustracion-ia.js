// Ilustraciones de IA para portada, separadores y cierre: robot central en un núcleo con degradado
// (índigo → morado → frambuesa), anillos orbitales e íconos de desarrollo conectados. PNG con fondo transparente.
'use strict';
const fs = require('fs');
const path = require('path');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const Lu = require('react-icons/lu');
const { chromium } = require('../evidencias/e2e/node_modules/playwright-core');

const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const IMG = path.join(__dirname, 'img');
const svg = (n, size, color = '#FFFFFF', sw = 1.6) => renderToStaticMarkup(React.createElement(Lu[n], { size, color, strokeWidth: sw }));

const S = 1200, C = S / 2;
function escena({ centro = 'LuBot', insignia = null, orbita }) {
  const R1 = 300, R2 = 455;
  const badges = orbita.map(([icono, ang, col], k) => {
    const rad = ang * Math.PI / 180, r = k % 2 ? R2 : R1 + 80;
    const x = C + r * Math.cos(rad), y = C + r * Math.sin(rad), d = k % 2 ? 104 : 122;
    return { x, y, d, icono, col };
  });
  const lineas = badges.map(b => `<line x1="${C}" y1="${C}" x2="${b.x}" y2="${b.y}" stroke="url(#gl)" stroke-width="2" stroke-dasharray="6 8"/>`).join('');
  const nodosLinea = badges.map(b => `<circle cx="${(C + b.x) / 2}" cy="${(C + b.y) / 2}" r="5" fill="#F5A623"/>`).join('');
  const particulas = Array.from({ length: 34 }, (_, i) => {
    const a = (i * 137.5) % 360 * Math.PI / 180, r = 180 + (i * 53) % 400;
    return `<circle cx="${C + r * Math.cos(a)}" cy="${C + r * Math.sin(a)}" r="${1.5 + (i % 3)}" fill="${i % 4 === 0 ? '#E31B3B' : '#C7C2F0'}" opacity="${0.35 + (i % 5) * 0.1}"/>`;
  }).join('');
  const insig = insignia ? `
    <div style="position:absolute;left:${C + 95}px;top:${C + 95}px;width:150px;height:150px;border-radius:50%;
      background:linear-gradient(135deg,#F5A623,#E31B3B);display:flex;align-items:center;justify-content:center;
      box-shadow:0 0 0 10px rgba(14,8,56,.85),0 10px 40px rgba(227,27,59,.55)">${svg(insignia, 82)}</div>` : '';
  return `<html><body style="margin:0;background:transparent">
  <div id="e" style="position:relative;width:${S}px;height:${S}px;font-family:'Segoe UI'">
    <div style="position:absolute;inset:0;border-radius:50%;background:radial-gradient(circle at 50% 50%,rgba(106,27,154,.55) 0,rgba(106,27,154,.18) 38%,rgba(106,27,154,0) 62%)"></div>
    <svg width="${S}" height="${S}" style="position:absolute;inset:0">
      <defs>
        <linearGradient id="gl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#C7C2F0" stop-opacity=".75"/><stop offset="1" stop-color="#E31B3B" stop-opacity=".65"/></linearGradient>
        <linearGradient id="ga" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8F86E0"/><stop offset=".6" stop-color="#C2185B"/><stop offset="1" stop-color="#F5A623"/></linearGradient>
      </defs>
      <circle cx="${C}" cy="${C}" r="${R1 + 80}" fill="none" stroke="url(#ga)" stroke-width="2.5" opacity=".55"/>
      <circle cx="${C}" cy="${C}" r="${R2}" fill="none" stroke="#C7C2F0" stroke-width="1.5" stroke-dasharray="3 12" opacity=".55"/>
      <circle cx="${C}" cy="${C}" r="232" fill="none" stroke="#C7C2F0" stroke-width="1" opacity=".35"/>
      <path d="M ${C - 380} ${C} A 380 380 0 0 1 ${C} ${C - 380}" fill="none" stroke="#F5A623" stroke-width="5" stroke-linecap="round" opacity=".9"/>
      <path d="M ${C + 455} ${C} A 455 455 0 0 1 ${C + 120} ${C + 439}" fill="none" stroke="#E31B3B" stroke-width="4" stroke-linecap="round" opacity=".8"/>
      ${lineas}${nodosLinea}${particulas}
    </svg>
    <div style="position:absolute;left:${C - 205}px;top:${C - 205}px;width:410px;height:410px;border-radius:50%;
      background:radial-gradient(circle at 30% 25%,#8F5BD8 0,#6A1B9A 35%,#3A1780 70%,#1B1464 100%);
      box-shadow:0 0 0 14px rgba(199,194,240,.10),0 0 120px rgba(194,24,91,.55),inset 0 -30px 80px rgba(227,27,59,.45),inset 0 20px 60px rgba(255,255,255,.18);
      display:flex;align-items:center;justify-content:center">${svg(centro, 230, '#FFFFFF', 1.4)}</div>
    ${insig}
    ${badges.map(b => `<div style="position:absolute;left:${b.x - b.d / 2}px;top:${b.y - b.d / 2}px;width:${b.d}px;height:${b.d}px;border-radius:50%;
      background:${b.col};display:flex;align-items:center;justify-content:center;
      box-shadow:0 0 0 6px rgba(199,194,240,.14),0 8px 28px rgba(0,0,0,.35)">${svg(b.icono, b.d * 0.5)}</div>`).join('')}
  </div></body></html>`;
}

const G = {
  indigo: 'linear-gradient(135deg,#2A1E8C,#1B1464)', morado: 'linear-gradient(135deg,#8E24AA,#6A1B9A)',
  rojo: 'linear-gradient(135deg,#FF4D67,#E31B3B)', azul: 'linear-gradient(135deg,#1E5BD0,#0D3B8E)', naranja: 'linear-gradient(135deg,#FFC04D,#F5A623)',
};
const ESCENAS = {
  'hero-portada': { centro: 'LuBot', orbita: [['LuFileText', 205, G.indigo], ['LuCode2', 250, G.morado], ['LuGitBranch', 300, G.azul], ['LuFlaskConical', 340, G.rojo], ['LuShieldCheck', 30, G.morado], ['LuDatabase', 75, G.indigo], ['LuRocket', 125, G.rojo], ['LuBrainCircuit', 160, G.azul]] },
  'hero-01': { centro: 'LuBot', insignia: 'LuFileText', orbita: [['LuClipboardList', 215, G.indigo], ['LuBookOpenCheck', 280, G.morado], ['LuLayers', 330, G.azul], ['LuDatabase', 150, G.rojo]] },
  'hero-02': { centro: 'LuBot', insignia: 'LuCode2', orbita: [['LuTerminalSquare', 215, G.indigo], ['LuGitBranch', 280, G.morado], ['LuServer', 330, G.azul], ['LuLayoutDashboard', 150, G.rojo]] },
  'hero-03': { centro: 'LuBot', insignia: 'LuShieldCheck', orbita: [['LuFlaskConical', 215, G.indigo], ['LuListChecks', 280, G.morado], ['LuGitPullRequest', 330, G.azul], ['LuRocket', 150, G.rojo]] },
};

(async () => {
  const b = await chromium.launch({ executablePath: EDGE, headless: true });
  const p = await b.newPage({ viewport: { width: S, height: S } });
  for (const [nombre, cfg] of Object.entries(ESCENAS)) {
    await p.setContent(escena(cfg));
    await p.locator('#e').screenshot({ path: path.join(IMG, `${nombre}.png`), omitBackground: true });
  }
  // vista previa sobre el fondo real
  const fondo = fs.readFileSync(path.join(IMG, 'fondo-oscuro.png')).toString('base64');
  const hero = fs.readFileSync(path.join(IMG, 'hero-portada.png')).toString('base64');
  await p.setViewportSize({ width: 1920, height: 1080 });
  await p.setContent(`<body style="margin:0;background:url(data:image/png;base64,${fondo});background-size:cover"><img src="data:image/png;base64,${hero}" style="position:absolute;right:40px;top:60px;height:980px"></body>`);
  await p.screenshot({ path: path.join(IMG, '_preview-hero.png') });
  await b.close();
  console.log('ilustraciones listas');
})();
