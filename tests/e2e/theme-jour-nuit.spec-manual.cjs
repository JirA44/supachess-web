const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error' && !/firebase|gstatic|ERR_|net::/i.test(m.text())) errors.push(m.text()); });

  await page.goto('http://127.0.0.1:4173/index.html', { waitUntil: 'load', timeout: 45000 });
  await page.waitForTimeout(2000);

  const bouton = await page.locator('.supachess-site-theme-toggle').count();
  const theme0 = await page.evaluate(() => document.documentElement.getAttribute('data-site-theme'));
  await page.locator('.supachess-site-theme-toggle').click();
  await page.waitForTimeout(300);
  const theme1 = await page.evaluate(() => document.documentElement.getAttribute('data-site-theme'));
  const stored = await page.evaluate(() => localStorage.getItem('supachess_site_theme'));
  const bodyBg = await page.evaluate(() => getComputedStyle(document.body).backgroundImage.slice(0, 60));
  await page.locator('.supachess-site-theme-toggle').click();
  await page.waitForTimeout(300);
  const theme2 = await page.evaluate(() => document.documentElement.getAttribute('data-site-theme'));

  const carteProfil = await page.locator('a.hub-card[href="PROFIL_JOUEUR.html"]').count();

  console.log(JSON.stringify({
    bouton, theme0, theme1, stored, bodyBg, theme2, carteProfil,
    jsErrors: errors.slice(0, 5),
  }, null, 2));
  await browser.close();
  process.exit(errors.length ? 1 : 0);
})().catch((e) => { console.error('FAIL', e); process.exit(1); });
