// Genera los fondos con degradado (índigo → morado → frambuesa) como PNG, con Edge headless.
const { chromium } = require('../evidencias/e2e/node_modules/playwright-core');
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const fondo = (angulo, extra) => `<html><body style="margin:0"><div style="width:1920px;height:1080px;
  background:${extra}linear-gradient(${angulo}deg,#1B1464 0%,#3A1780 38%,#6A1B9A 66%,#C2185B 100%)"></div></body></html>`;
(async () => {
  const b = await chromium.launch({ executablePath: EDGE, headless: true });
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  const brillo = 'radial-gradient(circle at 82% 18%,rgba(255,255,255,.16) 0,rgba(255,255,255,0) 38%),radial-gradient(circle at 8% 95%,rgba(227,27,59,.25) 0,rgba(227,27,59,0) 35%),';
  await p.setContent(fondo(115, brillo)); await p.screenshot({ path: 'img/fondo-portada.png' });
  await p.setContent(fondo(100, 'radial-gradient(circle at 90% 80%,rgba(255,255,255,.12) 0,rgba(255,255,255,0) 40%),')); await p.screenshot({ path: 'img/fondo-separador.png' });
  await b.close();
})();
