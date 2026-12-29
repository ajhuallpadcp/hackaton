// RF-VTA-12 · Pantalla con Playwright contra la API REAL (BD dbscopDC, desarrollo).
// Casos: CP-016, CP-028/029/030, CP-032/033/034.  NO cubre CP-036/037/038 (requieren usuarios con un solo permiso).
// Variables de entorno: E2E_USER, E2E_PASS, DBSH (ruta de db.sh). Sin credenciales en este archivo.
// Escribe en la BD: favoritos del usuario de prueba y UN artículo (Estado A -> I -> A). Restaura todo al final.
import { chromium } from 'playwright-core';
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';

const BASE = 'https://localhost:7066/api/v1', FRONT = 'http://localhost:4200';
const SHOTS = new URL('../capturas-bd/', import.meta.url).pathname.replace(/^\/(\w:)/, '$1');
mkdirSync(SHOTS, { recursive: true });
process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';
const t0 = Date.now();
const res = [];
const check = (caso, nombre, ok, detalle = '') => { res.push({ caso, nombre, ok: !!ok, detalle }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${caso}  ${nombre}${detalle ? '  -> ' + detalle : ''}`); return !!ok; };
const sql = q => execFileSync('bash', [process.env.DBSH, 'dbscopDC', q], { encoding: 'utf8' });
const nums = out => out.split('\n').map(s => s.trim()).filter(s => /^\d+$/.test(s)).map(Number);

const lg = await fetch(`${BASE}/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ userName: process.env.E2E_USER, password: process.env.E2E_PASS }) });
if (!lg.ok) { console.log('LOGIN API FALLO', lg.status); process.exit(2); }
const token = (await lg.json()); const tk = token.token ?? token.Token;
const api = (m, p, body) => fetch(`${BASE}${p}`, { method: m, headers: { Authorization: `Bearer ${tk}`, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
const listar = async () => (await api('GET', '/ventas/favoritos')).json();
const limpiar = async () => { for (const f of await listar()) await api('DELETE', `/ventas/favoritos/${f.idArticulo}`); };

// Snapshot para restaurar
const inicial = (await listar()).map(f => f.idArticulo);
console.log('Favoritos iniciales del usuario de prueba:', inicial.length);
const arts = nums(sql("SELECT TOP 6 IdArticulo FROM dbo.Articulo WITH (NOLOCK) WHERE Estado='A' ORDER BY IdArticulo"));
const [P1, P2, P3, , , P9] = arts;
let p9Cambiado = false;

const browser = await chromium.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
const ctx = await browser.newContext({ viewport: { width: 1500, height: 950 }, ignoreHTTPSErrors: true });
const page = await ctx.newPage();
const shot = n => page.screenshot({ path: `${SHOTS}/${n}.png` });
const bar = () => page.locator('app-ventas-favoritos-bar');
const items = async () => (await bar().locator('.fav-bar__nombre').allInnerTexts()).map(s => s.trim());

async function login() {
  await page.goto(`${FRONT}/login`);
  await page.getByLabel('Usuario').fill(process.env.E2E_USER);
  await page.locator('input[type="password"]').fill(process.env.E2E_PASS);
  await page.locator('input[type="password"]').press('Enter');
  await page.waitForURL(u => !u.pathname.includes('login'), { timeout: 30000 });
}
async function abrirNuevaVenta() {
  await page.goto(`${FRONT}/ventas`);
  await page.getByRole('button', { name: /nueva venta/i }).first().click();
  await page.locator('app-ventas-form-dialog').waitFor({ timeout: 20000 });
  await bar().waitFor({ timeout: 20000 });
  await page.waitForFunction(() => !document.querySelector('app-ventas-favoritos-bar .fav-bar__cargando'), null, { timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(800);
}
const nombresApi = async () => (await listar()).map(f => f.descripcion);

try {
  // ───── CP-016: favoritos al cerrar sesión y volver a entrar
  await limpiar();
  for (const a of [P1, P2, P3]) await api('POST', '/ventas/favoritos', { idArticulo: a });
  const esperado = await nombresApi();
  await login(); await abrirNuevaVenta();
  const antes = await items();
  check('CP-016', 'la barra muestra P1, P2, P3 antes de cerrar sesión', JSON.stringify(antes) === JSON.stringify(esperado), JSON.stringify(antes));
  await page.keyboard.press('Escape').catch(() => {});
  await page.evaluate(() => { document.querySelectorAll('mat-dialog-container').forEach(() => {}); });
  await page.goto(`${FRONT}/ventas`);
  await page.locator('button.logout-btn').click();
  await page.waitForURL(/login/, { timeout: 15000 });
  check('CP-016', 'se cerró la sesión (volvió a /login)', /login/.test(page.url()));
  await login(); await abrirNuevaVenta();
  const despues = await items();
  check('CP-016', 'tras volver a entrar, la barra tiene los mismos favoritos y el mismo orden', JSON.stringify(despues) === JSON.stringify(esperado), JSON.stringify(despues));
  await shot('cp016-tras-reingreso');

  // ───── CP-028/029/030: producto desactivado y reactivado (escribe Articulo.Estado)
  await limpiar();
  for (const a of [P1, P9]) await api('POST', '/ventas/favoritos', { idArticulo: a });
  const nomP9 = (await listar()).find(f => f.idArticulo === P9)?.descripcion;
  sql(`UPDATE dbo.Articulo SET Estado='I' WHERE IdArticulo=${P9} AND Estado='A'`); p9Cambiado = true;
  await abrirNuevaVenta();
  let t = await items();
  check('CP-028', 'con P9 desactivado la barra muestra solo P1', t.length === 1 && !t.includes(nomP9), JSON.stringify(t));
  await shot('cp028-barra-sin-p9');
  // CP-029: el espacio se libera -> caben 5 favoritos más
  const otros = nums(sql(`SELECT TOP 4 IdArticulo FROM dbo.Articulo WITH (NOLOCK) WHERE Estado='A' AND IdArticulo NOT IN (${P1}) ORDER BY IdArticulo DESC`));
  let codigos = [];
  for (const a of otros) codigos.push((await api('POST', '/ventas/favoritos', { idArticulo: a })).status);
  const total = (await listar()).length;
  check('CP-029', 'el espacio de P9 quedó libre: 1 + 4 = 5 favoritos sin mensaje de máximo', total === 5 && codigos.every(c => c === 204), `estados ${codigos} total ${total}`);
  // CP-030: reactivar no devuelve el favorito
  sql(`UPDATE dbo.Articulo SET Estado='A' WHERE IdArticulo=${P9}`); p9Cambiado = false;
  await api('DELETE', `/ventas/favoritos/${otros[0]}`);
  await abrirNuevaVenta();
  t = await items();
  check('CP-030', 'tras reactivar P9, NO aparece en la barra', !t.includes(nomP9), JSON.stringify(t));
  const rM = await api('POST', '/ventas/favoritos', { idArticulo: P9 });
  check('CP-030', 'el cajero puede volver a marcar P9 (204)', rM.status === 204, rM.status);
  await page.keyboard.press('Escape').catch(() => {});

  // ───── CP-032/033/034: la barra no existe fuera de Nueva Venta
  await login().catch(() => {});
  await page.goto(`${FRONT}/pedidos`);
  await page.getByRole('button', { name: /nuevo pedido/i }).first().click();
  await page.locator('mat-dialog-container').waitFor({ timeout: 20000 });
  await page.waitForTimeout(1200);
  check('CP-032', 'Nuevo Pedido no muestra la barra de favoritos', (await page.locator('app-ventas-favoritos-bar').count()) === 0);
  const btnItem = page.getByRole('button', { name: /agregar ítem/i });
  if (await btnItem.count()) {
    await btnItem.first().click();
    const inp = page.locator('input[aria-label="Artículo"]').first();
    await inp.click(); await inp.pressSequentially('ac', { delay: 60 }); await page.waitForTimeout(2500);
    check('CP-032', 'el buscador de Pedidos no muestra la estrella', (await page.locator('.vf-fav-star').count()) === 0);
  } else {
    check('CP-032', 'el buscador de Pedidos no muestra la estrella', false, 'no se encontró el botón Agregar ítem en Pedidos');
  }
  await shot('cp032-pedidos');
  await page.keyboard.press('Escape').catch(() => {});
  await page.goto(`${FRONT}/restaurantes`); await page.waitForTimeout(2000);
  check('CP-033', 'Restaurantes (pantalla de entrada) no muestra la barra', (await page.locator('app-ventas-favoritos-bar').count()) === 0, page.url());
  await page.goto(`${FRONT}/punto-de-venta`); await page.waitForTimeout(2500);
  check('CP-034', 'Punto de Venta (pantalla de entrada) no muestra la barra', (await page.locator('app-ventas-favoritos-bar').count()) === 0, page.url());
} catch (e) {
  console.log('ERROR DE SCRIPT:', e.message.split('\n')[0]);
  await shot('error').catch(() => {});
  check('SCRIPT', 'ejecución sin errores', false, e.message.split('\n')[0]);
} finally {
  // Restauración
  try { if (p9Cambiado) sql(`UPDATE dbo.Articulo SET Estado='A' WHERE IdArticulo=${P9}`); } catch (e) { console.log('NO SE PUDO RESTAURAR P9', P9); }
  try { await limpiar(); for (const a of inicial) await api('POST', '/ventas/favoritos', { idArticulo: a }); } catch (e) { console.log('NO SE PUDO RESTAURAR FAVORITOS'); }
  const finalF = (await listar()).map(f => f.idArticulo);
  const estP9 = sql(`SELECT Estado FROM dbo.Articulo WITH (NOLOCK) WHERE IdArticulo=${P9}`).split('\n').map(s => s.trim()).find(s => s === 'A' || s === 'I');
  console.log(`Restauración: favoritos ${JSON.stringify(finalF) === JSON.stringify(inicial) ? 'OK' : 'DIFIEREN'} · artículo de prueba Estado=${estP9}`);
  await browser.close();
  const seg = ((Date.now() - t0) / 1000).toFixed(1);
  const p = res.filter(r => r.ok).length;
  writeFileSync(new URL('../e2e-resultados-bd.json', import.meta.url).pathname.replace(/^\/(\w:)/, '$1'),
    JSON.stringify({ fecha: new Date().toISOString(), entorno: 'API real · BD dbscopDC (desarrollo)', duracionSegundos: Number(seg), pass: p, fail: res.length - p, resultados: res }, null, 2));
  console.log(`\nRESUMEN: ${p} PASS, ${res.length - p} FAIL · ${seg} s`);
}
