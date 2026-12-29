import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';

const SHOTS = 'shots'; mkdirSync(SHOTS, { recursive: true });
let ok = 0, fail = 0;
const check = (n, c, extra = '') => { (c ? ok++ : fail++); console.log(`${c ? 'PASS' : 'FAIL'}  ${n}${extra ? '  -> ' + extra : ''}`); };

const browser = await chromium.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
const ctx = await browser.newContext({ viewport: { width: 1500, height: 950 }, ignoreHTTPSErrors: true });
const page = await ctx.newPage();
const errores = [];
page.on('pageerror', e => errores.push('pageerror: ' + e.message));
page.on('console', m => { if (m.type() === 'error') errores.push('console: ' + m.text().slice(0, 200)); });
const shot = n => page.screenshot({ path: `${SHOTS}/${n}.png` });

try {
  // 1. Login
  await page.goto('http://localhost:4200/login');
  await page.getByLabel('Usuario').fill(process.env.E2E_USER);
  await page.locator('input[type="password"]').fill(process.env.E2E_PASS);
  await page.locator('input[type="password"]').press('Enter');
  await page.waitForURL(u => !u.pathname.includes('login'), { timeout: 30000 });
  check('login correcto', true, page.url());

  // 2. Nueva Venta
  await page.goto('http://localhost:4200/ventas');
  await page.getByRole('button', { name: /nueva venta/i }).first().click();
  await page.locator('app-ventas-form-dialog').waitFor({ timeout: 20000 });
  const bar = page.locator('app-ventas-favoritos-bar');
  await bar.waitFor({ timeout: 20000 });
  await page.waitForTimeout(800);
  const vacio = (await bar.locator('.fav-bar__vacio').textContent())?.trim();
  check('CP-003  barra vacía con el mensaje del cliente', vacio === 'Aún no tienes favoritos. Márcalos con la estrella desde el buscador.', vacio);
  await shot('01-barra-vacia');

  // 3. Marcar favoritos con la estrella desde el buscador
  await page.getByRole('button', { name: /agregar ítem/i }).click();
  const input = page.locator('input[aria-label="Artículo"]').first();
  const panel = '.vf-articulo-panel';
  const marcados = [];
  async function marcarUno(termino) {
    await input.click(); await input.fill(''); await input.pressSequentially(termino, { delay: 60 });
    await page.locator(`${panel} .vf-fav-star`).first().waitFor({ timeout: 30000 });
    await page.waitForTimeout(300);
    const estrellas = page.locator(`${panel} .vf-fav-star`);
    const n = await estrellas.count();
    for (let i = 0; i < n; i++) {
      const e = estrellas.nth(i);
      if ((await e.getAttribute('aria-pressed')) === 'false') {
        const nombre = (await page.locator(`${panel} .vf-ac-articulo__name`).nth(i).textContent())?.trim();
        const antes = await bar.locator(".fav-bar__item").count();
        await e.click();
        await page.waitForFunction(n => document.querySelectorAll("app-ventas-favoritos-bar .fav-bar__item").length === n, antes + 1, { timeout: 20000 });
        return { nombre, estrella: e };
      }
    }
    return null;
  }

  const primero = await marcarUno('ac');
  await shot('02-primer-favorito-marcado');
  check('CP-004  la estrella no eligió el artículo ni cerró el panel', (await page.locator(`${panel} mat-option`).count()) > 0);
  const textos = async () => (await bar.locator('.fav-bar__nombre').allTextContents()).map(s => s.trim());
  let t = await textos();
  check('CP-004  el producto aparece en la barra', primero && t.includes(primero.nombre), JSON.stringify(t));
  check('CP-007  la fila sigue sin artículo elegido (no se agregó a la venta)', (await page.locator('input[aria-label="Artículo"]').first().inputValue()) === 'ac');
  marcados.push(primero.nombre);

  for (const term of ['ar', 'ca', 'pa', 'le']) {
    const r = await marcarUno(term);
    if (r) marcados.push(r.nombre);
  }
  t = await textos();
  check('hay 5 favoritos en la barra', t.length === 5, JSON.stringify(t));
  check('CP-002  la barra respeta el orden en que se marcaron', JSON.stringify(t) === JSON.stringify(marcados), JSON.stringify({ marcados, barra: t }));
  await shot('03-cinco-favoritos');

  // 4. Sexto favorito: mensaje de máximo
  await input.click(); await input.fill(''); await input.pressSequentially('de', { delay: 60 });
  await page.locator(`${panel} .vf-fav-star`).first().waitFor({ timeout: 30000 });
  await page.waitForTimeout(300);
  const sin = page.locator(`${panel} .vf-fav-star[aria-pressed="false"]`).first();
  await sin.click();
  const msg = page.getByText('Máximo 5 favoritos. Quita uno para agregar otro.');
  await msg.first().waitFor({ timeout: 8000 }).catch(() => {});
  check('CP-012  mensaje exacto de máximo al intentar el sexto', (await msg.count()) >= 1);
  await page.waitForTimeout(500);
  check('CP-012  siguen 5 favoritos', (await textos()).length === 5);
  await shot('04-sexto-bloqueado');

  // 5. Clic en un favorito de la barra
  await page.keyboard.press('Escape');
  await input.fill('');
  const primeroBarra = bar.locator('.fav-bar__item').first();
  const nombre1 = (await primeroBarra.locator('.fav-bar__nombre').textContent())?.trim();
  const filasAntes = await page.locator('input[aria-label="Artículo"]').count();
  await primeroBarra.click();
  await page.waitForTimeout(500);
  const filasTrasUno = await page.locator('input[aria-label="Artículo"]').count();
  const valores = async () => page.locator('.vf-row').first().locator('input').evaluateAll(els => els.map(e => e.value));
  const v1 = await valores();
  check('CP-021/027  un clic en el favorito agrega el producto reutilizando la fila vacía', filasTrasUno === filasAntes && v1.includes(nombre1), JSON.stringify(v1));
  await primeroBarra.click(); await page.waitForTimeout(400);
  const v2 = await valores();
  const filasTrasDos = await page.locator('input[aria-label="Artículo"]').count();
  check('CP-022  segundo clic: sigue una sola línea', filasTrasDos === filasTrasUno, `${filasTrasUno}->${filasTrasDos}`);
  check('CP-022  la cantidad subió (1 -> 2)', v1.includes('1') && v2.includes('2'), `antes ${JSON.stringify(v1)} después ${JSON.stringify(v2)}`);
  await primeroBarra.click(); await page.waitForTimeout(400);
  const v3 = await valores();
  check('CP-023  tercer clic: cantidad 3 en la misma línea', v3.includes('3') && (await page.locator('input[aria-label="Artículo"]').count()) === filasTrasUno, JSON.stringify(v3));
  await shot('05-clics-en-favorito');

  // 6. Desmarcar con la estrella
  await input.click(); await input.fill(''); await input.pressSequentially(nombre1.slice(0, 4), { delay: 60 });
  await page.locator(`${panel} .vf-fav-star`).first().waitFor({ timeout: 30000 });
  await page.waitForTimeout(300);
  const marcada = page.locator(`${panel} .vf-fav-star[aria-pressed="true"]`).first();
  check('CP-006  la estrella de un favorito se ve marcada en el buscador', (await marcada.count()) === 1);
  const antesQuitar = await bar.locator(".fav-bar__item").count();
  await marcada.click();
  await page.waitForFunction(n => document.querySelectorAll("app-ventas-favoritos-bar .fav-bar__item").length === n, antesQuitar - 1, { timeout: 20000 }).catch(() => {});
  t = await textos();
  check('CP-005  desmarcar lo quita de la barra', t.length === 4 && !t.includes(nombre1), JSON.stringify(t));
  await shot('06-desmarcado');
} catch (e) {
  console.log('ERROR DE SCRIPT:', e.message.split('\n')[0]);
  await shot('error').catch(() => {});
  fail++;
} finally {
  if (errores.length) console.log('Errores de consola/página:', JSON.stringify(errores.slice(0, 6), null, 1));
  await browser.close();
  console.log(`\nRESUMEN UI: ${ok} PASS, ${fail} FAIL`);
}
