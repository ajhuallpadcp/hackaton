// Genera el catálogo de 39 casos de prueba de RF-VTA-12 (reconstruido el 27/11/2026 desde el ERS y los criterios del PBI 13963).
// Salidas: D:\Hackaton\Catalogo_Casos_RF-VTA-12.docx y recursos\evidencias\catalogo-casos-rf-vta-12.csv
'use strict';
const fs = require('fs');
const path = require('path');
const { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, ShadingType, AlignmentType, HeadingLevel,
  BorderStyle, PageOrientation, Footer, PageNumber, VerticalAlign } = require('docx');

const RAIZ = path.resolve(__dirname, '../../..');
const NAVY = '1B1464', AZUL = '0D3B8E', GRIS = '5B6472', VERDE = '15803D', AMBAR = 'B45309', FONT = 'Calibri';

// [id, regla, criterio, técnica, título, precondición, pasos, esperado, prioridad, suite (TC), cobertura]
const V = 'Vitest', PW = 'Playwright', CR = 'Revisión de código', BD26 = 'API con BD (26/11)';
const C = [
  ['CP-001', '12.1', 'CA-1.a', 'Partición', 'Barra con favoritos al abrir Nueva Venta', 'cajero.demo1 con P1, P2, P3 activos', 'Iniciar sesión → Ventas → Nueva Venta → observar la barra', 'La barra muestra P1, P2 y P3', 'Alta', '13967', `${V} · ${PW}`],
  ['CP-002', '12.1', 'CA-1.b', 'Partición', 'Favoritos en orden de alta', 'Favoritos agregados en el orden P3, P1, P2', 'Abrir Nueva Venta', 'La barra muestra P3, P1, P2 (orden en que se agregaron, no alfabético)', 'Media', '', V],
  ['CP-003', '12.1', 'CA-1.c', 'Valor límite (0)', 'Barra vacía con mensaje de ayuda', 'Cajero sin favoritos', 'Abrir Nueva Venta', 'Mensaje "Aún no tienes favoritos. Márcalos con la estrella desde el buscador." y ningún botón', 'Alta', '', `${V} · ${PW}`],
  ['CP-004', '12.2', 'CA-2.a', 'Partición', 'Marcar con la estrella agrega el producto a la barra', 'cajero.demo1 sin favoritos; P1 activo', 'Buscar "Azúcar" → pulsar la estrella de P1', 'La estrella queda marcada, P1 aparece en la barra y desaparece el mensaje de vacío', 'Alta', '13968', `${V} · ${PW}`],
  ['CP-005', '12.2', 'CA-2.b', 'Partición', 'Desmarcar un favorito lo quita de la barra', 'P1 es favorito', 'Buscar "Azúcar" → pulsar la estrella marcada de P1', 'P1 sale de la barra; la estrella queda sin marcar', 'Alta', '', V],
  ['CP-006', '12.2', 'CA-2.a', 'Partición', 'La estrella refleja si el producto ya es favorito', 'P1 favorito, P2 no', 'Buscar productos que incluyan P1 y P2', 'P1 con estrella llena y P2 con estrella vacía', 'Media', '', CR],
  ['CP-007', '12.2', 'CA-2.a', 'Partición', 'La estrella no elige el artículo ni cierra el buscador', 'Cajero con menos de 5 favoritos', 'Buscar → pulsar la estrella de un producto', 'El producto no se agrega a la venta y el buscador sigue abierto', 'Media', '', `${V} · ${PW}`],
  ['CP-008', '12.2', 'CA-2.b', 'Valor límite (5→4)', 'Desmarcar libera espacio para otro favorito', 'Cajero con 5 favoritos', 'Desmarcar P5 → marcar P6', 'P6 entra a la barra sin mensaje de máximo', 'Media', '', 'No ejecutado'],
  ['CP-009', '12.2', 'CA-2.a', 'Partición', 'Clic repetido en la estrella no duplica', 'Cajero con 2 favoritos', 'Pulsar dos veces seguidas la estrella de P3', 'P3 aparece una sola vez; no hay favoritos duplicados', 'Baja', '', `${V} · ${CR}`],
  ['CP-010', '12.2', 'CA-2.a', 'Partición (inválido)', 'No se puede marcar un producto inactivo', 'P9 desactivado', 'Intentar marcar P9 (POST api/v1/ventas/favoritos)', 'Respuesta 404 "El producto no existe o no está activo."; no se agrega', 'Media', '', CR],
  ['CP-011', '12.3', 'CA-3.a', 'Valor límite (4→5)', 'Con 4 favoritos, el quinto se agrega', 'Cajero con 4 favoritos; P5 activo', 'Marcar la estrella de P5', 'P5 se agrega; el cajero queda con 5 favoritos', 'Alta', '', PW],
  ['CP-012', '12.3', 'CA-3.b', 'Valor límite (5→6)', 'Sexto favorito muestra el mensaje de máximo', 'cajero.demo1 con 5 favoritos (P1 a P5); P6 activo y no favorito', 'Buscar "Fideos" → pulsar la estrella de P6', 'Mensaje "Máximo 5 favoritos. Quita uno para agregar otro."; P6 no se agrega; la barra sigue con P1 a P5', 'Alta', '13969', `${V} · ${PW}`],
  ['CP-013', '12.3', 'CA-3.b', 'Concurrencia', 'Dos pestañas a la vez no superan el máximo', 'Cajero con 4 favoritos', 'Marcar P5 y P6 al mismo tiempo desde dos pestañas', 'Solo uno entra; el otro recibe el mensaje de máximo; quedan 5', 'Media', '', `${CR} · ${BD26}`],
  ['CP-014', '12.3', 'CA-3.b', 'Valor límite (5→6)', 'El rechazo del sexto no altera la barra tras recargar', 'Cajero con 5 favoritos', 'Intentar el sexto → cerrar y abrir Nueva Venta', 'La barra muestra los mismos 5 en el mismo orden', 'Baja', '', 'No ejecutado'],
  ['CP-015', '12.3', 'CA-3.a', 'Partición (inválido)', 'Identificadores inválidos responden 400', 'Usuario autenticado', 'POST y DELETE de favoritos con idArticulo 0 y -1', 'Respuesta 400 (dato inválido), no 404', 'Media', '', `${CR} · ${BD26}`],
  ['CP-016', '12.4', 'CA-4.a', 'Partición', 'Los favoritos persisten tras cerrar sesión', 'cajero.demo1 con P1, P2, P3 en ese orden', 'Abrir Nueva Venta → cerrar sesión → volver a entrar → abrir Nueva Venta', 'La barra muestra P1, P2, P3 en el mismo orden', 'Alta', '13970', `${PW} (API simulada)`],
  ['CP-017', '12.4', 'CA-4.b', 'Partición', 'Cada cajero ve solo sus favoritos', 'cajero.demo1 y cajero.demo2 con favoritos distintos', 'Entrar con cada usuario y abrir Nueva Venta', 'Cada uno ve solo los suyos', 'Alta', '', 'No ejecutado'],
  ['CP-018', '12.4', 'CA-4.c', 'Partición', 'Mismos favoritos en todas las sucursales', 'Cajero con acceso a dos sucursales', 'Abrir Nueva Venta en la sucursal A y luego en la B', 'Ve los mismos favoritos en ambas', 'Media', '', CR],
  ['CP-019', '12.4', 'CA-4.a', 'Partición', 'Persisten en otro navegador o equipo', 'Cajero con favoritos', 'Entrar desde otro navegador y abrir Nueva Venta', 'Ve los mismos favoritos (se guardan en el servidor)', 'Baja', '', 'No ejecutado'],
  ['CP-020', '12.4', 'CA-4.c', 'Partición', 'Favorito sin precio en la sucursal', 'Favorito sin precio en la lista de la sucursal actual', 'Abrir Nueva Venta → clic en ese favorito', 'Se ve deshabilitado con la nota "Sin precio en esta sucursal"; el clic no agrega nada; sigue contando para el límite', 'Media', '', V],
  ['CP-021', '12.5', 'CA-5.a', 'Partición', 'Clic en un favorito agrega una línea con cantidad 1', 'Venta nueva sin el producto', 'Clic en el favorito P1', 'Se agrega una línea con P1 y cantidad 1', 'Alta', '', V],
  ['CP-022', '12.5', 'CA-5.b', 'Partición', 'Clic en favorito suma 1 en la misma línea', 'P1 favorito; venta con una línea de P1 cantidad 2', 'Clic en P1 en la barra', 'La misma línea pasa a cantidad 3; no hay línea repetida', 'Alta', '13971', `${V} · ${PW}`],
  ['CP-023', '12.5', 'CA-5.c', 'Partición', 'Tres clics seguidos dejan una línea con cantidad 3', 'Venta vacía', 'Clic tres veces seguidas en P1', 'Una sola línea de P1 con cantidad 3', 'Media', '', V],
  ['CP-024', '12.5', 'CA-5.d', 'Partición', 'La línea es igual a la del buscador, con descuento de lista', 'P1 con descuento en la lista de precios', 'Agregar P1 desde la barra y comparar con el buscador', 'Mismo precio, descuento e impuestos que desde el buscador', 'Media', '', V],
  ['CP-025', '12.5', 'CA-5.d', 'Valor límite', 'Sin tope propio de cantidad', 'Venta vacía', 'Clic 25 veces en P1', 'Una línea de P1 con cantidad 25', 'Baja', '', V],
  ['CP-026', '12.5', 'CA-5.b', 'Partición', 'Con cantidad decimal editada, suma 1', 'Línea de P1 con cantidad 2.5', 'Clic en P1 en la barra', 'La cantidad pasa a 3.5', 'Baja', '', V],
  ['CP-027', '12.5', 'CA-5.a', 'Partición', 'Reutiliza la fila vacía en vez de dejarla en blanco', 'Venta con una fila vacía', 'Clic en P1 en la barra', 'P1 ocupa la fila vacía; no queda una fila en blanco', 'Baja', '', V],
  ['CP-028', '12.6', 'CA-6.a', 'Partición', 'Producto desactivado desaparece de favoritos', 'Favoritos P1 y P9, ambos activos', 'Un administrador desactiva P9 → el cajero abre Nueva Venta', 'La barra muestra solo P1', 'Alta', '13972', `${CR} (Blocked: requiere BD)`],
  ['CP-029', '12.6', 'CA-6.b', 'Valor límite', 'Un desactivado libera espacio sin mensaje de máximo', 'Cajero con 5 favoritos; se desactiva uno', 'Marcar otro producto', 'Se agrega sin el mensaje de máximo', 'Media', '', CR],
  ['CP-030', '12.6', 'CA-6.c', 'Partición', 'Al reactivarse no vuelve a la barra', 'P9 fue quitado por desactivación', 'Reactivar P9 → abrir Nueva Venta', 'P9 no aparece; hay que marcarlo otra vez', 'Media', '', `${CR} (riesgo R-1)`],
  ['CP-031', '12.6', 'CA-6.a', 'Partición', 'Los demás favoritos siguen visibles y en orden', 'Favoritos P1, P9, P2; se desactiva P9', 'Abrir Nueva Venta', 'La barra muestra P1 y P2 en su orden', 'Baja', '', CR],
  ['CP-032', '12.7', 'CA-7.a', 'Partición', 'Pedidos no muestra la barra de favoritos', 'cajero.demo1 con favoritos P1, P2', 'Pedidos → Nuevo Pedido → buscar un artículo', 'No aparece la barra ni la estrella en el buscador', 'Alta', '13973', `${PW} · ${CR}`],
  ['CP-033', '12.7', 'CA-7.a', 'Partición', 'Restaurantes no muestra la barra', 'Cajero con favoritos y acceso a Restaurantes', 'Abrir las pantallas de Restaurantes', 'No aparece la barra de favoritos', 'Media', '', CR],
  ['CP-034', '12.7', 'CA-7.b', 'Partición', 'Punto de Venta (POS) no muestra la barra', 'Cajero con favoritos y acceso a POS', 'Abrir Punto de Venta', 'No aparece la barra de favoritos', 'Media', '', CR],
  ['CP-035', '12.7', 'CA-7.a', 'Partición', 'Al editar una venta existente no se muestra la barra', 'Venta ya registrada', 'Abrir la venta en modo edición', 'No aparece la barra ni se piden los favoritos', 'Media', '', V],
  ['CP-036', '12.8', 'CA-8', 'Partición', 'Usuario solo con CrearBoleta usa favoritos', 'cajero.boleta (solo CrearBoleta)', 'Abrir Nueva Venta → marcar y desmarcar P1', 'Puede ver, marcar y desmarcar', 'Alta', '', `${CR} (ver Bug 13978)`],
  ['CP-037', '12.8', 'CA-8', 'Partición', 'Usuario con solo CrearFactura usa favoritos', 'cajero.factura (solo CrearFactura, con acceso a la búsqueda)', 'Abrir Nueva Venta → marcar y desmarcar P1', 'Puede ver, marcar y desmarcar', 'Alta', '13974', `${CR} (Blocked · Bug 13978)`],
  ['CP-038', '12.8', 'CA-8', 'Partición (inválido)', 'Usuario sin CrearFactura ni CrearBoleta', 'Usuario sin esos permisos', 'Llamar a api/v1/ventas/favoritos', 'Respuesta 403; no ve el botón Nueva Venta', 'Media', '', CR],
  ['CP-039', '12.8', 'CA-8', 'Partición', 'No existe un permiso nuevo para favoritos', 'Administrador de permisos', 'Revisar la lista de permisos del Punto de Venta', 'No hay ningún permiso nuevo para favoritos', 'Baja', '', CR],
];

// CSV (para Excel o importación)
const csvEsc = v => `"${String(v).replace(/"/g, '""')}"`;
const csv = ['ID;Regla ERS;Criterio;Técnica;Título;Precondición;Pasos;Resultado esperado;Prioridad;Test Case (suite demo);Cobertura actual',
  ...C.map(r => r.map(csvEsc).join(';'))].join('\r\n');
fs.writeFileSync(path.resolve(__dirname, '../catalogo-casos-rf-vta-12.csv'), '\uFEFF' + csv, 'utf8');

// Word (A4 horizontal)
const t = (text, o = {}) => new TextRun({ text, font: FONT, ...o });
const p = (runs, o = {}) => new Paragraph({ children: (Array.isArray(runs) ? runs : [runs]).map(r => typeof r === 'string' ? t(r) : r), spacing: { after: 100 }, ...o });
const ANCHO = 14400;
const anchos = [800, 600, 750, 1300, 2300, 2300, 2350, 2600, 700, 700];
const borde = { style: BorderStyle.SINGLE, size: 4, color: 'C9D1DD' }, bordes = { top: borde, bottom: borde, left: borde, right: borde };
const celda = (txt, i, { cab = false, fill = 'FFFFFF', bold = false, color } = {}) => new TableCell({
  width: { size: anchos[i], type: WidthType.DXA }, borders: bordes, verticalAlign: VerticalAlign.CENTER,
  margins: { top: 40, bottom: 40, left: 70, right: 70 }, shading: { type: ShadingType.CLEAR, color: 'auto', fill: cab ? NAVY : fill },
  children: [new Paragraph({ spacing: { after: 0 }, children: [t(txt, { size: 16, bold: cab || bold, color: cab ? 'FFFFFF' : color })] })] });
const enc = ['ID', 'Regla', 'Criterio', 'Técnica', 'Título', 'Precondición', 'Pasos', 'Resultado esperado', 'Prior.', 'Suite (TC)'];
const reglas = ['12.1', '12.2', '12.3', '12.4', '12.5', '12.6', '12.7', '12.8'];
const NOMBRES = { '12.1': 'Barra de favoritos en Nueva Venta', '12.2': 'Marcar y desmarcar con la estrella', '12.3': 'Máximo 5 y mensaje',
  '12.4': 'Por usuario, persistentes y comunes a las sucursales', '12.5': 'Clic agrega 1 o suma en la misma línea', '12.6': 'Desactivado se quita y no vuelve',
  '12.7': 'Solo en Nueva Venta', '12.8': 'Sin permiso nuevo' };

const cuerpo = [
  new Paragraph({ heading: HeadingLevel.HEADING_1, spacing: { after: 120 }, children: [t('Catálogo de casos de prueba · RF-VTA-12 Favoritos en Nueva Venta', { bold: true, size: 34, color: NAVY })] }),
  p([t('39 casos · 8 reglas · 0 reglas sin caso · suite de demo: 8 casos (Test Plan 13975, suite 13977)', { bold: true, color: AZUL })]),
  p([t('Origen: ', { bold: true }), t('ERS v1.8 (RF-VTA-12.1 a 12.8) y criterios de aceptación CA-1 a CA-8 del PBI 13963. Técnicas: partición de equivalencia y valores límite (0, 4, 5 y 6 favoritos). Datos ficticios.')]),
  p([t('Nota: ', { bold: true, color: AMBAR }), t('catálogo reconstruido el 27/11/2026 a partir del ERS y de los criterios, con los rangos de IDs confirmados por QA. Los 8 casos de la suite coinciden con los registrados en Azure DevOps, y los códigos de Vitest (CP-001 a 007, 012, 020 a 027 y 035) coinciden con las pruebas unitarias. El catálogo original del 26/11 quedó en la otra PC.', { color: GRIS })]),
  new Table({ width: { size: 7000, type: WidthType.DXA }, columnWidths: [1500, 4300, 1200], rows: [
    new TableRow({ children: ['Regla', 'Qué exige', 'Casos'].map((h, i) => new TableCell({ width: { size: [1500, 4300, 1200][i], type: WidthType.DXA }, borders: bordes,
      shading: { type: ShadingType.CLEAR, color: 'auto', fill: NAVY }, margins: { top: 40, bottom: 40, left: 70, right: 70 },
      children: [new Paragraph({ spacing: { after: 0 }, children: [t(h, { size: 17, bold: true, color: 'FFFFFF' })] })] })) }),
    ...reglas.map((r, k) => {
      const cs = C.filter(c => c[1] === r);
      return new TableRow({ children: [`RF-VTA-${r}`, NOMBRES[r], `${cs[0][0]} a ${cs.at(-1)[0].slice(3)} (${cs.length})`].map((v, i) => new TableCell({
        width: { size: [1500, 4300, 1200][i], type: WidthType.DXA }, borders: bordes, margins: { top: 40, bottom: 40, left: 70, right: 70 },
        shading: { type: ShadingType.CLEAR, color: 'auto', fill: k % 2 ? 'F6F8FB' : 'FFFFFF' },
        children: [new Paragraph({ spacing: { after: 0 }, children: [t(v, { size: 17, bold: i === 0 })] })] })) });
    }),
  ] }),
  p(''),
];
for (const r of reglas) {
  cuerpo.push(new Paragraph({ heading: HeadingLevel.HEADING_2, spacing: { before: 240, after: 100 }, keepNext: true,
    children: [t(`RF-VTA-${r} · ${NOMBRES[r]}`, { bold: true, size: 26, color: AZUL })] }));
  cuerpo.push(new Table({ width: { size: ANCHO, type: WidthType.DXA }, columnWidths: anchos, rows: [
    new TableRow({ tableHeader: true, children: enc.map((h, i) => celda(h, i, { cab: true })) }),
    ...C.filter(c => c[1] === r).map((c, k) => new TableRow({ cantSplit: true, children: c.slice(0, 10).map((v, i) => celda(v, i, {
      fill: c[9] ? 'FFF4DE' : (k % 2 ? 'F6F8FB' : 'FFFFFF'), bold: i === 0 || (i === 9 && !!v), color: i === 9 && v ? AMBAR : undefined })) })),
  ] }));
  cuerpo.push(p([t('Cobertura actual: ', { bold: true, size: 17 }), ...C.filter(c => c[1] === r).map((c, k) => t(`${k ? ' · ' : ''}${c[0]}: ${c[10]}`, { size: 17, color: c[10] === 'No ejecutado' ? AMBAR : GRIS }))], { spacing: { before: 60, after: 120 } }));
}
cuerpo.push(p([t('Filas resaltadas: ', { bold: true }), t('los 8 casos de la suite de demo (Test Case 13967 a 13974).')]));

const doc = new Document({ creator: 'Alexander (QA)', title: 'Catálogo de casos RF-VTA-12',
  styles: { default: { document: { run: { font: FONT, size: 20 } } } },
  sections: [{ properties: { page: { size: { width: 11906, height: 16838, orientation: PageOrientation.LANDSCAPE }, margin: { top: 1000, bottom: 1000, left: 1000, right: 1000 } } },
    footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [t('Catálogo de casos RF-VTA-12 · Página ', { size: 16, color: GRIS }),
      new TextRun({ children: [PageNumber.CURRENT], font: FONT, size: 16, color: GRIS })] })] }) },
    children: cuerpo }] });
Packer.toBuffer(doc).then(b => {
  const out = path.join(RAIZ, 'Catalogo_Casos_RF-VTA-12.docx'); fs.writeFileSync(out, b);
  const porRegla = reglas.map(r => C.filter(c => c[1] === r).length);
  console.log('OK', out, '· casos:', C.length, '· por regla:', porRegla.join(','), '· suite:', C.filter(c => c[9]).length);
});
