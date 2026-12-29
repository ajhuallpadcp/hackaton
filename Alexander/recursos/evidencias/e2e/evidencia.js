// Tarjetas de evidencia: recortes REALES de la pantalla (sin retoque) dentro de un marco con
// encabezado (caso, regla), resaltado de lo verificado y pie con esperado / obtenido / resultado.
'use strict';

const NAVY = '#1f3a68', ORANGE = '#f59e0b';

/** Recorta la unión de `areas` y calcula las cajas de `focos` relativas al recorte. */
async function recorte(page, { areas, focos = [], pad = 14, etiqueta = '' }) {
  await areas[0].scrollIntoViewIfNeeded().catch(() => {});
  await page.waitForTimeout(250);
  const vp = page.viewportSize();
  const boxes = [];
  for (const a of areas) { const b = await a.boundingBox(); if (b) boxes.push(b); }
  if (!boxes.length) throw new Error(`Área no visible para el recorte "${etiqueta}"`);
  // Si el área vive dentro de un diálogo, el recorte no sale del panel visible del diálogo (evita el fondo gris).
  let lim = { x: 0, y: 0, width: vp.width, height: vp.height };
  const enDialogo = await areas[0].evaluate(el => !!el.closest('mat-dialog-container')).catch(() => false);
  if (enDialogo) {
    const panel = await areas[0].evaluateHandle(el => el.closest('.mat-mdc-dialog-surface') || el.closest('mat-dialog-container'));
    const pb = await panel.asElement()?.boundingBox();
    if (pb) lim = pb;
  }
  const x0 = Math.max(lim.x, Math.min(...boxes.map(b => b.x)) - pad);
  const y0 = Math.max(lim.y, Math.min(...boxes.map(b => b.y)) - pad);
  const x1 = Math.min(lim.x + lim.width, Math.max(...boxes.map(b => b.x + b.width)) + pad);
  const y1 = Math.min(lim.y + lim.height, Math.max(...boxes.map(b => b.y + b.height)) + pad);
  const clip = { x: x0, y: y0, width: x1 - x0, height: y1 - y0 };
  const marcas = [];
  for (const f of focos) {
    const b = await f.loc.boundingBox();
    if (!b) continue;
    const mx = Math.max(2, b.x - x0 - 4), my = Math.max(2, b.y - y0 - 4);
    const mw = Math.min(clip.width - 2, b.x - x0 + b.width + 4) - mx, mh = Math.min(clip.height - 2, b.y - y0 + b.height + 4) - my;
    marcas.push({ x: mx, y: my, w: mw, h: mh, label: f.label });
  }
  const png = await page.screenshot({ clip });
  return { b64: png.toString('base64'), w: clip.width, h: clip.height, marcas, etiqueta };
}

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function htmlTarjeta({ caso, regla, titulo, recortes, esperado, obtenido, ok, nota, meta, estado }) {
  const est = estado ?? (ok ? { texto: '✔ PASA', color: '#16a34a' } : { texto: '✖ FALLA', color: '#dc2626' });
  const ancho = Math.max(760, ...recortes.map(r => r.w)) + 56;
  let n = 0;
  const bloques = recortes.map(r => `
    ${r.etiqueta ? `<div class="paso">${esc(r.etiqueta)}</div>` : ''}
    <div class="shot" style="width:${r.w}px;height:${r.h}px">
      <img src="data:image/png;base64,${r.b64}" width="${r.w}" height="${r.h}">
      ${r.marcas.map(m => { n++; return `
        <div class="marca" style="left:${m.x}px;top:${m.y}px;width:${m.w}px;height:${m.h}px"></div>
        <div class="num" style="left:${Math.min(m.x + m.w - 14, r.w - 28)}px;top:${Math.max(m.y - 12, 4)}px">${n}</div>`; }).join('')}
    </div>`).join('');
  let k = 0;
  const leyenda = recortes.flatMap(r => r.marcas).map(m => `<li><span class="numl">${++k}</span>${esc(m.label)}</li>`).join('');
  return `<!doctype html><html><head><meta charset="utf-8"><style>
  *{box-sizing:border-box} body{margin:0;background:#eef1f6;font-family:"Segoe UI",Inter,Arial,sans-serif;color:#1e293b}
  .card{width:${ancho}px;margin:0;background:#fff;border:1px solid #d9dee8;border-radius:14px;overflow:hidden}
  .top{background:${NAVY};color:#fff;padding:14px 22px;display:flex;align-items:center;gap:12px}
  .caso{background:#fff;color:${NAVY};font-weight:800;border-radius:6px;padding:3px 10px;font-size:15px;letter-spacing:.3px}
  .regla{border:1px solid rgba(255,255,255,.55);border-radius:20px;padding:2px 10px;font-size:12px;font-weight:600}
  .tit{font-size:17px;font-weight:600;flex:1}
  .res{border-radius:20px;padding:4px 14px;font-weight:800;font-size:13px;color:#fff;background:${est.color}}
  .body{padding:18px 28px 6px}
  .paso{font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.6px;color:#64748b;margin:6px 0 8px}
  .shot{position:relative;border:1px solid #e2e8f0;border-radius:10px;overflow:hidden;margin-bottom:16px;box-shadow:0 2px 8px rgba(15,23,42,.06)}
  .shot img{display:block}
  .marca{position:absolute;border:3px solid ${ORANGE};border-radius:10px;box-shadow:0 0 0 4px rgba(245,158,11,.22)}
  .num,.numl{display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;border-radius:50%;
    background:${ORANGE};color:#fff;font-weight:800;font-size:13px}
  .num{position:absolute;box-shadow:0 1px 3px rgba(0,0,0,.3)}
  ul.ley{list-style:none;padding:0;margin:0 0 14px} ul.ley li{display:flex;align-items:center;gap:10px;font-size:14px;margin:6px 0}
  .pie{display:grid;grid-template-columns:110px 1fr;gap:8px 14px;padding:14px 28px 16px;background:#f8fafc;border-top:1px solid #e2e8f0;font-size:14px}
  .pie b{color:#475569} .ok{color:#15803d;font-weight:700} .ko{color:#b91c1c;font-weight:700}
  .nota{grid-column:1/-1;background:#fffbeb;border:1px solid #fde68a;border-radius:8px;padding:8px 12px;font-size:13px}
  .meta{padding:8px 28px 12px;font-size:11.5px;color:#64748b;border-top:1px solid #eef1f6}
  </style></head><body><div class="card" id="card">
  <div class="top"><span class="caso">${esc(caso)}</span><span class="regla">${esc(regla)}</span>
    <span class="tit">${esc(titulo)}</span><span class="res">${esc(est.texto)}</span></div>
  <div class="body">${bloques}${leyenda ? `<ul class="ley">${leyenda}</ul>` : ''}</div>
  <div class="pie"><b>Esperado</b><span>${esc(esperado)}</span>
    <b>Obtenido</b><span class="${ok ? 'ok' : 'ko'}">${esc(obtenido)}</span>
    ${nota ? `<div class="nota">${esc(nota)}</div>` : ''}</div>
  <div class="meta">${esc(meta)}</div></div></body></html>`;
}

/** Arma la tarjeta en una página aparte (2x para nitidez) y la guarda como PNG. */
async function guardarTarjeta(browser, archivo, datos) {
  const ctx = await browser.newContext({ deviceScaleFactor: 2, viewport: { width: 1600, height: 900 } });
  const p = await ctx.newPage();
  await p.setContent(htmlTarjeta(datos));
  await p.locator('#card').screenshot({ path: archivo });
  await ctx.close();
}

module.exports = { recorte, guardarTarjeta, htmlTarjeta };
