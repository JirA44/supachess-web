const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error' && !/firebase|gstatic|ERR_/i.test(m.text())) errors.push(m.text()); });

  await page.goto('http://127.0.0.1:4173/GENERATEUR_PARTIES_BRILLANTES.html', { waitUntil: 'load', timeout: 45000 });
  await page.waitForTimeout(2500);

  // onglet puzzles (custom-problems + comptes)
  await page.locator('#tab-puzzles').click();
  await page.waitForTimeout(800);

  const counter = await page.locator('#custom-match-count').textContent();
  const resetVisible = await page.locator('#reset-custom-filters').isVisible();
  const comptesPanel = await page.locator('#comptes-panel').isVisible();
  const comptesState = await page.locator('#comptes-state').textContent();
  const loginVisible = await page.locator('#comptes-login').isVisible();

  // reset fonctionne : change min/max puis reset -> valeurs par defaut
  await page.locator('#custom-elo-min').fill('2000');
  await page.locator('#custom-elo-max').fill('2500');
  await page.locator('#reset-custom-filters').click();
  await page.waitForTimeout(300);
  const minAfter = await page.locator('#custom-elo-min').inputValue();
  const maxAfter = await page.locator('#custom-elo-max').inputValue();

  console.log(JSON.stringify({
    counter: (counter || '').trim(),
    resetVisible, comptesPanel,
    comptesState: (comptesState || '').trim().slice(0, 120),
    loginVisible,
    resetValues: { minAfter, maxAfter },
    jsErrors: errors.slice(0, 5),
  }, null, 2));
  await browser.close();
  process.exit(errors.length ? 1 : 0);
})().catch((e) => { console.error('FAIL', e); process.exit(1); });
