const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

  await page.goto('http://127.0.0.1:4173/PROFIL_JOUEUR.html', { waitUntil: 'load' });
  await page.waitForTimeout(1200);

  const tabs = await page.locator('.tab').count();
  const cards = await page.locator('.elo-card').count();
  const kpiCount = await page.locator('#global-kpis .kpi').count();
  const emptyMsg = await page.locator('.empty, .elo-card .trend-flat').count();
  const heroText = await page.locator('h1').first().textContent();

  // clic sur chaque onglet domaine : la page ne doit pas planter
  const domainTabs = ['ouvertures', 'tactique', 'strategie', 'finales', 'brillants'];
  let domainOk = 0;
  for (const d of domainTabs) {
    await page.locator('#tab-' + d).click();
    await page.waitForTimeout(150);
    const title = await page.locator('#domain-title').textContent();
    if (title && title.length > 3) domainOk++;
  }
  await page.locator('#tab-apercu').click();
  await page.waitForTimeout(150);

  console.log(JSON.stringify({
    heroText: (heroText || '').trim(),
    tabs, cards, kpiCount, emptyMsg, domainOk,
    jsErrors: errors.slice(0, 5),
  }, null, 2));
  await browser.close();
  process.exit(errors.length ? 1 : 0);
})().catch((e) => { console.error('FAIL', e); process.exit(1); });
