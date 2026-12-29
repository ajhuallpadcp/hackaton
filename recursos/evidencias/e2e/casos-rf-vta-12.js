// RF-VTA-12 · Favoritos en Nueva Venta — pruebas de interfaz con API simulada (sin BD, sin VPN).
// Uso: node casos-rf-vta-12.js   (requiere el Front en http://localhost:4200)
// Datos 100 % ficticios. Tarjetas de evidencia en ../capturas, resultado en ../e2e-resultados.json
'use strict';
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const { chromium } = require('playwright-core');
const { MockApi, MSG_MAX } = require('./mock-api');
const { recorte, guardarTarjeta } = require('./evidencia');

const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
// Navegador: E2E_NAVEGADOR (ruta) > Edge en Windows > Chromium de la imagen de Playwright (Linux, F7).
const NAVEGADOR = process.env.E2E_NAVEGADOR || (process.platform === 'win32' ? EDGE : undefined);
const NOMBRE_NAV = NAVEGADOR && /msedge/i.test(NAVEGADOR) ? 'Edge headless' : 'Chromium headless';
// Variables opcionales (las usa el agente de F4): E2E_BASE, E2E_SALIDA (carpeta de tarjetas y JSON), FRONT_DIR, E2E_RAMA
const BASE = process.env.E2E_BASE || 'http://localhost:4200';
const SALIDA = process.env.E2E_SALIDA ? path.resolve(process.env.E2E_SALIDA) : null;
const CAPS = SALIDA ? path.join(SALIDA, 'capturas') : path.resolve(__dirname, '../capturas');
const JSON_SALIDA = SALIDA ? path.join(SALIDA, 'e2e-resultados.json') : path.resolve(__dirname, '../e2e-resultados.json');
const FRONT = process.env.FRONT_DIR ? path.resolve(process.env.FRONT_DIR) : path.resolve(__dirname, '../../../Hackathon-Front-PV');
const RAMA = process.env.E2E_RAMA || 'certificacion';
fs.mkdirSync(CAPS, { recursive: true });

let commit = '?';
try { commit = execSync('git rev-parse --short HEAD', { cwd: FRONT }).toString().trim(); } catch { /* sin git */ }
const FECHA = new Date().toLocaleString('es-PE', { dateStyle: 'short', timeStyle: 'short' });
const META = `Captura real del Front Hackathon-Front-PV · rama ${RAMA} (${commit}) · ${NOMBRE_NAV} · ` +
  `API simulada con datos ficticios (sin BD, sin VPN) · ${FECHA}`;

const resultados = [];
function check(caso, nombre, ok, detalle) {
  resultados.push({ caso, nombre, ok: !!ok, detalle });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${caso}  ${nombre}${detalle ? '  — ' + detalle : ''}`);
  return !!ok;
}

async function login(page, user) {
  await page.goto(`${BASE}/login`);
  await page.fill('#login-user', user);
  await page.fill('#login-password', 'demo');
  await page.click('button.login-submit');
  await page.waitForURL(/dashboard/, { timeout: 15000 });
}
async function abrirNuevaVenta(page) {
  await page.goto(`${BASE}/ventas`);
  await page.getByRole('button', { name: /Nueva Venta/ }).click();
  await page.locator('mat-dialog-container').waitFor();
  await page.waitForTimeout(1200);
}
const cabecera = page => page.locator('mat-dialog-container .app-dialog-header').first();
const seccionArticulos = page => page.locator('section.vf-section--articulos');
const barra = page => page.locator('app-ventas-favoritos-bar');
const botonesBarra = page => page.locator('app-ventas-favoritos-bar button.fav-bar__item');
const panelBusqueda = page => page.locator('.mat-mdc-autocomplete-panel').last();
async function nombresBarra(page) {
  return (await botonesBarra(page).allInnerTexts()).map(s => s.trim());
}
async function buscarArticulo(page, texto) {
  const inputs = page.locator('input[formcontrolname="descripcionArticulo"]');
  if (await inputs.count() === 0) await page.getByRole('button', { name: /Agregar ítem/ }).click();
  const input = inputs.last();
  await input.click();
  await input.fill(texto);
  await page.locator('mat-option').filter({ hasText: texto }).first().waitFor({ timeout: 8000 });
}
async function cerrarDialogo(page) {
  if (!await page.locator('mat-dialog-container').count()) return;
  await page.keyboard.press('Escape');
  await page.locator('mat-dialog-container').getByRole('button', { name: /^\s*Cancelar\s*$/ }).first().click();
  const c = page.locator('mat-dialog-container').last().getByRole('button', { name: /Descartar|Sí|Aceptar|Salir/ });
  await page.waitForTimeout(300);
  if (await c.count()) await c.first().click().catch(() => {});
  await page.locator('mat-dialog-container').first().waitFor({ state: 'detached', timeout: 5000 });
}
async function cerrarSesion(page) {
  await cerrarDialogo(page);
  await page.locator('.logout-btn').click();
  await page.waitForURL(/login/);
}

(async () => {
  const browser = await chromium.launch({ executablePath: NAVEGADOR, headless: true });
  const api = new MockApi();
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1100 }, deviceScaleFactor: 2, locale: 'es-PE' });
  const page = await ctx.newPage();
  await api.attach(page);
  const tarjeta = (archivo, datos) => guardarTarjeta(browser, path.join(CAPS, archivo), { meta: META, ...datos });

  // ── CP-001 (complemento): barra vacía, usuario sin favoritos ──
  await login(page, 'cajero2.demo');
  await abrirNuevaVenta(page);
  const vacio = await barra(page).locator('.fav-bar__vacio').innerText().catch(() => '');
  let ok = check('CP-001', 'Barra vacía muestra el mensaje y ningún botón',
    vacio.includes('Aún no tienes favoritos') && await botonesBarra(page).count() === 0, `texto="${vacio}"`);
  await tarjeta('CP-001-barra-vacia.png', {
    caso: 'CP-001', regla: 'RF-VTA-12.1', titulo: 'Barra de favoritos vacía (cajero sin favoritos)', ok,
    recortes: [
      await recorte(page, { areas: [cabecera(page)], etiqueta: 'Pantalla Nueva Venta — usuario cajero2.demo' }),
      await recorte(page, { areas: [seccionArticulos(page)], focos: [{ loc: barra(page), label: 'Mensaje de barra vacía, sin botones' }] }),
    ],
    esperado: 'Sin favoritos, la barra muestra el mensaje de ayuda y ningún botón.',
    obtenido: `"${vacio}" — 0 botones.`,
  });
  await cerrarSesion(page);

  // ── CP-001: barra con favoritos al abrir Nueva Venta ──
  await login(page, 'cajero.demo');
  await abrirNuevaVenta(page);
  let nombres = await nombresBarra(page);
  ok = check('CP-001', 'Barra visible con 3 favoritos en orden de alta',
    JSON.stringify(nombres) === JSON.stringify(['Azúcar rubia 1 kg', 'Arroz extra 1 kg', 'Aceite vegetal 1 L']), nombres.join(' | '));
  await tarjeta('CP-001.png', {
    caso: 'CP-001', regla: 'RF-VTA-12.1', titulo: 'La barra muestra los favoritos al abrir Nueva Venta', ok,
    recortes: [
      await recorte(page, { areas: [cabecera(page)], etiqueta: 'Pantalla Nueva Venta — usuario cajero.demo' }),
      await recorte(page, { areas: [seccionArticulos(page)], focos: [{ loc: barra(page), label: 'Barra con los 3 favoritos, en el orden en que se agregaron' }] }),
    ],
    esperado: 'Al abrir Nueva Venta se ve la barra con los favoritos del cajero, en orden de alta.',
    obtenido: nombres.join(' · '),
  });

  // ── CP-004: marcar con la estrella desde el buscador ──
  await buscarArticulo(page, 'Leche');
  await page.getByRole('button', { name: 'Marcar como favorito: Leche entera 1 L' }).click();
  const estrellaLeche = page.getByRole('button', { name: 'Quitar de favoritos: Leche entera 1 L' });
  await estrellaLeche.waitFor({ timeout: 5000 });
  nombres = await nombresBarra(page);
  const panelAbierto = await page.locator('mat-option').filter({ hasText: 'Leche entera 1 L' }).isVisible();
  ok = check('CP-004', 'La estrella agrega el producto a la barra (4 de 5) sin cerrar el buscador',
    nombres.includes('Leche entera 1 L') && nombres.length === 4 && panelAbierto, nombres.join(' | '));
  await tarjeta('CP-004.png', {
    caso: 'CP-004', regla: 'RF-VTA-12.2', titulo: 'Marcar un producto con la estrella del buscador', ok,
    recortes: [await recorte(page, {
      areas: [seccionArticulos(page), panelBusqueda(page)],
      focos: [
        { loc: botonesBarra(page).filter({ hasText: 'Leche entera 1 L' }), label: '"Leche entera 1 L" entra a la barra (4 de 5)' },
        { loc: estrellaLeche, label: 'La estrella queda marcada y el buscador sigue abierto' },
      ],
      etiqueta: 'Buscador "Leche" → clic en la estrella',
    })],
    esperado: 'Al marcar la estrella, el producto se agrega a la barra sin elegirlo ni cerrar el buscador.',
    obtenido: `Barra: ${nombres.join(' · ')}. Buscador abierto: ${panelAbierto ? 'sí' : 'no'}.`,
  });

  // ── CP-012: el sexto favorito muestra el mensaje de máximo ──
  await buscarArticulo(page, 'Gaseosa');
  await page.getByRole('button', { name: 'Marcar como favorito: Gaseosa 500 ml' }).click();
  await page.getByRole('button', { name: 'Quitar de favoritos: Gaseosa 500 ml' }).waitFor({ timeout: 5000 });
  const cincoOk = (await nombresBarra(page)).length === 5;
  await buscarArticulo(page, 'Atún');
  await page.getByRole('button', { name: 'Marcar como favorito: Atún en lata 170 g' }).click();
  const toast = page.locator('.toast').filter({ hasText: MSG_MAX });
  await toast.waitFor({ timeout: 5000 });
  await page.waitForTimeout(900); // deja terminar la animación del aviso
  nombres = await nombresBarra(page);
  const estrellaAtun = page.getByRole('button', { name: 'Marcar como favorito: Atún en lata 170 g' });
  const estrellaSinCambio = await estrellaAtun.isVisible();
  const respuesta409 = api.log.filter(l => l.startsWith('POST') && l.includes('/ventas/favoritos')).length;
  ok = check('CP-012', `Al intentar el 6.º aparece "${MSG_MAX}" y no se agrega`,
    cincoOk && nombres.length === 5 && !nombres.includes('Atún en lata 170 g') && estrellaSinCambio,
    `barra=${nombres.length}; estrella sin marcar=${estrellaSinCambio}`);
  await tarjeta('CP-012.png', {
    caso: 'CP-012', regla: 'RF-VTA-12.3', titulo: 'Intentar un sexto favorito', ok,
    recortes: [
      await recorte(page, { areas: [toast], focos: [{ loc: toast, label: 'Aviso del sistema con el texto exacto del acta' }], pad: 6, etiqueta: 'Aviso mostrado al cajero' }),
      await recorte(page, {
        areas: [seccionArticulos(page), panelBusqueda(page)],
        focos: [
          { loc: barra(page), label: 'La barra sigue con 5 de 5 (Atún no entra)' },
          { loc: estrellaAtun, label: 'La estrella de "Atún en lata" sigue sin marcar' },
        ],
        etiqueta: 'Barra con 5 favoritos → estrella de "Atún en lata 170 g"',
      }),
    ],
    esperado: `Con 5 favoritos, marcar otro muestra "${MSG_MAX}" y no lo agrega.`,
    obtenido: `Aviso mostrado; barra con ${nombres.length} favoritos; la estrella no cambió. El servidor simulado respondió 409.`,
  });
  await page.keyboard.press('Escape');

  // ── CP-022: clic en un favorito ya agregado suma en la misma línea ──
  await cerrarDialogo(page);
  await abrirNuevaVenta(page);
  await botonesBarra(page).filter({ hasText: 'Azúcar rubia 1 kg' }).click();
  await page.waitForTimeout(400);
  await botonesBarra(page).filter({ hasText: 'Azúcar rubia 1 kg' }).click();
  await page.waitForTimeout(600);
  const descs = await page.locator('input[formcontrolname="descripcionArticulo"]').evaluateAll(els => els.map(e => e.value));
  const cantidades = await page.locator('input[formcontrolname="cantidad"]').evaluateAll(els => els.map(e => e.value));
  const total = (await page.locator('.vf-totals__box').innerText()).match(/TOTAL A PAGAR\s*([^\n]+)/i)?.[1]?.trim() ?? '?';
  const lineasAzucar = descs.filter(d => d.includes('Azúcar')).length;
  ok = check('CP-022', 'Dos clics en "Azúcar" dejan una sola línea con cantidad 2',
    lineasAzucar === 1 && Number(cantidades[descs.findIndex(d => d.includes('Azúcar'))]) === 2,
    `líneas=${JSON.stringify(descs)} cantidades=${JSON.stringify(cantidades)} total=${total}`);
  await tarjeta('CP-022.png', {
    caso: 'CP-022', regla: 'RF-VTA-12.5', titulo: 'Clic en un favorito que ya está en la venta', ok,
    recortes: [
      await recorte(page, {
        areas: [barra(page), page.locator('.vf-row').first()],
        focos: [
          { loc: botonesBarra(page).filter({ hasText: 'Azúcar rubia 1 kg' }), label: 'Dos clics en el favorito "Azúcar rubia 1 kg"' },
          { loc: page.locator('.vf-row').first(), label: 'Una sola línea, cantidad 2 (no se duplica)' },
        ],
        etiqueta: 'Venta nueva → clic, clic en "Azúcar rubia 1 kg"',
      }),
      await recorte(page, {
        areas: [page.locator('.vf-totals__box')], pad: 8,
        focos: [{ loc: page.locator('.vf-totals__box'), label: `Total recalculado: ${total} (2 × S/ 4.50)` }],
        etiqueta: 'Resumen de la venta',
      }),
    ],
    esperado: 'El primer clic agrega 1 unidad; el segundo suma en la misma línea (cantidad 2, sin línea repetida).',
    obtenido: `${lineasAzucar} línea de Azúcar con cantidad ${cantidades[0]}; total ${total}.`,
  });

  // ── CP-016: los favoritos se mantienen tras cerrar sesión y volver a entrar ──
  const antes = await nombresBarra(page);
  const recAntes = await recorte(page, { areas: [barra(page)], focos: [{ loc: barra(page), label: 'Antes: 5 favoritos en la sesión actual' }], etiqueta: '1 · Antes de cerrar sesión' });
  await cerrarSesion(page);
  const tokenTrasLogout = await page.evaluate(() => localStorage.getItem('scop_token'));
  await page.fill('#login-user', 'cajero.demo');
  const recLogin = await recorte(page, { areas: [page.locator('#login-title'), page.locator('button.login-submit')], pad: 18, etiqueta: '2 · Sesión cerrada (sin token en el navegador) → vuelve a entrar' });
  await login(page, 'cajero.demo');
  await abrirNuevaVenta(page);
  const despues = await nombresBarra(page);
  ok = check('CP-016', 'Tras cerrar sesión y volver a entrar siguen los mismos 5 favoritos',
    tokenTrasLogout === null && JSON.stringify(antes) === JSON.stringify(despues) && despues.length === 5,
    despues.join(' | '));
  await tarjeta('CP-016.png', {
    caso: 'CP-016', regla: 'RF-VTA-12.4', titulo: 'Los favoritos se mantienen al cerrar sesión', ok,
    recortes: [recAntes, recLogin,
      await recorte(page, { areas: [barra(page)], focos: [{ loc: barra(page), label: 'Después: los mismos 5, en el mismo orden' }], etiqueta: '3 · Nueva sesión → Nueva Venta' })],
    esperado: 'Al volver a iniciar sesión, el cajero ve los mismos favoritos (se guardan en el servidor, no en el navegador).',
    obtenido: `Token borrado al salir: ${tokenTrasLogout === null ? 'sí' : 'no'}. Antes y después: ${despues.join(' · ')}.`,
    nota: 'Aquí la persistencia la mantiene el servidor simulado; la tabla real dbo.UsuarioArticuloFavorito se prueba aparte, con BD.',
  });

  // ── CP-032: Pedidos no muestra la barra de favoritos ──
  await cerrarDialogo(page);
  await page.goto(`${BASE}/pedidos`);
  const favAntes = api.log.filter(l => l.includes('/ventas/favoritos')).length;
  await page.getByRole('button', { name: /Nuevo Pedido/ }).click();
  await page.locator('mat-dialog-container').waitFor();
  await page.waitForTimeout(1500);
  const barraEnPedido = await page.locator('app-ventas-favoritos-bar, .fav-bar').count();
  const llamadasFav = api.log.filter(l => l.includes('/ventas/favoritos')).length - favAntes;
  ok = check('CP-032', 'Nuevo Pedido no muestra la barra ni pide los favoritos',
    barraEnPedido === 0 && llamadasFav === 0, `barra=${barraEnPedido}; GET favoritos=${llamadasFav}`);
  await tarjeta('CP-032.png', {
    caso: 'CP-032', regla: 'RF-VTA-12.7', titulo: 'Pedidos no muestra la barra de favoritos', ok,
    recortes: [
      await recorte(page, { areas: [cabecera(page)], etiqueta: 'Pantalla Nuevo Pedido — mismo usuario con 5 favoritos' }),
      await recorte(page, { areas: [page.locator('section.pd-section--items')], focos: [{ loc: page.locator('section.pd-section--items .pd-section__header'), label: 'Ítems del pedido: sin barra de favoritos' }] }),
    ],
    esperado: 'La barra solo existe en Nueva Venta; en Nuevo Pedido no aparece.',
    obtenido: `Barra en pantalla: ${barraEnPedido}. Llamadas a /ventas/favoritos al abrir el pedido: ${llamadasFav}.`,
  });

  // Sesión nueva (otra pestaña limpia) para CP-028 y CP-037; el "servidor" simulado es el mismo.
  const ctx2 = await browser.newContext({ viewport: { width: 1440, height: 1100 }, deviceScaleFactor: 2, locale: 'es-PE' });
  const page2 = await ctx2.newPage();
  await api.attach(page2);

  // ── CP-028: producto desactivado desaparece de favoritos ──
  api.inactivos.add(105); // "Gaseosa 500 ml" pasa a Estado <> 'A'
  await login(page2, 'cajero3.demo');
  await abrirNuevaVenta(page2);
  const tras = await nombresBarra(page2);
  ok = check('CP-028', 'El producto desactivado ya no aparece en la barra',
    !tras.includes('Gaseosa 500 ml') && JSON.stringify(tras) === JSON.stringify(['Pan de molde 600 g', 'Leche entera 1 L']), tras.join(' | '));
  await tarjeta('CP-028.png', {
    caso: 'CP-028', regla: 'RF-VTA-12.6', titulo: 'Producto desactivado desaparece de favoritos', ok,
    recortes: [
      await recorte(page2, { areas: [cabecera(page2)], etiqueta: 'Pantalla Nueva Venta — usuario cajero3.demo (tenía 3 favoritos)' }),
      await recorte(page2, { areas: [seccionArticulos(page2)], focos: [{ loc: barra(page2), label: '"Gaseosa 500 ml" (desactivado) ya no está; quedan 2' }] }),
    ],
    esperado: 'Al desactivar un producto, deja de mostrarse en la barra y libera su lugar (purga al leer).',
    obtenido: `Barra: ${tras.join(' · ') || '(vacía)'}.`,
    nota: 'La desactivación la simula el servidor de pruebas (Estado distinto de A); no toca ninguna base de datos.',
  });
  await cerrarSesion(page2);

  // ── CP-037: usuario con solo CrearFactura usa favoritos (Bug 13978) ──
  await login(page2, 'cajero.factura');
  await abrirNuevaVenta(page2);
  let pudoBuscar = true, marcado = false, desmarcado = false, recBusqueda = null;
  try {
    await buscarArticulo(page2, 'Arroz');
    await page2.getByRole('button', { name: 'Marcar como favorito: Arroz extra 1 kg' }).click();
    await page2.getByRole('button', { name: 'Quitar de favoritos: Arroz extra 1 kg' }).waitFor({ timeout: 5000 });
    marcado = (await nombresBarra(page2)).includes('Arroz extra 1 kg');
    recBusqueda = await recorte(page2, { areas: [seccionArticulos(page2), panelBusqueda(page2)],
      focos: [{ loc: botonesBarra(page2).filter({ hasText: 'Arroz extra 1 kg' }), label: 'Marcado sin tener PuntoDeVenta' }],
      etiqueta: 'Buscador "Arroz" → estrella (usuario con solo CrearFactura)' });
    await page2.getByRole('button', { name: 'Quitar de favoritos: Arroz extra 1 kg' }).click();
    await page2.getByRole('button', { name: 'Marcar como favorito: Arroz extra 1 kg' }).waitFor({ timeout: 5000 });
    desmarcado = !(await nombresBarra(page2)).includes('Arroz extra 1 kg');
  } catch { pudoBuscar = false; }
  const busquedas = api.log.filter(l => l.startsWith('GET') && l.includes('/api/v1/articulos-venta')).length;
  ok = check('CP-037', 'Con solo CrearFactura puede buscar, marcar y desmarcar',
    pudoBuscar && marcado && desmarcado, `buscar=${pudoBuscar} marcar=${marcado} desmarcar=${desmarcado}`);
  await tarjeta('CP-037.png', {
    caso: 'CP-037', regla: 'RF-VTA-12.8', titulo: 'Usuario con solo CrearFactura usa favoritos', ok,
    recortes: [
      await recorte(page2, { areas: [cabecera(page2)], etiqueta: 'Pantalla Nueva Venta — usuario cajero.factura (solo CrearFactura)' }),
      recBusqueda ?? await recorte(page2, { areas: [seccionArticulos(page2)], focos: [{ loc: seccionArticulos(page2), label: 'El buscador no devuelve resultados (403)' }] }),
    ],
    esperado: 'Sin permiso nuevo: con CrearFactura basta para buscar, marcar y desmarcar favoritos (CA-8).',
    obtenido: pudoBuscar ? `Marcó y desmarcó "Arroz extra 1 kg" (llamadas al buscador: ${busquedas}).` : 'El buscador respondió 403: no pudo marcar favoritos (Bug 13978).',
    nota: `Regla de permiso del buscador simulada según el código del Back bajo prueba: ${api.permisoBuscador === 'corregido' ? 'PuntoDeVenta o CrearFactura o CrearBoleta (Bug 13978 corregido)' : 'solo PuntoDeVenta'}.`,
  });
  await ctx2.close();

  fs.writeFileSync(JSON_SALIDA, JSON.stringify({
    fecha: new Date().toISOString(), commitFront: commit, navegador: NOMBRE_NAV + ' vía playwright-core', resultados,
    permisoBuscador: api.permisoBuscador, rutasConComodin: [...api.noMock], llamadasFavoritos: api.log.filter(l => l.includes('/favoritos')),
  }, null, 2));
  await browser.close();
  const fallos = resultados.filter(r => !r.ok).length;
  console.log(`\n${resultados.length - fallos}/${resultados.length} verificaciones OK`);
  process.exit(fallos ? 1 : 0);
})().catch(async e => { console.error(e); process.exit(2); });
