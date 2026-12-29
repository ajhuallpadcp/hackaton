// OBS-01 (fuera del alcance de RF-VTA-12): subtotal en 0.00 si el usuario no tiene ModificarPrecioVenta (8111).
const path = require('path');
const { chromium } = require('playwright-core');
const { MockApi } = require('./mock-api');
const { recorte, guardarTarjeta } = require('./evidencia');
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
(async () => {
  const browser = await chromium.launch({ executablePath: EDGE, headless: true });
  const recs = []; const tot = {};
  for (const con8111 of [false, true]) {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 1100 }, deviceScaleFactor: 2 });
    const page = await ctx.newPage();
    const api = new MockApi(); api.permisos = api.permisos.filter(p => p !== 8111); if (con8111) api.permisos.push(8111);
    await api.attach(page);
    await page.goto('http://localhost:4200/login');
    await page.fill('#login-user', 'cajero.demo'); await page.fill('#login-password', 'demo');
    await page.click('button.login-submit'); await page.waitForURL(/dashboard/);
    await page.goto('http://localhost:4200/ventas');
    await page.getByRole('button', { name: /Nueva Venta/ }).click(); await page.waitForTimeout(1500);
    await page.getByRole('button', { name: /Agregar ítem/ }).click();
    const inp = page.locator('input[formcontrolname="descripcionArticulo"]').last();
    await inp.click(); await inp.fill('Azúcar');
    await page.locator('mat-option', { hasText: 'Azúcar' }).first().click(); await page.waitForTimeout(600);
    tot[con8111] = (await page.locator('.vf-totals__box').innerText()).match(/TOTAL A PAGAR\s*([^\n]+)/i)?.[1]?.trim();
    recs.push(await recorte(page, { areas: [page.locator('.vf-row').first()], pad: 8,
      focos: [{ loc: page.locator('.vf-row').first(), label: `${con8111 ? 'Con' : 'Sin'} permiso 8111: total ${tot[con8111]}` }],
      etiqueta: `${con8111 ? 'Con' : 'Sin'} permiso "Modificar precio de venta" (8111) — artículo elegido desde el buscador` }));
    await ctx.close();
  }
  await guardarTarjeta(browser, path.resolve(__dirname, '../capturas/OBS-01-subtotal-sin-permiso-precio.png'), {
    caso: 'OBS-01', regla: 'Fuera de RF-VTA-12', titulo: 'Subtotal en 0.00 sin el permiso de modificar precio', ok: false,
    estado: { texto: '⚠ OBSERVACIÓN', color: '#d97706' }, recortes: recs,
    esperado: 'Azúcar rubia 1 kg × 1 = S/ 4.50, con o sin permiso para modificar el precio.',
    obtenido: `Sin 8111: ${tot[false]} · Con 8111: ${tot[true]}. Pasa igual desde el buscador y desde la barra de favoritos.`,
    nota: 'Causa probable: onLineChange() lee g.value.precioUnitario, y Angular excluye de .value los controles deshabilitados (precioUnitario se deshabilita sin 8111). Código previo a RF-VTA-12 (commits 5a996ad, 9d1d07d). Validar en certificación con un cajero real sin 8111.',
    meta: 'Captura real del Front Hackathon-Front-PV · rama certificacion · Edge headless · API simulada con datos ficticios',
  });
  console.log('OBS-01', tot);
  await browser.close();
})();
