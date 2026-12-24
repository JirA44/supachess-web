'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');

test('lifecycle JSON has real GitHub history fields', () => {
  const data = JSON.parse(fs.readFileSync(path.join(root, 'shared', 'site-lifecycle.json'), 'utf8'));
  assert.equal(data.site, 'supachess-web');
  assert.equal(data.createdCommit, '9f454bd728310341e2f96ae398e0fd589eabfae1');
  assert.equal(data.createdAt, '2026-02-13T03:39:56Z');
  assert.ok(data.updateCount >= 869);
  assert.ok(data.averageIntervalMs > 0);
  const first = Date.parse(data.createdAt);
  const last = Date.parse(data.lastUpdateAt);
  const expected = Math.round((last - first) / (data.updateCount - 1));
  assert.equal(data.averageIntervalMs, expected);
  assert.match(data.averageMethod, /nombre de commits/);
});

test('homepage and global script load the footer lifecycle', () => {
  const index = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const globalJs = fs.readFileSync(path.join(root, 'shared', 'site-global-v1.13.14801.js'), 'utf8');
  const lifeJs = fs.readFileSync(path.join(root, 'shared', 'site-lifecycle.js'), 'utf8');
  assert.match(index, /shared\/site-lifecycle\.js/);
  assert.match(index, /<footer class="footer">/);
  assert.match(globalJs, /addSiteLifecycle/);
  assert.match(lifeJs, /Créé le /);
  assert.match(lifeJs, /Mises à jour/);
  assert.match(lifeJs, /Moyenne entre MAJ/);
  assert.doesNotMatch(lifeJs, /#9aa|#888|#aaa|#777/);
});
