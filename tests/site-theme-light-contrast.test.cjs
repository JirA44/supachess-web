'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const script = fs.readFileSync(
  path.join(__dirname, '../shared/site-global-v1.13.14801.js'),
  'utf8'
);

test('le thème clair recolore les onglets du profil pour rester lisibles', () => {
  assert.match(script, /html\[data-site-theme="light"\] \.tabs\{background:linear-gradient\(90deg,#bae6fd,#fde68a\) !important\}/);
  assert.match(script, /html\[data-site-theme="light"\] \.tab\{color:#12324a !important/);
  assert.match(
    script,
    /html\[data-site-theme="light"\] \.tab\[aria-selected="true"\]\{background:linear-gradient\(90deg,#74561b,#a67c1f\) !important;color:#ffffff !important/
  );
  assert.match(script, /var SITE_VERSION = '1\.13\.14808'/);
  assert.match(script, /html:not\(\[data-site-theme="light"\]\) body\{background:var\(--grad-fond-global/);
  assert.doesNotMatch(script, /html\[data-site-theme="light"\] body \*\{color:#1c2740\}/);
});

test('le thème clair éclaircit aussi les cartes KPI et l’avis d’honnêteté du profil', () => {
  assert.match(script, /html\[data-site-theme="light"\][^{]*\.kpi/);
  assert.match(script, /html\[data-site-theme="light"\] \.notice\{color:#5c4810 !important/);
});
