/**
 * Thèmes SITE du hub : packs nommés, alias dark, persist, picker Apparence.
 * Usage : node test_hub_site_themes.js
 */
'use strict';

const fs = require('fs');
const path = require('path');
const api = require('./shared/site-themes.js');

let errors = 0;
function ok(msg) { console.log('  ✓ ' + msg); }
function fail(msg) { console.log('  ✗ ' + msg); errors++; }

const ids = api.THEMES.map((t) => t.id);
['midnight', 'nebula', 'emerald', 'lava', 'ocean', 'plasma', 'royal', 'aurora'].forEach((id) => {
  if (ids.includes(id)) ok('pack ' + id);
  else fail('pack manquant ' + id);
});

if (api.sanitizeThemeId('dark') === 'midnight') ok('alias dark → midnight');
else fail('alias dark');
if (api.sanitizeThemeId('light') === 'light') ok('light conservé');
else fail('light');
if (api.sanitizeThemeId('nebula') === 'nebula') ok('nebula conservé');
else fail('nebula');

const store = {
  data: {},
  getItem(k) { return Object.prototype.hasOwnProperty.call(this.data, k) ? this.data[k] : null; },
  setItem(k, v) { this.data[k] = String(v); }
};
api.writeStoredThemeId(store, 'lava');
if (api.readStoredThemeId(store) === 'lava') ok('persist lava');
else fail('persist lava');
api.writeStoredThemeId(store, 'light');
if (api.readStoredThemeId(store) === 'light' && api.readLastDarkThemeId(store) === 'lava') ok('jour conserve dernier sombre');
else fail('sync jour/nuit');

api.THEMES.forEach((theme) => {
  const greys = Object.values(theme.vars).filter((v) => /^#[0-9a-f]{6}$/i.test(v) && api.isNearGreyHex(v));
  if (greys.length) fail(theme.id + ' contient un gris: ' + greys.join(','));
  else ok(theme.id + ' sans gris plat');
});

const globalJs = fs.readFileSync(path.join(__dirname, 'shared', 'site-global-v1.13.14801.js'), 'utf8');
if (globalJs.includes('supa-pref-site-theme-grid') && globalJs.includes('nebula') && globalJs.includes('pickerThemes')) {
  ok('Apparence expose le picker multi-thèmes');
} else fail('picker Apparence incomplet');
if (globalJs.includes("siteThemeNormalise(valeur) { return valeur === 'light' || valeur === 'dark'")) {
  fail('ancien filtre dark/light encore présent');
} else ok('ancien filtre dark/light retiré');

const index = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
if (index.includes('shared/site-themes.js') && index.includes('hub-site-theme.css')) ok('homepage charge les thèmes SITE');
else fail('homepage ne charge pas les thèmes SITE');
if (index.includes('shared/theme-contrast.css')) ok('homepage charge le contraste thèmes');
else fail('homepage sans theme-contrast.css');

if (errors) {
  console.error('\n' + errors + ' échec(s)');
  process.exit(1);
}
console.log('\nOK thèmes SITE hub');
