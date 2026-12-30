/* Régressions du rapport de qualité par période sur l’historique normalisé. */
import test from 'node:test';
import assert from 'node:assert/strict';
import periods from '../shared/progression-periods.js';

const now = '2026-12-30T12:00:00Z';
const move = (color, category, rated = true) => ({ color, category, rated });
const game = (date, userColor, history) => ({ date, userColor, history });
const data = { allGames: [
  game('2026-12-30T10:00:00Z', 'w', [move('w', 'best'), move('b', 'blunder'), move('w', 'mistake')]),
  game('2026-12-24T00:00:00Z', 'b', [move('b', 'blunder'), move('b', 'error'), move('b', 'ok', false)]),
  game('2026-12-23T23:59:59Z', 'w', [move('w', 'good')]),
  game('2026-11-30T12:00:00Z', 'w', [move('w', 'inaccuracy')]),
  game('2026-01-01T00:00:00Z', 'w', [move('w', 'good')]),
  game('2025-12-30T12:00:00Z', 'w', [move('w', 'brilliant')]),
  game('2026-12-31T12:00:00Z', 'w', [move('w', 'blunder')]),
  game('date inconnue', 'w', [move('w', 'good')]),
  game('2026-12-29', null, [move('w', 'good')])
] };

test('sept jours UTC inclusifs, camp et coups évalués uniquement', () => {
  const r = periods.report(data, 'week', now);
  assert.equal(r.total.games, 2);
  assert.equal(r.total.moves, 4);
  assert.equal(r.total.counts.best, 1);
  assert.equal(r.total.counts.mistake, 2);
  assert.equal(r.total.counts.blunder, 1);
  assert.deepEqual(r.buckets.map(b => b.key), ['2026-12-24', '2026-12-30']);
});

test('périodes longues et regroupement chronologique', () => {
  assert.equal(periods.report(data, 'month', now).total.games, 3);
  const year = periods.report(data, 'year', now);
  assert.equal(year.total.games, 5);
  assert.deepEqual(year.buckets.map(b => b.key), ['2026-01', '2026-11', '2026-12']);
  const all = periods.report(data, 'all', now);
  assert.deepEqual(all.buckets.map(b => b.key), ['2025', '2026']);
  for (const r of [year, all]) {
    assert.equal(Object.values(r.total.counts).reduce((a, n) => a + n, 0), r.total.moves);
  }
});

test('historique vide et entrées invalides', () => {
  assert.equal(periods.report(null, 'all', now).total.moves, 0);
  assert.deepEqual(periods.report({}, 'week', now).buckets, []);
  assert.throws(() => periods.report(data, 'unknown', now), RangeError);
  assert.throws(() => periods.report(data, 'week', 'invalid'), RangeError);
});
