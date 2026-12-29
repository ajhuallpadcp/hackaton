// Herramienta de capturas sobre la sesión de Edge abierta por abrir-edge.js (CDP en el puerto 9333).
// Uso: node ado.js shot <url> <salida.png> [esperaMs]   |   node ado.js marcar   |   node ado.js eval <url> <js>
const { chromium } = require('../e2e/node_modules/playwright-core');
const ORG = 'https://dev.azure.com/dcpperu';
const PROY = 'DCP%20-%20Punto%20de%20Venta%20Comercial%20ERPSCOP';
(async () => {
  const [cmd, a, b, c] = process.argv.slice(2);
  const browser = await chromium.connectOverCDP('http://localhost:9333');
  const ctx = browser.contexts()[0];
  const page = await ctx.newPage();
  await page.setViewportSize({ width: 1600, height: 950 });
  try {
    if (cmd === 'shot') {
      await page.goto(a, { waitUntil: 'domcontentloaded' });
      await page.waitForLoadState('networkidle', { timeout: 30000 }).catch(() => {});
      await page.waitForTimeout(Number(c || 3500));
      for (const t of ['Got it', 'Entendido', 'Dismiss']) { const bt = page.getByRole('button', { name: t }); if (await bt.count()) { await bt.first().click().catch(() => {}); await page.waitForTimeout(800); } }
      const clip = process.argv[6] ? (([x, y, w, h]) => ({ x, y, width: w, height: h }))(process.argv[6].split(',').map(Number)) : undefined;
      await page.screenshot({ path: b, clip });
      console.log('ok', b);
    } else if (cmd === 'marcar') {
      await page.goto(`${ORG}/${PROY}/_testPlans/execute?planId=13975&suiteId=13977`, { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(3000);
      const r = await page.evaluate(async ({ org, proy }) => {
        const pases = [922, 923, 924, 925, 926, 928].map(id => ({ id, results: { outcome: 'passed' } }));
        const bloqueos = [927, 929].map(id => ({ id, results: { outcome: 'blocked' } }));
        const res = await fetch(`${org}/${proy}/_apis/testplan/Plans/13975/Suites/13977/TestPoint?api-version=7.1`, {
          method: 'PATCH', credentials: 'include',
          headers: { 'Content-Type': 'application/json', 'X-TFS-FedAuthRedirect': 'Suppress', 'X-Requested-With': 'XMLHttpRequest' },
          body: JSON.stringify([...pases, ...bloqueos]),
        });
        const txt = await res.text();
        return { status: res.status, cuerpo: txt.slice(0, 600) };
      }, { org: ORG, proy: PROY });
      console.log(JSON.stringify(r));
    } else if (cmd === 'eval') {
      await page.goto(a, { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(3000);
      console.log(JSON.stringify(await page.evaluate(b)));
    }
  } finally { await page.close(); }
  process.exit(0);
})().catch(e => { console.error(e.message); process.exit(1); });
