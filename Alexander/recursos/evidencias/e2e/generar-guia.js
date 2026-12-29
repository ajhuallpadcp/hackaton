// Genera D:\Hackaton\Guia_QA_RF-VTA-12.docx (guía de presentación de la fase de QA).
// Uso: node generar-guia.js   — vuelve a correrlo después de agregar las capturas ado-*.png en ../capturas
'use strict';
const fs = require('fs');
const path = require('path');
const {
  Document, Packer, Paragraph, TextRun, ImageRun, Table, TableRow, TableCell, WidthType, ShadingType,
  AlignmentType, HeadingLevel, BorderStyle, LevelFormat, PageBreak, Footer, Header, PageNumber,
  TableOfContents, VerticalAlign,
} = require('docx');

const CAPS = path.resolve(__dirname, '../capturas');
const SALIDA = path.resolve(__dirname, '../../../Guia_QA_RF-VTA-12.docx');
const res = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../e2e-resultados.json'), 'utf8'));

const NAVY = '1F3A68', GRIS = '5B6472', CLARO = 'EEF2F8', VERDE = '15803D', AMBAR = 'B45309';
const FONT = 'Calibri';
const ANCHO = 9026; // A4 (11906) − márgenes de 1440 a cada lado

// ── helpers de texto ──
const t = (text, o = {}) => new TextRun({ text, font: FONT, ...o });
const p = (runs, o = {}) => new Paragraph({ children: (Array.isArray(runs) ? runs : [runs]).map(r => typeof r === 'string' ? t(r) : r), spacing: { after: 120, line: 276 }, ...o });
const h1 = text => new Paragraph({ heading: HeadingLevel.HEADING_1, pageBreakBefore: true, children: [t(text)] });
const h2 = text => new Paragraph({ heading: HeadingLevel.HEADING_2, children: [t(text)] });
const h3 = (text, nueva = false) => new Paragraph({ heading: HeadingLevel.HEADING_3, pageBreakBefore: nueva, children: [t(text)] });
const bullet = (runs, nivel = 0) => p(runs, { numbering: { reference: 'vinetas', level: nivel }, spacing: { after: 60, line: 276 } });
const num = runs => p(runs, { numbering: { reference: 'numeros', level: 0 }, spacing: { after: 60, line: 276 } });
const b = text => t(text, { bold: true });
const code = text => t(text, { font: 'Consolas', size: 19 });
const salto = () => new Paragraph({ children: [new PageBreak()] });
const nota = (texto, color = 'FFF8E6', borde = 'F2C14E') => new Table({
  width: { size: ANCHO, type: WidthType.DXA }, columnWidths: [ANCHO],
  rows: [new TableRow({ children: [new TableCell({
    width: { size: ANCHO, type: WidthType.DXA },
    shading: { type: ShadingType.CLEAR, fill: color, color: 'auto' },
    margins: { top: 100, bottom: 100, left: 160, right: 160 },
    borders: Object.fromEntries(['top', 'bottom', 'left', 'right'].map(k => [k, { style: BorderStyle.SINGLE, size: 6, color: borde }])),
    children: (Array.isArray(texto) ? texto : [texto]).map(x => p(x, { spacing: { after: 40 } })),
  })] })],
});

// ── tablas ──
function tabla(encabezados, filas, anchos, { sinCabecera = false } = {}) {
  const total = anchos.reduce((a, c) => a + c, 0);
  const esc = anchos.map(a => Math.round(a * ANCHO / total));
  esc[esc.length - 1] += ANCHO - esc.reduce((a, c) => a + c, 0);
  const borde = { style: BorderStyle.SINGLE, size: 4, color: 'C9D1DD' };
  const bordes = { top: borde, bottom: borde, left: borde, right: borde };
  const celda = (contenido, i, cab, par) => new TableCell({
    width: { size: esc[i], type: WidthType.DXA }, borders: bordes, verticalAlign: VerticalAlign.CENTER,
    margins: { top: 60, bottom: 60, left: 100, right: 100 },
    shading: { type: ShadingType.CLEAR, color: 'auto', fill: cab ? NAVY : (par ? 'F6F8FB' : 'FFFFFF') },
    children: (Array.isArray(contenido) ? contenido : [contenido]).map(c =>
      c instanceof Paragraph ? c : new Paragraph({ spacing: { after: 0 },
        children: (Array.isArray(c) ? c : [c]).map(r => typeof r === 'string' ? t(r, { size: 19, bold: cab, color: cab ? 'FFFFFF' : undefined }) : r) })),
  });
  return new Table({
    width: { size: ANCHO, type: WidthType.DXA }, columnWidths: esc,
    rows: [
      ...(sinCabecera ? [] : [new TableRow({ tableHeader: true, children: encabezados.map((h, i) => celda(h, i, true)) })]),
      ...filas.map((f, k) => new TableRow({ cantSplit: true, children: f.map((c, i) => celda(c, i, false, k % 2 === 1)) })),
    ],
  });
}
const espacio = () => new Paragraph({ spacing: { after: 120 }, children: [] });
const estado = (txt, color) => t(txt, { bold: true, color, size: 19 });

// ── figuras ──
let nFig = 0;
function pngSize(file) {
  const buf = fs.readFileSync(file);
  return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20), buf };
}
function figura(archivo, pie, { maxW = 600, maxH = 760 } = {}) {
  nFig++;
  const ruta = path.join(CAPS, archivo);
  const caption = new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 60, after: 240 }, keepLines: true,
    children: [t(`Figura ${nFig}. `, { bold: true, italics: true, size: 19, color: GRIS }), t(pie, { italics: true, size: 19, color: GRIS })] });
  if (!fs.existsSync(ruta)) {
    const caja = new Table({
      width: { size: ANCHO, type: WidthType.DXA }, columnWidths: [ANCHO], alignment: AlignmentType.CENTER,
      rows: [new TableRow({ height: { value: 1700, rule: 'atLeast' }, children: [new TableCell({
        width: { size: ANCHO, type: WidthType.DXA }, verticalAlign: VerticalAlign.CENTER,
        shading: { type: ShadingType.CLEAR, color: 'auto', fill: 'F3F4F6' },
        borders: Object.fromEntries(['top', 'bottom', 'left', 'right'].map(k => [k, { style: BorderStyle.DASHED, size: 12, color: '9CA3AF' }])),
        children: [
          new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 60 }, children: [t(`Captura pendiente: ${archivo}`, { bold: true, color: '6B7280', size: 24 })] }),
          new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 0 }, children: [t(pie, { color: '6B7280', size: 19 })] }),
        ] })] })],
    });
    return [caja, caption];
  }
  const { w, h, buf } = pngSize(ruta);
  const esc = Math.min(maxW / w, maxH / h);
  return [
    new Paragraph({ alignment: AlignmentType.CENTER, keepNext: true, spacing: { before: 120, after: 0 },
      children: [new ImageRun({ type: 'png', data: buf, transformation: { width: Math.round(w * esc), height: Math.round(h * esc) } })] }),
    caption,
  ];
}

// ── datos del requerimiento ──
const REGLAS = [
  ['RF-VTA-12.1', 'CA-1', 'Barra "Mis favoritos" al abrir Nueva Venta, en el orden en que se agregaron.'],
  ['RF-VTA-12.2', 'CA-2', 'Marcar o desmarcar un producto con la estrella del buscador.'],
  ['RF-VTA-12.3', 'CA-3', 'Máximo 5 por usuario; al intentar el 6.º: "Máximo 5 favoritos. Quita uno para agregar otro."'],
  ['RF-VTA-12.4', 'CA-4', 'Son de cada usuario, se mantienen al cerrar sesión y son comunes a todas las sucursales.'],
  ['RF-VTA-12.5', 'CA-5', 'Un clic agrega 1 unidad; si el producto ya está en la venta, suma en la misma línea.'],
  ['RF-VTA-12.6', 'CA-6', 'Un producto desactivado se quita de favoritos y, si se reactiva, no vuelve.'],
  ['RF-VTA-12.7', 'CA-7', 'Solo en Nueva Venta (no en Pedidos, Restaurantes ni Punto de Venta).'],
  ['RF-VTA-12.8', 'CA-8', 'Sin permiso nuevo: basta con CrearFactura o CrearBoleta.'],
];
const SUITE = [
  ['13967', 'CP-001', 'RF-VTA-12.1', 'Barra con favoritos al abrir Nueva Venta'],
  ['13968', 'CP-004', 'RF-VTA-12.2', 'Marcar con la estrella agrega el producto a la barra'],
  ['13969', 'CP-012', 'RF-VTA-12.3', 'Sexto favorito muestra el mensaje de máximo'],
  ['13970', 'CP-016', 'RF-VTA-12.4', 'Los favoritos persisten tras cerrar sesión'],
  ['13971', 'CP-022', 'RF-VTA-12.5', 'Clic en favorito suma 1 en la misma línea'],
  ['13972', 'CP-028', 'RF-VTA-12.6', 'Producto desactivado desaparece de favoritos'],
  ['13973', 'CP-032', 'RF-VTA-12.7', 'Pedidos no muestra la barra de favoritos'],
  ['13974', 'CP-037', 'RF-VTA-12.8', 'Usuario con solo CrearFactura usa favoritos'],
];
const COBERTURA = [
  ['RF-VTA-12.1', 'CP-001 a CP-003', '3', 'CP-001'],
  ['RF-VTA-12.2', 'CP-004 a CP-010', '7', 'CP-004'],
  ['RF-VTA-12.3', 'CP-011 a CP-015', '5', 'CP-012'],
  ['RF-VTA-12.4', 'CP-016 a CP-020', '5', 'CP-016'],
  ['RF-VTA-12.5', 'CP-021 a CP-027', '7', 'CP-022'],
  ['RF-VTA-12.6', 'CP-028 a CP-031', '4', 'CP-028'],
  ['RF-VTA-12.7', 'CP-032 a CP-035', '4', 'CP-032'],
  ['RF-VTA-12.8', 'CP-036 a CP-039', '4', 'CP-037'],
];
const detalle = caso => res.resultados.filter(r => r.caso === caso);

// ── contenido ──
const portada = [
  new Paragraph({ spacing: { before: 2600, after: 200 }, children: [t('HACKATHON IA · DCP PERÚ', { bold: true, color: GRIS, size: 22, characterSpacing: 40 })] }),
  new Paragraph({ spacing: { after: 120 }, children: [t('QA con IA', { bold: true, color: NAVY, size: 72 })] }),
  new Paragraph({ spacing: { after: 400 }, border: { bottom: { style: BorderStyle.SINGLE, size: 18, color: 'F59E0B', space: 12 } },
    children: [t('RF-VTA-12 · Favoritos en Nueva Venta', { color: NAVY, size: 40 })] }),
  new Paragraph({ spacing: { after: 80 }, children: [t('Guía de presentación de la fase de Pruebas y Entrega', { size: 26, color: '334155' })] }),
  new Paragraph({ spacing: { after: 1600 }, children: [t('Punto de Venta Comercial (.NET 10 + Angular) · Azure DevOps', { size: 22, color: GRIS })] }),
  tabla(['', ''], [
    [[b('Presenta')], 'Alexander — QA y pase a producción'],
    [[b('Equipo')], 'Andrea (requisitos, ERS y diseño) · Frank (construcción) · Alexander (QA y entrega)'],
    [[b('Fecha')], '27 de noviembre de 2026'],
    [[b('Ambiente')], 'Proyecto de demo con datos ficticios (cliente Minimarket Demo S.A.C.)'],
  ], [1, 4], { sinCabecera: true }),
  
];

const indice = [
  new Paragraph({ pageBreakBefore: true, spacing: { after: 200 }, children: [t('Contenido', { bold: true, size: 32, color: NAVY })] }),
  new TableOfContents('Contenido', { hyperlink: true, headingStyleRange: '1-2' }),
  p([t('Si el índice aparece vacío, en Word haz clic derecho sobre él → Actualizar campos.', { italics: true, size: 18, color: GRIS })]),
];

const sec1 = [
  h1('1. Mi rol en el ciclo de vida'),
  p('El requerimiento pasa por cinco fases, cada una con una persona responsable y una IA que la asiste. Mi parte son las dos últimas: comprobar que lo construido cumple lo que pidió el cliente y entregarlo con su evidencia.'),
  tabla(['Fase', 'Responsable', 'IA', 'Entregable', 'ISO 29110'], [
    ['1. Requisitos y análisis', 'Andrea', 'ChatGPT', 'ERS v1.8 (RF-VTA-12) e historia de usuario', 'PM.1 · SI.2'],
    ['2. Diseño', 'Andrea', 'Codex', 'Diseño técnico', 'SI.3'],
    ['3. Construcción', 'Frank', 'Cursor', 'Código, pruebas unitarias y PR', 'SI.4'],
    [[b('4. Pruebas (QA)')], [b('Alexander')], [b('Claude + Claude Code')], [b('Casos desde el ERS, ejecución y reporte de QA')], [b('SI.5')]],
    [[b('5. Entrega')], [b('Alexander')], [b('Claude Code')], [b('Matriz de trazabilidad y PR a producción')], [b('SI.6 · PM.4')]],
  ], [2.2, 1.4, 1.8, 3.4, 1.2]),
  espacio(),
  h3('Herramientas que usé'),
  bullet([b('Claude: '), t('me ayuda a pensar los escenarios y redactar casos, reportes y bugs.')]),
  bullet([b('Claude Code: '), t('trabaja sobre el código y las herramientas: lee los repositorios, corre pruebas, escribe los scripts de prueba y arma la evidencia.')]),
  bullet([b('MCP de Azure DevOps: '), t('conexión oficial de Microsoft que permite a la IA leer y registrar casos, resultados y comentarios en Azure DevOps, siempre con mi usuario y mis permisos.')]),
  bullet([b('Playwright: '), t('maneja un navegador real como lo haría un cajero y comprueba lo que aparece en pantalla.')]),
  bullet([b('Vitest: '), t('las pruebas unitarias del Front, que revisan cada pieza de la pantalla por separado.')]),
  espacio(),
  nota([[b('La regla de oro: la IA propone, QA decide. '), t('La IA redacta, ejecuta y ordena la evidencia; yo decido qué se prueba, reviso cada resultado y apruebo. Nada se registra en Azure DevOps sin que vea antes el borrador.')]], 'EAF2FF', '9DB7E5'),
];

const sec2 = [
  h1('2. Paso 1 · Diseño de pruebas desde el ERS'),
  p('Las pruebas no salen de la imaginación de la IA: salen del requisito RF-VTA-12 del ERS v1.8, que Andrea redactó a partir del acta 012-2026. Cada regla del ERS es un criterio de aceptación de la historia (PBI 13963) y debe tener al menos un caso de prueba.'),
  tabla(['Regla ERS', 'Criterio', 'Qué debe cumplir'], REGLAS, [1.4, 0.9, 6]),
  espacio(),
  h3('Técnicas de diseño'),
  bullet([b('Valores límite: '), t('donde está el límite de 5 se prueba justo alrededor: 0 favoritos (barra vacía), 4 (aún se puede agregar), 5 (lleno) y 6 (debe rechazarse con el mensaje).')]),
  bullet([b('Partición de equivalencia: '), t('se agrupan situaciones que deben comportarse igual y se prueba un representante de cada grupo: usuario con o sin favoritos, producto activo o desactivado, con o sin precio en la sucursal, pantalla Nueva Venta frente a Pedidos, usuario con CrearFactura o con CrearBoleta.')]),
  espacio(),
  h3('Cobertura: 39 casos, todas las reglas cubiertas'),
  p('Con apoyo de Claude diseñé un catálogo de 39 casos. Revisé que ninguna regla quedara sin caso. Para la demo elegí uno representativo por regla (suite de 8).'),
  tabla(['Regla ERS', 'Casos del catálogo', 'N.º', 'Caso en la suite de demo'], COBERTURA, [1.6, 2.4, 0.7, 2.3]),
  p([t('Total: 39 casos · 8 reglas · 0 reglas sin caso.', { bold: true })], { spacing: { before: 80, after: 120 } }),
  h3('Suite de demo (8 casos)'),
  tabla(['Test Case', 'Caso', 'Regla', 'Qué comprueba'], SUITE.map(r => [r[0], r[1], r[2], r[3]]), [1.1, 1, 1.4, 5]),
];

const sec3 = [
  h1('3. Paso 2 · Registro en Azure DevOps'),
  p('Los casos se registran en Azure DevOps para que todo el equipo los vea y queden ligados al requisito. Lo hice desde Claude Code con el MCP de Azure DevOps: la IA me mostró el borrador de cada caso y, con mi aprobación, los creó.'),
  bullet([b('Test Plan 13975 '), t('"[DEMO] Hackathon IA".')]),
  bullet([b('Suite 13977 '), t('basada en el requisito: el PBI 13963 "RF-VTA-12 · Favoritos en Nueva Venta".')]),
  bullet([b('8 Test Case (13967 a 13974) '), t('vinculados al PBI 13963 con el vínculo "Tested By". Así, desde la historia se ve qué casos la prueban y con qué resultado.')]),
  ...figura('ado-01-test-plans-define.png', 'Test Plan 13975 › suite 13977 con los 8 Test Case de RF-VTA-12.'),
  ...figura('ado-02-pbi-13963.png', 'PBI 13963: historia, criterios y Development con los PR completados.'),
];

const tablaPlaywright = [
  ['Barra vacía', 'Entra un cajero sin favoritos y abre Nueva Venta', 'Mensaje de ayuda y ningún botón', 'CP-001-barra-vacia.png'],
  ['CP-001', 'Entra un cajero con 3 favoritos y abre Nueva Venta', 'La barra muestra los 3, en orden de alta', 'CP-001.png'],
  ['CP-004', 'Busca "Leche" y pulsa la estrella', 'Entra a la barra (4 de 5); el buscador sigue abierto', 'CP-004.png'],
  ['CP-012', 'Llega a 5 y pulsa la estrella de un 6.º', 'Aviso con el texto exacto; la barra sigue en 5', 'CP-012.png'],
  ['CP-022', 'Dos clics en el favorito "Azúcar"', 'Una sola línea con cantidad 2; total S/ 9.00', 'CP-022.png'],
  ['CP-016', 'Cierra sesión y vuelve a entrar', 'Los mismos 5 favoritos, en el mismo orden', 'CP-016.png'],
  ['CP-032', 'Abre Nuevo Pedido', 'No hay barra ni consulta de favoritos', 'CP-032.png'],
];

const SCRIPT = [
  "// 1. Toda llamada a /api/... la responde el script (sin BD).",
  "await page.route(/\/api\//, route => api.handle(route));",
  "",
  "// 2. El simulador aplica la regla del ERS: máximo 5.",
  "if (lista.length >= 5)",
  "  return json({ status: 409,",
  "    detail: 'Máximo 5 favoritos. Quita uno para agregar otro.' }, 409);",
  "lista.push(idArticulo);",
  "",
  "// 3. La prueba actúa como el cajero y verifica lo que ve.",
  "await page.getByRole('button',",
  "  { name: 'Marcar como favorito: Atún en lata 170 g' }).click();",
  "await page.locator('.toast').filter({ hasText: 'Máximo 5 favoritos' }).waitFor();",
];

const casos = [
  ['CP-001', 'RF-VTA-12.1', 'La barra muestra los favoritos al abrir Nueva Venta', ['CP-001-barra-vacia.png', 'CP-001.png'],
    'Al abrir Nueva Venta, el cajero ve su barra de favoritos en el orden en que los agregó. Sin favoritos ve un mensaje de ayuda.',
    'Cajero sin favoritos: "Aún no tienes favoritos. Márcalos con la estrella desde el buscador.". Cajero con 3: Azúcar rubia 1 kg · Arroz extra 1 kg · Aceite vegetal 1 L, en ese orden.'],
  ['CP-004', 'RF-VTA-12.2', 'Marcar un producto con la estrella del buscador', ['CP-004.png'],
    'Al pulsar la estrella, el producto entra a la barra sin elegirlo para la venta y sin cerrar el buscador.',
    '"Leche entera 1 L" entra a la barra (4 de 5); la estrella queda marcada y el buscador sigue abierto.'],
  ['CP-012', 'RF-VTA-12.3', 'Intentar un sexto favorito', ['CP-012.png'],
    'Con 5 favoritos, marcar otro muestra "Máximo 5 favoritos. Quita uno para agregar otro." y no lo agrega.',
    'Aparece el aviso con el texto exacto del acta; la barra sigue con 5 y la estrella de "Atún en lata" no cambia.'],
  ['CP-022', 'RF-VTA-12.5', 'Clic en un favorito que ya está en la venta', ['CP-022.png'],
    'El primer clic agrega 1 unidad; el segundo suma en la misma línea, sin repetirla.',
    'Una sola línea de "Azúcar rubia 1 kg" con cantidad 2; total a pagar S/ 9.00 (2 × S/ 4.50).'],
  ['CP-016', 'RF-VTA-12.4', 'Los favoritos se mantienen al cerrar sesión', ['CP-016.png'],
    'Al volver a iniciar sesión, el cajero ve los mismos favoritos (se guardan en el servidor, no en el navegador).',
    'Al salir se borra la sesión del navegador; al volver a entrar aparecen los mismos 5 favoritos en el mismo orden.'],
  ['CP-032', 'RF-VTA-12.7', 'Pedidos no muestra la barra de favoritos', ['CP-032.png'],
    'La barra existe solo en Nueva Venta; en Nuevo Pedido no aparece.',
    'Nuevo Pedido se abre sin barra y sin ninguna consulta de favoritos al servidor.'],
];

const sec4 = [
  h1('4. Paso 3 · Ejecución de las pruebas'),
  nota([[b('Situación de esta noche: '), t('no había VPN hacia la base de datos. En lugar de esperar, probé la pantalla real con un servidor simulado y reforcé la parte del servidor con revisión de código (Paso 4). Lo que solo se puede probar con base de datos quedó Blocked (CP-028 y CP-037, ver Paso 5).')]]),
  espacio(),
  h2('4a. Pruebas unitarias del Front (Vitest)'),
  p('Son pruebas automáticas que revisan cada pieza de la pantalla por separado, en segundos. Las ejecuté sobre la rama certificacion, que es la que va a QA.'),
  tabla(['Indicador', 'Resultado'], [
    ['Archivos de prueba', '65 de 65 en verde'],
    ['Pruebas en total', [estado('565 de 565 en verde · 0 fallan', VERDE)]],
    ['Pruebas de favoritos (ventas-favoritos.spec.ts)', [estado('19 de 19 en verde', VERDE)]],
    ['Tiempo de ejecución', '≈ 12 segundos'],
  ], [3, 3]),
  espacio(),
  p('Las 19 pruebas de favoritos validan, entre otras cosas:'),
  bullet('la barra muestra los favoritos en orden de alta y, si no hay, el mensaje de ayuda (12.1);'),
  bullet('la estrella marca y desmarca sin elegir el artículo ni cerrar el buscador; si el servidor rechaza el 6.º, la estrella no cambia (12.2 y 12.3);'),
  bullet('un favorito sin precio en la sucursal se ve deshabilitado (12.4);'),
  bullet('un clic agrega 1, varios clics suman en la misma línea, también con descuentos y cantidades decimales (12.5);'),
  bullet('al editar una venta existente no aparece la barra (12.7).'),
  p([t('Evidencia: ', { bold: true }), code('recursos\\evidencias\\unit-front.txt')]),

  new Paragraph({ heading: HeadingLevel.HEADING_2, pageBreakBefore: true, children: [t('4b. Playwright aplicado a este requerimiento')] }),
  h3('Qué es'),
  p('Playwright es una herramienta que abre un navegador de verdad y lo maneja solo: escribe, hace clic y lee la pantalla, exactamente como lo haría un cajero. Al final compara lo que ve con lo que dice el ERS.'),
  h3('Por qué lo usamos'),
  bullet([b('Prueba la pantalla real: '), t('es el mismo Front que irá a producción (rama certificacion), no una maqueta.')]),
  bullet([b('Repetible: '), t('el mismo script se corre en cada nuevo pase y siempre hace exactamente lo mismo.')]),
  bullet([b('Automático y rápido: '), t('los 6 casos y las 7 verificaciones se ejecutan en unos 24 segundos, con captura de evidencia incluida.')]),
  h3('Cómo probamos sin base de datos'),
  p('Toda pantalla pide sus datos al servidor (la API). Con la función page.route de Playwright, el script intercepta esas llamadas y responde él mismo con datos ficticios: un minimarket de ejemplo, dos cajeros y ocho productos. Para los favoritos el simulador aplica las reglas del ERS (máximo 5, 409 con el mensaje del acta) y responde con el mismo formato que el backend real. Así la pantalla se comporta como en certificación, pero sin tocar ninguna base de datos.'),
  p([t('Fragmento del script (simplificado, sin credenciales):', { bold: true })]),
  new Table({ width: { size: ANCHO, type: WidthType.DXA }, columnWidths: [ANCHO], rows: [new TableRow({ children: [new TableCell({
    width: { size: ANCHO, type: WidthType.DXA }, shading: { type: ShadingType.CLEAR, color: 'auto', fill: 'F4F6FA' },
    margins: { top: 100, bottom: 100, left: 160, right: 160 },
    borders: Object.fromEntries(['top', 'bottom', 'left', 'right'].map(k => [k, { style: BorderStyle.SINGLE, size: 4, color: 'C9D1DD' }])),
    children: SCRIPT.map(l => new Paragraph({ spacing: { after: 0 }, children: [code(l || ' ')] })),
  })] })] }),
  espacio(),
  h3('Qué hace cada prueba'),
  tabla(['Caso', 'Acción en pantalla', 'Verificación', 'Captura'], tablaPlaywright, [1.1, 2.8, 3, 1.9]),
  espacio(),
  p([t('Resultado: ', { bold: true }), estado(`${res.resultados.filter(r => r.ok).length} de ${res.resultados.length} verificaciones en verde.`, VERDE),
    t(' Scripts: '), code('recursos\\evidencias\\e2e\\casos-rf-vta-12.js'), t(' · resultados: '), code('e2e-resultados.json')]),
  p([t('Cómo leer las capturas: ', { bold: true }), t('cada una es un recorte real de la pantalla. Los recuadros naranjas numerados marcan lo que se verificó; arriba va el caso y la regla, y abajo lo esperado, lo obtenido y el resultado.')]),

  new Paragraph({ heading: HeadingLevel.HEADING_2, pageBreakBefore: true, children: [t('4c. Casos ejecutados, uno por uno')] }),
  ...casos.flatMap(([id, regla, titulo, imgs, esperado, obtenido], i) => [
    h3(`${id} · ${titulo} (${regla})`, i > 0),
    ...imgs.flatMap(img => figura(img, `${id} — ${img.includes('vacia') ? 'barra vacía para un cajero sin favoritos' : titulo.toLowerCase()}.`,
      { maxH: img === 'CP-016.png' ? 640 : (imgs.length > 1 ? 330 : 560) })),
    tabla(['', ''], [
      [[b('Esperado')], esperado],
      [[b('Obtenido')], obtenido],
      [[b('Resultado')], [estado('Passed', VERDE), t(`  (${detalle(id).length} verificación${detalle(id).length === 1 ? '' : 'es'} automática${detalle(id).length === 1 ? '' : 's'} en verde)`, { size: 19 })]],
    ], [1.2, 6], { sinCabecera: true }),
  ]),
];

const sec5 = [
  h1('5. Paso 4 · Revisión del backend contra el ERS'),
  p('Lo que ocurre en el servidor (guardar, contar el máximo, borrar desactivados, validar permisos) no se ve en la pantalla. Por eso revisé con Claude Code el código del backend, regla por regla, para ubicar exactamente dónde se cumple cada una. El backend compila sin errores en la rama certificacion.'),
  tabla(['Regla', 'Dónde se cumple', 'Cumple'], [
    ['12.1 Barra en orden de alta', 'ArticuloFavoritoController (GET) · GetFavoritosArticulosQueryHandler · repositorio ordenado por fecha de alta', [estado('Sí', VERDE)]],
    ['12.2 Marcar / desmarcar', 'ArticuloFavoritoController (POST y DELETE) · handlers Agregar y Quitar', [estado('Sí', VERDE)]],
    ['12.3 Máximo 5 y mensaje', 'FavoritoReglas.MaxFavoritos = 5 · ArticuloFavoritoErrors (texto exacto) · alta en una sola sentencia que impide pasar de 5 aunque haya dos pestañas', [estado('Sí', VERDE)]],
    ['12.4 Por usuario, persistente, todas las sucursales', 'Tabla dbo.UsuarioArticuloFavorito (sin columna de sucursal) · usuario tomado siempre de la sesión, nunca del cliente', [estado('Sí', VERDE)]],
    ['12.5 Clic suma en la misma línea', 'Regla de pantalla: ventas-form-dialog (agregarDesdeFavorito), cubierta por Vitest y Playwright', [estado('Sí', VERDE)]],
    ['12.6 Desactivado se quita y no vuelve', 'PurgarInactivosAsync borra (no solo oculta) los favoritos de artículos inactivos, al listar y antes de agregar', [estado('Sí', VERDE)]],
    ['12.7 Solo Nueva Venta', 'Endpoint bajo /ventas/favoritos · la barra solo existe en el formulario Nueva Venta', [estado('Sí', VERDE)]],
    ['12.8 Sin permiso nuevo', 'Favoritos exige CrearFactura o CrearBoleta y no se agregó permiso; pero el buscador de artículos exige PuntoDeVenta (ArticuloVentaController.cs:47-48)', [estado('Hallazgo', AMBAR)]],
  ], [2.3, 5.2, 0.9]),
  espacio(),
  h3('CP-028 y CP-037: por qué quedan Blocked'),
  p('Estos dos casos solo se pueden ejecutar contra la base de datos y no se han ejecutado nunca (ni el 26/11 ni hoy). Sin VPN quedaron bloqueados; la revisión de código no reemplaza la prueba, solo reduce el riesgo:'),
  bullet([b('CP-028 (12.6): '), t('hay que desactivar un producto real. La revisión de código es favorable: la purga borra el favorito y no vuelve al reactivarse.')]),
  bullet([b('CP-037 (12.8): '), t('hay que entrar con un usuario que tenga solo CrearFactura. La revisión encontró un riesgo: el buscador de artículos exige el permiso PuntoDeVenta, así que ese usuario no podría buscar productos ni marcar favoritos. Contradice el criterio CA-8 y se registró como Bug.')]),
  p([t('Ambos se ejecutarán con base de datos en certificación antes del pase a producción.', { italics: true })]),
  p([t('Detalle con archivo y línea: ', { bold: true }), code('recursos\\evidencias\\verificacion-backend.md')]),
];

const sec6 = [
  h1('6. Paso 5 · Resultados'),
  tabla(['Test Case', 'Caso', 'Regla', 'Resultado', 'Evidencia'], [
    ['13967', 'CP-001', '12.1', [estado('Passed', VERDE)], 'Playwright + Vitest'],
    ['13968', 'CP-004', '12.2', [estado('Passed', VERDE)], 'Playwright + Vitest'],
    ['13969', 'CP-012', '12.3', [estado('Passed', VERDE)], 'Playwright + Vitest + código'],
    ['13970', 'CP-016', '12.4', [estado('Passed', VERDE)], 'Playwright (hoy, servidor simulado) + código'],
    ['13971', 'CP-022', '12.5', [estado('Passed', VERDE)], 'Playwright + Vitest'],
    ['13972', 'CP-028', '12.6', [estado('Blocked', AMBAR)], 'Requiere BD (sin VPN) · revisión de código favorable'],
    ['13973', 'CP-032', '12.7', [estado('Passed', VERDE)], 'Playwright + Vitest + código'],
    ['13974', 'CP-037', '12.8', [estado('Blocked', AMBAR)], 'Requiere BD · hallazgo de permisos (Bug)'],
  ], [1.1, 1, 0.8, 1.1, 3.6]),
  p([t('Resumen: ', { bold: true }), estado('6 de 8 Passed (75 %)', VERDE), t(' · '), estado('2 Blocked (requieren BD)', AMBAR), t(' · 0 Failed.')], { spacing: { before: 120, after: 120 } }),
  nota([[b('Mensaje principal: '), t('6 de 8 casos pasaron (75 %); 2 requieren base de datos y quedaron pendientes; QA detectó un riesgo de permisos antes de producción. '), b('Recomendación: aprobar con reservas.')]], 'EAF2FF', '9DB7E5'),
  espacio(),
  h3('Pruebas con base de datos del 26/11 (PC anterior, BD de desarrollo)'),
  p([t('Cubrieron la API, la concurrencia y la interfaz en general; no incluyeron CP-016, CP-028, CP-032 ni CP-037.', { italics: true, size: 20 })]),
  tabla(['Prueba', 'Resultado'], [
    ['Pruebas de la API de favoritos', [estado('26 de 26', VERDE)]],
    ['Concurrencia (dos pestañas a la vez, máximo de 5)', [estado('OK', VERDE)]],
    ['Pruebas de interfaz', [estado('15 de 15', VERDE)]],
    ['npm test (pruebas unitarias del Front)', [estado('565 de 565', VERDE)]],
  ], [5, 2]),
  espacio(),
  h3('Bug detectado con IA (ya corregido)'),
  tabla(['Campo', 'Detalle'], [
    ['Qué pasaba', 'Al pedir agregar o quitar un favorito con un identificador de producto 0 o -1, el servidor respondía 404 ("no encontrado") en vez de 400 ("dato inválido").'],
    ['Por qué importa', 'Un 404 hace creer que el producto no existe, cuando el problema es el dato enviado. Confunde a quien integra y oculta errores.'],
    ['Cómo se detectó', 'Las pruebas de API generadas con la IA incluyeron valores límite inválidos (0 y negativos), que normalmente nadie prueba a mano.'],
    ['Corrección', 'Validación "el identificador debe ser mayor que 0" al agregar y al quitar → responde 400. Incluida en el commit f5e1fe6, ya en certificacion.'],
    ['Estado', [estado('Cerrado · verificado', VERDE)]],
  ], [1.6, 6]),
  espacio(),
  h3('Hallazgo de QA antes de producción: permiso PuntoDeVenta'),
  tabla(['Campo', 'Detalle'], [
    ['Qué pasa', 'El buscador de artículos de Nueva Venta exige el permiso PuntoDeVenta (ArticuloVentaController.cs:47-48). Un cajero con solo CrearFactura o CrearBoleta no puede buscar productos y, por lo tanto, no puede marcar favoritos.'],
    ['Por qué importa', 'Contradice el criterio CA-8 ("sin ningún permiso adicional"). Sin esta revisión, el problema habría aparecido en producción con cajeros reales.'],
    ['Cómo se detectó', 'Revisión del código del backend asistida por IA, al preparar CP-037; el riesgo ya estaba anotado en el resumen de QA del 26/11 y hoy se confirmó en el código.'],
    ['Acción', 'Registrado como Bug de severidad Media, vinculado al PBI 13963 y al Test Case 13974. Corregir el permiso del buscador o ajustar CA-8 con Andrea.'],
    ['Estado', [estado('Abierto · bloquea CP-037', AMBAR)]],
  ], [1.6, 6]),
  espacio(),
  h3('Observaciones (fuera del alcance de RF-VTA-12)'),
  bullet([b('OBS-01: '), t('un usuario sin el permiso "Modificar precio de venta" ve el subtotal en S/ 0.00. Pasa también sin favoritos y viene de código anterior. Se propone registrarlo como bug aparte (Figura siguiente).')]),
  bullet([b('R-1: '), t('si un producto se desactiva y se reactiva antes de que el cajero vuelva a abrir Nueva Venta, el favorito no llega a borrarse. A confirmar con Andrea si el ERS exige ese caso.')]),
  ...figura('OBS-01-subtotal-sin-permiso-precio.png', 'OBS-01 — subtotal en 0.00 sin el permiso de modificar precio (observación, no bug de RF-VTA-12).', { maxH: 420 }),
];

const sec7 = [
  h1('7. Paso 6 · Resultados en Test Plans'),
  p('Los resultados quedan registrados en Azure DevOps (Test Plans → Execute), cada uno con su comentario de evidencia. Así cualquiera del equipo, y Soporte antes de aprobar producción, ve el estado sin pedirme un reporte aparte.'),
  ...figura('ado-03-test-plans-execute.png', 'Test Plans › Execute: 6 casos en Passed y 2 en Blocked (CP-028 y CP-037).'),
];

const sec8 = [
  h1('8. Paso 7 · Trazabilidad y entrega'),
  p('La matriz de trazabilidad responde la pregunta de gerencia y de ISO 29110: "¿se cumplió todo lo pedido, y dónde está la prueba?". Cada regla del ERS tiene criterio, caso, código y resultado.'),
  tabla(['Regla ERS', 'Criterio', 'Caso', 'Commit / PR', 'Resultado'], [
    ['RF-VTA-12.1', 'CA-1', 'CP-001', 'Back f5e1fe6 (PR 11314) · Front f79a9f7 (PR 11315)', [estado('Passed', VERDE)]],
    ['RF-VTA-12.2', 'CA-2', 'CP-004', 'Back f5e1fe6 (PR 11314) · Front f79a9f7 (PR 11315)', [estado('Passed', VERDE)]],
    ['RF-VTA-12.3', 'CA-3', 'CP-012', 'Back f5e1fe6 (PR 11314) · Front f79a9f7 (PR 11315)', [estado('Passed', VERDE)]],
    ['RF-VTA-12.4', 'CA-4', 'CP-016', 'Back f5e1fe6 (PR 11314)', [estado('Passed', VERDE)]],
    ['RF-VTA-12.5', 'CA-5', 'CP-022', 'Front f79a9f7 (PR 11315)', [estado('Passed', VERDE)]],
    ['RF-VTA-12.6', 'CA-6', 'CP-028', 'Back f5e1fe6 (PR 11314)', [estado('Blocked', AMBAR)]],
    ['RF-VTA-12.7', 'CA-7', 'CP-032', 'Front f79a9f7 (PR 11315)', [estado('Passed', VERDE)]],
    ['RF-VTA-12.8', 'CA-8', 'CP-037', 'Back f5e1fe6 (PR 11314) · Bug de permisos', [estado('Blocked', AMBAR)]],
  ], [1.4, 0.9, 0.9, 3.8, 1.1]),
  p([t('Evidencia: 6 de 8 reglas con prueba aprobada; 12.6 y 12.8 pendientes de BD. ', { bold: true }), t('Pase a certificación: PR 11316 (Back) y PR 11317 (Front). Pase a producción: PR 11324 (Back) y PR 11325 (Front), completados; el PBI 13963 quedó en Done (en el proceso real los aprueba Soporte; en la demo se completaron para cerrar el flujo). Tareas 13964 (BD), 13965 (Backend) y 13966 (Frontend).')], { spacing: { before: 120, after: 160 } }),
  h3('Flujo de entrega'),
  tabla(['Pase', 'Lo abre', 'Uso de la IA', 'Aprueba'], [
    ['feature → desarrollo', 'Desarrollo', 'Descripción del PR', 'No requiere (como hoy)'],
    ['desarrollo → certificacion', 'Desarrollo', 'Resumen del pase: qué cambió y qué probar', [b('QA (Alexander)')]],
    ['certificacion → produccion', 'QA (Alexander)', 'Reporte de QA, matriz de trazabilidad y notas de versión, generados con Claude Code', [b('Soporte')]],
  ], [2.2, 1.6, 3.4, 1.6]),
  espacio(),
  nota([[b('Mismo proceso, mismos aprobadores: '), t('QA aprueba el release a certificación y Soporte aprueba el de producción. La IA no aprueba nada; arma la evidencia para que quien aprueba la tenga en un solo lugar.')]], 'EAF2FF', '9DB7E5'),
  espacio(),
  ...figura('ado-04-bug-13978.png', 'Bug 13978 (hallazgo de permisos) vinculado al PBI 13963 y al Test Case 13974.'),
  ...figura('ado-05-pr-11324-produccion.png', 'PR 11324 certificacion → produccion completado, con las notas de versión y el resultado de QA.'),
];

const sec9 = [
  h1('9. Guion de 8 minutos'),
  tabla(['Minuto', 'Qué muestro', 'Qué digo'], [
    ['0:00 – 0:45', 'Sección 1: fases y mi rol', '"Soy QA. Mi trabajo es comprobar que lo construido cumple lo que pidió el cliente y entregarlo con evidencia. La IA propone; yo decido."'],
    ['0:45 – 2:00', 'Sección 2: reglas y cobertura', '"Las pruebas salen del ERS, no de la IA. 8 reglas, 39 casos, ninguna regla sin caso. Probamos los bordes: 0, 4, 5 y 6 favoritos."'],
    ['2:00 – 2:45', 'Azure DevOps: Test Plan 13975 (ado-01, ado-02)', '"Claude Code los registró en Azure DevOps con el MCP, previa aprobación mía del borrador. Cada caso queda ligado a la historia."'],
    ['2:45 – 3:30', 'Vitest: 565 de 565', '"Son 565 pruebas automáticas en 12 segundos; 19 son de favoritos."'],
    ['3:30 – 5:30', 'En vivo: node casos-rf-vta-12.js y tarjetas CP-012 y CP-022', '"Anoche no había VPN. En vez de esperar, simulamos el servidor y probamos la pantalla real como un cajero: 7 de 7 en 24 segundos, con su captura."'],
    ['5:30 – 6:15', 'Sección 5: revisión del backend, bug 0/-1 y hallazgo de permisos', '"Lo que no se ve en pantalla lo revisamos en el código, regla por regla. Así encontramos un bug con valores inválidos y un riesgo de permisos antes de producción."'],
    ['6:15 – 7:15', 'Resultados, Test Plans y matriz (ado-03, ado-04)', '"6 de 8 casos pasaron (75 %); 2 requieren base de datos y quedaron pendientes; QA detectó un riesgo de permisos antes de producción. La matriz conecta regla → caso → código → resultado."'],
    ['7:15 – 8:00', 'PR a producción (ado-05) y cierre', '"Recomiendo aprobar con reservas. Mismo proceso y mismos aprobadores: QA aprueba certificación y Soporte producción. La IA no reemplaza al QA: le quita lo repetitivo."'],
  ], [1.3, 2.7, 5]),
];

const sec10 = [
  h1('10. Preguntas probables de gerencia'),
  ...[
    ['¿La IA reemplaza al QA?', 'No. La IA redacta, ejecuta y ordena la evidencia. El QA decide qué se prueba, revisa cada resultado y aprueba. Ningún caso, resultado ni bug se registra sin aprobación humana.'],
    ['¿Qué pasa si la IA se equivoca?', 'Por eso todo pasa por revisión: cada caso se contrasta con el ERS y cada resultado tiene su captura. Ejemplo de esta noche: la IA detectó un subtotal en S/ 0.00; antes de llamarlo bug verifiqué que no era de este requerimiento y lo registré como observación aparte.'],
    ['¿Cuánto tiempo ahorra?', 'Datos medidos: las 565 pruebas unitarias corren en unos 12 segundos y las pruebas de pantalla en unos 24, siempre igual, en cada pase. La redacción de casos, reporte y matriz pasa de horas a minutos de revisión. El ahorro exacto en horas se medirá en el piloto.'],
    ['¿Es seguro?', 'Sí: proyecto y repositorios de demo, datos ficticios, ninguna clave en los prompts ni en los scripts, y la conexión con Azure DevOps (MCP) usa mi propia cuenta con mis permisos. La IA no aprueba ni fusiona Pull Requests.'],
    ['¿Por qué se probó sin base de datos?', 'Anoche no había VPN. En lugar de detener QA, simulamos el servidor para probar la pantalla real y revisamos el código del backend regla por regla. Lo que sí necesita la base de datos no se dio por aprobado: quedó Blocked.'],
    ['¿Por qué hay casos Blocked?', 'Porque QA no aprueba lo que no pudo probar. CP-028 (desactivar un producto) y CP-037 (permisos de un usuario real) solo se prueban contra la base de datos. El código se ve bien en CP-028 y en CP-037 reveló un riesgo de permisos que ya está registrado. Ambos se ejecutarán en certificación antes del pase a producción; por eso la recomendación es aprobar con reservas.'],
  ].flatMap(([q, a]) => [
    new Paragraph({ spacing: { before: 160, after: 60 }, keepNext: true, children: [t(q, { bold: true, color: NAVY, size: 24 })] }),
    p(a),
  ]),
];

// ── documento ──
const doc = new Document({
  creator: 'Alexander (QA)', title: 'Guía QA · RF-VTA-12 Favoritos en Nueva Venta',
  styles: {
    default: { document: { run: { font: FONT, size: 22, color: '1E293B' } } },
    paragraphStyles: [
      { id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true,
        run: { font: FONT, size: 34, bold: true, color: NAVY },
        paragraph: { spacing: { before: 120, after: 200 }, keepNext: true, outlineLevel: 0,
          border: { bottom: { style: BorderStyle.SINGLE, size: 8, color: 'F59E0B', space: 6 } } } },
      { id: 'Heading2', name: 'Heading 2', basedOn: 'Normal', next: 'Normal', quickFormat: true,
        run: { font: FONT, size: 28, bold: true, color: NAVY },
        paragraph: { spacing: { before: 240, after: 120 }, keepNext: true, outlineLevel: 1 } },
      { id: 'Heading3', name: 'Heading 3', basedOn: 'Normal', next: 'Normal', quickFormat: true,
        run: { font: FONT, size: 24, bold: true, color: '334155' },
        paragraph: { spacing: { before: 200, after: 100 }, keepNext: true, outlineLevel: 2 } },
    ],
  },
  numbering: { config: [
    { reference: 'vinetas', levels: [
      { level: 0, format: LevelFormat.BULLET, text: '•', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 540, hanging: 270 } } } },
      { level: 1, format: LevelFormat.BULLET, text: '–', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 1000, hanging: 270 } } } },
    ] },
    { reference: 'numeros', levels: [
      { level: 0, format: LevelFormat.DECIMAL, text: '%1.', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 540, hanging: 300 } } } },
    ] },
  ] },
  sections: [{
    properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1300, bottom: 1300, left: 1440, right: 1440 } }, titlePage: true },
    headers: { default: new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT,
      children: [t('QA con IA · RF-VTA-12 Favoritos en Nueva Venta', { size: 17, color: GRIS })] })] }) },
    footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [
      t('Página ', { size: 17, color: GRIS }), new TextRun({ children: [PageNumber.CURRENT], font: FONT, size: 17, color: GRIS }),
      t(' de ', { size: 17, color: GRIS }), new TextRun({ children: [PageNumber.TOTAL_PAGES], font: FONT, size: 17, color: GRIS }),
      t('  ·  Datos ficticios · Proyecto de demo', { size: 17, color: GRIS }),
    ] })] }) },
    children: [...portada, ...indice, ...sec1, ...sec2, ...sec3, ...sec4, ...sec5, ...sec6, ...sec7, ...sec8, ...sec9, ...sec10],
  }],
});

Packer.toBuffer(doc).then(buf => {
  fs.writeFileSync(SALIDA, buf);
  const faltan = ['ado-01-test-plans-define.png', 'ado-02-pbi-13963.png', 'ado-03-test-plans-execute.png', 'ado-04-bug-13978.png', 'ado-05-pr-11324-produccion.png'].filter(f => !fs.existsSync(path.join(CAPS, f)));
  console.log(`OK ${SALIDA} · ${nFig} figuras · capturas pendientes: ${faltan.join(', ') || 'ninguna'}`);
});
