// Abre Edge con un perfil dedicado y queda escuchando en el puerto 9333 (CDP) para que otros scripts
// tomen capturas en la misma sesión. El inicio de sesión lo hace la persona, a mano. No se escriben credenciales.
const path = require('path');
const fs = require('fs');
const { chromium } = require('../e2e/node_modules/playwright-core');
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const PERFIL = path.resolve(__dirname, '../edge-perfil');
(async () => {
  const ctx = await chromium.launchPersistentContext(PERFIL, {
    executablePath: EDGE, headless: false, viewport: null,
    args: ['--remote-debugging-port=9333', '--window-size=1680,1000', '--lang=es-PE'],
  });
  const page = ctx.pages()[0] || await ctx.newPage();
  await page.goto('https://dev.azure.com/dcpperu');
  console.log('Edge abierto. Esperando inicio de sesión manual...');
  // Espera hasta 15 min a que la página de la organización cargue con sesión iniciada.
  const limite = Date.now() + 15 * 60 * 1000;
  while (Date.now() < limite) {
    const url = page.url();
    const ok = /dev\.azure\.com\/dcpperu/.test(url) && await page.locator('text=DCP - Punto de Venta').first().isVisible().catch(() => false);
    if (ok) { fs.writeFileSync(path.join(__dirname, 'SESION_LISTA'), new Date().toISOString()); console.log('SESION_LISTA'); break; }
    await new Promise(r => setTimeout(r, 3000));
  }
  await new Promise(() => {}); // se mantiene abierto para las capturas
})().catch(e => { console.error(e); process.exit(1); });
