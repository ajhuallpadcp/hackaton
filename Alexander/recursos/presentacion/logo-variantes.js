// Crea variantes del logo oficial: fondo transparente (para fondos claros) y "consulting" en blanco (para fondos oscuros).
const fs = require('fs'); const path = require('path');
const { chromium } = require('../evidencias/e2e/node_modules/playwright-core');
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const LOGO = path.resolve(__dirname, '../logo-dcp.png');
(async () => {
  const b = await chromium.launch({ executablePath: EDGE, headless: true });
  const p = await b.newPage();
  const src = 'data:image/png;base64,' + fs.readFileSync(LOGO).toString('base64');
  const out = await p.evaluate(async (src) => {
    const img = new Image(); img.src = src; await img.decode();
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
    const g = c.getContext('2d'); g.drawImage(img, 0, 0);
    const d0 = g.getImageData(0, 0, c.width, c.height);
    const esquina = Array.from(d0.data.slice(0, 4));
    const res = {};
    for (const modo of ['transparente', 'blanco']) {
      const d = new ImageData(new Uint8ClampedArray(d0.data), c.width, c.height); const a = d.data;
      for (let i = 0; i < a.length; i += 4) {
        const r = a[i], gg = a[i + 1], bb = a[i + 2];
        const min = Math.min(r, gg, bb), max = Math.max(r, gg, bb);
        // fondo blanco → transparente, con borde suave según qué tan blanco es el píxel
        if (min > 200 && max - min < 30) { a[i + 3] = Math.max(0, Math.round((255 - min) * 255 / 55)) * (a[i + 3] / 255); }
        // azul de "consulting" → blanco en la variante para fondos oscuros
        if (modo === 'blanco' && bb > r + 30 && bb > 60) { a[i] = 255; a[i + 1] = 255; a[i + 2] = 255; }
      }
      g.putImageData(d, 0, 0); res[modo] = c.toDataURL('image/png');
    }
    res.esquina = esquina; return res;
  }, src);
  console.log('pixel esquina original (RGBA):', out.esquina.join(','));
  for (const m of ['transparente', 'blanco']) fs.writeFileSync(path.join(__dirname, 'img', `logo-${m}.png`), Buffer.from(out[m].split(',')[1], 'base64'));
  // vista previa sobre fondo oscuro
  await p.setViewportSize({ width: 900, height: 300 });
  await p.setContent(`<body style="margin:0;background:linear-gradient(120deg,#0E0838,#1B1464 60%,#6A1B9A)"><img src="data:image/png;base64,${fs.readFileSync(path.join(__dirname, 'img', 'logo-blanco.png')).toString('base64')}" style="height:260px;margin:20px"></body>`);
  await p.screenshot({ path: path.join(__dirname, 'img', '_preview-logo.png') });
  await b.close();
})();
