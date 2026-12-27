'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.join(__dirname, '..');
const contrast = fs.readFileSync(path.join(root, 'shared/theme-contrast.css'), 'utf8');
const academy = fs.readFileSync(path.join(root, 'shared/academy-nav.css'), 'utf8');
const tools = fs.readFileSync(path.join(root, 'shared/academy-tools.css'), 'utf8');
const hub = fs.readFileSync(path.join(root, 'shared/hub.css'), 'utf8');
const themes = fs.readFileSync(path.join(root, 'shared/site-themes.js'), 'utf8');

test('theme-contrast recolore mast, tactiques et or du profil clair', () => {
  assert.match(contrast, /#find-all/);
  assert.match(contrast, /body\.practice-page \.header h1/);
  assert.match(contrast, /body\.practice-page header#accueil/);
  assert.match(contrast, /#section-legendaires \.academy-links/);
  assert.match(contrast, /html\[data-site-theme="light"\] \.elo-card \.val/);
  assert.match(contrast, /#8a4b08/);
});

test('academy-nav et hub consomment les variables de thème', () => {
  assert.match(academy, /color:var\(--texte-pur,#15372f\)/);
  assert.match(academy, /color:var\(--texte-secondaire,#536960\)/);
  assert.doesNotMatch(academy, /body \.header h1\{[^}]*color:#15372f/);
  assert.match(tools, /color:var\(--texte-pur,var\(--ink\)\)/);
  assert.match(hub, /#section-legendaires \.academy-links\{[^}]*var\(--muted/);
  assert.doesNotMatch(hub, /#hub-search-suggestions\{color:white\}/);
});

test('site-themes injecte theme-contrast et évite les hovers trop clairs', () => {
  assert.match(themes, /theme-contrast\.css/);
  const hoverActive = [...themes.matchAll(/--grad-btn-(?:hover|active)": "([^"]+)"/g)].map((m) => m[1]).join('\n');
  assert.doesNotMatch(hoverActive, /#facc15|#fde047|#67e8f9|#a3e635/);
});

test('theme-contrast impose un plancher de lisibilité 16 px', () => {
  assert.match(contrast, /font-size: 16px/);
  assert.match(contrast, /font-size: 1rem !important/);
});
