'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const api = require('../shared/profile-domain-stats.js');

function memoryStorage(map) {
  return {
    getItem(key) { return Object.prototype.hasOwnProperty.call(map, key) ? map[key] : null; }
  };
}

test('phase ouverture / finale depuis FEN réelle', () => {
  assert.equal(api.classifyPhaseFromFen('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', 1), 'opening');
  assert.equal(api.classifyPhaseFromFen('8/8/8/8/8/4k3/4P3/4K3 w - - 0 40', 40), 'endgame');
});

test('moins de 8 coups dans un domaine = pas d’Elo inventé', () => {
  const storage = memoryStorage({
    supachess_games: JSON.stringify([{
      id: 'g1',
      date: '2026-12-23',
      userColor: 'w',
      engineName: 'Stockfish 19',
      stockfishSettingElo: 1320,
      stockfishRatingEstimate: 1290,
      moveGrades: [
        { color: 'w', ply: 1, san: 'e4', category: 'best', fenBefore: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', lossCp: 0 }
      ]
    }]),
    supachess_adaptive_elo_v1: JSON.stringify({ currentElo: 1320 }),
    puzzle_elo: '1188'
  });
  const report = api.overview(storage);
  assert.equal(report.collected.storedElos.adaptiveElo, 1320);
  assert.equal(report.collected.storedElos.puzzleElo, 1188);
  assert.equal(report.domains.ouvertures.insufficient, true);
  assert.equal(report.domains.ouvertures.elo, null);
  assert.equal(report.collected.rows[0].estimate, null);
  assert.equal(report.totals.moves, 1);
});

test('le nom moteur déjà suffixé Elo n’est pas dupliqué', () => {
  const storage = memoryStorage({
    supachess_games: JSON.stringify([{
      id: 'g3',
      date: '2026-12-23',
      userColor: 'w',
      engineName: 'Stockfish 19 1320 Elo',
      stockfishSettingElo: 1320,
      stockfishRatingEstimate: 1290,
      moveGrades: [
        { color: 'w', ply: 1, san: 'e4', category: 'best', fenBefore: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', lossCp: 0 }
      ]
    }])
  });
  const report = api.overview(storage);
  assert.equal(report.collected.rows[0].opponent, 'Stockfish 19 1320 Elo');
});

test('8 coups d’ouverture + estimation enregistrée = Elo de domaine réel', () => {
  const grades = [];
  for (let i = 1; i <= 8; i++) {
    grades.push({
      color: 'w',
      ply: i * 2 - 1,
      san: i === 2 ? 'exd5' : 'Nf3',
      category: i === 3 ? 'blunder' : 'good',
      fenBefore: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
      lossCp: i === 3 ? 300 : 10
    });
  }
  const storage = memoryStorage({
    supachess_games: JSON.stringify([{
      id: 'g2',
      date: '2026-12-23',
      userColor: 'w',
      stockfishRatingEstimate: 1290,
      moveGrades: grades
    }])
  });
  const report = api.overview(storage);
  assert.equal(report.domains.ouvertures.insufficient, false);
  assert.equal(report.domains.ouvertures.elo, 1290);
  assert.equal(report.domains.tactique.moveCount >= 1, true);
  assert.equal(report.domains.brillants.insufficient, true);
});

test('le HTML d’aperçu contient les 5 sections et l’évolution, sans Elo inventé', () => {
  const html = api.renderProfileSectionsHtml(api.overview({
    getItem() { return null; }
  }));
  assert.match(html, /Ouvertures/);
  assert.match(html, /Tactique/);
  assert.match(html, /Stratégie/);
  assert.match(html, /Finales/);
  assert.match(html, /Coups brillants/);
  assert.match(html, /Évolution des répartitions % de types de coups/);
  assert.match(html, /données insuffisantes/);
  assert.doesNotMatch(html, /Elo des parties notées : <strong>[0-9]/);
  assert.match(html, /href="TRAINING_OPENINGS.html"/);
  assert.match(html, /href="TRAINING_TACTICS.html"/);
  assert.match(html, /href="ENTRAINEMENT_VARIANTES_STRATEGIE.html"/);
  assert.match(html, /href="TRAINING_ENDGAMES.html"/);
  assert.match(html, /class="elo-card"/);
});
