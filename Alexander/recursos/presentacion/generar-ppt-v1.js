// Genera D:\Hackaton\Hackathon_IA_DCP.pptx — presentación del equipo (16:9, identidad visual de dcp.pe).
// Uso: node generar-ppt.js   (si existe ..\logo-dcp.png se usa como logo; si no, va el texto "data consulting")
'use strict';
const fs = require('fs');
const path = require('path');
const pptxgen = require('pptxgenjs');
const { applyTheme } = require('./apply_theme.js');

const RAIZ = path.resolve(__dirname, '../..');
const SALIDA = path.join(RAIZ, 'Hackathon_IA_DCP.pptx');
const LOGO = path.resolve(__dirname, '../logo-dcp.png');
const CAPS = path.resolve(__dirname, '../evidencias/capturas');
const IMG = path.join(__dirname, 'img');

// ── identidad visual ──
const INDIGO = '1B1464', MORADO = '6A1B9A', ROJO = 'E31B3B', AZUL = '0D3B8E', NARANJA = 'F5A623';
const TEXTO = '2B2B2B', GRIS = '6B7280', CLARO = 'F4F5FA', LINEA = 'D9DCE8', VERDE = '15803D', AMBAR = 'B45309';
const FONT = 'Segoe UI';
const THEME = {
  name: 'Data Consulting · Hackathon IA', headFontFace: FONT, bodyFontFace: FONT,
  colors: { dk1: TEXTO, lt1: 'FFFFFF', dk2: INDIGO, lt2: CLARO, accent1: AZUL, accent2: MORADO, accent3: ROJO,
    accent4: NARANJA, accent5: INDIGO, accent6: GRIS, hlink: AZUL, folHlink: MORADO },
};

const pres = new pptxgen();
pres.layout = 'LAYOUT_WIDE'; // 13.333 × 7.5 in
pres.theme = { headFontFace: FONT, bodyFontFace: FONT };
pres.author = 'Equipo Hackathon IA · Data Consulting';
pres.company = 'Data Consulting';
pres.title = 'IA en el ciclo de vida del software · Hackathon IA';

const W = 13.333, M = 0.6;
const hayLogo = fs.existsSync(LOGO);
const pngSize = f => { const b = fs.readFileSync(f); return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) }; };

// ── objetos comunes de los layouts ──
const pie = (color) => [
  { text: { text: 'Hackathon IA · Data Consulting', options: { x: M, y: 7.0, w: 6, h: 0.3, fontFace: FONT, fontSize: 10, color, margin: 0 } } },
];
const numero = color => ({ x: 12.13, y: 7.0, w: 0.6, h: 0.3, fontFace: FONT, fontSize: 10, color, align: 'right' });
function logoObj() {
  if (hayLogo) {
    const { w, h } = pngSize(LOGO); const lw = 2.0, lh = lw * h / w;
    return [{ image: { path: LOGO, x: W - M - lw, y: 0.4, w: lw, h: lh } }];
  }
  return [{ text: { text: 'data consulting', options: { x: W - M - 2.6, y: 0.38, w: 2.6, h: 0.45, fontFace: FONT, fontSize: 18, bold: true, color: 'FFFFFF', align: 'right', margin: 0 } } }];
}
const tituloPH = () => ({ placeholder: { options: { name: 'title', type: 'title', x: M, y: 0.42, w: W - 2 * M, h: 0.85, fontFace: FONT, fontSize: 32, bold: true, color: AZUL, valign: 'middle', align: 'left', margin: 0 }, text: '' } });

pres.defineSlideMaster({
  title: 'Portada', background: { path: path.join(IMG, 'fondo-portada.png') },
  objects: [
    ...logoObj(),
    { placeholder: { options: { name: 'title', type: 'title', x: 0.8, y: 2.15, w: 10.2, h: 1.9, fontFace: FONT, fontSize: 44, bold: true, color: 'FFFFFF', valign: 'bottom', align: 'left', margin: 0 }, text: '' } },
    { placeholder: { options: { name: 'subtitulo', type: 'body', x: 0.8, y: 4.2, w: 10.2, h: 0.7, fontFace: FONT, fontSize: 22, color: 'FFFFFF', valign: 'top', margin: 0 }, text: '' } },
    { placeholder: { options: { name: 'equipo', type: 'body', x: 0.8, y: 5.45, w: 10.2, h: 0.55, fontFace: FONT, fontSize: 16, color: 'E9E3FF', valign: 'top', margin: 0 }, text: '' } },
    ...pie('E9E3FF'),
  ],
  slideNumber: numero('E9E3FF'),
});
pres.defineSlideMaster({
  title: 'Separador', background: { path: path.join(IMG, 'fondo-separador.png') },
  objects: [
    ...logoObj(),
    { placeholder: { options: { name: 'seccion', type: 'body', x: 0.8, y: 2.05, w: 8, h: 0.5, fontFace: FONT, fontSize: 18, bold: true, color: NARANJA, margin: 0 }, text: '' } },
    { placeholder: { options: { name: 'title', type: 'title', x: 0.8, y: 2.6, w: 11.2, h: 1.5, fontFace: FONT, fontSize: 42, bold: true, color: 'FFFFFF', valign: 'top', align: 'left', margin: 0 }, text: '' } },
    { placeholder: { options: { name: 'bajada', type: 'body', x: 0.8, y: 4.25, w: 11.2, h: 1.2, fontFace: FONT, fontSize: 20, color: 'FFFFFF', valign: 'top', margin: 0 }, text: '' } },
    ...pie('E9E3FF'),
  ],
  slideNumber: numero('E9E3FF'),
});
pres.defineSlideMaster({
  title: 'Titulo y contenido', background: { color: 'FFFFFF' },
  objects: [tituloPH(),
    { placeholder: { options: { name: 'body', type: 'body', x: M, y: 1.5, w: W - 2 * M, h: 5.2, fontFace: FONT, fontSize: 18, color: TEXTO, valign: 'top', margin: 0 }, text: '' } },
    ...pie(GRIS)],
  slideNumber: numero(GRIS),
});
pres.defineSlideMaster({
  title: 'Solo titulo', background: { color: 'FFFFFF' },
  objects: [tituloPH(), ...pie(GRIS)], slideNumber: numero(GRIS),
});
pres.defineSlideMaster({
  title: 'Dos columnas', background: { color: 'FFFFFF' },
  objects: [tituloPH(),
    { placeholder: { options: { name: 'izquierda', type: 'body', x: M, y: 1.5, w: 5.85, h: 5.2, fontFace: FONT, fontSize: 18, color: TEXTO, valign: 'top', margin: 0 }, text: '' } },
    { placeholder: { options: { name: 'derecha', type: 'body', x: 6.88, y: 1.5, w: 5.85, h: 5.2, fontFace: FONT, fontSize: 18, color: TEXTO, valign: 'top', margin: 0 }, text: '' } },
    ...pie(GRIS)],
  slideNumber: numero(GRIS),
});
pres.defineSlideMaster({
  title: 'Captura completa', background: { color: 'FFFFFF' },
  objects: [tituloPH(),
    { placeholder: { options: { name: 'nota', type: 'body', x: 9.35, y: 1.5, w: 3.38, h: 5.2, fontFace: FONT, fontSize: 16, color: TEXTO, valign: 'top', margin: 0 }, text: '' } },
    ...pie(GRIS)],
  slideNumber: numero(GRIS),
});
pres.defineSlideMaster({
  title: 'Tabla', background: { color: 'FFFFFF' },
  objects: [tituloPH(),
    { placeholder: { options: { name: 'bajada', type: 'body', x: M, y: 1.3, w: W - 2 * M, h: 0.45, fontFace: FONT, fontSize: 16, color: GRIS, margin: 0 }, text: '' } },
    ...pie(GRIS)],
  slideNumber: numero(GRIS),
});

// ── helpers de composición ──
const kw = (text, extra = {}) => ({ text, options: { bold: true, underline: { style: 'sng', color: NARANJA }, ...extra } });
const txt = (text, extra = {}) => ({ text, options: extra });
let seccionActual = '';
function nueva(master, titulo) {
  const s = pres.addSlide({ masterName: master, sectionTitle: seccionActual });
  if (titulo !== undefined) s.addText(titulo, { placeholder: 'title' });
  return s;
}
function seccion(nombre) { seccionActual = nombre; pres.addSection({ title: nombre }); }
function caja(s, x, y, w, h, { fill = 'FFFFFF', line = LINEA, radio = 0.12, sombra = true, nombre } = {}) {
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, fill: { color: fill }, line: { color: line, width: 1 }, rectRadius: radio,
    objectName: nombre, shadow: sombra ? { type: 'outer', color: '1B1464', opacity: 0.12, blur: 8, offset: 2, angle: 90 } : undefined });
}
function circulo(s, x, y, d, texto, fill, { size = 16, color = 'FFFFFF' } = {}) {
  s.addShape(pres.shapes.OVAL, { x, y, w: d, h: d, fill: { color: fill }, line: { color: fill } });
  s.addText(texto, { x, y, w: d, h: d, align: 'center', valign: 'middle', fontSize: size, bold: true, color, margin: 0, isTextBox: true });
}
function pendiente(s, x, y, w, h, texto) {
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, fill: { color: 'F7F5FC' }, line: { color: MORADO, width: 1.5, dashType: 'dash' }, rectRadius: 0.1 });
  s.addText(texto, { x: x + 0.2, y: y + 0.15, w: w - 0.4, h: h - 0.3, fontSize: 16, italic: true, color: MORADO, align: 'center', valign: 'middle', isTextBox: true });
}
function flecha(s, x, y, w, color = MORADO) {
  s.addShape(pres.shapes.RIGHT_ARROW, { x, y, w, h: 0.38, fill: { color }, line: { color } });
}
function imagen(s, archivo, x, y, maxW, maxH, alt) {
  const { w, h } = pngSize(archivo); const e = Math.min(maxW / w, maxH / h);
  const iw = w * e, ih = h * e;
  s.addImage({ path: archivo, x: x + (maxW - iw) / 2, y: y + (maxH - ih) / 2, w: iw, h: ih, altText: alt });
  return { iw, ih };
}
function tabla(s, filas, colW, { y = 1.9, fontSize = 14, rowH = 0.42, colores = {} } = {}) {
  const head = filas[0].map(c => ({ text: c, options: { bold: true, color: 'FFFFFF', fill: { color: INDIGO }, fontSize } }));
  const body = filas.slice(1).map((f, i) => f.map((c, j) => {
    const col = colores[c];
    return { text: c, options: { fontSize, color: col || TEXTO, bold: !!col, fill: { color: i % 2 ? 'F7F8FC' : 'FFFFFF' } } };
  }));
  s.addTable([head, ...body], { x: M, y, w: colW.reduce((a, b) => a + b, 0), colW, rowH, fontFace: FONT, valign: 'middle',
    border: { type: 'solid', pt: 0.75, color: LINEA }, margin: [0.04, 0.1, 0.04, 0.1] });
}


function capturaAdo(titulo, archivo, nota, notas) {
  s = nueva('Captura completa', titulo);
  const f = path.join(CAPS, archivo);
  if (fs.existsSync(f)) imagen(s, f, M, 1.5, 8.5, 5.2, titulo);
  else pendiente(s, M, 1.5, 8.5, 5.2, `Captura pendiente: ${archivo}`);
  s.addText(nota, { placeholder: 'nota' });
  s.addNotes(notas);
}

// ════════════════════════ 1 · APERTURA ════════════════════════
seccion('Apertura');
let s = nueva('Portada', 'IA en el ciclo de vida del software');
s.addText('Hackathon IA · Caso RF-VTA-12 "Favoritos en Nueva Venta"', { placeholder: 'subtitulo' });
s.addText('Andrea · Frank · Alexander', { placeholder: 'equipo' });
s.addNotes('Alexander (3 min). Qué vamos a mostrar en una frase: tomamos un requerimiento real del Punto de Venta y lo llevamos por todo el ciclo de vida del software, con una persona responsable en cada fase y una IA que la asiste. Tres mensajes: no cambiamos el proceso de la empresa, la IA hace lo repetitivo y la persona siempre revisa y aprueba. Sin costos nuevos.');

// 2 · Agenda
s = nueva('Solo titulo', 'Agenda');
const agenda = ['El problema hoy', 'La idea: ciclo de vida con IA', 'Roles y flujo de ramas', 'El caso RF-VTA-12',
  'Requisitos, ERS y diseño · Andrea', 'Construcción · Frank', 'QA y pase a producción · Alexander', 'Skills, seguridad y beneficios', 'Siguiente etapa y preguntas'];
agenda.forEach((a, i) => {
  const col = i < 5 ? 0 : 1, fila = i < 5 ? i : i - 5;
  const x = M + col * 6.2, y = 1.75 + fila * 0.98;
  circulo(s, x, y, 0.62, String(i + 1).padStart(2, '0'), i >= 4 && i <= 6 ? MORADO : INDIGO, { size: 15 });
  s.addText(a, { x: x + 0.85, y, w: 5.1, h: 0.62, fontSize: 20, color: TEXTO, valign: 'middle', margin: 0, isTextBox: true });
});

// 3 · El problema hoy
s = nueva('Solo titulo', 'El problema hoy');
const problemas = [
  ['Trazabilidad manual', '¿Qué requisito cubre cada cambio? Se arma a mano y al final del pase.'],
  ['Evidencia ISO armada a mano', 'Horas de documentos después de cada release para cumplir ISO 29110.'],
  ['PRs sin revisar contra requisitos', 'Se revisa el código, pero no siempre si cumple lo que pidió el cliente.'],
];
problemas.forEach(([t, d], i) => {
  const x = M + i * 4.13, y = 1.75, w = 3.83, h = 3.7;
  caja(s, x, y, w, h, { nombre: `problema-${i + 1}` });
  circulo(s, x + 0.35, y + 0.4, 0.8, String(i + 1), [INDIGO, MORADO, ROJO][i], { size: 24 });
  s.addText(t, { x: x + 0.35, y: y + 1.4, w: w - 0.7, h: 0.9, fontSize: 21, bold: true, color: AZUL, valign: 'top', margin: 0, isTextBox: true });
  s.addText(d, { x: x + 0.35, y: y + 2.3, w: w - 0.7, h: 1.2, fontSize: 16, color: TEXTO, valign: 'top', margin: 0, isTextBox: true });
});
s.addText([txt('Resultado: lo '), kw('repetitivo'), txt(' le quita tiempo al análisis y la evidencia llega tarde.')],
  { x: M, y: 5.85, w: W - 2 * M, h: 0.6, fontSize: 20, color: TEXTO, margin: 0, isTextBox: true });
s.addNotes('Alexander (7 min). Hoy la trazabilidad se arma a mano, la evidencia ISO se arma a mano después de cada pase y los PR se revisan contra el código, no contra lo que pidió el cliente. No es un problema de personas: es trabajo repetitivo que consume horas.');

// 4 · Ciclo de vida con IA
seccion('La idea');
s = nueva('Solo titulo', 'Ciclo de vida del software con IA');
const fases = [
  ['1', 'Requisitos y análisis', 'Andrea', 'ChatGPT', 'PM.1 · SI.2', INDIGO],
  ['2', 'Diseño', 'Andrea', 'Codex', 'SI.3', '3A1780'],
  ['3', 'Construcción', 'Frank', 'Cursor', 'SI.4', MORADO],
  ['4', 'Pruebas (QA)', 'Alexander', 'Claude + Claude Code', 'SI.5', 'A01B6E'],
  ['5', 'Entrega', 'Alexander', 'Claude Code', 'SI.6 · PM.4', ROJO],
];
fases.forEach(([n, f, r, ia, iso, col], i) => {
  const x = M + i * 2.45, y = 1.7, w = 2.25;
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h: 1.15, fill: { color: col }, line: { color: col }, rectRadius: 0.12 });
  s.addText([{ text: `${n}  `, options: { bold: true, color: NARANJA } }, { text: f, options: { bold: true } }],
    { x: x + 0.15, y, w: w - 0.3, h: 1.15, fontSize: 17, color: 'FFFFFF', valign: 'middle', margin: 0, isTextBox: true });
  caja(s, x, y + 1.3, w, 2.75, { nombre: `fase-${n}` });
  s.addText([
    { text: 'Responsable', options: { fontSize: 12, color: GRIS, breakLine: true } },
    { text: r, options: { fontSize: 17, bold: true, color: TEXTO, breakLine: true } },
    { text: ' ', options: { fontSize: 6, breakLine: true } },
    { text: 'IA que asiste', options: { fontSize: 12, color: GRIS, breakLine: true } },
    { text: ia, options: { fontSize: 16, bold: true, color: AZUL, breakLine: true } },
    { text: ' ', options: { fontSize: 6, breakLine: true } },
    { text: 'ISO 29110', options: { fontSize: 12, color: GRIS, breakLine: true } },
    { text: iso, options: { fontSize: 16, bold: true, color: MORADO } },
  ], { x: x + 0.2, y: y + 1.45, w: w - 0.4, h: 2.5, valign: 'top', margin: 0, isTextBox: true });
  if (i < 4) s.addText('›', { x: x + w - 0.02, y: y + 0.2, w: 0.24, h: 0.7, fontSize: 28, bold: true, color: GRIS, align: 'center', margin: 0, isTextBox: true });
});
s.addText([txt('Cada fase: '), kw('un responsable'), txt(', una IA que asiste y '), kw('una aprobación humana'), txt('.')],
  { x: M, y: 6.0, w: W - 2 * M, h: 0.55, fontSize: 20, color: TEXTO, margin: 0, isTextBox: true });
s.addNotes('Alexander (6 min, junto con roles y flujo de ramas). Cinco fases, cada una con responsable, IA y su relación con ISO 29110. La IA propone; nada pasa de una fase a otra sin aprobación humana.');

// 5 · Roles
s = nueva('Solo titulo', 'Roles del equipo');
const roles = [
  ['A', 'Andrea', 'Analista: requisitos, análisis y diseño', 'ChatGPT + Codex', 'Acta y ERS v1.7', 'ERS v1.8, historia, criterios, diseño y tareas en Azure DevOps', INDIGO],
  ['F', 'Frank', 'Desarrollador: construcción y pruebas unitarias', 'Cursor', 'Historia, criterios, diseño y casos de prueba', 'Código, pruebas unitarias en verde y PR hasta certificacion', MORADO],
  ['A', 'Alexander', 'QA: pruebas y pase a producción', 'Claude + Claude Code', 'ERS actualizado y la funcionalidad en certificacion', 'Casos desde el ERS, reporte de QA, matriz y PR a produccion', ROJO],
];
roles.forEach(([ini, nom, rol, ia, recibe, entrega, col], i) => {
  const x = M + i * 4.13, y = 1.65, w = 3.83, h = 5.0;
  caja(s, x, y, w, h, { nombre: `rol-${nom}` });
  circulo(s, x + 0.35, y + 0.35, 0.85, ini, col, { size: 26 });
  s.addText([{ text: nom, options: { fontSize: 22, bold: true, color: AZUL, breakLine: true } }, { text: ia, options: { fontSize: 14, color: col, bold: true } }],
    { x: x + 1.35, y: y + 0.3, w: w - 1.55, h: 0.95, valign: 'middle', margin: 0, isTextBox: true });
  s.addText([
    { text: rol, options: { fontSize: 15, bold: true, color: TEXTO, breakLine: true } },
    { text: ' ', options: { fontSize: 8, breakLine: true } },
    { text: 'Recibe', options: { fontSize: 12, color: GRIS, breakLine: true } },
    { text: recibe, options: { fontSize: 14, color: TEXTO, breakLine: true } },
    { text: ' ', options: { fontSize: 8, breakLine: true } },
    { text: 'Entrega', options: { fontSize: 12, color: GRIS, breakLine: true } },
    { text: entrega, options: { fontSize: 14, color: TEXTO } },
  ], { x: x + 0.35, y: y + 1.45, w: w - 0.7, h: 3.35, valign: 'top', margin: 0, isTextBox: true });
});

// 6 · Flujo de ramas
s = nueva('Solo titulo', 'Flujo de ramas y quién aprueba cada release');
const ramas = [['feature/favoritos-venta', '0F7A5A'], ['desarrollo', '475569'], ['certificacion', MORADO], ['produccion', INDIGO]];
ramas.forEach(([r, col], i) => {
  const x = M + i * 3.18, w = 2.6;
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y: 1.7, w, h: 0.7, fill: { color: col }, line: { color: col }, rectRadius: 0.35 });
  s.addText(r, { x, y: 1.7, w, h: 0.7, fontSize: 15, bold: true, color: 'FFFFFF', align: 'center', valign: 'middle', margin: 0, isTextBox: true });
  if (i < 3) flecha(s, x + w + 0.08, 1.86, 0.42, GRIS);
});
const prs = [
  ['PR #1 · lo abre Frank', 'IA: Cursor redacta la descripción del PR', 'Aprobación: no requiere (como hoy)', GRIS],
  ['PR #2 · lo abre Frank', 'IA: Cursor redacta el resumen del pase y qué probar', 'Aprueba: QA (Alexander)', MORADO],
  ['PR #3 · lo abre Alexander', 'IA: Claude Code arma reporte de QA, matriz y notas', 'Aprueba: Soporte', ROJO],
];
prs.forEach(([t, ia, ap, col], i) => {
  const x = M + 1.3 + i * 3.18, y = 2.75, w = 3.05, h = 2.55;
  caja(s, x, y, w, h, { nombre: `pr-${i + 1}` });
  s.addText([
    { text: t, options: { fontSize: 15, bold: true, color: AZUL, breakLine: true } },
    { text: ' ', options: { fontSize: 6, breakLine: true } },
    { text: ia, options: { fontSize: 14, color: TEXTO, breakLine: true } },
    { text: ' ', options: { fontSize: 6, breakLine: true } },
    { text: ap, options: { fontSize: 15, bold: true, color: col } },
  ], { x: x + 0.22, y: y + 0.2, w: w - 0.44, h: h - 0.4, valign: 'top', margin: 0, isTextBox: true });
});
s.addText([txt('Mismo proceso y mismos aprobadores. '), kw('La IA no revisa ni aprueba Pull Requests'), txt(': ayuda a construir, documentar y probar.')],
  { x: M, y: 5.75, w: W - 2 * M, h: 0.8, fontSize: 19, color: TEXTO, margin: 0, isTextBox: true });
s.addNotes('Alexander. Se respeta el flujo actual: feature → desarrollo → certificacion → produccion. QA aprueba el release a certificación y Soporte el de producción. Si QA encuentra un error, la IA redacta el bug, Frank corrige en su rama y vuelve a pasar por desarrollo y certificacion.');

// 7 · El caso
s = nueva('Dos columnas', 'El caso: RF-VTA-12 · Favoritos en Nueva Venta');
s.addText([
  { text: 'El problema', options: { bold: true, color: AZUL, fontSize: 18, breakLine: true } },
  { text: 'El cajero busca los mismos productos en cada venta y se forman colas en horas punta.', options: { fontSize: 15, breakLine: true } },
  { text: ' ', options: { fontSize: 8, breakLine: true } },
  { text: 'Reglas del ERS v1.8', options: { bold: true, color: AZUL, fontSize: 18, breakLine: true } },
  ...[
    ['12.1', 'Barra de favoritos en Nueva Venta'], ['12.2', 'Marcar con la estrella del buscador'],
    ['12.3', 'Máximo 5, con mensaje'], ['12.4', 'Por usuario, persistentes, todas las sucursales'],
    ['12.5', 'Un clic suma en la misma línea'], ['12.6', 'Desactivado: se quita y no vuelve'],
    ['12.7', 'Solo en Nueva Venta'], ['12.8', 'Sin permiso nuevo'],
  ].map(([n, r], i, a) => ({ text: `${n}  ${r}`, options: { fontSize: 14, bullet: true, breakLine: i < a.length - 1 } })),
], { placeholder: 'izquierda' });
imagen(s, path.join(CAPS, 'CP-001.png'), 6.88, 1.6, 5.85, 4.9, 'Barra de favoritos en Nueva Venta (captura real con datos ficticios)');
s.addNotes('Alexander o Andrea. Caso de complejidad media: toca base de datos, backend .NET y frontend Angular, con reglas claras y fáciles de probar. Acta simulada 012-2026, cliente ficticio Minimarket Demo S.A.C.');

// ════════════════════════ 8 · SECCIÓN ANDREA ════════════════════════
seccion('Andrea · Requisitos y diseño');
s = nueva('Separador', 'Requisitos, ERS y diseño');
s.addText('SECCIÓN ANDREA', { placeholder: 'seccion' });
s.addText('ChatGPT + Codex · ISO 29110 PM.1 · SI.2 · SI.3', { placeholder: 'bajada' });
s = nueva('Dos columnas', 'Del acta a la historia de usuario');
pendiente(s, M, 1.6, 5.85, 4.9, '[Andrea completa: captura del acta 012-2026 y el prompt usado en ChatGPT]');
pendiente(s, 6.88, 1.6, 5.85, 4.9, '[Andrea completa: historia Como / Quiero / Para, criterios Dado / Cuando / Entonces y dudas resueltas]');
s = nueva('Solo titulo', 'ERS v1.8 · requisito RF-VTA-12');
pendiente(s, M, 1.6, 7.6, 4.9, '[Andrea completa: captura del ERS v1.8 con las reglas RF-VTA-12.1 a 12.8 y el control de cambios]');
caja(s, 8.55, 1.6, 4.18, 4.9, { fill: CLARO, line: CLARO, sombra: false });
s.addText([
  { text: 'Cada regla del ERS', options: { bold: true, color: AZUL, fontSize: 18, breakLine: true } },
  { text: 'es un criterio de la historia (CA-1 a CA-8) y debe tener al menos un caso de prueba.', options: { fontSize: 16 } },
], { x: 8.85, y: 1.9, w: 3.6, h: 2.5, valign: 'top', margin: 0, isTextBox: true });
s = nueva('Dos columnas', 'Diseño técnico y registro en Azure DevOps');
pendiente(s, M, 1.6, 5.85, 4.9, '[Andrea completa: diseno.md generado con Codex (tabla, endpoints y componente)]');
pendiente(s, 6.88, 1.6, 5.85, 4.9, '[Andrea completa: PBI 13963 y tareas 13964-13966 creadas con Codex + MCP de Azure DevOps]');

// ════════════════════════ 9 · SECCIÓN FRANK ════════════════════════
seccion('Frank · Construcción');
s = nueva('Separador', 'Construcción y pruebas unitarias');
s.addText('SECCIÓN FRANK', { placeholder: 'seccion' });
s.addText('Cursor · ISO 29110 SI.4', { placeholder: 'bajada' });
s = nueva('Dos columnas', 'Construcción con Cursor');
pendiente(s, M, 1.6, 5.85, 4.9, '[Frank completa: backend .NET (tabla, endpoints GET / POST / DELETE) y el prompt usado]');
pendiente(s, 6.88, 1.6, 5.85, 4.9, '[Frank completa: frontend Angular (barra de favoritos y estrella en el buscador)]');
s = nueva('Solo titulo', 'Pruebas unitarias');
pendiente(s, M, 1.6, 7.6, 4.9, '[Frank completa: captura de las pruebas en verde]');
caja(s, 8.55, 1.6, 4.18, 4.9, { fill: CLARO, line: CLARO, sombra: false });
s.addText([
  { text: 'Dato de referencia', options: { bold: true, color: AZUL, fontSize: 18, breakLine: true } },
  { text: 'npm test: 565 de 565 en verde; 19 pruebas de favoritos en ventas-favoritos.spec.ts.', options: { fontSize: 16 } },
], { x: 8.85, y: 1.9, w: 3.6, h: 2.5, valign: 'top', margin: 0, isTextBox: true });
s = nueva('Dos columnas', 'PR a desarrollo y pase a certificación');
pendiente(s, M, 1.6, 5.85, 4.9, '[Frank completa: PR 11314 (Back) y 11315 (Front) con la descripción redactada por Cursor]');
pendiente(s, 6.88, 1.6, 5.85, 4.9, '[Frank completa: pases 11316 y 11317 a certificacion y qué debe probar QA]');

// ════════════════════════ 10 · SECCIÓN ALEXANDER ════════════════════════
seccion('Alexander · QA y entrega');
s = nueva('Separador', 'QA y pase a producción');
s.addText('SECCIÓN ALEXANDER', { placeholder: 'seccion' });
s.addText('Claude + Claude Code · ISO 29110 SI.5 · SI.6', { placeholder: 'bajada' });
s.addNotes('Fase de pruebas. Mi trabajo es comprobar que lo construido cumple lo que pidió el cliente y entregarlo con evidencia. La regla de oro: la IA propone, QA decide.');

// A1 · Diseño de pruebas
s = nueva('Solo titulo', 'Diseño de pruebas desde el ERS');
s.addText([kw('39 casos'), txt(' para 8 reglas · '), kw('0 reglas sin caso')], { x: M, y: 1.45, w: 6, h: 0.5, fontSize: 20, color: TEXTO, margin: 0, isTextBox: true });
s.addText('Valores límite del máximo de 5', { x: M, y: 2.25, w: 6, h: 0.4, fontSize: 16, bold: true, color: AZUL, margin: 0, isTextBox: true });
[['0', 'barra vacía', INDIGO], ['4', 'aún entra', MORADO], ['5', 'lleno', MORADO], ['6', 'se rechaza', ROJO]].forEach(([n, l, c], i) => {
  const x = M + i * 1.45;
  circulo(s, x + 0.15, 2.8, 0.95, n, c, { size: 26 });
  s.addText(l, { x, y: 3.85, w: 1.25, h: 0.4, fontSize: 13, color: TEXTO, align: 'center', margin: 0, isTextBox: true });
});
s.addText('Partición de equivalencia', { x: M, y: 4.55, w: 6, h: 0.4, fontSize: 16, bold: true, color: AZUL, margin: 0, isTextBox: true });
s.addText('Con o sin favoritos · activo o desactivado · con o sin precio en la sucursal · Nueva Venta o Pedidos · CrearFactura o CrearBoleta',
  { x: M, y: 5.0, w: 5.9, h: 1.3, fontSize: 15, color: TEXTO, valign: 'top', margin: 0, isTextBox: true });
const cob = [['Regla', 'Casos', 'N.º'], ['12.1', 'CP-001 a 003', '3'], ['12.2', 'CP-004 a 010', '7'], ['12.3', 'CP-011 a 015', '5'], ['12.4', 'CP-016 a 020', '5'],
  ['12.5', 'CP-021 a 027', '7'], ['12.6', 'CP-028 a 031', '4'], ['12.7', 'CP-032 a 035', '4'], ['12.8', 'CP-036 a 039', '4']];
s.addTable(cob.map((f, i) => f.map(c => ({ text: c, options: i === 0 ? { bold: true, color: 'FFFFFF', fill: { color: INDIGO } } : { color: TEXTO, fill: { color: i % 2 ? 'FFFFFF' : 'F7F8FC' } } }))),
  { x: 7.4, y: 1.5, w: 5.33, colW: [1.3, 2.83, 1.2], rowH: 0.52, fontFace: FONT, fontSize: 15, valign: 'middle', border: { type: 'solid', pt: 0.75, color: LINEA }, margin: [0.04, 0.12, 0.04, 0.12] });
s.addNotes('Las pruebas no salen de la imaginación de la IA: salen del ERS. Con Claude diseñé 39 casos y revisé que ninguna regla quedara sin caso. Técnicas: valores límite alrededor del máximo de 5 (0, 4, 5 y 6) y partición de equivalencia. Para la demo elegí uno representativo por regla: la suite de 8.');

// A2 · Test Plans
s = nueva('Solo titulo', 'Registro en Azure DevOps · Test Plans');
const tp = imagen(s, path.join(IMG, 'test-plans-suite.png'), M, 1.5, W - 2 * M, 4.4, 'Test Plan 13975, suite 13977 con los 8 Test Case');
s.addText([txt('Test Plan 13975 · suite 13977 · 8 Test Case vinculados al PBI 13963 con '), kw('Tested By'), txt('. Registrados con Claude Code + MCP, previa aprobación del borrador.')],
  { x: M, y: 6.1, w: W - 2 * M, h: 0.7, fontSize: 16, color: TEXTO, margin: 0, isTextBox: true });
s.addNotes('Los casos se registran en Azure DevOps para que el equipo los vea ligados al requisito. Claude Code, con el MCP de Azure DevOps, me mostró el borrador y, con mi aprobación, los creó. Desde la historia se ve qué casos la prueban y con qué resultado.');

// A3 · Playwright
s = nueva('Solo titulo', 'Playwright: la pantalla real, probada como un cajero');
const nodos = [
  ['Script', 'casos-rf-vta-12.js', INDIGO], ['Navegador', 'Edge con el Front real (certificacion)', '3A1780'],
  ['API simulada', 'page.route · datos ficticios · reglas del ERS', MORADO], ['Verificación', '7 de 7 en 24 s', 'A01B6E'], ['Captura', 'tarjeta de evidencia por caso', ROJO],
];
nodos.forEach(([t, d, c], i) => {
  const x = M + i * 2.5, y = 1.8, w = 2.1;
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h: 2.2, fill: { color: c }, line: { color: c }, rectRadius: 0.15 });
  s.addText([{ text: t, options: { fontSize: 18, bold: true, breakLine: true } }, { text: d, options: { fontSize: 13 } }],
    { x: x + 0.12, y: y + 0.15, w: w - 0.24, h: 1.9, color: 'FFFFFF', align: 'center', valign: 'middle', margin: 0, isTextBox: true });
  if (i < 4) flecha(s, x + w + 0.04, y + 0.91, 0.32, NARANJA);
});
[['Pantalla real', 'el mismo Front que irá a producción, no una maqueta'], ['Repetible', 'el mismo script en cada pase, siempre igual'], ['Sin base de datos', 'sin VPN, el script responde la API con datos ficticios']].forEach(([t, d], i) => {
  const x = M + i * 4.13;
  caja(s, x, 4.5, 3.83, 1.9, { fill: CLARO, line: CLARO, sombra: false });
  s.addText([{ text: t, options: { bold: true, color: AZUL, fontSize: 18, breakLine: true } }, { text: d, options: { fontSize: 15, color: TEXTO } }],
    { x: x + 0.3, y: 4.65, w: 3.25, h: 1.6, valign: 'top', margin: 0, isTextBox: true });
});
s.addNotes('Playwright abre un navegador de verdad y lo maneja solo: escribe, hace clic y lee la pantalla como lo haría un cajero. Anoche no había VPN a la base de datos; con page.route el script intercepta las llamadas a la API y responde con datos ficticios, aplicando las reglas del ERS (máximo 5, 409 con el mensaje). 7 de 7 verificaciones en 24 segundos, con una captura por caso. Si hay tiempo, lo corro en vivo: node casos-rf-vta-12.js.');

// A4-A5 · capturas
const capCaso = (titulo, archivo, nota, notas) => {
  s = nueva('Captura completa', titulo);
  imagen(s, path.join(CAPS, archivo), M, 1.5, 8.5, 5.2, titulo);
  s.addText(nota, { placeholder: 'nota' });
  s.addNotes(notas);
};
capCaso('CP-012 · Intentar un sexto favorito', 'CP-012.png', [
  { text: 'RF-VTA-12.3', options: { bold: true, color: MORADO, breakLine: true } },
  { text: ' ', options: { fontSize: 8, breakLine: true } },
  { text: 'Con 5 favoritos, marcar otro muestra el mensaje del acta y ', options: {} },
  { text: 'no lo agrega', options: { bold: true, underline: { style: 'sng', color: NARANJA } } },
  { text: '.', options: { breakLine: true } },
  { text: ' ', options: { fontSize: 8, breakLine: true } },
  { text: 'Resultado: Passed', options: { bold: true, color: VERDE } },
], 'Caso de valor límite: el sexto favorito. El aviso muestra el texto exacto del acta, la barra sigue en 5 y la estrella no cambia. Los recuadros naranjas marcan lo verificado; abajo va lo esperado y lo obtenido.');
capCaso('CP-022 · Clic en un favorito que ya está en la venta', 'CP-022.png', [
  { text: 'RF-VTA-12.5', options: { bold: true, color: MORADO, breakLine: true } },
  { text: ' ', options: { fontSize: 8, breakLine: true } },
  { text: 'Dos clics en "Azúcar" dejan ', options: {} },
  { text: 'una sola línea', options: { bold: true, underline: { style: 'sng', color: NARANJA } } },
  { text: ' con cantidad 2 y total S/ 9.00.', options: { breakLine: true } },
  { text: ' ', options: { fontSize: 8, breakLine: true } },
  { text: 'Resultado: Passed', options: { bold: true, color: VERDE } },
], 'Regla que el cliente pidió explícitamente: no duplicar la línea, sumar la cantidad. Se ve la línea única y el total recalculado.');

// A6 · Resultados
s = nueva('Solo titulo', 'Resultados de QA');
caja(s, M, 1.55, 4.3, 4.95, { fill: INDIGO, line: INDIGO, nombre: 'stat-principal' });
s.addText([{ text: '6 / 8', options: { fontSize: 66, bold: true, color: 'FFFFFF', breakLine: true } },
  { text: 'casos Passed (75 %)', options: { fontSize: 20, color: 'FFFFFF', breakLine: true } },
  { text: ' ', options: { fontSize: 10, breakLine: true } },
  { text: '2 Blocked: requieren base de datos', options: { fontSize: 16, color: NARANJA, bold: true } }],
  { x: M + 0.4, y: 1.85, w: 3.5, h: 4.4, valign: 'middle', margin: 0, isTextBox: true });
const hallazgos = [
  ['Hallazgo antes de producción', 'El buscador exige el permiso PuntoDeVenta: un cajero con solo CrearFactura/CrearBoleta no podría usar favoritos. Contradice CA-8. Registrado como Bug.', AMBAR],
  ['Bug detectado con IA (corregido)', 'Ids 0 y -1 respondían 404 en vez de 400. Las pruebas con valores límite inválidos lo encontraron; ya está corregido en certificacion.', VERDE],
];
hallazgos.forEach(([t, d, c], i) => {
  const y = 1.55 + i * 2.55;
  caja(s, 5.3, y, 7.43, 2.35, { nombre: `hallazgo-${i + 1}` });
  circulo(s, 5.6, y + 0.35, 0.7, i === 0 ? '!' : '✓', c, { size: 22 });
  s.addText([{ text: t, options: { fontSize: 18, bold: true, color: AZUL, breakLine: true } }, { text: d, options: { fontSize: 15, color: TEXTO } }],
    { x: 6.55, y: y + 0.25, w: 5.95, h: 1.9, valign: 'top', margin: 0, isTextBox: true });
});
s.addText([kw('Recomendación: aprobar con reservas', { color: AZUL }), txt(' · ejecutar CP-028 y CP-037 con BD y resolver el hallazgo antes del despliegue.')],
  { x: M, y: 6.6, w: W - 2 * M, h: 0.35, fontSize: 15, color: TEXTO, margin: 0, isTextBox: true });
s.addNotes('6 de 8 casos pasaron (75 %); 2 requieren base de datos y quedaron pendientes; QA detectó un riesgo de permisos antes de producción. CP-028 (desactivar un producto) y CP-037 (permisos reales) solo se prueban con base de datos: QA no aprueba lo que no pudo probar. Además, la revisión del código encontró que el buscador exige PuntoDeVenta; sin esto, el problema aparecía en producción. Y el ejemplo de la IA: el bug de ids 0 y -1, ya corregido.');

capturaAdo('Resultados en Test Plans', 'ado-03.png', [
  { text: 'Test Plans → Execute', options: { bold: true, color: MORADO, breakLine: true } },
  { text: ' ', options: { fontSize: 8, breakLine: true } },
  { text: '6 casos en Passed y 2 en Blocked (CP-028 y CP-037), cada uno con su comentario de evidencia.', options: {} },
], 'Los resultados quedan registrados en Azure DevOps. Cualquiera del equipo, y Soporte antes de aprobar producción, ve el estado sin pedir un reporte aparte.');

// A7 · Matriz
s = nueva('Tabla', 'Matriz de trazabilidad');
s.addText('Regla ERS → criterio → caso → código → resultado: la evidencia de ISO 29110 sin armarla a mano', { placeholder: 'bajada' });
tabla(s, [
  ['Regla ERS', 'Criterio', 'Caso', 'Commit / PR', 'Resultado'],
  ['RF-VTA-12.1', 'CA-1', 'CP-001', 'Back f5e1fe6 (11314) · Front f79a9f7 (11315)', 'Passed'],
  ['RF-VTA-12.2', 'CA-2', 'CP-004', 'Back f5e1fe6 (11314) · Front f79a9f7 (11315)', 'Passed'],
  ['RF-VTA-12.3', 'CA-3', 'CP-012', 'Back f5e1fe6 (11314) · Front f79a9f7 (11315)', 'Passed'],
  ['RF-VTA-12.4', 'CA-4', 'CP-016', 'Back f5e1fe6 (11314)', 'Passed'],
  ['RF-VTA-12.5', 'CA-5', 'CP-022', 'Front f79a9f7 (11315)', 'Passed'],
  ['RF-VTA-12.6', 'CA-6', 'CP-028', 'Back f5e1fe6 (11314)', 'Blocked'],
  ['RF-VTA-12.7', 'CA-7', 'CP-032', 'Front f79a9f7 (11315)', 'Passed'],
  ['RF-VTA-12.8', 'CA-8', 'CP-037', 'Back f5e1fe6 (11314) · Bug de permisos', 'Blocked'],
], [1.75, 1.2, 1.2, 6.15, 1.83], { y: 1.95, fontSize: 14, rowH: 0.5, colores: { Passed: VERDE, Blocked: AMBAR } });
s.addNotes('La matriz responde la pregunta de gerencia y de ISO 29110: ¿se cumplió todo lo pedido y dónde está la prueba? Claude Code la armó leyendo el ERS, el PBI, los casos, los commits y los PR desde Azure DevOps. 6 reglas con prueba aprobada; 12.6 y 12.8 pendientes de base de datos.');

// A8 · PR a producción
s = nueva('Solo titulo', 'PR a producción: aprueba Soporte');
[['certificacion', MORADO], ['produccion', INDIGO]].forEach(([r, c], i) => {
  const x = M + i * 7.1;
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y: 1.7, w: 5.0, h: 0.8, fill: { color: c }, line: { color: c }, rectRadius: 0.4 });
  s.addText(r, { x, y: 1.7, w: 5.0, h: 0.8, fontSize: 20, bold: true, color: 'FFFFFF', align: 'center', valign: 'middle', margin: 0, isTextBox: true });
});
flecha(s, 5.85, 1.91, 1.6, NARANJA);
[['PR 11324 · Hackathon-Back-PV', 'Backend y script SQL 32'], ['PR 11325 · Hackathon-Front-PV', 'Barra de favoritos y estrella']].forEach(([t, d], i) => {
  const x = M + i * 6.2;
  caja(s, x, 2.95, 5.85, 1.35, { nombre: `pr-prod-${i + 1}` });
  s.addText([{ text: t, options: { fontSize: 18, bold: true, color: AZUL, breakLine: true } }, { text: d, options: { fontSize: 15, color: TEXTO } }],
    { x: x + 0.3, y: 3.05, w: 5.3, h: 1.15, valign: 'middle', margin: 0, isTextBox: true });
});
caja(s, M, 4.6, W - 2 * M, 1.9, { fill: CLARO, line: CLARO, sombra: false });
s.addText([
  { text: 'Lo que lleva cada PR', options: { bold: true, color: AZUL, fontSize: 17, breakLine: true } },
  { text: 'Notas de versión, resultado de QA, reservas y matriz de trazabilidad, generados con Claude Code y vinculados al PBI 13963.', options: { fontSize: 15, breakLine: true } },
  { text: 'QA aprueba el release a certificación; ', options: { fontSize: 15 } },
  { text: 'Soporte aprueba el de producción', options: { fontSize: 15, bold: true, underline: { style: 'sng', color: NARANJA } } },
  { text: '. Los PR no se completan desde QA.', options: { fontSize: 15 } },
], { x: M + 0.35, y: 4.75, w: W - 2 * M - 0.7, h: 1.6, valign: 'top', margin: 0, isTextBox: true });
s.addNotes('Mismo proceso y mismos aprobadores. Abrí los PR 11324 (Back) y 11325 (Front) de certificacion a produccion con las notas de versión y el resultado de QA. La IA no aprueba ni fusiona: Soporte decide con toda la evidencia en un solo lugar. Recomendación: aprobar con reservas.');

capturaAdo('Pull Request certificacion → produccion', 'ado-05.png', [
  { text: 'PR 11324 · PR 11325', options: { bold: true, color: MORADO, breakLine: true } },
  { text: ' ', options: { fontSize: 8, breakLine: true } },
  { text: 'Notas de versión y resultado de QA en la descripción, vinculados al PBI 13963. ', options: {} },
  { text: 'Aprueba Soporte.', options: { bold: true, underline: { style: 'sng', color: NARANJA } } },
], 'Así se ve el PR que revisa Soporte: toda la evidencia en un solo lugar.');

// ════════════════════════ 11-15 · CIERRE ════════════════════════
seccion('Cómo lo hicimos');
s = nueva('Tabla', 'Skills y AGENTS.md: el proceso dentro de la IA');
s.addText('Una skill es una instrucción guardada que la IA sigue siempre igual: mismo formato, mismos pasos, mismas reglas', { placeholder: 'bajada' });
tabla(s, [
  ['Quién', 'Herramienta', 'Skill o regla', 'Qué estandariza'],
  ['Los tres', 'Todas', 'AGENTS.md', 'Arquitectura, patrones, seguridad y datos ficticios'],
  ['Andrea', 'ChatGPT / Codex', 'historia-de-usuario · requisito-ers', 'Acta → historia y requisito con formato del ERS'],
  ['Andrea', 'Codex', 'diseno-tecnico', 'Diseño según los patrones del Punto de Venta'],
  ['Frank', 'Cursor', '.cursor/rules · resumen-pase', 'Patrones .NET y Angular; descripción de PR y pase'],
  ['Alexander', 'Claude', 'casos-de-prueba · reporte-qa', 'Casos desde el ERS; reporte y bugs con formato fijo'],
  ['Alexander', 'Claude Code', 'matriz-trazabilidad', 'Evidencia ISO para el PR a producción'],
], [1.6, 2.0, 3.4, 5.13], { y: 1.95, fontSize: 14, rowH: 0.62 });

s = nueva('Solo titulo', 'Seguridad y reglas de uso de la IA');
[
  ['Solo proyecto de demo', 'Copias de los repositorios; nunca el proyecto real.'],
  ['Solo datos ficticios', 'Nada de clientes reales, contraseñas ni claves en prompts o archivos.'],
  ['Borrador antes de crear', 'La IA muestra lo que va a registrar y la persona lo aprueba.'],
  ['MCP con tu propia cuenta', 'Cada uno inicia sesión con su usuario; solo las áreas necesarias.'],
  ['La IA propone, la persona aprueba', 'Nada se crea, fusiona ni publica sin revisión humana.'],
  ['Prompts y respuestas guardados', 'Son evidencia para ISO 29110 y para auditoría.'],
].forEach(([t, d], i) => {
  const col = i % 3, fila = Math.floor(i / 3), x = M + col * 4.13, y = 1.6 + fila * 2.6;
  caja(s, x, y, 3.83, 2.3, { nombre: `regla-${i + 1}` });
  circulo(s, x + 0.3, y + 0.3, 0.6, String(i + 1), [INDIGO, MORADO, ROJO][col], { size: 18 });
  s.addText([{ text: t, options: { fontSize: 17, bold: true, color: AZUL, breakLine: true } }, { text: d, options: { fontSize: 14, color: TEXTO } }],
    { x: x + 0.3, y: y + 1.0, w: 3.25, h: 1.2, valign: 'top', margin: 0, isTextBox: true });
});

seccion('Cierre');
s = nueva('Solo titulo', 'Beneficios y costo');
[['0', 'licencias nuevas: usamos las que el equipo ya tiene'], ['565', 'pruebas unitarias en ~12 segundos, en cada pase'], ['24 s', '7 verificaciones de pantalla con su captura']].forEach(([n, l], i) => {
  const y = 1.6 + i * 1.7;
  s.addText(n, { x: M, y, w: 2.3, h: 1.3, fontSize: 54, bold: true, color: [ROJO, MORADO, INDIGO][i], valign: 'middle', margin: 0, isTextBox: true });
  s.addText(l, { x: M + 2.4, y, w: 3.9, h: 1.3, fontSize: 17, color: TEXTO, valign: 'middle', margin: 0, isTextBox: true });
});
caja(s, 7.0, 1.6, 5.73, 2.55, { fill: CLARO, line: CLARO, sombra: false });
s.addText([
  { text: 'Lo que gana la empresa', options: { bold: true, color: AZUL, fontSize: 18, breakLine: true } },
  { text: 'Trazabilidad e ISO 29110 sin armarlas a mano', options: { bullet: true, fontSize: 15, breakLine: true } },
  { text: 'Riesgos detectados antes de producción', options: { bullet: true, fontSize: 15, breakLine: true } },
  { text: 'Mismo proceso y mismos aprobadores', options: { bullet: true, fontSize: 15 } },
], { x: 7.3, y: 1.8, w: 5.2, h: 2.2, valign: 'top', margin: 0, isTextBox: true });
pendiente(s, 7.0, 4.4, 5.73, 2.1, '[Alexander completa: horas ahorradas por fase y piloto propuesto]');
s.addNotes('Alexander (7 min). Sin costos nuevos: todo con las licencias de IA que el equipo ya tiene. Datos medidos: 565 pruebas unitarias en unos 12 segundos y 7 verificaciones de pantalla en 24. Completar con las horas ahorradas y el pedido: piloto propuesto y siguiente paso.');

s = nueva('Solo titulo', 'Siguiente etapa');
[
  ['Pipeline Doctor', 'Integración continua: diagnostica por qué falló un build y propone la corrección.', INDIGO],
  ['Prod Detective', 'Operación y mantenimiento: de un error en producción a su causa en el código.', MORADO],
  ['Multiagentes', 'Orquestación automática entre agentes, siempre con aprobación humana.', ROJO],
].forEach(([t, d, c], i) => {
  const x = M + i * 4.13;
  caja(s, x, 1.7, 3.83, 4.3, { nombre: `siguiente-${i + 1}` });
  circulo(s, x + 0.35, 2.05, 0.85, String(i + 1), c, { size: 24 });
  s.addText([{ text: t, options: { fontSize: 22, bold: true, color: AZUL, breakLine: true } }, { text: ' ', options: { fontSize: 8, breakLine: true } }, { text: d, options: { fontSize: 16, color: TEXTO } }],
    { x: x + 0.35, y: 3.15, w: 3.13, h: 2.6, valign: 'top', margin: 0, isTextBox: true });
});
s.addText('No entran en la demo: se presentan como el siguiente paso.', { x: M, y: 6.25, w: W - 2 * M, h: 0.4, fontSize: 15, italic: true, color: GRIS, margin: 0, isTextBox: true });

s = nueva('Separador', 'Gracias · ¿Preguntas?');
s.addText('HACKATHON IA · DATA CONSULTING', { placeholder: 'seccion' });
s.addText('La IA propone, la persona decide. Mismo proceso, mismos aprobadores, sin costos nuevos.', { placeholder: 'bajada' });

(async () => {
  await pres.writeFile({ fileName: SALIDA });
  await applyTheme(SALIDA, THEME);
  console.log(`OK ${SALIDA} · ${pres.slides.length} diapositivas · logo: ${hayLogo ? 'sí' : 'texto provisional'}`);
})();
