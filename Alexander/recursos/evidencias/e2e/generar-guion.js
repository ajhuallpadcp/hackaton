// Genera D:\Hackaton\Guion_Exposicion_Alexander.docx — guion de exposición de Alexander, diapositiva por diapositiva.
// Uso: node generar-guion.js   (usa las miniaturas de recursos\presentacion\miniaturas)
'use strict';
const fs = require('fs');
const path = require('path');
const {
  Document, Packer, Paragraph, TextRun, ImageRun, Table, TableRow, TableCell, WidthType, ShadingType,
  AlignmentType, HeadingLevel, BorderStyle, LevelFormat, PageBreak, Footer, Header, PageNumber, TableOfContents, VerticalAlign,
} = require('docx');

const RAIZ = path.resolve(__dirname, '../../..');
const MINI = path.resolve(__dirname, '../../presentacion/miniaturas');
const SALIDA = path.join(RAIZ, 'Guion_Exposicion_Alexander.docx');
const NAVY = '1B1464', AZUL = '0D3B8E', MORADO = '6A1B9A', GRIS = '5B6472', VERDE = '15803D', AMBAR = 'B45309';
const FONT = 'Calibri', ANCHO = 9026;

const t = (text, o = {}) => new TextRun({ text, font: FONT, ...o });
const b = text => t(text, { bold: true });
const p = (runs, o = {}) => new Paragraph({ children: (Array.isArray(runs) ? runs : [runs]).map(r => typeof r === 'string' ? t(r) : r), spacing: { after: 110, line: 276 }, ...o });
const h1 = text => new Paragraph({ heading: HeadingLevel.HEADING_1, pageBreakBefore: true, children: [t(text)] });
const h2 = (text, nueva = false) => new Paragraph({ heading: HeadingLevel.HEADING_2, pageBreakBefore: nueva, children: [t(text)] });
const h3 = text => new Paragraph({ heading: HeadingLevel.HEADING_3, children: [t(text)] });
const vin = runs => p(runs, { numbering: { reference: 'v', level: 0 }, spacing: { after: 60, line: 276 } });
const numI = (inst, runs) => p(runs, { numbering: { reference: 'n', level: 0, instance: inst }, spacing: { after: 60, line: 276 } });
const espacio = () => new Paragraph({ spacing: { after: 100 }, children: [] });

function caja(lineas, fill = 'EEF2FF', borde = '9DB7E5') {
  return new Table({ width: { size: ANCHO, type: WidthType.DXA }, columnWidths: [ANCHO], rows: [new TableRow({ children: [new TableCell({
    width: { size: ANCHO, type: WidthType.DXA }, shading: { type: ShadingType.CLEAR, color: 'auto', fill },
    margins: { top: 100, bottom: 100, left: 160, right: 160 },
    borders: Object.fromEntries(['top', 'bottom', 'left', 'right'].map(k => [k, { style: BorderStyle.SINGLE, size: 6, color: borde }])),
    children: lineas.map(l => p(l, { spacing: { after: 50, line: 276 } })),
  })] })] });
}
function tabla(enc, filas, anchos) {
  const tot = anchos.reduce((a, c) => a + c, 0), esc = anchos.map(a => Math.round(a * ANCHO / tot));
  esc[esc.length - 1] += ANCHO - esc.reduce((a, c) => a + c, 0);
  const borde = { style: BorderStyle.SINGLE, size: 4, color: 'C9D1DD' }, bordes = { top: borde, bottom: borde, left: borde, right: borde };
  const celda = (c, i, cab, par) => new TableCell({ width: { size: esc[i], type: WidthType.DXA }, borders: bordes, verticalAlign: VerticalAlign.CENTER,
    margins: { top: 50, bottom: 50, left: 90, right: 90 }, shading: { type: ShadingType.CLEAR, color: 'auto', fill: cab ? NAVY : (par ? 'F6F8FB' : 'FFFFFF') },
    children: [new Paragraph({ spacing: { after: 0 }, children: (Array.isArray(c) ? c : [c]).map(r => typeof r === 'string' ? t(r, { size: 19, bold: cab, color: cab ? 'FFFFFF' : undefined }) : r) })] });
  return new Table({ width: { size: ANCHO, type: WidthType.DXA }, columnWidths: esc, rows: [
    new TableRow({ tableHeader: true, children: enc.map((h, i) => celda(h, i, true)) }),
    ...filas.map((f, k) => new TableRow({ cantSplit: true, children: f.map((c, i) => celda(c, i, false, k % 2 === 1)) })),
  ] });
}
function mini(n) {
  const f = path.join(MINI, `diapositiva-${String(n).padStart(2, '0')}.png`);
  const buf = fs.readFileSync(f), w = buf.readUInt32BE(16), h = buf.readUInt32BE(20), ancho = 430;
  return new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 60, after: 120 }, keepNext: true,
    children: [new ImageRun({ type: 'png', data: buf, transformation: { width: ancho, height: Math.round(ancho * h / w) } })] });
}

// Bloque de una diapositiva: imagen, tiempo, qué se ve, qué decir, para entenderlo, si te preguntan.
function diapo(n, titulo, { tiempo, ves, dices, entiende = [], preguntas = [], ojo }) {
  const out = [h2(`Diapositiva ${n} · ${titulo}`, true), mini(n),
    p([b('Tiempo sugerido: '), t(tiempo)]),
    h3('Qué se ve'), ...ves.map(v => vin(v)),
    h3('Qué digo (guion)'), caja(dices.map(d => [t(d, { italics: true })]), 'F5F3FF', 'C7C2F0'),
  ];
  if (entiende.length) out.push(h3('Para entenderlo'), ...entiende.map(e => p(e)));
  if (ojo) out.push(espacio(), caja([[b('Ojo: '), t(ojo)]], 'FFF8E6', 'F2C14E'));
  if (preguntas.length) out.push(h3('Si me preguntan…'), ...preguntas.flatMap(([q, a]) => [p([b(q)], { spacing: { after: 30 }, keepNext: true, keepLines: true }), p(a, { keepLines: true })]));
  return out;
}

// ─────────────────────────── CONTENIDO ───────────────────────────
const portada = [
  new Paragraph({ spacing: { before: 2400, after: 160 }, children: [t('HACKATHON IA · DATA CONSULTING', { bold: true, color: GRIS, size: 22 })] }),
  new Paragraph({ spacing: { after: 120 }, children: [t('Guion de exposición', { bold: true, color: NAVY, size: 64 })] }),
  new Paragraph({ spacing: { after: 360 }, border: { bottom: { style: BorderStyle.SINGLE, size: 18, color: 'F5A623', space: 12 } },
    children: [t('Alexander · QA y Entrega', { color: AZUL, size: 40 })] }),
  p([t('Todo lo que voy a exponer, diapositiva por diapositiva: qué se ve, qué digo, la explicación para entenderlo y qué responder si me preguntan.', { size: 24 })]),
  espacio(),
  tabla(['', ''], [
    [[b('Presentación')], 'Hackathon_IA_DCP.pptx (25 diapositivas)'],
    [[b('Documento de respaldo')], 'Guia_QA_RF-VTA-12.pdf (24 páginas, con toda la evidencia)'],
    [[b('Caso')], 'RF-VTA-12 · Favoritos en Nueva Venta (Punto de Venta Comercial)'],
    [[b('Fecha')], '27 de noviembre de 2026'],
  ], [1.3, 4]),
];

const indice = [new Paragraph({ pageBreakBefore: true, spacing: { after: 200 }, children: [t('Contenido', { bold: true, size: 32, color: NAVY })] }),
  new TableOfContents('Contenido', { hyperlink: true, headingStyleRange: '1-2' })];

const resumen = [
  h1('1. Mi parte en una página'),
  p('En la presentación de 90 minutos yo hago tres cosas: abro (contexto), presento mi fase (QA y entrega) y cierro (cómo trabajó la IA, seguridad, beneficios y preguntas). Andrea y Frank presentan sus secciones en medio.'),
  tabla(['Bloque', 'Diapositivas', 'Quién', 'Minutos aprox.'], [
    ['Apertura y contexto', '1 a 6', [b('Alexander')], '15'],
    ['Requisitos, ERS y diseño', '7 a 10', 'Andrea', '15'],
    ['Construcción y pruebas unitarias', '11 a 13', 'Frank', '15'],
    ['QA y pase a producción', '14 a 22', [b('Alexander')], '20'],
    ['Skills, seguridad, beneficios y cierre', '23 a 25', [b('Alexander')], '10'],
    ['Preguntas', '25', 'Los tres', '12'],
  ], [3, 1.5, 1.4, 1.4]),
  espacio(),
  h3('Los tres mensajes que tienen que quedar'),
  numI(1, [b('La IA propone, la persona decide. '), t('Nada se crea, aprueba ni publica sin que una persona lo revise.')]),
  numI(1, [b('Mismo proceso, mismos aprobadores. '), t('No cambiamos el flujo de ramas ni quién aprueba: QA aprueba certificación, Soporte aprueba producción.')]),
  numI(1, [b('Sin costos nuevos y con resultados medibles. '), t('565 pruebas en 12 segundos, 7 verificaciones de pantalla en 24 segundos, y un riesgo de permisos detectado antes de producción.')]),
  espacio(),
  h3('Datos para memorizar'),
  tabla(['Dato', 'Valor'], [
    ['Requerimiento', 'RF-VTA-12 · Favoritos en Nueva Venta · 8 reglas (12.1 a 12.8)'],
    ['Historia en Azure DevOps', 'PBI 13963 (estado Done) · tareas 13964, 13965, 13966'],
    ['Casos diseñados', '39 casos · 0 reglas sin caso · suite de demo de 8 (1 por regla)'],
    ['Test Plan / suite', 'Plan 13975 · suite 13977 · Test Case 13967 a 13974'],
    ['Resultado', [t('6 de 8 Passed (75 %)', { bold: true, color: VERDE, size: 19 }), t(' · 2 Blocked: CP-028 y CP-037 (requieren base de datos)', { size: 19 })]],
    ['Hallazgo de QA', 'Bug 13978 · el buscador exige el permiso PuntoDeVenta (severidad Media)'],
    ['Bug corregido', 'Ids 0 y -1 respondían 404 en vez de 400'],
    ['Pruebas unitarias', 'npm test 565/565 · 19 de favoritos'],
    ['Pruebas de pantalla', 'Playwright 7/7 verificaciones en 24 segundos'],
    ['Pull Requests', '11314/11315 → desarrollo · 11316/11317 → certificación · 11324/11325 → producción'],
    ['Recomendación de QA', 'Aprobar con reservas'],
  ], [1.7, 4.3]),
];

const conceptos = [
  h1('2. Conceptos clave, explicados simple'),
  p('Si entiendes estas ideas, puedes explicar cualquier diapositiva con tus palabras.'),
  ...[
    ['QA (aseguramiento de la calidad)', 'Mi trabajo es comprobar que lo que se construyó cumple lo que pidió el cliente, y dejar evidencia de eso. No es "buscar errores al azar": cada prueba sale de una regla escrita en el ERS.'],
    ['ERS y RF-VTA-12', 'El ERS (Especificación de Requisitos de Software) es el documento con lo que el sistema debe hacer. RF-VTA-12 es el requisito de favoritos; tiene 8 reglas numeradas de 12.1 a 12.8. Cada regla tiene un criterio de aceptación en la historia (CA-1 a CA-8).'],
    ['Caso de prueba', 'Una receta: precondición (cómo está el sistema antes), pasos (qué hace el cajero) y resultado esperado. Ej. CP-012: con 5 favoritos, marcar un sexto debe mostrar "Máximo 5 favoritos. Quita uno para agregar otro." y no agregarlo.'],
    ['Valores límite', 'Los errores suelen esconderse en los bordes. Si el máximo es 5, se prueba con 0 (vacío), 4 (todavía entra), 5 (lleno) y 6 (debe rechazarse).'],
    ['Partición de equivalencia', 'Agrupar situaciones que deben comportarse igual y probar una de cada grupo: con o sin favoritos, producto activo o desactivado, Nueva Venta o Pedidos, CrearFactura o CrearBoleta.'],
    ['Passed / Blocked / Failed', 'Passed: se probó y cumple. Failed: se probó y no cumple. Blocked: no se pudo probar por algo externo (aquí, falta de acceso a la base de datos). Blocked no es "falló"; es "pendiente".'],
    ['Pruebas unitarias (Vitest)', 'Pruebas automáticas que revisan cada pieza del Front por separado. Las escribió Frank; yo las ejecuté en la rama de QA: 565 de 565 en verde, 19 de ellas de favoritos.'],
    ['Playwright', 'Herramienta que abre un navegador real y lo maneja solo, como un cajero: escribe, hace clic y lee la pantalla. Luego compara lo que ve con lo esperado y toma la captura de evidencia.'],
    ['API simulada (page.route)', 'La pantalla le pide datos al servidor (la API). Como no había VPN a la base de datos, el script intercepta esas llamadas y responde él mismo con datos ficticios, aplicando las reglas del ERS (por ejemplo, el máximo de 5). Así se prueba la pantalla real sin tocar ninguna base de datos. Lo que depende de la base de datos real se marcó Blocked.'],
    ['Revisión de código', 'Lo que pasa en el servidor no se ve en pantalla (guardar, contar el máximo, borrar desactivados, validar permisos). Por eso revisé el código del backend regla por regla para ubicar dónde se cumple cada una. Así se encontró el hallazgo de permisos.'],
    ['Claude y Claude Code', 'Claude es el asistente con el que se diseñan casos y se redactan reportes. Claude Code es el mismo asistente trabajando sobre el código y las herramientas: lee repositorios, corre pruebas, escribe scripts y registra en Azure DevOps.'],
    ['MCP de Azure DevOps', 'Un conector oficial de Microsoft que le permite a la IA leer y escribir en Azure DevOps (casos, comentarios, bugs, PR) usando mi usuario y mis permisos. Antes de cada escritura la IA me mostró el borrador y yo di el OK.'],
    ['Test Plans', 'Módulo de Azure DevOps donde viven los casos de prueba (pestaña Define) y sus resultados (pestaña Execute).'],
    ['Pull Request (PR)', 'La solicitud para pasar código de una rama a otra. Flujo: feature → desarrollo → certificación (donde prueba QA) → producción. QA aprueba el paso a certificación; Soporte aprueba el paso a producción.'],
    ['Matriz de trazabilidad', 'La tabla que une regla del ERS → criterio → caso de prueba → commit/PR → resultado. Responde "¿se cumplió todo lo pedido y dónde está la prueba?". Es la evidencia que pide ISO 29110.'],
    ['ISO 29110', 'Norma de procesos para equipos pequeños de software. Mis fases corresponden a SI.5 (pruebas/verificación) y SI.6 (entrega). Pide evidencia de que lo entregado cumple los requisitos: la matriz y los reportes.'],
  ].flatMap(([c, d]) => [p([t(c, { bold: true, color: AZUL, size: 23 })], { spacing: { before: 120, after: 30 }, keepNext: true }), p(d)]),
];


const origenCasos = [
  h1('3. De dónde salen los casos de prueba'),
  p('Esta sección explica, paso a paso, cómo se hicieron los casos de prueba y de dónde tomó la información la IA. Es la base de la diapositiva 16.'),
  h3('La cadena de origen'),
  tabla(['Paso', 'Documento', 'Quién', 'Qué aporta'], [
    ['1', 'Acta 012-2026', 'Cliente y Andrea', '6 acuerdos y 3 pendientes de la reunión con el cliente.'],
    ['2', 'ERS v1.8 · RF-VTA-12', 'Andrea (ChatGPT)', '8 reglas numeradas, de 12.1 a 12.8.'],
    ['3', 'Historia PBI 13963', 'Andrea (Codex + MCP)', '8 criterios de aceptación (CA-1 a CA-8) en formato Dado / Cuando / Entonces.'],
    ['4', 'Casos de prueba', 'Alexander (Claude)', '39 casos; 8 en la suite de demo 13977, cada uno ligado a su criterio.'],
  ], [0.6, 1.9, 1.7, 4]),
  espacio(),
  h3('Cómo se convierte un criterio en un caso (ejemplo CP-012)'),
  tabla(['Parte del criterio CA-3.b', 'Texto del criterio', 'En el caso CP-012 se convierte en…'], [
    [[b('Dado')], 'un cajero que ya tiene 5 favoritos', 'Precondición: cajero.demo1 con 5 favoritos (P1 a P5); P6 Fideos Demo 500 g activo y no favorito. Datos ficticios.'],
    [[b('Cuando')], 'intenta marcar un sexto producto', 'Pasos: 1) abrir Nueva Venta; 2) buscar "Fideos" y pulsar la estrella de P6.'],
    [[b('Entonces')], 'el sistema muestra "Máximo 5 favoritos. Quita uno para agregar otro.", no agrega el producto y sus 5 favoritos no cambian', 'Resultado esperado: aparece el mensaje exacto; P6 no se agrega; la barra sigue con P1 a P5; la estrella de P6 queda sin marcar.'],
  ], [1.4, 2.6, 3.6]),
  espacio(),
  h3('Los pasos que se siguieron'),
  numI(2, [b('Leer el ERS y la historia. '), t('Se toman las 8 reglas y los 8 criterios de aceptación del PBI 13963.')]),
  numI(2, [b('Convertir cada criterio en un caso. '), t('El "Dado" es la precondición, el "Cuando" son los pasos y el "Entonces" es el resultado esperado, con datos ficticios concretos.')]),
  numI(2, [b('Ampliar con técnicas de diseño. '), t('Valores límite alrededor del máximo de 5 (0, 4, 5 y 6) y partición de equivalencia (activo o desactivado, Nueva Venta o Pedidos, CrearFactura o CrearBoleta). Así salen más casos por regla: 39 en total.')]),
  numI(2, [b('Revisar la cobertura. '), t('Comprobar que ninguna regla quede sin caso (0 reglas sin caso).')]),
  numI(2, [b('Elegir la suite de demo. '), t('Un caso representativo por regla, de prioridad Alta: 8 casos.')]),
  numI(2, [b('Registrar en Azure DevOps. '), t('Claude Code mostró el borrador de cada caso y, con mi OK, los creó en Test Plans (suite 13977) vinculados a la historia con "Tested By".')]),
  espacio(),
  h3('Cada caso dice de dónde sale'),
  tabla(['Test Case', 'Caso', 'Regla', 'Criterio de la historia'], [
    ['13967', 'CP-001', '12.1', 'CA-1.a · al abrir Nueva Venta ve la barra con sus favoritos'],
    ['13968', 'CP-004', '12.2', 'CA-2.a · marca con la estrella y el producto entra a la barra'],
    ['13969', 'CP-012', '12.3', 'CA-3.b · con 5, el sexto muestra el mensaje y no se agrega'],
    ['13970', 'CP-016', '12.4', 'CA-4.a · cierra sesión, vuelve y sus favoritos siguen'],
    ['13971', 'CP-022', '12.5', 'CA-5.b · con cantidad N, un clic la pasa a N+1 en la misma línea'],
    ['13972', 'CP-028', '12.6', 'CA-6.a · un producto desactivado deja de mostrarse'],
    ['13973', 'CP-032', '12.7', 'CA-7.a · en Pedidos no aparece la barra'],
    ['13974', 'CP-037', '12.8', 'CA-8 · sin permiso nuevo puede ver, marcar y desmarcar'],
  ], [1, 1, 0.8, 5]),
  espacio(),
  h3('Qué hizo la IA hoy con esos casos'),
  numI(3, [b('Los leyó desde Azure DevOps '), t('con el MCP: precondición, pasos y resultado esperado de los 8.')]),
  numI(3, [b('Leyó el código del Front '), t('(servicio de favoritos, barra y formulario de Nueva Venta) para saber qué botones, mensajes y llamadas a la API usar.')]),
  numI(3, [b('Convirtió 6 casos en un script de Playwright '), t('(casos-rf-vta-12.js): cada bloque del script es un caso con sus acciones y verificaciones. CP-028 y CP-037 no, porque necesitan la base de datos.')]),
  numI(3, [b('Revisó el código del backend '), t('regla por regla; al preparar CP-037 encontró el problema del permiso PuntoDeVenta (Bug 13978).')]),
  numI(3, [b('Registró los resultados '), t('en cada caso, con su comentario de evidencia.')]),
  espacio(),
  caja([[b('Frase para la exposición: '), t('"La IA no inventa las pruebas. Toma cada criterio de aceptación de la historia, que sale del ERS, y lo convierte en un caso: el Dado es la precondición, el Cuando son los pasos y el Entonces es el resultado esperado. Luego aplica valores límite y partición para cubrir los bordes. Yo reviso cada caso antes de que se registre."', { italics: true })]]),
  espacio(),
  caja([[b('Aclaración honesta: '), t('los 8 casos de la suite se diseñaron y registraron el 26/11 en la otra PC. El catálogo de 39 que ves en Catalogo_Casos_RF-VTA-12.docx se reconstruyó el 27/11 desde el ERS y los criterios: respeta los rangos por regla, los 8 casos de Azure DevOps y los códigos de las pruebas Vitest.')]], 'FFF8E6', 'F2C14E'),
];

const apertura = [
  h1('4. Apertura y contexto (diapositivas 1 a 6)'),
  p('Yo abro la presentación. El objetivo de este bloque es que gerencia entienda el problema, la idea y el caso antes de que cada uno presente su fase.'),
  ...diapo(1, 'Portada', { tiempo: '1 minuto',
    ves: ['Título "IA en el Ciclo de Vida del Software", con "IA" en rojo.', 'El equipo con su rol y la fecha.', 'A la derecha, un robot conectado a las fases del desarrollo.'],
    dices: ['Buenos días. Somos Andrea, Frank y yo, Alexander.', 'Tomamos un requerimiento real del Punto de Venta y lo llevamos de un acta de reunión hasta producción. En cada fase hubo una persona responsable y una IA que la asistió.', 'Tres mensajes para quedarse: no cambiamos el proceso de la empresa, la IA hace lo repetitivo y la persona siempre decide. Y sin costos nuevos.'],
  }),
  ...diapo(2, 'Agenda', { tiempo: '1 minuto',
    ves: ['Cinco tarjetas: Contexto, 01 Andrea, 02 Frank, 03 Alexander y Cierre.'],
    dices: ['Primero el contexto: el problema, el ciclo de vida, el flujo de ramas y el caso.', 'Luego cada uno presenta su fase: Andrea requisitos y diseño, Frank construcción, y yo QA y entrega.', 'Cerramos con cómo trabajó la IA, seguridad y beneficios.'],
  }),
  ...diapo(3, 'El problema hoy', { tiempo: '3 minutos',
    ves: ['Tres problemas: trazabilidad manual, evidencia ISO a mano y PR sin contrastar con requisitos.', 'Abajo, la propuesta.'],
    dices: ['Hoy, saber qué requisito cubre cada cambio se arma a mano, y casi siempre al final.', 'La evidencia para ISO 29110 se escribe después de cada release: son horas de documentos.', 'Y en los Pull Request revisamos el código, pero no siempre si cumple lo que pidió el cliente.', 'No es un problema de personas: es trabajo repetitivo. La propuesta es una IA por fase, con una persona responsable que aprueba.'],
    preguntas: [['¿Cuántas horas se pierden hoy?', 'No lo medimos con precisión en esta demo; la idea es medirlo en un piloto. Lo que sí medimos es el tiempo de las pruebas automáticas.']],
  }),
  ...diapo(4, 'Ciclo de vida del software con IA', { tiempo: '3 minutos',
    ves: ['Cinco fases en línea: Requisitos, Diseño, Construcción, Pruebas y Entrega.', 'Cada una con responsable, IA que asiste, entregable y su proceso de ISO 29110.'],
    dices: ['Este es el ciclo que seguimos. Requisitos y diseño: Andrea, con ChatGPT y Codex. Construcción: Frank, con Cursor. Pruebas y entrega: yo, con Claude y Claude Code.', 'Cada fase tiene un entregable concreto y un proceso de ISO 29110, y nada pasa a la siguiente fase sin aprobación humana.'],
    entiende: ['PM.1 es planificación del proyecto; SI.2 a SI.6 son las actividades de implementación: requisitos, diseño, construcción, pruebas y entrega.'],
  }),
  ...diapo(5, 'Flujo de ramas y quién aprueba', { tiempo: '3 minutos',
    ves: ['Las cuatro ramas: feature, desarrollo, certificacion y produccion.', 'Tres PR: quién lo abre, qué hace la IA y quién aprueba.'],
    dices: ['Respetamos el flujo actual de la empresa. Frank trabaja en una rama feature y la pasa a desarrollo; Cursor le redacta la descripción.', 'El pase a certificación lo aprueba QA, es decir yo.', 'El pase a producción lo abro yo con la evidencia que arma Claude Code, y lo aprueba Soporte.', 'La IA no aprueba ningún PR: ayuda a construir, documentar y probar.'],
    ojo: 'En la demo, los PR a producción (11324 y 11325) se completaron para cerrar el flujo, porque son repositorios de prueba sin despliegue. En el proceso real los aprueba Soporte. Si lo preguntan, dilo así.',
  }),
  ...diapo(6, 'El caso RF-VTA-12', { tiempo: '3 minutos',
    ves: ['El problema del cliente y las 8 reglas.', 'Una captura real de la barra de favoritos en Nueva Venta.'],
    dices: ['El caso: un minimarket (cliente ficticio) tiene colas en horas punta porque el cajero busca los mismos productos en cada venta, de 10 a 15 segundos por producto.', 'La solución: una barra con hasta 5 productos favoritos por cajero, que se agregan con un clic.', 'Elegimos este caso porque toca base de datos, backend y frontend, y tiene reglas claras y fáciles de probar.', 'Ahora Andrea les cuenta cómo pasamos del acta al requisito.'],
    entiende: ['Las 8 reglas: 12.1 barra en Nueva Venta, 12.2 marcar con la estrella, 12.3 máximo 5 con mensaje, 12.4 por usuario y persistentes, 12.5 clic suma en la misma línea, 12.6 un desactivado se quita y no vuelve, 12.7 solo en Nueva Venta, 12.8 sin permiso nuevo.'],
  }),
];

const companeros = [
  h1('5. Secciones de Andrea y Frank (diapositivas 7 a 13)'),
  p('No las expongo yo, pero conviene conocerlas para enlazar con mi parte y responder si me preguntan.'),
  tabla(['Diapositiva', 'Quién', 'Idea principal'], [
    ['7 · Separador 01', 'Andrea', 'Requisitos, ERS y diseño, con ChatGPT y Codex.'],
    ['8 · Del acta a la historia', 'Andrea', '6 acuerdos y 3 pendientes del acta → historia con 8 criterios (CA-1 a CA-8).'],
    ['9 · ERS y diseño técnico', 'Andrea', '8 reglas; tabla UsuarioArticuloFavorito, 3 endpoints y el componente de la barra.'],
    ['10 · Registro en Azure DevOps', 'Andrea', 'PBI 13963 con criterios, tareas y los 6 PR completados.'],
    ['11 · Separador 02', 'Frank', 'Construcción con Cursor.'],
    ['12 · Cómo está construido', 'Frank', 'CQRS, Result Pattern, alta atómica (nunca más de 5) y componente Angular.'],
    ['13 · Commits, PR y unitarias', 'Frank', 'Commits ligados a las tareas, 565/565 pruebas unitarias.'],
  ], [2.2, 1, 4.2]),
  espacio(),
  caja([[b('Mi enlace al tomar la palabra (después de la diapositiva 13): '), t('"Gracias, Frank. Con el código en certificación, empieza mi trabajo: comprobar que todo eso cumple lo que pidió el cliente y entregarlo con evidencia."', { italics: true })]]),
];

const miSeccion = [
  h1('6. Mi sección: QA y pase a producción (diapositivas 14 a 22)'),
  p('Cada diapositiva de mi sección lleva arriba a la derecha una etiqueta morada con la herramienta que usé en ese paso (Claude, Claude Code + MCP, Playwright…). Úsala como recordatorio de qué herramienta mencionar.'),
  ...diapo(14, 'Separador 03 · QA y pase a producción', { tiempo: '1 minuto',
    ves: ['Número 03, "QA y pase a producción".', 'Mis herramientas: Claude · Claude Code · MCP · Playwright · Vitest. ISO 29110 SI.5 y SI.6.', 'A la derecha, el robot con la insignia de QA.'],
    dices: ['Mi fase es QA y entrega: comprobar que lo construido cumple lo que pidió el cliente y entregarlo con evidencia.', 'Mi regla de oro: la IA propone, QA decide.'],
  }),
  ...diapo(15, 'Mi stack de QA con IA', { tiempo: '3 minutos',
    ves: ['Seis herramientas, cada una con qué hizo y su resultado: Claude, Claude Code, MCP de Azure DevOps, Playwright, Vitest y Azure Test Plans.', 'A la derecha, el resumen de las acciones reales de la IA en Azure DevOps.', 'Abajo, la evidencia generada.'],
    dices: ['Estas son las herramientas de mi fase.', 'Claude: con él diseñé los 39 casos desde el ERS y redacté el reporte y el bug.', 'Claude Code: es la IA trabajando sobre el código. Leyó los repositorios, corrió las pruebas, escribió los scripts y armó la evidencia.', 'El MCP de Azure DevOps: el conector que le permite registrar en Azure DevOps con mi usuario. Con él dejó los comentarios, el bug y los PR.', 'Playwright: prueba la pantalla real como un cajero; ya lo vamos a ver. Vitest: las 565 pruebas unitarias. Y Azure Test Plans, donde quedan los casos y sus resultados.', 'A la derecha está el resumen de las acciones reales que hizo la IA en Azure DevOps. Cada escritura la aprobé yo antes.'],
    entiende: ['La diferencia clave: Claude "piensa y redacta" (como un chat); Claude Code "ejecuta" (abre archivos, corre comandos, usa herramientas como el MCP o Playwright). El MCP es el "cable" entre Claude Code y Azure DevOps.'],
    preguntas: [['¿La IA tenía acceso libre a Azure DevOps?', 'No. El MCP usa mi propia cuenta y mis permisos, solo en el proyecto de demo, y antes de cada escritura me mostraba el borrador.']],
  }),
  ...diapo(16, 'Diseño de pruebas: del ERS al caso', { tiempo: '3 a 4 minutos',
    ves: ['Etiqueta: Claude.', 'Arriba, la cadena: Acta 012-2026 → ERS v1.8 → Historia PBI 13963 → Casos de prueba.',
      'A la izquierda, el ejemplo: el criterio CA-3.b convertido en el caso CP-012 (Dado → precondición, Cuando → pasos, Entonces → resultado esperado).',
      'A la derecha: 39 casos para 8 reglas, los valores límite 0/4/5/6 y la partición de equivalencia.'],
    dices: ['La IA no inventa las pruebas. Miren la cadena de arriba: el acta del cliente se convirtió en el ERS, el ERS en la historia con 8 criterios de aceptación, y de cada criterio salen los casos de prueba.',
      'Un ejemplo. El criterio CA-3.b dice: "Dado un cajero que ya tiene 5 favoritos, cuando intenta marcar un sexto, entonces ve el mensaje y no se agrega".',
      'El "Dado" se convierte en la precondición, con datos ficticios: un cajero de prueba con 5 productos. El "Cuando" son los pasos que hace el cajero: buscar "Fideos" y pulsar la estrella. Y el "Entonces" es lo que debo verificar: el mensaje exacto y la barra sin cambios.',
      'Después aplico dos técnicas para no quedarme solo con el caso feliz. Valores límite: si el máximo es 5, pruebo con 0, 4, 5 y 6. Y partición de equivalencia: activo o desactivado, Nueva Venta o Pedidos, Factura o Boleta.',
      'Así salen 39 casos, ninguna regla sin prueba. Para la demo elegí uno por regla. Claude me ayudó a redactarlos; yo revisé cada uno antes de registrarlo.'],
    entiende: ['Puedes comprobarlo en Azure DevOps: la descripción de cada caso dice de qué regla y de qué criterio sale. Por ejemplo, CP-012 dice "Regla: RF-VTA-12.3. Historia: CA-3.b". Ver la sección "De dónde salen los casos de prueba".',
      'Cobertura del catálogo de 39 casos: 12.1 CP-001 a 003 (3) · 12.2 CP-004 a 010 (7) · 12.3 CP-011 a 015 (5) · 12.4 CP-016 a 020 (5) · 12.5 CP-021 a 027 (7) · 12.6 CP-028 a 031 (4) · 12.7 CP-032 a 035 (4) · 12.8 CP-036 a 039 (4).'],
    ojo: 'El catálogo de 39 casos está en Catalogo_Casos_RF-VTA-12.docx (reconstruido el 27/11 desde el ERS; el original del 26/11 quedó en la otra PC). Tenlo abierto por si piden verlo.',
    preguntas: [['¿Por qué solo 8 en la demo si diseñaste 39?', 'Porque en 90 minutos no se pueden mostrar 39. Los 8 cubren las 8 reglas, uno por regla.'],
      ['¿Cómo sabes que la IA no se inventó casos?', 'Porque cada caso sale de un criterio de la historia y lo dice en su descripción. Yo revisé cada uno contra el ERS antes de registrarlo.']],
  }),
  ...diapo(17, 'Test Plans en Azure DevOps', { tiempo: '2 minutos',
    ves: ['Etiqueta: Claude Code + MCP · Test Plans.', 'Captura real de la pestaña Define (8 casos) y de Execute (6 Passed, 2 Blocked).', 'Tres indicadores: 8 vinculados al PBI, 6 Passed, 2 Blocked.'],
    dices: ['Los casos están en Azure DevOps, en el plan 13975, ligados a la historia con el vínculo "Tested By". Desde la historia se ve qué casos la prueban.', 'Claude Code los registró con el MCP después de que yo aprobé el borrador, y dejó en cada caso un comentario con el resultado y la evidencia.', 'Resultado: 6 en Passed y 2 en Blocked.'],
    entiende: ['"Tested By" es el tipo de vínculo de Azure DevOps entre una historia y el caso que la prueba.', 'Detalle técnico, por si preguntan: los resultados Passed/Blocked se marcaron con la API de Azure DevOps desde mi sesión del navegador, porque el MCP no tiene esa función. Comentarios, bug y PR sí se hicieron con el MCP.'],
  }),
  ...diapo(18, 'Playwright: así prueba la pantalla real', { tiempo: '3 minutos',
    ves: ['Etiqueta: Playwright + Edge.', 'El flujo: script → Edge con el Front real → API simulada → verificación → tarjeta de evidencia.', 'Un fragmento real del script, con comentarios.', 'Tres ideas: pantalla real, como un cajero, sin base de datos.'],
    dices: ['Playwright es una herramienta de Microsoft que abre un navegador de verdad, aquí Edge, y lo maneja solo: escribe, hace clic y lee la pantalla, como un cajero.', 'Miren el código. Paso 1: el script intercepta todas las llamadas a la API, así que ninguna llega a la base de datos.', 'Paso 2: el simulador aplica la regla del ERS. Si ya hay 5 favoritos, responde el error con el mensaje exacto del acta.', 'Pasos 3 y 4: la prueba hace clic en la estrella como lo haría el cajero y verifica que aparezca el mensaje.', 'Anoche no había VPN a la base de datos. Con esto probé la pantalla real, la misma que va a producción, sin tocar ninguna base de datos.'],
    entiende: ['page.route es la función de Playwright que "atrapa" las peticiones del navegador al servidor y deja que el script las responda. Es como poner un servidor de mentira entre la pantalla y la base de datos.', 'Lo que se prueba de verdad es la pantalla: botones, mensajes, cantidades, la barra. Lo simulado son solo las respuestas del servidor.'],
    ojo: 'Lo que depende de la base de datos real (desactivar un producto, permisos reales) no se puede probar con el servidor simulado: por eso CP-028 y CP-037 quedaron Blocked. No digas que la API simulada "prueba la base de datos".',
    preguntas: [['¿Entonces la prueba no es real?', 'La pantalla sí es real: es el Front de certificación ejecutándose en Edge. Lo simulado son las respuestas del servidor. Por eso lo que depende de la base de datos quedó Blocked.'], ['¿Por qué Playwright y no probar a mano?', 'Porque es repetible y rápido: el mismo script en cada pase, en 24 segundos, con captura de evidencia. A mano serían varios minutos por caso y sin evidencia uniforme.']],
  }),
  ...diapo(19, 'Playwright: 7 de 7 verificaciones en 24 segundos', { tiempo: '3 minutos (incluye demo en vivo opcional)',
    ves: ['La salida real de la consola: 7 PASS.', 'Indicadores: 7/7 verificaciones, 24 s, 7 tarjetas de evidencia.', 'El comando para correrlo en vivo.', 'Las tarjetas CP-012 (sexto favorito) y CP-022 (clic suma en la misma línea).'],
    dices: ['Este es el resultado real: 7 de 7 verificaciones en 24 segundos.', 'Por cada caso, Playwright genera una tarjeta de evidencia: un recorte real de la pantalla con lo verificado resaltado en naranja, lo esperado y lo obtenido.', 'CP-012 es el valor límite: con 5 favoritos, el sexto muestra el mensaje exacto del acta y no se agrega.', 'CP-022 es lo que pidió el cajero: si hace clic otra vez en el mismo producto, suma la cantidad en la misma línea.', '(Si hay tiempo) Lo corro en vivo… [ejecutar node casos-rf-vta-12.js].'],
  }),
  ...diapo(20, 'Resultados de QA', { tiempo: '3 minutos',
    ves: ['Etiqueta: Claude Code · revisión de código.', '6/8 casos Passed (75 %) y 2 Blocked.', 'La captura del Bug 13978.', 'El hallazgo de permisos y el bug corregido de ids 0 y -1.'],
    dices: ['6 de 8 casos pasaron, el 75 %. 2 requieren base de datos y quedaron pendientes: QA no aprueba lo que no pudo probar.', 'Y lo más valioso: revisando el código del backend con Claude Code detecté un riesgo antes de producción. El buscador de productos exige el permiso PuntoDeVenta, así que un cajero con solo CrearFactura o CrearBoleta no podría usar favoritos. Eso contradice el criterio 8. Quedó registrado como el Bug 13978.', 'Además, en las pruebas de la API apareció un error con identificadores 0 y -1: el servidor respondía "no encontrado" en vez de "dato inválido". Ya está corregido.', 'Mi recomendación: aprobar con reservas.'],
    entiende: ['"Aprobar con reservas": el desarrollo está bien, pero antes del despliegue real hay que ejecutar CP-028 y CP-037 con base de datos y resolver el Bug 13978.', 'El hallazgo no es un error del código de favoritos: es una regla de permisos del buscador, anterior a este requerimiento, que choca con el criterio CA-8.'],
    ojo: 'El bug de ids 0 y -1 se encontró y corrigió el 26/11 en la otra PC. Confirma cómo se detectó antes de afirmarlo con detalle.',
    preguntas: [['¿Por qué hay casos Blocked?', 'Porque solo se pueden probar contra la base de datos y anoche no había VPN. No los di por aprobados: se ejecutarán en certificación antes de producción.'], ['¿El Bug 13978 bloquea el pase?', 'Es severidad Media. La decisión es de negocio: corregir el permiso del buscador o ajustar el criterio CA-8 con Andrea. Por eso la recomendación es aprobar con reservas.']],
  }),
  ...diapo(21, 'Matriz de trazabilidad', { tiempo: '2 minutos',
    ves: ['Etiqueta: Claude Code + MCP.', 'Tabla: regla del ERS → criterio → caso → commit/PR → resultado, para las 8 reglas.'],
    dices: ['Esta tabla responde la pregunta de gerencia y de ISO 29110: ¿se cumplió todo lo pedido y dónde está la prueba?', 'Cada regla tiene su criterio, su caso, el código que la implementa y el resultado. Claude Code la armó leyendo el ERS, la historia, los casos, los commits y los PR desde Azure DevOps con el MCP, sin que yo la escribiera a mano.', '6 reglas con prueba aprobada; la 12.6 y la 12.8 quedan pendientes de base de datos.'],
  }),
  ...diapo(22, 'Entrega: de certificación a producción', { tiempo: '2 minutos',
    ves: ['Etiqueta: Claude Code + MCP · Azure Repos.', 'Captura del PR 11324 completado, con las notas de versión y el resultado de QA.', 'Los tres pases: desarrollo (11314/11315), certificación (11316/11317, aprueba QA) y producción (11324/11325, aprueba Soporte).'],
    dices: ['Este es el PR a producción. En la descripción van las notas de versión y el resultado de QA, generados con Claude Code y creados con el MCP, vinculados a la historia.', 'Los 6 PR del flujo quedaron completados y la historia está en Done.', 'En el proceso real, este PR lo aprueba Soporte con toda la evidencia en un solo lugar. En la demo lo completamos para cerrar el flujo de punta a punta.', 'Con esto cierro mi fase. Para terminar, cómo hicimos que la IA siga el proceso de la empresa y cómo lo hicimos seguro.'],
  }),
];

const cierre = [
  h1('7. Cierre (diapositivas 23 a 25)'),
  ...diapo(23, 'Skills, AGENTS.md y seguridad', { tiempo: '3 minutos',
    ves: ['Tabla de skills por persona y herramienta.', 'Cinco reglas de seguridad.'],
    dices: ['Una skill es una instrucción guardada que la IA sigue siempre igual: mismo formato, mismos pasos. Así el proceso de la empresa queda dentro de la IA. AGENTS.md es el archivo común con la arquitectura, los patrones y las reglas del proyecto.', 'Seguridad: usamos solo el proyecto de demo y datos ficticios; el MCP entra con la cuenta de cada uno; la IA muestra un borrador antes de crear algo; no aprueba PR por su cuenta; y guardamos los prompts como evidencia.'],
  }),
  ...diapo(24, 'Beneficios, costo y siguiente etapa', { tiempo: '3 minutos',
    ves: ['0 licencias nuevas · 565 pruebas en ~12 s · 7 verificaciones en 24 s · 1 riesgo detectado antes de producción.', 'Siguiente etapa: Pipeline Doctor, Prod Detective y multiagentes.'],
    dices: ['Sin costos nuevos: usamos las licencias que el equipo ya tiene.', 'Datos medidos: 565 pruebas unitarias en unos 12 segundos y 7 verificaciones de pantalla en 24, en cada pase y siempre igual. Y un riesgo de permisos detectado antes de llegar a producción.', 'Siguiente etapa: Pipeline Doctor, que diagnostica por qué falló un build; Prod Detective, que va de un error en producción a su causa en el código; y orquestación entre agentes, siempre con aprobación humana.'],
    ojo: 'Si tienes una estimación de horas ahorradas por fase, este es el momento de decirla. Si no, propón medirla en un piloto.',
  }),
  ...diapo(25, 'Gracias · ¿Preguntas?', { tiempo: '12 minutos de preguntas',
    ves: ['Mensaje final y el equipo.'],
    dices: ['Para cerrar: la IA propone, la persona decide. Mismo proceso, mismos aprobadores, sin costos nuevos.', 'Gracias. ¿Preguntas?'],
  }),
];

const preguntas = [
  h1('8. Preguntas probables de gerencia'),
  ...[
    ['¿La IA reemplaza al QA?', 'No. La IA redacta, ejecuta y ordena la evidencia. El QA decide qué se prueba, revisa cada resultado y aprueba. Ningún caso, resultado ni bug se registró sin mi aprobación.'],
    ['¿Qué pasa si la IA se equivoca?', 'Por eso todo pasa por revisión: cada caso se contrasta con el ERS y cada resultado tiene su captura. Ejemplo real: la IA vio un subtotal en S/ 0.00; antes de llamarlo bug verifiqué que no era de este requerimiento y quedó como observación aparte.'],
    ['¿Cuánto tiempo ahorra?', 'Lo medido: 565 pruebas unitarias en ~12 segundos y 7 verificaciones de pantalla en 24, en cada pase. La redacción de casos, reportes y matriz pasa de horas a minutos de revisión. El ahorro exacto en horas se mediría en un piloto.'],
    ['¿Es seguro?', 'Proyecto y repositorios de demo, datos ficticios, ninguna clave en prompts ni scripts, y el MCP usa mi propia cuenta con mis permisos. La IA no aprueba PR por su cuenta.'],
    ['¿Por qué se probó sin base de datos?', 'No había VPN. En vez de detener QA, simulamos el servidor para probar la pantalla real y revisamos el código regla por regla. Lo que sí necesita la base de datos no se dio por aprobado: quedó Blocked.'],
    ['¿Por qué hay casos Blocked?', 'Porque QA no aprueba lo que no pudo probar. CP-028 y CP-037 se ejecutarán con base de datos en certificación. Por eso la recomendación es aprobar con reservas.'],
    ['¿Quién completó los PR a producción?', 'En la demo, yo le pedí a Claude Code completarlos para cerrar el flujo, porque son repositorios de prueba sin despliegue. En el proceso real los aprueba Soporte.'],
    ['¿Cuánto cuesta?', 'Nada adicional: usamos las licencias de IA que el equipo ya tiene.'],
    ['¿Se puede usar en otros proyectos?', 'Sí. Las skills y AGENTS.md hacen que el proceso sea repetible. El siguiente paso sería un piloto en un requerimiento real, midiendo horas.'],
  ].flatMap(([q, a]) => [p([t(q, { bold: true, color: AZUL, size: 23 })], { spacing: { before: 140, after: 30 }, keepNext: true }), p(a)]),
];

const demo = [
  h1('9. Demo en vivo y plan B'),
  h3('Antes de la presentación'),
  numI(4, 'En D:\\Hackaton\\Hackathon-Front-PV ejecutar: npm start (espera a que diga "Local: http://localhost:4200").'),
  numI(4, 'En otra consola, en D:\\Hackaton\\recursos\\evidencias\\e2e, probar una vez: node casos-rf-vta-12.js (debe terminar en 7/7 verificaciones OK).'),
  numI(4, 'Dejar abiertos: la presentación, Azure DevOps (Test Plans, suite 13977) y la Guía en PDF.'),
  h3('Durante la diapositiva 19'),
  numI(5, 'Cambiar a la consola y ejecutar: node casos-rf-vta-12.js'),
  numI(5, 'Mientras corre (≈24 s): "está abriendo Edge, entrando como cajero de prueba, marcando favoritos y verificando cada regla".'),
  numI(5, 'Al terminar, abrir la carpeta recursos\\evidencias\\capturas y mostrar CP-012.png.'),
  h3('Plan B si algo falla'),
  vin('Si el Front no levanta o no hay tiempo: no corras la demo; la diapositiva 19 ya muestra la salida real y las tarjetas.'),
  vin('Si Azure DevOps no carga: las diapositivas 10, 13, 17, 20 y 22 tienen capturas reales.'),
  vin('Si preguntan por un detalle técnico: la Guía en PDF (24 páginas) tiene toda la evidencia, con archivo y línea de código.'),
];

const doc = new Document({
  creator: 'Alexander (QA)', title: 'Guion de exposición · Alexander',
  styles: {
    default: { document: { run: { font: FONT, size: 22, color: '1E293B' } } },
    paragraphStyles: [
      { id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: FONT, size: 34, bold: true, color: NAVY },
        paragraph: { spacing: { before: 120, after: 200 }, keepNext: true, outlineLevel: 0, border: { bottom: { style: BorderStyle.SINGLE, size: 8, color: 'F5A623', space: 6 } } } },
      { id: 'Heading2', name: 'Heading 2', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: FONT, size: 28, bold: true, color: AZUL },
        paragraph: { spacing: { before: 120, after: 100 }, keepNext: true, outlineLevel: 1 } },
      { id: 'Heading3', name: 'Heading 3', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: FONT, size: 23, bold: true, color: MORADO },
        paragraph: { spacing: { before: 160, after: 70 }, keepNext: true, outlineLevel: 2 } },
    ],
  },
  numbering: { config: [
    { reference: 'v', levels: [{ level: 0, format: LevelFormat.BULLET, text: '•', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 540, hanging: 270 } } } }] },
    { reference: 'n', levels: [{ level: 0, format: LevelFormat.DECIMAL, text: '%1.', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 540, hanging: 300 } } } }] },
  ] },
  sections: [{
    properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1250, bottom: 1250, left: 1440, right: 1440 } }, titlePage: true },
    headers: { default: new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [t('Guion de exposición · Alexander · Hackathon IA', { size: 17, color: GRIS })] })] }) },
    footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [
      t('Página ', { size: 17, color: GRIS }), new TextRun({ children: [PageNumber.CURRENT], font: FONT, size: 17, color: GRIS }),
      t(' de ', { size: 17, color: GRIS }), new TextRun({ children: [PageNumber.TOTAL_PAGES], font: FONT, size: 17, color: GRIS })] })] }) },
    children: [...portada, ...indice, ...resumen, ...conceptos, ...origenCasos, ...apertura, ...companeros, ...miSeccion, ...cierre, ...preguntas, ...demo],
  }],
});
Packer.toBuffer(doc).then(buf => { fs.writeFileSync(SALIDA, buf); console.log('OK', SALIDA); });
