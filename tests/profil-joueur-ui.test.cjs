'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.join(__dirname, '..');

test('PROFIL_JOUEUR : les colonnes d’évolution ont une hauteur réelle', () => {
  const html = fs.readFileSync(path.join(root, 'PROFIL_JOUEUR.html'), 'utf8');
  assert.match(html, /\.evo-bars\{[^}]*align-items:stretch/);
  assert.match(html, /\.evo-col\{[^}]*height:190px/);
  assert.match(html, /ouvertures, tactique, stratégie, finales, coups brillants/);
});

test('hub : le bandeau #accueil suit le thème SITE sombre et clair', () => {
  const css = fs.readFileSync(path.join(root, 'shared', 'hub-site-theme.css'), 'utf8');
  assert.match(css, /html\[data-site-theme="dark"\] header#accueil/);
  assert.match(css, /html\[data-site-theme="light"\] header#accueil/);
  const index = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  assert.match(index, /hub-site-theme\.css\?v=1\.13\.14811/);
  assert.match(index, /id="mast-theme-toggle"/);
});

test('générateur : comptes sans pseudo gardent un identifiant assez long', () => {
  const html = fs.readFileSync(path.join(root, 'GENERATEUR_PARTIES_BRILLANTES.html'), 'utf8');
  assert.match(html, /id="comptes-panel"/);
  assert.match(html, /Sans pseudo public/);
  assert.match(html, /slice\(0,10\)/);
  assert.doesNotMatch(html, /innerHTML\s*=\s*.*email/i);
});
