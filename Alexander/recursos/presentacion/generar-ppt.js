// Genera D:\Hackaton\Hackathon_IA_DCP.pptx — v2 (rediseño). 16:9, identidad visual de dcp.pe, idioma es-PE.
// Uso: node recursos-graficos.js && node generar-ppt.js
'use strict';
const fs = require('fs');
const path = require('path');
const pptxgen = require('pptxgenjs');
const { applyTheme } = require('./apply_theme.js');

const RAIZ = path.resolve(__dirname, '../..');
const SALIDA = process.env.SALIDA_PPT || path.join(RAIZ, 'Hackathon_IA_DCP.pptx');
const LOGO = path.resolve(__dirname, '../logo-dcp.png');
const CAPS = path.resolve(__dirname, '../evidencias/capturas');
const IMG = path.join(__dirname, 'img');

const INDIGO = '1B1464', MORADO = '6A1B9A', ROJO = 'E31B3B', AZUL = '0D3B8E', NARANJA = 'F5A623';
const TEXTO = '2B2B2B', GRIS = '6B7280', CLARO = 'F4F5FA', LINEA = 'DDE1EC', VERDE = '15803D', AMBAR = 'B45309', LILA = 'C7C2F0';
const FONT = 'Segoe UI', MONO = 'Consolas';
const THEME = {
  name: 'Data Consulting · Hackathon IA', headFontFace: FONT, bodyFontFace: FONT,
  colors: { dk1: TEXTO, lt1: 'FFFFFF', dk2: INDIGO, lt2: CLARO, accent1: AZUL, accent2: MORADO, accent3: ROJO,
    accent4: NARANJA, accent5: INDIGO, accent6: GRIS, hlink: AZUL, folHlink: MORADO },
};

const pres = new pptxgen();
pres.layout = 'LAYOUT_WIDE';
pres.theme = { headFontFace: FONT, bodyFontFace: FONT };
pres.author = 'Equipo Hackathon IA · Data Consulting';
pres.company = 'Data Consulting';
pres.title = 'IA en el Ciclo de Vida del Software · Hackathon IA';

const W = 13.333, M = 0.6;
const pngSize = f => { const b = fs.readFileSync(f); return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) }; };
const ico = (nombre, color = 'blanco') => path.join(IMG, `ico-${nombre}-${color}.png`);
const cap = f => path.join(CAPS, f);
for (const f of [LOGO, cap('ado-01-test-plans-define.png'), cap('ado-02-pbi-13963.png'), cap('ado-03-test-plans-execute.png'), cap('ado-04-bug-13978.png'),
  cap('ado-05-pr-11324-produccion.png'), cap('ado-08-commits-back.png'), cap('ado-09-commits-front.png')]) {
  if (!fs.existsSync(f)) throw new Error(`Falta ${f}`);
}

// ── elementos de layout (objetos nuevos en cada llamada: pptxgenjs muta las opciones) ──
const pie = color => ({ text: { text: 'Hackathon IA · Data Consulting', options: { x: M, y: 7.02, w: 6, h: 0.3, fontFace: FONT, fontSize: 10, color, margin: 0 } } });
const numero = color => ({ x: 12.13, y: 7.02, w: 0.6, h: 0.3, fontFace: FONT, fontSize: 10, color, align: 'right' });
const LOGO_OSCURO = path.join(IMG, 'logo-blanco.png'), LOGO_CLARO = path.join(IMG, 'logo-transparente.png');
// Logo para fondos oscuros: sin recuadro, "consulting" en blanco y los círculos en el rojo de la marca.
function logoChip(x, y, w) {
  const { w: lw, h: lh } = pngSize(LOGO_OSCURO); const h = w * lh / lw;
  return [{ image: { path: LOGO_OSCURO, x, y, w, h } }];
}
// Red de nodos (motivo tecnológico) hecha con formas editables.
function red(s, ox, oy, ew, eh, { alfaLinea = 55, alfaNodo = 10, escala = 1 } = {}) {
  const nodos = [[0.05, 0.22], [0.2, 0.05], [0.32, 0.35], [0.5, 0.12], [0.62, 0.42], [0.8, 0.2], [0.95, 0.38], [0.15, 0.62], [0.38, 0.7],
    [0.56, 0.86], [0.74, 0.66], [0.9, 0.82], [0.28, 0.95], [0.86, 0.02], [0.44, 0.5]].map(([a, b]) => [ox + a * ew, oy + b * eh]);
  const enlaces = [[0, 1], [0, 2], [1, 3], [2, 3], [2, 14], [3, 5], [4, 14], [4, 5], [5, 6], [5, 13], [6, 10], [4, 10], [7, 2], [7, 8], [8, 14], [8, 9],
    [9, 10], [10, 11], [8, 12], [9, 12], [6, 11]];
  for (const [i, j] of enlaces) {
    let [x1, y1] = nodos[i], [x2, y2] = nodos[j];
    if (x2 < x1) [x1, y1, x2, y2] = [x2, y2, x1, y1];
    s.addShape(pres.shapes.LINE, { x: x1, y: Math.min(y1, y2), w: Math.max(x2 - x1, 0.01), h: Math.max(Math.abs(y2 - y1), 0.01), flipV: y2 < y1,
      line: { color: '8F86E0', width: 1, transparency: alfaLinea } });
  }
  nodos.forEach(([x, y], k) => {
    const d = (k % 4 === 0 ? 0.22 : k % 3 === 0 ? 0.16 : 0.11) * escala;
    const color = k % 5 === 0 ? ROJO : k % 4 === 1 ? NARANJA : 'FFFFFF';
    s.addShape(pres.shapes.OVAL, { x: x - d / 2, y: y - d / 2, w: d, h: d, fill: { color, transparency: alfaNodo }, line: { color, width: 0.5, transparency: alfaNodo } });
  });
}
const tituloPH = () => ({ placeholder: { options: { name: 'title', type: 'title', x: M, y: 0.36, w: 10.4, h: 0.78, fontFace: FONT, fontSize: 30, bold: true, color: AZUL, valign: 'bottom', align: 'left', margin: 0 }, text: '' } });
const acento = () => ({ line: { x: M, y: 1.24, w: 1.15, h: 0, line: { color: NARANJA, width: 3.5 } } });
const logoChico = () => { const { w: lw, h: lh } = pngSize(LOGO_CLARO); const w = 1.35; return { image: { path: LOGO_CLARO, x: W - M - w, y: 0.4, w, h: w * lh / lw } }; };
const baseContenido = () => [tituloPH(), acento(), logoChico(), pie(GRIS)];

pres.defineSlideMaster({
  title: 'Portada', background: { path: path.join(IMG, 'fondo-oscuro.png') },
  objects: [
    ...logoChip(0.62, 0.45, 2.3),
    { placeholder: { options: { name: 'title', type: 'title', x: 0.75, y: 2.0, w: 7.4, h: 1.95, fontFace: FONT, fontSize: 44, bold: true, color: 'FFFFFF', valign: 'bottom', align: 'left', margin: 0 }, text: '' } },
    { line: { x: 0.75, y: 4.12, w: 1.3, h: 0, line: { color: NARANJA, width: 4 } } },
    { placeholder: { options: { name: 'subtitulo', type: 'body', x: 0.75, y: 4.3, w: 7.7, h: 0.85, fontFace: FONT, fontSize: 18, color: 'E7E4FF', valign: 'top', align: 'left', margin: 0 }, text: '' } },
    { placeholder: { options: { name: 'equipo', type: 'body', x: 0.75, y: 5.3, w: 7.7, h: 0.9, fontFace: FONT, fontSize: 13.5, color: LILA, valign: 'top', align: 'left', margin: 0 }, text: '' } },
    pie(LILA),
  ],
  slideNumber: numero(LILA),
});
pres.defineSlideMaster({
  title: 'Separador', background: { path: path.join(IMG, 'fondo-separador-v2.png') },
  objects: [
    ...logoChip(0.62, 0.42, 1.9),
    { placeholder: { options: { name: 'numero', type: 'body', x: 0.75, y: 1.2, w: 3.2, h: 2.0, fontFace: FONT, fontSize: 110, bold: true, color: NARANJA, valign: 'bottom', margin: 0 }, text: '' } },
    { placeholder: { options: { name: 'title', type: 'title', x: 0.75, y: 3.3, w: 7.6, h: 1.35, fontFace: FONT, fontSize: 40, bold: true, color: 'FFFFFF', valign: 'top', align: 'left', margin: 0 }, text: '' } },
    { placeholder: { options: { name: 'herramienta', type: 'body', x: 0.75, y: 4.75, w: 7.6, h: 1.2, fontFace: FONT, fontSize: 19, color: LILA, valign: 'top', align: 'left', margin: 0 }, text: '' } },
    pie(LILA),
  ],
  slideNumber: numero(LILA),
});
pres.defineSlideMaster({ title: 'Solo titulo', background: { color: 'FFFFFF' }, objects: baseContenido(), slideNumber: numero(GRIS) });
pres.defineSlideMaster({
  title: 'Titulo y contenido', background: { color: 'FFFFFF' },
  objects: [...baseContenido(), { placeholder: { options: { name: 'body', type: 'body', x: M, y: 1.55, w: W - 2 * M, h: 5.15, fontFace: FONT, fontSize: 18, color: TEXTO, valign: 'top', margin: 0 }, text: '' } }],
  slideNumber: numero(GRIS),
});
pres.defineSlideMaster({
  title: 'Dos columnas', background: { color: 'FFFFFF' },
  objects: [...baseContenido(),
    { placeholder: { options: { name: 'izquierda', type: 'body', x: M, y: 1.55, w: 5.85, h: 5.15, fontFace: FONT, fontSize: 17, color: TEXTO, valign: 'top', margin: 0 }, text: '' } },
    { placeholder: { options: { name: 'derecha', type: 'body', x: 6.88, y: 1.55, w: 5.85, h: 5.15, fontFace: FONT, fontSize: 17, color: TEXTO, valign: 'top', margin: 0 }, text: '' } }],
  slideNumber: numero(GRIS),
});
pres.defineSlideMaster({
  title: 'Captura completa', background: { color: 'FFFFFF' },
  objects: [...baseContenido(),
    { placeholder: { options: { name: 'nota', type: 'body', x: 9.5, y: 1.6, w: 3.23, h: 5.1, fontFace: FONT, fontSize: 16, color: TEXTO, valign: 'top', margin: 0 }, text: '' } }],
  slideNumber: numero(GRIS),
});
pres.defineSlideMaster({
  title: 'Tabla', background: { color: 'FFFFFF' },
  objects: [...baseContenido(),
    { placeholder: { options: { name: 'bajada', type: 'body', x: M, y: 1.4, w: W - 2 * M, h: 0.45, fontFace: FONT, fontSize: 15, color: GRIS, margin: 0 }, text: '' } }],
  slideNumber: numero(GRIS),
});

// ── helpers de composición ──
let seccionActual = '';
const seccion = n => { seccionActual = n; pres.addSection({ title: n }); };
function nueva(master, titulo) {
  const s = pres.addSlide({ masterName: master, sectionTitle: seccionActual });
  if (titulo !== undefined) s.addText(titulo, { placeholder: 'title' });
  return s;
}
const T = (s, text, o) => s.addText(text, { margin: 0, isTextBox: true, fontFace: FONT, color: TEXTO, valign: 'top', ...o });
const run = (text, o = {}) => ({ text, options: o });
const br = (text, o = {}) => ({ text, options: { ...o, breakLine: true } });
const kw = (text, o = {}) => ({ text, options: { bold: true, underline: { style: 'sng', color: NARANJA }, ...o } });
function tarjeta(s, x, y, w, h, { fill = 'FFFFFF', line = LINEA, sombra = true, radio = 0.14 } = {}) {
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: radio, fill: { color: fill }, line: { color: line, width: 0.75 },
    shadow: sombra ? { type: 'outer', color: '1B1464', opacity: 0.13, blur: 10, offset: 3, angle: 90 } : undefined });
}
function iconoCirculo(s, nombre, x, y, d, fill, color = 'blanco') {
  s.addShape(pres.shapes.OVAL, { x, y, w: d, h: d, fill: { color: fill }, line: { color: fill } });
  const p = d * 0.24; s.addImage({ path: ico(nombre, color), x: x + p, y: y + p, w: d - 2 * p, h: d - 2 * p, altText: nombre });
}
function captura(s, archivo, x, y, maxW, maxH, alt, arriba = false) {
  const { w, h } = pngSize(archivo); const e = Math.min(maxW / w, maxH / h);
  const iw = w * e, ih = h * e, ix = x + (maxW - iw) / 2, iy = arriba ? y : y + (maxH - ih) / 2;
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: ix - 0.06, y: iy - 0.06, w: iw + 0.12, h: ih + 0.12, rectRadius: 0.08, fill: { color: 'FFFFFF' },
    line: { color: LINEA, width: 0.75 }, shadow: { type: 'outer', color: '1B1464', opacity: 0.22, blur: 14, offset: 4, angle: 90 } });
  s.addImage({ path: archivo, x: ix, y: iy, w: iw, h: ih, altText: alt });
}
function etiqueta(s, texto, x, y, w, fill, color = 'FFFFFF', size = 12) {
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h: 0.34, rectRadius: 0.17, fill: { color: fill }, line: { color: fill } });
  T(s, texto, { x, y, w, h: 0.34, fontSize: size, bold: true, color, align: 'center', valign: 'middle' });
}
function tabla(s, filas, colW, { x = M, y = 1.95, fontSize = 13, rowH = 0.4, colores = {}, negritaCol0 = false } = {}) {
  const head = filas[0].map(c => ({ text: c, options: { bold: true, color: 'FFFFFF', fill: { color: INDIGO }, fontSize } }));
  const body = filas.slice(1).map((f, i) => f.map((c, j) => ({ text: c, options: { fontSize, color: colores[c] || TEXTO, bold: !!colores[c] || (negritaCol0 && j === 0),
    fill: { color: i % 2 ? 'F7F8FC' : 'FFFFFF' } } })));
  s.addTable([head, ...body], { x, y, w: colW.reduce((a, b) => a + b, 0), colW, rowH, fontFace: FONT, valign: 'middle',
    border: { type: 'solid', pt: 0.75, color: LINEA }, margin: [0.03, 0.09, 0.03, 0.09] });
}
function separador(num, titulo, quien, iso, icono, nota) {
  const s = nueva('Separador', titulo);
  s.addText(num, { placeholder: 'numero' });
  s.addText([br(quien), run(iso, { fontSize: 15, color: 'A9A3E6' })], { placeholder: 'herramienta' });
  s.addImage({ path: path.join(IMG, `hero-${num}.png`), x: 7.35, y: 0.75, w: 5.85, h: 5.85, altText: `Ilustración de IA de la sección ${num}` });
  s.addNotes(nota);
}

// ═════════════ 1 · PORTADA ═════════════
seccion('Apertura');
let s = nueva('Portada');
s.addText([run('IA', { color: ROJO }), run(' en el Ciclo de Vida del Software')], { placeholder: 'title' });
s.addText('De un acta a producción con trazabilidad · Caso RF-VTA-12', { placeholder: 'subtitulo' });
s.addText([br('Andrea · Requisitos y Diseño   |   Frank · Construcción   |   Alexander · QA y Entrega', { color: 'FFFFFF', bold: true }),
  run('Hackathon IA · 27 de noviembre de 2026')], { placeholder: 'equipo' });
s.addImage({ path: path.join(IMG, 'hero-portada.png'), x: 7.45, y: 0.55, w: 6.1, h: 6.1, altText: 'Ilustración: robot de IA conectado a las fases del desarrollo' });
s.addNotes('Alexander abre (3 min). Tomamos un requerimiento real del Punto de Venta y lo llevamos de un acta a producción, con una persona responsable en cada fase y una IA que la asiste. Tres mensajes: no cambiamos el proceso, la IA hace lo repetitivo y la persona siempre decide. Sin costos nuevos.');

// ═════════════ 2 · AGENDA ═════════════
s = nueva('Solo titulo', 'Agenda');
[['red', 'Contexto', 'Problema, ciclo de vida, flujo de ramas y el caso', INDIGO],
 ['documento', '01 · Andrea', 'Requisitos, ERS y diseño', '3A1780'],
 ['codigo', '02 · Frank', 'Construcción y pruebas unitarias', MORADO],
 ['calidad', '03 · Alexander', 'QA, trazabilidad y entrega', 'A01B6E'],
 ['chispa', 'Cierre', 'Cómo trabajó la IA, seguridad y beneficios', ROJO]].forEach(([i, t, d, c], k) => {
  const x = M + k * 2.45, y = 1.7, w = 2.25;
  tarjeta(s, x, y, w, 3.7);
  iconoCirculo(s, i, x + 0.3, y + 0.35, 0.95, c);
  T(s, t, { x: x + 0.3, y: y + 1.55, w: w - 0.5, h: 0.5, fontSize: 18, bold: true, color: AZUL });
  T(s, d, { x: x + 0.3, y: y + 2.1, w: w - 0.5, h: 1.4, fontSize: 14 });
});
T(s, [run('Hilo conductor: '), kw('la IA propone, la persona decide', { color: AZUL }), run(' · mismo proceso y mismos aprobadores · sin costos nuevos')],
  { x: M, y: 5.85, w: W - 2 * M, h: 0.5, fontSize: 18 });
s.addNotes('Agenda de 90 minutos: contexto, una sección por fase con su responsable, y cierre con cómo trabajó la IA, seguridad y beneficios.');

// ═════════════ 3 · PROBLEMA ═════════════
s = nueva('Solo titulo', 'El problema hoy');
[['reloj', 'Trazabilidad manual', '¿Qué requisito cubre cada cambio? Se arma a mano y al final del pase.', INDIGO],
 ['archivo', 'Evidencia ISO a mano', 'Horas de documentos después de cada release para cumplir ISO 29110.', MORADO],
 ['pr', 'PR sin contrastar con requisitos', 'Se revisa el código, no siempre si cumple lo que pidió el cliente.', ROJO]].forEach(([i, t, d, c], k) => {
  const x = M + k * 4.13; tarjeta(s, x, 1.65, 3.83, 3.55);
  iconoCirculo(s, i, x + 0.35, 1.95, 0.9, c);
  T(s, t, { x: x + 0.35, y: 3.05, w: 3.2, h: 0.8, fontSize: 20, bold: true, color: AZUL });
  T(s, d, { x: x + 0.35, y: 3.85, w: 3.2, h: 1.25, fontSize: 15 });
});
tarjeta(s, M, 5.55, W - 2 * M, 1.05, { fill: CLARO, line: CLARO, sombra: false });
T(s, [run('Lo '), kw('repetitivo'), run(' le quita tiempo al análisis y la evidencia llega tarde. '), run('Propuesta: una IA por fase, con un responsable que aprueba.', { bold: true, color: AZUL })],
  { x: M + 0.35, y: 5.55, w: W - 2 * M - 0.7, h: 1.05, fontSize: 17, valign: 'middle' });
s.addNotes('Alexander (7 min). Hoy la trazabilidad y la evidencia ISO se arman a mano, y los PR se revisan contra el código, no contra lo que pidió el cliente. No es un problema de personas: es trabajo repetitivo.');

// ═════════════ 4 · CICLO DE VIDA ═════════════
s = nueva('Solo titulo', 'Ciclo de vida del software con IA');
const fases = [
  ['cerebro', 'Requisitos', 'Andrea', 'ChatGPT', 'ERS v1.8 e historia', 'PM.1 · SI.2', INDIGO],
  ['capas', 'Diseño', 'Andrea', 'Codex', 'Diseño técnico', 'SI.3', '3A1780'],
  ['codigo', 'Construcción', 'Frank', 'Cursor', 'Código, pruebas y PR', 'SI.4', MORADO],
  ['prueba', 'Pruebas', 'Alexander', 'Claude + Claude Code', 'Casos, ejecución y reporte', 'SI.5', 'A01B6E'],
  ['cohete', 'Entrega', 'Alexander', 'Claude Code', 'Matriz y PR a producción', 'SI.6 · PM.4', ROJO],
];
const paso = (W - 2 * M - 2.2) / 4;
s.addShape(pres.shapes.LINE, { x: M + 1.1, y: 2.2, w: W - 2 * M - 2.2, h: 0, line: { color: LINEA, width: 2.5, dashType: 'dash' } });
fases.forEach(([i, f, p, ia, e, iso, c], k) => {
  const cx = M + 1.1 + k * paso;
  iconoCirculo(s, i, cx - 0.55, 1.65, 1.1, c);
  T(s, `${k + 1}. ${f}`, { x: cx - 1.15, y: 2.9, w: 2.3, h: 0.45, fontSize: 18, bold: true, color: AZUL, align: 'center' });
  tarjeta(s, cx - 1.12, 3.45, 2.24, 2.75);
  T(s, [br('Responsable', { fontSize: 11, color: GRIS }), br(p, { fontSize: 16, bold: true }), br(' ', { fontSize: 5 }),
    br('IA que asiste', { fontSize: 11, color: GRIS }), br(ia, { fontSize: 14, bold: true, color: c }), br(' ', { fontSize: 5 }),
    br('Entregable', { fontSize: 11, color: GRIS }), run(e, { fontSize: 13 })], { x: cx - 0.95, y: 3.6, w: 1.9, h: 2.5 });
  etiqueta(s, `ISO ${iso}`, cx - 0.85, 6.33, 1.7, CLARO, AZUL, 11);
});
s.addNotes('Alexander (6 min). Cinco fases: cada una con responsable, IA que asiste, entregable y su proceso de ISO 29110. Nada pasa de una fase a otra sin aprobación humana.');

// ═════════════ 5 · FLUJO DE RAMAS ═════════════
s = nueva('Solo titulo', 'Flujo de ramas y quién aprueba cada release');
const seg = (W - 2 * M - 1.6) / 3;
s.addShape(pres.shapes.LINE, { x: M + 0.8, y: 2.1, w: W - 2 * M - 1.6, h: 0, line: { color: LINEA, width: 4 } });
[['feature', '0F7A5A'], ['desarrollo', '475569'], ['certificacion', MORADO], ['produccion', INDIGO]].forEach(([r, c], k) => {
  const cx = M + 0.8 + k * seg;
  iconoCirculo(s, 'rama', cx - 0.42, 1.68, 0.84, c);
  T(s, r, { x: cx - 1.2, y: 2.6, w: 2.4, h: 0.4, fontSize: 15, bold: true, color: c, align: 'center', fontFace: MONO });
});
[['PR 1 · abre Frank', 'Cursor redacta la descripción del PR', 'No requiere (como hoy)', GRIS],
 ['PR 2 · abre Frank', 'Cursor resume el pase y qué probar', 'Aprueba QA (Alexander)', MORADO],
 ['PR 3 · abre Alexander', 'Claude Code arma reporte, matriz y notas', 'Aprueba Soporte', ROJO]].forEach(([t, ia, ap, c], k) => {
  const x = M + 0.8 + k * seg + 0.18, w = seg - 0.36;
  tarjeta(s, x, 3.25, w, 2.35);
  T(s, t, { x: x + 0.25, y: 3.4, w: w - 0.5, h: 0.4, fontSize: 16, bold: true, color: AZUL });
  T(s, ia, { x: x + 0.25, y: 3.85, w: w - 0.5, h: 0.85, fontSize: 14 });
  etiqueta(s, ap, x + 0.25, 4.95, w - 0.5, c, 'FFFFFF', 13);
});
T(s, [run('Mismo proceso, mismos aprobadores. '), kw('La IA no revisa ni aprueba PR', { color: AZUL }), run(': ayuda a construir, documentar y probar.')],
  { x: M, y: 6.0, w: W - 2 * M, h: 0.5, fontSize: 17 });
s.addNotes('Alexander. Flujo actual: feature → desarrollo → certificacion → produccion. QA aprueba el release a certificación y Soporte el de producción. Si QA encuentra un error, la IA redacta el bug y el cambio vuelve a pasar por desarrollo y certificacion.');

// ═════════════ 6 · EL CASO ═════════════
s = nueva('Solo titulo', 'El caso: RF-VTA-12 · Favoritos en Nueva Venta');
T(s, [br('El problema del cliente', { bold: true, color: AZUL, fontSize: 17 }),
  run('En horas punta, el cajero busca los mismos productos en cada venta: 10 a 15 segundos por producto (acta 012-2026).', { fontSize: 15 })],
  { x: M, y: 1.6, w: 5.75, h: 1.2 });
[['12.1', 'Barra en Nueva Venta'], ['12.2', 'Estrella del buscador'], ['12.3', 'Máximo 5 y mensaje'], ['12.4', 'Por usuario y persistentes'],
 ['12.5', 'Clic suma en la línea'], ['12.6', 'Desactivado no vuelve'], ['12.7', 'Solo Nueva Venta'], ['12.8', 'Sin permiso nuevo']].forEach(([n, r], k) => {
  const x = M + (k % 2) * 2.92, y = 3.0 + Math.floor(k / 2) * 0.88;
  tarjeta(s, x, y, 2.78, 0.74, { fill: CLARO, line: CLARO, sombra: false });
  T(s, [run(`${n}  `, { bold: true, color: MORADO }), run(r)], { x: x + 0.15, y, w: 2.55, h: 0.74, fontSize: 13, valign: 'middle' });
});
captura(s, cap('CP-001.png'), 6.75, 1.6, 5.98, 5.0, 'Barra de favoritos en Nueva Venta');
s.addNotes('Caso de complejidad media: base de datos, backend .NET y frontend Angular, con 8 reglas claras y fáciles de probar. Acta simulada, cliente ficticio Minimarket Demo S.A.C.');

// ═════════════ 7-10 · ANDREA ═════════════
seccion('01 · Andrea · Requisitos y diseño');
separador('01', 'Requisitos, ERS y diseño', 'Andrea · ChatGPT + Codex', 'ISO 29110 PM.1 · SI.2 · SI.3', 'documento',
  'Andrea: revisa y ajusta con tu herramienta. Fase de requisitos y diseño.');

s = nueva('Solo titulo', 'Del acta a la historia de usuario');
tarjeta(s, M, 1.6, 4.3, 5.05);
iconoCirculo(s, 'documento', M + 0.3, 1.85, 0.7, INDIGO);
T(s, [br('Acta 012-2026', { bold: true, color: AZUL, fontSize: 17 }), run('20/11/2026 · Minimarket Demo', { fontSize: 12, color: GRIS })], { x: M + 1.15, y: 1.85, w: 3.0, h: 0.75 });
[['6', 'acuerdos', 'Barra · máximo 5 · por cajero · clic suma · sin desactivados · solo Venta'],
 ['3', 'pendientes que la IA marcó', 'Orden de la barra · sucursales · cómo marcar'],
 ['2', 'borradores con ChatGPT', 'ERS_v1.md e historia.md, adjuntos al PBI']].forEach(([n, t, d], k) => {
  const y = 2.85 + k * 1.22;
  T(s, n, { x: M + 0.3, y, w: 0.75, h: 1.0, fontSize: 40, bold: true, color: [MORADO, ROJO, INDIGO][k], valign: 'top' });
  T(s, [br(t, { bold: true, color: AZUL, fontSize: 15 }), run(d, { fontSize: 12.5 })], { x: M + 1.1, y: y + 0.08, w: 3.0, h: 1.1 });
});
s.addShape(pres.shapes.RIGHT_ARROW, { x: 5.08, y: 3.85, w: 0.55, h: 0.45, fill: { color: NARANJA }, line: { color: NARANJA } });
tarjeta(s, 5.8, 1.6, 6.93, 5.05);
T(s, [br('Historia de usuario · PBI 13963', { bold: true, color: AZUL, fontSize: 17 }),
  run('Como ', { bold: true }), run('cajero '), run('quiero ', { bold: true }), run('una barra con mis 5 favoritos en Nueva Venta '),
  run('para ', { bold: true }), run('agregarlos con un clic y reducir las colas.')], { x: 6.1, y: 1.8, w: 6.4, h: 1.3, fontSize: 15 });
['CA-1 Barra: orden y vacío', 'CA-2 Marcar y desmarcar', 'CA-3 Límite de 5', 'CA-4 Usuario y sucursales',
 'CA-5 Clic suma 1', 'CA-6 Desactivados', 'CA-7 Solo Nueva Venta', 'CA-8 Sin permiso nuevo'].forEach((c, k) => {
  const x = 6.1 + (k % 2) * 3.2, y = 3.25 + Math.floor(k / 2) * 0.78;
  tarjeta(s, x, y, 3.05, 0.62, { fill: CLARO, line: CLARO, sombra: false });
  T(s, c, { x: x + 0.15, y, w: 2.85, h: 0.62, fontSize: 13, valign: 'middle', bold: true, color: INDIGO });
});
s.addNotes('Andrea: revisa y ajusta con tu herramienta. Con ChatGPT, del acta salió el primer borrador (ERS_v1.md e historia.md, adjuntos al PBI) con 5 requisitos y 3 pendientes: orden de la barra, sucursales y cómo marcar. Resueltos con el cliente, quedó la historia con 8 criterios Dado / Cuando / Entonces.');

s = nueva('Solo titulo', 'ERS RF-VTA-12 y diseño técnico');
tabla(s, [['Regla', 'Qué exige'], ['12.1', 'Barra en Nueva Venta, orden de alta'], ['12.2', 'Marcar o desmarcar con la estrella'], ['12.3', 'Máximo 5 y mensaje'],
  ['12.4', 'Por usuario, persistentes, todas las sucursales'], ['12.5', 'Clic agrega 1 o suma en la línea'], ['12.6', 'Desactivado se quita y no vuelve'],
  ['12.7', 'Solo Nueva Venta'], ['12.8', 'Sin permiso nuevo']], [0.9, 4.75], { y: 1.6, fontSize: 13, rowH: 0.55, negritaCol0: true });
[['bd', 'Tabla', 'dbo.UsuarioArticuloFavorito', 'PrincipalId · IdArticulo · FechaAlta · único por usuario y artículo'],
 ['servidor', '3 endpoints', 'GET · POST · DELETE', 'api/v1/ventas/favoritos'],
 ['pantalla', 'Componente', 'ventas-favoritos-bar', 'Barra en Nueva Venta y estrella en el buscador']].forEach(([i, t, sub, d], k) => {
  const y = 1.6 + k * 1.72; tarjeta(s, 6.55, y, 6.18, 1.52);
  iconoCirculo(s, i, 6.8, y + 0.3, 0.9, [INDIGO, MORADO, ROJO][k]);
  T(s, [br(t, { bold: true, color: AZUL, fontSize: 16 }), br(sub, { fontFace: MONO, fontSize: 13, color: MORADO }), run(d, { fontSize: 12, color: GRIS })],
    { x: 7.95, y: y + 0.2, w: 4.6, h: 1.2 });
});
s.addNotes('Andrea: revisa y ajusta con tu herramienta. Cada regla del ERS v1.8 corresponde a un criterio de la historia. Con Codex, el diseño siguió los patrones del proyecto: una tabla por usuario, tres endpoints y un componente Angular.');

s = nueva('Captura completa', 'Registro en Azure DevOps');
captura(s, cap('ado-02-pbi-13963.png'), M, 1.6, 8.6, 5.05, 'PBI 13963 en Azure DevOps');
s.addText([br('PBI 13963', { bold: true, color: MORADO }), br(' ', { fontSize: 6 }),
  br('Historia, 8 criterios y tareas 13964 a 13966.'), br(' ', { fontSize: 6 }),
  br('Development: los 6 PR del flujo, todos Completed.'), br(' ', { fontSize: 6 }),
  run('Estado final: '), run('Done', { bold: true, color: VERDE })], { placeholder: 'nota' });
s.addNotes('Andrea: revisa y ajusta con tu herramienta. El PBI se registró en Azure DevOps vía MCP, previa aprobación del borrador. Desde aquí se ven la historia, los criterios, las tareas, los PR y los casos de prueba vinculados.');

// ═════════════ 11-13 · FRANK ═════════════
seccion('02 · Frank · Construcción');
separador('02', 'Construcción y pruebas unitarias', 'Frank · Cursor', 'ISO 29110 SI.4', 'codigo',
  'Frank: revisa y ajusta con tu herramienta. Fase de construcción.');

s = nueva('Solo titulo', 'Cómo está construido');
[['capas', 'CQRS sin MediatR', [br('Agregar · Quitar · GetFavoritos'), br('Controlador → handler, sin dispatcher'), run('Validadores FluentValidation', { color: GRIS })], INDIGO],
 ['check', 'Result Pattern', [br('Límite → 409 · inactivo → 404'), br('ids 0 o -1 → 400 (validador)'), run('Errores de negocio sin excepciones', { color: GRIS })], MORADO],
 ['bd', 'Alta atómica', [br('INSERT … WHERE COUNT(*) < 5', { fontFace: MONO, fontSize: 13 }), br('WITH (UPDLOCK, HOLDLOCK)', { fontFace: MONO, fontSize: 13 }), run('Nunca pasa de 5, aunque haya dos pestañas', { color: GRIS })], '3A1780'],
 ['pantalla', 'Componente Angular', [br('ventas-favoritos-bar · signals'), br('Clic suma en la misma línea'), run('Estrella sin cerrar el buscador', { color: GRIS })], ROJO]].forEach(([i, t, d, c], k) => {
  const x = M + (k % 2) * 6.13, y = 1.6 + Math.floor(k / 2) * 2.55;
  tarjeta(s, x, y, 5.93, 2.3);
  iconoCirculo(s, i, x + 0.35, y + 0.4, 1.0, c);
  T(s, t, { x: x + 1.6, y: y + 0.35, w: 4.1, h: 0.5, fontSize: 19, bold: true, color: AZUL });
  T(s, d, { x: x + 1.6, y: y + 0.95, w: 4.1, h: 1.2, fontSize: 15 });
});
s.addNotes('Frank: revisa y ajusta con tu herramienta. Backend .NET con Clean Architecture y CQRS (sin MediatR), Result Pattern para los errores de negocio y un INSERT condicional atómico que impide pasar de 5 aunque haya dos pestañas. Frontend Angular 21 con signals.');

s = nueva('Solo titulo', 'Commits, PR y pruebas unitarias');
T(s, 'Hackathon-Back-PV · rama produccion', { x: M, y: 1.5, w: 7.6, h: 0.35, fontSize: 13, bold: true, color: MORADO });
captura(s, cap('ado-08-commits-back.png'), M, 1.9, 7.6, 2.15, 'Commits del Back en produccion', true);
T(s, 'Hackathon-Front-PV · rama produccion', { x: M, y: 4.25, w: 7.6, h: 0.35, fontSize: 13, bold: true, color: MORADO });
captura(s, cap('ado-09-commits-front.png'), M, 4.65, 7.6, 2.15, 'Commits del Front en produccion', true);
[['565/565', 'pruebas unitarias en verde', VERDE], ['19', 'pruebas de favoritos (Vitest)', MORADO], ['#13964 · #13965 · #13966', 'commits vinculados a las tareas', AZUL]].forEach(([n, l, c], k) => {
  const y = 1.6 + k * 1.72; tarjeta(s, 8.7, y, 4.03, 1.52, { fill: CLARO, line: CLARO, sombra: false });
  T(s, n, { x: 8.95, y: y + 0.12, w: 3.6, h: 0.8, fontSize: k === 2 ? 18 : 34, bold: true, color: c, valign: 'middle' });
  T(s, l, { x: 8.95, y: y + 0.92, w: 3.6, h: 0.45, fontSize: 13, color: GRIS });
});
s.addNotes('Frank: revisa y ajusta con tu herramienta. Cada commit menciona su tarea (#13964 BD, #13965 Backend, #13966 Frontend) y queda vinculado a la historia. PR 11314 y 11315 a desarrollo con descripción redactada por Cursor; npm test 565/565.');

// ═════════════ 14-22 · ALEXANDER ═════════════
seccion('03 · Alexander · QA y entrega');
separador('03', 'QA y pase a producción', 'Alexander · Claude · Claude Code · MCP · Playwright · Vitest', 'ISO 29110 SI.5 · SI.6', 'calidad',
  'Mi trabajo: comprobar que lo construido cumple lo que pidió el cliente y entregarlo con evidencia. Uso Claude, Claude Code con el MCP de Azure DevOps, Playwright y Vitest. La regla de oro: la IA propone, QA decide.');

// Etiqueta con la herramienta usada en cada diapositiva de la sección.
function herramienta(s, texto, icono) {
  const w = 0.42 + texto.length * 0.085;
  const x = W - M - w, y = 1.17;
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h: 0.32, rectRadius: 0.16, fill: { color: 'F1ECFA' }, line: { color: 'D9CDEE', width: 0.75 } });
  s.addShape(pres.shapes.OVAL, { x: x + 0.05, y: y + 0.03, w: 0.26, h: 0.26, fill: { color: MORADO }, line: { color: MORADO } });
  s.addImage({ path: ico(icono, 'blanco'), x: x + 0.09, y: y + 0.07, w: 0.18, h: 0.18 });
  T(s, texto, { x: x + 0.36, y, w: w - 0.42, h: 0.32, fontSize: 11, bold: true, color: MORADO, valign: 'middle' });
}

// ── Mi stack de QA con IA ──
s = nueva('Solo titulo', 'Mi stack de QA con IA');
const stack = [
  ['claude', 'Claude', 'Diseña los casos desde el ERS y redacta reporte y bug', '39 casos', INDIGO],
  ['claudecode', 'Claude Code', 'Lee el código, corre pruebas, escribe scripts y arma la evidencia', 'Guía QA + matriz', '3A1780'],
  ['mcp', 'MCP de Azure DevOps', 'Registra comentarios, bug, resultados y PR con mi usuario', 'Bug 13978 · 2 PR', MORADO],
  ['playwright', 'Playwright', 'Prueba la pantalla real como un cajero, con API simulada', '7/7 en 24 s', ROJO],
  ['vitest', 'Vitest', 'Ejecuta las pruebas unitarias del Front en la rama de QA', '565/565', 'A01B6E'],
  ['testplans', 'Azure Test Plans', 'Casos y resultados ligados a la historia (Tested By)', '6 Passed · 2 Blocked', AZUL],
];
stack.forEach(([i, n, d, r, c], k) => {
  const y = 1.55 + k * 0.84;
  tarjeta(s, M, y, 7.05, 0.74, { fill: k % 2 ? 'FFFFFF' : CLARO, line: k % 2 ? LINEA : CLARO, sombra: false, radio: 0.1 });
  iconoCirculo(s, i, M + 0.12, y + 0.08, 0.58, c);
  T(s, [br(n, { bold: true, color: AZUL, fontSize: 14 }), run(d, { fontSize: 11.5 })], { x: M + 0.85, y: y + 0.05, w: 4.15, h: 0.66, valign: 'middle' });
  T(s, r, { x: M + 5.05, y, w: 1.9, h: 0.74, fontSize: 13, bold: true, color: c === 'A01B6E' ? VERDE : c, align: 'right', valign: 'middle' });
});
T(s, 'Acciones reales de la IA en Azure DevOps', { x: 7.95, y: 1.5, w: 4.78, h: 0.35, fontSize: 14, bold: true, color: MORADO });
captura(s, path.join(IMG, 'consola-mcp.png'), 7.95, 1.92, 4.78, 3.9, 'Acciones de Claude Code en Azure DevOps', true);
tarjeta(s, 7.95, 4.85, 4.78, 0.6, { fill: CLARO, line: CLARO, sombra: false });
T(s, [kw('La IA propone, QA decide', { color: AZUL }), run(': cada escritura la aprobé yo')], { x: 7.95, y: 4.85, w: 4.78, h: 0.6, fontSize: 14, align: 'center', valign: 'middle' });
tarjeta(s, 7.95, 5.6, 4.78, 0.89, { fill: INDIGO, line: INDIGO, sombra: false });
T(s, [br('Evidencia generada', { bold: true, color: NARANJA, fontSize: 13 }), run('Guía QA de 24 páginas · 9 capturas de Azure DevOps · 7 tarjetas de Playwright', { color: 'FFFFFF', fontSize: 12 })],
  { x: 8.2, y: 5.62, w: 4.4, h: 0.85, valign: 'middle' });
s.addNotes('Estas son las herramientas de mi fase. Claude para diseñar los casos desde el ERS y redactar. Claude Code para trabajar sobre el código: leer, correr pruebas, escribir los scripts y armar la evidencia. Con el MCP de Azure DevOps registra en Azure DevOps con mi usuario. Playwright prueba la pantalla real como un cajero. Vitest ejecuta las pruebas unitarias. Y Azure Test Plans guarda casos y resultados. A la derecha está el registro real de lo que hizo la IA en Azure DevOps; cada escritura la aprobé yo antes.');

// ── Diseño de pruebas: del ERS al caso ──
s = nueva('Solo titulo', 'Diseño de pruebas: del ERS al caso');
herramienta(s, 'Claude', 'claude');
// Cadena de origen
[['documento', 'Acta 012-2026', 'acuerdos del cliente', INDIGO], ['libro', 'ERS v1.8', 'reglas 12.1 a 12.8', '3A1780'],
 ['lista', 'Historia PBI 13963', 'criterios CA-1 a CA-8', MORADO], ['prueba', 'Casos de prueba', '39 casos · Test Plans', ROJO]].forEach(([i, t, d, c], k) => {
  const x = M + k * 3.1;
  tarjeta(s, x, 1.62, 2.75, 0.9, { fill: CLARO, line: CLARO, sombra: false });
  iconoCirculo(s, i, x + 0.14, 1.73, 0.68, c);
  T(s, [br(t, { bold: true, color: AZUL, fontSize: 14 }), run(d, { fontSize: 12, color: GRIS })], { x: x + 0.92, y: 1.65, w: 1.8, h: 0.84, valign: 'middle' });
  if (k < 3) s.addShape(pres.shapes.RIGHT_ARROW, { x: x + 2.8, y: 1.9, w: 0.26, h: 0.32, fill: { color: NARANJA }, line: { color: NARANJA } });
});
// Ejemplo criterio → caso
T(s, [run('Ejemplo: ', { bold: true, color: MORADO }), run('criterio CA-3.b → caso CP-012', { bold: true, color: AZUL })], { x: M, y: 2.8, w: 7.4, h: 0.4, fontSize: 15 });
s.addTable([
  [{ text: '', options: { fill: { color: INDIGO } } }, { text: 'Criterio CA-3.b (historia)', options: { bold: true, color: 'FFFFFF', fill: { color: INDIGO } } },
   { text: 'Caso CP-012 (Test Plans)', options: { bold: true, color: 'FFFFFF', fill: { color: INDIGO } } }],
  [{ text: 'Dado', options: { bold: true, color: MORADO } }, { text: 'un cajero que ya tiene 5 favoritos' }, { text: 'Precondición: cajero.demo1 con P1 a P5; P6 activo y no favorito' }],
  [{ text: 'Cuando', options: { bold: true, color: MORADO } }, { text: 'intenta marcar un sexto producto' }, { text: 'Pasos: buscar "Fideos" y pulsar la estrella de P6' }],
  [{ text: 'Entonces', options: { bold: true, color: MORADO } }, { text: 've el mensaje, no se agrega y sus 5 no cambian' }, { text: 'Esperado: "Máximo 5 favoritos…"; la barra sigue con P1 a P5' }],
], { x: M, y: 3.28, w: 7.4, colW: [1.15, 2.75, 3.5], rowH: [0.42, 0.95, 0.95, 0.95], fontFace: FONT, fontSize: 13, color: TEXTO, valign: 'middle',
  border: { type: 'solid', pt: 0.75, color: LINEA }, margin: [0.04, 0.1, 0.04, 0.1] });
// Técnicas y totales
tarjeta(s, 8.3, 2.8, 4.43, 1.3, { fill: INDIGO, line: INDIGO });
T(s, '39', { x: 8.55, y: 2.83, w: 1.45, h: 1.25, fontSize: 52, bold: true, color: 'FFFFFF', valign: 'middle' });
T(s, [br('casos para 8 reglas', { fontSize: 14, color: 'FFFFFF', bold: true }), run('0 reglas sin caso · suite de demo: 1 por regla (8)', { fontSize: 12, color: LILA })],
  { x: 10.0, y: 2.83, w: 2.6, h: 1.25, valign: 'middle' });
T(s, 'Valores límite del máximo de 5', { x: 8.3, y: 4.3, w: 4.43, h: 0.35, fontSize: 14, bold: true, color: AZUL });
[['0', 'vacía', INDIGO], ['4', 'entra', MORADO], ['5', 'lleno', MORADO], ['6', 'rechaza', ROJO]].forEach(([n, l, c], k) => {
  const x = 8.4 + k * 1.1;
  s.addShape(pres.shapes.OVAL, { x, y: 4.72, w: 0.62, h: 0.62, fill: { color: c }, line: { color: c } });
  T(s, n, { x, y: 4.72, w: 0.62, h: 0.62, fontSize: 19, bold: true, color: 'FFFFFF', align: 'center', valign: 'middle' });
  T(s, l, { x: x - 0.2, y: 5.38, w: 1.02, h: 0.3, fontSize: 11.5, align: 'center' });
});
tarjeta(s, 8.3, 5.8, 4.43, 0.84, { fill: CLARO, line: CLARO, sombra: false });
T(s, [br('Partición de equivalencia', { bold: true, color: AZUL, fontSize: 13 }), run('activo o desactivado · Venta o Pedidos · Factura o Boleta', { fontSize: 11.5 })],
  { x: 8.5, y: 5.84, w: 4.1, h: 0.78, valign: 'middle' });
s.addNotes('La IA no inventa las pruebas. La cadena es: el acta del cliente, el ERS con 8 reglas, la historia con 8 criterios de aceptación y, de ahí, los casos. Ejemplo: el criterio CA-3.b dice "Dado un cajero con 5 favoritos, Cuando intenta un sexto, Entonces ve el mensaje y no se agrega". El Dado se convierte en la precondición con datos ficticios, el Cuando en los pasos y el Entonces en el resultado esperado. Luego aplico valores límite (0, 4, 5 y 6) y partición de equivalencia para cubrir los bordes: así salen 39 casos, ninguna regla sin caso. Para la demo elegí uno por regla. Cada caso indica en Azure DevOps de qué criterio sale, y yo lo revisé antes de que se registrara.');

// ── Test Plans ──
s = nueva('Solo titulo', 'Test Plans en Azure DevOps');
herramienta(s, 'Claude Code + MCP · Test Plans', 'mcp');
T(s, 'Registro · 8 Test Case con Tested By', { x: M, y: 1.55, w: 5.95, h: 0.4, fontSize: 15, bold: true, color: MORADO });
captura(s, cap('ado-01-test-plans-define.png'), M, 2.02, 5.95, 3.65, 'Suite 13977, pestaña Define', true);
T(s, 'Ejecución · 6 Passed y 2 Blocked', { x: 6.78, y: 1.55, w: 4.0, h: 0.4, fontSize: 15, bold: true, color: MORADO });
captura(s, cap('ado-03-test-plans-execute.png'), 6.78, 2.02, 5.95, 3.65, 'Suite 13977, pestaña Execute', true);
T(s, [run('Plan 13975 · suite 13977 · cada caso con su '), kw('comentario de evidencia'), run(', registrado por Claude Code + MCP.')],
  { x: M, y: 5.35, w: W - 2 * M, h: 0.6, fontSize: 16 });
[['8', 'Test Case vinculados al PBI', INDIGO], ['6', 'Passed', VERDE], ['2', 'Blocked: requieren BD', AMBAR]].forEach(([n, l, c], k) => {
  const x = M + k * 4.13; tarjeta(s, x, 6.0, 3.83, 0.72, { fill: CLARO, line: CLARO, sombra: false });
  T(s, [run(n + '  ', { fontSize: 22, bold: true, color: c }), run(l, { fontSize: 14 })], { x: x + 0.3, y: 6.0, w: 3.4, h: 0.72, valign: 'middle' });
});
s.addNotes('Los casos quedan ligados al PBI con Tested By. Claude Code los registró con el MCP de Azure DevOps y dejó el resultado y la evidencia en cada uno. CP-028 y CP-037 quedan Blocked porque requieren base de datos.');

// ── Playwright: cómo funciona ──
s = nueva('Solo titulo', 'Playwright: así prueba la pantalla real');
herramienta(s, 'Playwright + Edge', 'playwright');
[['terminal', 'Script'], ['ojo', 'Edge + Front real'], ['servidor', 'API simulada'], ['lista', 'Verificación'], ['camara', 'Tarjeta de evidencia']].forEach(([i, t], k) => {
  const x = M + 0.2 + k * 2.47;
  iconoCirculo(s, i, x + 0.45, 1.6, 0.85, [INDIGO, '3A1780', MORADO, 'A01B6E', ROJO][k]);
  T(s, t, { x: x - 0.15, y: 2.5, w: 2.05, h: 0.4, fontSize: 13, bold: true, color: AZUL, align: 'center' });
  if (k < 4) s.addShape(pres.shapes.RIGHT_ARROW, { x: x + 1.55, y: 1.87, w: 0.55, h: 0.3, fill: { color: NARANJA }, line: { color: NARANJA } });
});
captura(s, path.join(IMG, 'codigo-playwright.png'), M, 3.15, 7.75, 3.5, 'Fragmento real del script Playwright', true);
[['Pantalla real', 'El mismo Front de certificación que va a producción.'], ['Como un cajero', 'Escribe, hace clic y lee la pantalla; no es una maqueta.'], ['Sin base de datos', 'page.route responde la API con datos ficticios y las reglas del ERS.']].forEach(([t, d], k) => {
  const y = 3.15 + k * 1.15; tarjeta(s, 8.65, y, 4.08, 1.0, { fill: CLARO, line: CLARO, sombra: false });
  T(s, [br(t, { bold: true, color: AZUL, fontSize: 15 }), run(d, { fontSize: 12.5 })], { x: 8.9, y: y + 0.1, w: 3.7, h: 0.85 });
});
s.addNotes('Playwright es una herramienta de Microsoft que abre un navegador de verdad, en este caso Edge, y lo maneja solo: escribe, hace clic y lee la pantalla, como un cajero. Anoche no había VPN a la base de datos. Con page.route, el script intercepta cada llamada a la API y responde con datos ficticios, aplicando las reglas del ERS; por ejemplo, el máximo de 5 devuelve el mensaje exacto del acta. Así probé la pantalla real sin tocar ninguna base de datos. Lo que depende de la base de datos real quedó Blocked.');

// ── Playwright: resultado ──
s = nueva('Solo titulo', 'Playwright: 7 de 7 verificaciones en 24 segundos');
herramienta(s, 'Playwright + Edge', 'playwright');
captura(s, path.join(IMG, 'consola-playwright.png'), M, 1.65, 6.0, 1.8, 'Salida real de la suite Playwright', true);
[['7/7', 'verificaciones', VERDE], ['24 s', 'toda la suite', INDIGO], ['7', 'tarjetas de evidencia', MORADO]].forEach(([n, l, c], k) => {
  const x = M + k * 2.05; tarjeta(s, x, 3.95, 1.9, 1.45, { fill: CLARO, line: CLARO, sombra: false });
  T(s, n, { x: x + 0.2, y: 4.02, w: 1.6, h: 0.75, fontSize: 32, bold: true, color: c, valign: 'middle' });
  T(s, l, { x: x + 0.2, y: 4.8, w: 1.6, h: 0.5, fontSize: 12.5 });
});
tarjeta(s, M, 5.65, 6.0, 0.95, { fill: '0F1029', line: '0F1029', sombra: false, radio: 0.1 });
T(s, [br('En vivo:', { fontFace: FONT, fontSize: 11, color: LILA }), run('node casos-rf-vta-12.js', { fontFace: MONO, fontSize: 15, color: NARANJA, bold: true })],
  { x: M + 0.3, y: 5.72, w: 5.5, h: 0.8, valign: 'middle' });
captura(s, cap('CP-012.png'), 6.95, 1.65, 2.82, 2.42, 'Tarjeta CP-012', true);
captura(s, cap('CP-022.png'), 9.91, 1.65, 2.82, 2.42, 'Tarjeta CP-022', true);
[['CP-012 · RF-VTA-12.3', 'El 6.º favorito muestra el mensaje del acta y no se agrega.'], ['CP-022 · RF-VTA-12.5', 'Dos clics: una sola línea, cantidad 2, total S/ 9.00.']].forEach(([t, d], k) => {
  const x = 6.95 + k * 2.96; tarjeta(s, x, 4.35, 2.82, 2.25);
  T(s, [br(t, { bold: true, color: MORADO, fontSize: 13 }), br(' ', { fontSize: 5 }), br(d, { fontSize: 13 }), br(' ', { fontSize: 5 }), run('Passed', { bold: true, color: VERDE, fontSize: 13 })],
    { x: x + 0.2, y: 4.5, w: 2.45, h: 2.0 });
});
s.addNotes('Resultado real de hoy: 7 de 7 verificaciones en 24 segundos, y una tarjeta de evidencia por caso: recorte real de la pantalla con lo verificado resaltado, lo esperado y lo obtenido. Ejemplos: CP-012, el sexto favorito, y CP-022, el clic que suma sin duplicar la línea. Si hay tiempo, lo corro en vivo con node casos-rf-vta-12.js.');

// ── Resultados ──
s = nueva('Solo titulo', 'Resultados de QA');
herramienta(s, 'Claude Code · revisión de código', 'claudecode');
tarjeta(s, M, 1.6, 3.6, 3.55, { fill: INDIGO, line: INDIGO });
T(s, [br('6 / 8', { fontSize: 58, bold: true, color: 'FFFFFF' }), br('casos Passed · 75 %', { fontSize: 17, color: 'FFFFFF' }), br(' ', { fontSize: 8 }),
  run('2 Blocked: requieren base de datos', { fontSize: 14, bold: true, color: NARANJA })], { x: M + 0.3, y: 1.75, w: 3.1, h: 3.3, valign: 'middle' });
captura(s, cap('ado-04-bug-13978.png'), 4.5, 1.6, 8.23, 3.55, 'Bug 13978 en Azure DevOps');
[['alerta', 'Hallazgo antes de producción · Bug 13978', 'El buscador exige PuntoDeVenta: un cajero con solo CrearFactura/CrearBoleta no podría usar favoritos (CA-8).', AMBAR],
 ['bug', 'Bug detectado con IA · corregido', 'Ids 0 y -1 respondían 404 en vez de 400: lo encontraron las pruebas de valores límite inválidos.', VERDE]].forEach(([i, t, d, c], k) => {
  const x = M + k * 6.13; tarjeta(s, x, 5.35, 5.93, 1.35);
  iconoCirculo(s, i, x + 0.25, 5.6, 0.85, c);
  T(s, [br(t, { bold: true, color: AZUL, fontSize: 14 }), run(d, { fontSize: 12 })], { x: x + 1.3, y: 5.45, w: 4.5, h: 1.2 });
});
s.addNotes('6 de 8 casos pasaron (75 %); 2 requieren base de datos y quedaron pendientes; QA detectó un riesgo de permisos antes de producción. Lo encontré revisando el código del backend con Claude Code: el buscador exige PuntoDeVenta (Bug 13978, vinculado al PBI y al CP-037). Y el bug de ids 0 y -1, ya corregido. Recomendación: aprobar con reservas.');

// ── Matriz ──
s = nueva('Tabla', 'Matriz de trazabilidad');
herramienta(s, 'Claude Code + MCP', 'mcp');
s.addText('Regla ERS → criterio → caso → código → resultado: la evidencia de ISO 29110 sin armarla a mano', { placeholder: 'bajada' });
tabla(s, [['Regla ERS', 'Criterio', 'Caso', 'Commit / PR', 'Resultado'],
  ['RF-VTA-12.1', 'CA-1', 'CP-001', 'Back f5e1fe6 (11314) · Front f79a9f7 (11315)', 'Passed'],
  ['RF-VTA-12.2', 'CA-2', 'CP-004', 'Back f5e1fe6 (11314) · Front f79a9f7 (11315)', 'Passed'],
  ['RF-VTA-12.3', 'CA-3', 'CP-012', 'Back f5e1fe6 (11314) · Front f79a9f7 (11315)', 'Passed'],
  ['RF-VTA-12.4', 'CA-4', 'CP-016', 'Back f5e1fe6 (11314)', 'Passed'],
  ['RF-VTA-12.5', 'CA-5', 'CP-022', 'Front f79a9f7 (11315)', 'Passed'],
  ['RF-VTA-12.6', 'CA-6', 'CP-028', 'Back f5e1fe6 (11314)', 'Blocked'],
  ['RF-VTA-12.7', 'CA-7', 'CP-032', 'Front f79a9f7 (11315)', 'Passed'],
  ['RF-VTA-12.8', 'CA-8', 'CP-037', 'Back f5e1fe6 (11314) · Bug 13978', 'Blocked']],
  [1.75, 1.15, 1.15, 6.2, 1.88], { y: 2.0, fontSize: 14, rowH: 0.5, colores: { Passed: VERDE, Blocked: AMBAR }, negritaCol0: true });
s.addNotes('La matriz responde: ¿se cumplió todo lo pedido y dónde está la prueba? Claude Code la armó leyendo ERS, PBI, casos, commits y PR desde Azure DevOps con el MCP. 6 reglas con prueba aprobada; 12.6 y 12.8 pendientes de base de datos.');

// ── Entrega ──
s = nueva('Solo titulo', 'Entrega: de certificación a producción');
herramienta(s, 'Claude Code + MCP · Azure Repos', 'mcp');
captura(s, cap('ado-05-pr-11324-produccion.png'), M, 1.65, 7.3, 5.05, 'PR 11324 completado a produccion', true);
[['desarrollo', 'PR 11314 · 11315', 'Integración'], ['certificacion', 'PR 11316 · 11317', 'Aprueba QA'], ['produccion', 'PR 11324 · 11325', 'Aprueba Soporte']].forEach(([r, p, a], k) => {
  const y = 1.65 + k * 1.45; tarjeta(s, 8.3, y, 4.43, 1.25);
  iconoCirculo(s, 'pr', 8.5, y + 0.22, 0.8, [GRIS, MORADO, INDIGO][k]);
  T(s, [br(r, { fontFace: MONO, bold: true, color: AZUL, fontSize: 15 }), br(p, { fontSize: 13 }), run(a, { fontSize: 12, bold: true, color: [GRIS, MORADO, ROJO][k] })],
    { x: 9.5, y: y + 0.12, w: 3.1, h: 1.05 });
});
T(s, 'Notas de versión y resultado de QA generados con Claude Code. Los 6 PR quedaron Completed y el PBI 13963 en Done.', { x: 8.3, y: 6.0, w: 4.43, h: 0.7, fontSize: 12.5, color: GRIS });
s.addNotes('Flujo real en Azure DevOps: cada PR con sus notas de versión y el resultado de QA, generados con Claude Code y creados con el MCP. En el proceso real Soporte aprueba producción; en este proyecto de demo, sin CI/CD, el PR se completó para cerrar el flujo de punta a punta.');

// ═════════════ 23-25 · CIERRE ═════════════
seccion('Cierre');
s = nueva('Solo titulo', 'Skills, AGENTS.md y seguridad');
tabla(s, [['Quién', 'Skill o regla', 'Estandariza'], ['Los tres', 'AGENTS.md', 'Arquitectura, patrones y datos ficticios'],
  ['Andrea', 'historia-de-usuario · requisito-ers', 'Acta → historia y ERS'], ['Andrea', 'diseno-tecnico', 'Diseño según patrones'],
  ['Frank', '.cursor/rules · resumen-pase', 'Patrones .NET/Angular y PR'], ['Alexander', 'casos-de-prueba · reporte-qa', 'Casos y reportes con formato fijo'],
  ['Alexander', 'matriz-trazabilidad', 'Evidencia ISO del PR']], [1.25, 2.85, 2.75], { y: 1.6, fontSize: 12, rowH: 0.62, negritaCol0: true });
[['candado', 'Solo proyecto de demo y datos ficticios'], ['usuarios', 'MCP con tu propia cuenta y áreas limitadas'], ['ojo', 'Borrador antes de crear: la persona aprueba'],
 ['pr', 'La IA no aprueba ni fusiona PR por su cuenta'], ['archivo', 'Prompts y respuestas guardados como evidencia']].forEach(([i, t], k) => {
  const y = 1.6 + k * 1.0; iconoCirculo(s, i, 7.75, y, 0.72, [INDIGO, MORADO, '3A1780', ROJO, AZUL][k]);
  T(s, t, { x: 8.65, y, w: 4.1, h: 0.72, fontSize: 15, valign: 'middle' });
});
s.addNotes('Una skill es una instrucción guardada que la IA sigue siempre igual: el proceso de la empresa queda dentro de la IA. Seguridad: proyecto de demo, datos ficticios, MCP con la cuenta de cada uno y aprobación humana antes de cada escritura.');

s = nueva('Solo titulo', 'Beneficios, costo y siguiente etapa');
[['0', 'licencias nuevas', ROJO], ['565', 'pruebas en ~12 s', MORADO], ['24 s', '7 verificaciones de pantalla', INDIGO], ['1', 'riesgo detectado antes de producción', AMBAR]].forEach(([n, l, c], k) => {
  const x = M + k * 3.08; tarjeta(s, x, 1.6, 2.88, 2.2, { fill: CLARO, line: CLARO, sombra: false });
  T(s, n, { x: x + 0.25, y: 1.75, w: 2.4, h: 1.1, fontSize: 48, bold: true, color: c, valign: 'middle' });
  T(s, l, { x: x + 0.25, y: 2.95, w: 2.45, h: 0.7, fontSize: 15 });
});
T(s, 'Siguiente etapa', { x: M, y: 4.1, w: 6, h: 0.45, fontSize: 18, bold: true, color: AZUL });
[['servidor', 'Pipeline Doctor', 'Diagnostica builds fallidos y propone la corrección.'], ['buscar', 'Prod Detective', 'De un error en producción a su causa en el código.'],
 ['red', 'Multiagentes', 'Orquestación entre agentes, siempre con aprobación humana.']].forEach(([i, t, d], k) => {
  const x = M + k * 4.13; tarjeta(s, x, 4.65, 3.83, 1.55);
  iconoCirculo(s, i, x + 0.3, 4.98, 0.85, [INDIGO, MORADO, ROJO][k]);
  T(s, [br(t, { bold: true, color: AZUL, fontSize: 17 }), run(d, { fontSize: 14 })], { x: x + 1.3, y: 4.8, w: 2.35, h: 1.35 });
});
s.addNotes('Alexander (7 min). Sin costos nuevos: licencias que el equipo ya tiene. Datos medidos: 565 pruebas unitarias en unos 12 segundos y 7 verificaciones de pantalla en 24. Agrega aquí las horas ahorradas por fase si ya las tienes, y el piloto propuesto. Siguiente etapa: Pipeline Doctor, Prod Detective y multiagentes con aprobación humana.');

s = nueva('Portada');
s.addText([run('Gracias'), run(' · ', { color: NARANJA }), run('¿Preguntas?')], { placeholder: 'title' });
s.addText('La IA propone, la persona decide. Mismo proceso, mismos aprobadores, sin costos nuevos.', { placeholder: 'subtitulo' });
s.addText([br('Andrea · Frank · Alexander', { color: 'FFFFFF', bold: true }), run('Hackathon IA · Data Consulting')], { placeholder: 'equipo' });
s.addImage({ path: path.join(IMG, 'hero-portada.png'), x: 7.45, y: 0.55, w: 6.1, h: 6.1, altText: 'Ilustración: robot de IA conectado a las fases del desarrollo' });
s.addNotes('Cierre: 12 minutos de preguntas. Mensaje final: la IA propone, la persona decide.');

// ── escritura, tema e idioma es-PE ──
(async () => {
  await pres.writeFile({ fileName: SALIDA });
  await applyTheme(SALIDA, THEME);
  const JSZip = require(require.resolve('jszip', { paths: [require.resolve('pptxgenjs')] }));
  const zip = await JSZip.loadAsync(fs.readFileSync(SALIDA));
  for (const n of Object.keys(zip.files).filter(n => /^ppt\/.*\.xml$/.test(n))) {
    const x = await zip.file(n).async('string');
    const y = x.replace(/lang="en-US"/g, 'lang="es-PE"').replace(/altLang="en-US"/g, 'altLang="es-PE"');
    if (y !== x) zip.file(n, y);
  }
  fs.writeFileSync(SALIDA, await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' }));
  console.log(`OK ${SALIDA} · ${pres.slides.length} diapositivas`);
})();
