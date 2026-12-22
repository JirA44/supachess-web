const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('http://127.0.0.1:4173/index.html', { waitUntil: 'load', timeout: 45000 });
  await page.waitForTimeout(2000);
  await page.locator('.supachess-settings-action').first().click();
  await page.waitForTimeout(500);
  const dialogOpen = await page.evaluate(() => {
    const d = document.getElementById('supachess-preferences-dialog');
    return d ? d.open : false;
  });
  const selectValue = await page.evaluate(() => {
    const s = document.getElementById('supa-pref-site-theme');
    return s ? s.value : 'ABSENT';
  });
  const selectLabel = await page.evaluate(() => {
    const s = document.getElementById('supa-pref-site-theme');
    if (!s) return 'ABSENT';
    const lbl = s.previousElementSibling;
    return lbl ? lbl.textContent.trim() : 'PAS_DE_LABEL';
  });
  await page.evaluate(() => {
    const s = document.getElementById('supa-pref-site-theme');
    s.value = 'light';
    s.dispatchEvent(new Event('change'));
  });
  await page.waitForTimeout(300);
  const themeAfter = await page.evaluate(() => document.documentElement.getAttribute('data-site-theme'));
  const options = await page.evaluate(() => {
    const s = document.getElementById('supa-pref-site-theme');
    return Array.from(s.options).map((o) => o.textContent.trim());
  });
  console.log(JSON.stringify({ dialogOpen, selectValue, selectLabel, themeAfter, options, jsErrors: errors.slice(0, 3) }, null, 2));
  await browser.close();
  process.exit(errors.length ? 1 : 0);
})().catch((e) => { console.error('FAIL', e); process.exit(1); });
