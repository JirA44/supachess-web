'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');

const CHESSBOARD_PAGES = [
  'deep_blue_kasparov_1997.html',
  'deep_blue_vs_kasparov.html',
  'zup_victory_detailed.html',
  'victoire_vs_sf20.html',
  'SUIVI_PARTIES_LIVE.html',
  'TACTICAL_PUZZLES_GENERATOR.html',
  'HUMAN_TRAINING_ENHANCED.html',
  'chessmentor.html',
  'chessnova_TEACHER_working.html',
  'ChessNova_TEACHER_ENHANCED_v2.html',
  'supaengine_vs_stockfish_v31.html',
  'supaengine_vs_leela_v31.html',
  'AIMIX_TEACHER_ENHANDED/index.html'
];

const LOCAL_CHESS_PAGES = CHESSBOARD_PAGES.concat([
  'alphazero_vs_stockfish.html',
  'alphazero_vs_stockfish_game2.html',
  'alphazero_sacrificial_masterpiece.html',
  'leela_vs_stockfish_2019.html',
  'stockfish_vs_komodo_2018.html',
  'carlsen_perfect_2004.html',
  'ding_gukesh_perfect_2024.html',
  'nakamura_perfect_2010.html',
  'tarrasch_perfect_1892.html',
  'nezhmetdinov_perfect_1951.html',
  'tcec_s28_best_game.html',
  'scc_carlsen_vs_lazavik.html',
  'TACTICAL_SEQUENCES.html',
  'AIMIX_TEACHER_ENHANDED/index.html'
]);

function read(name) {
  return fs.readFileSync(path.join(root, name), 'utf8');
}

test('les pages hub converties n’utilisent plus jQuery ni chessboard CDN', () => {
  for (const name of LOCAL_CHESS_PAGES) {
    const html = read(name);
    assert.equal(html.includes('code.jquery.com'), false, name + ' jquery');
    assert.equal(html.includes('chessboardjs@1.0.0'), false, name + ' chessboard');
    assert.equal(html.includes('cdnjs.cloudflare.com/ajax/libs/chess.js'), false, name + ' chess cdn');
    const localChess = html.includes('shared/vendor/chess-0.10.3.js') || html.includes('../shared/vendor/chess-0.10.3.js');
    assert.equal(localChess, true, name + ' chess local');
  }
  for (const name of CHESSBOARD_PAGES) {
    const html = read(name);
    assert.equal(html.includes('shared/replay-board.js'), true, name + ' replay local');
    assert.equal(/\$\(/.test(html), false, name + ' jquery api');
  }
});

test('les plateaux convertis visent 720 px', () => {
  const samples = {
    'deep_blue_kasparov_1997.html': 'min(720px, 92vw)',
    'TACTICAL_PUZZLES_GENERATOR.html': 'min(720px, 92vw)',
    'zup_victory_detailed.html': 'min(720px, 92vw)',
    'alphazero_vs_stockfish.html': 'min(720px, 92vw)',
    'carlsen_perfect_2004.html': 'min(720px, 92vw)',
    'leela_vs_stockfish_2019.html': 'min(720px, 92vw)',
    'HUMAN_TRAINING_ENHANCED.html': 'min(720px, 92vw)',
    'chessmentor.html': 'min(720px, 92vw)',
    'chessnova_TEACHER_working.html': 'min(720px, 92vw)',
    'ChessNova_TEACHER_ENHANCED_v2.html': 'min(720px, 92vw)',
    'supaengine_vs_stockfish_v31.html': 'min(720px, 92vw)',
    'supaengine_vs_leela_v31.html': 'min(720px, 92vw)',
    'TACTICAL_SEQUENCES.html': 'min(720px,92vw)'
  };
  for (const [name, token] of Object.entries(samples)) {
    assert.equal(read(name).includes(token), true, name);
  }
});

test('Chart.js et Stockfish 10 des pages joueur sont locaux', () => {
  assert.equal(fs.existsSync(path.join(root, 'shared/vendor/chart-3.9.1.min.js')), true);
  assert.equal(fs.existsSync(path.join(root, 'shared/vendor/chart-4.4.0.umd.min.js')), true);
  assert.equal(fs.existsSync(path.join(root, 'shared/vendor/stockfish-10.0.2.js')), true);
  assert.equal(fs.existsSync(path.join(root, 'shared/vendor/stockfish-19-lite-single.js')), true);
  assert.equal(fs.existsSync(path.join(root, 'shared/vendor/stockfish-19-lite-single.wasm')), true);
  assert.equal(read('chessmentor.html').includes("shared/vendor/stockfish-19-lite-single.js"), true);
  assert.equal(read('chessmentor.html').includes('js/sf19/package/bin/stockfish-19-lite-single.js'), false);
  assert.equal(fs.existsSync(path.join(root, 'shared/board-ui.js')), true);
  const radar = read('CARTE_CAPACITES_RADAR.html');
  const elo = read('EVOLUTION_ELO.html');
  const mentor = read('chessmentor.html');
  const sequences = read('TACTICAL_SEQUENCES.html');
  assert.equal(radar.includes('shared/vendor/chart-4.4.0.umd.min.js'), true);
  assert.equal(elo.includes('shared/vendor/chart-4.4.0.umd.min.js'), true);
  assert.equal(mentor.includes('shared/vendor/stockfish-10.0.2.js'), true);
  assert.equal(mentor.includes('cdn.jsdelivr.net/npm/stockfish.js'), false);
  assert.equal(sequences.includes('shared/board-ui.js'), true);
  assert.equal(sequences.includes('jira44.github.io/supachess/js/board.js'), false);
});
