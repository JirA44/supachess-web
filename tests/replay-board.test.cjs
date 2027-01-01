'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');

const source = fs.readFileSync(path.join(__dirname, '../shared/replay-board.js'), 'utf8');

test('le plateau local rend 64 cases et suit une FEN réelle', () => {
  const dom = new JSDOM('<!doctype html><div id="board"></div>', { runScripts: 'dangerously', url: 'https://supachess.test/' });
  const { window } = dom;
  window.eval(source);
  const board = window.SupaReplayBoard.create('board', {
    position: 'start',
    pieceTheme: 'assets/chess-pieces/{piece}.svg'
  });
  assert.equal(window.document.querySelectorAll('#board [data-square]').length, 64);
  assert.equal(window.document.querySelector('#board [data-square="e1"] img').getAttribute('src'), 'assets/chess-pieces/wK.svg');
  board.position('rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1');
  assert.equal(window.document.querySelector('#board [data-square="e4"] img').getAttribute('src'), 'assets/chess-pieces/wP.svg');
  assert.equal(window.document.querySelector('#board [data-square="e2"] img'), null);
  board.orientation('black');
  assert.equal(window.document.querySelector('#board [data-square]').getAttribute('data-square'), 'h1');
  assert.equal(typeof board.resize, 'function');
  board.destroy();
  assert.equal(window.document.querySelectorAll('#board [data-square]').length, 0);
  dom.window.close();
});

test('un relâchement sur la même case ne déclenche pas onDrop', () => {
  const drops = [];
  const dom = new JSDOM('<!doctype html><div id="board"></div>', { runScripts: 'dangerously', url: 'https://supachess.test/' });
  const { window } = dom;
  window.eval(source);
  window.SupaReplayBoard.create('board', {
    position: 'start',
    draggable: true,
    pieceTheme: 'assets/chess-pieces/{piece}.svg',
    onDrop(from, to) { drops.push([from, to]); }
  });
  const e2 = window.document.querySelector('#board [data-square="e2"]');
  e2.dispatchEvent(new window.PointerEvent('pointerdown', { bubbles: true, clientX: 10, clientY: 10, pointerId: 1 }));
  e2.dispatchEvent(new window.PointerEvent('pointerup', { bubbles: true, clientX: 10, clientY: 10, pointerId: 1 }));
  assert.deepEqual(drops, []);
  dom.window.close();
});

test('le vendor chess.js local expose window.Chess pour les pages new Chess()', () => {
  const vendor = fs.readFileSync(path.join(__dirname, '../shared/vendor/chess-0.10.3.js'), 'utf8');
  const dom = new JSDOM('<!doctype html><html><body></body></html>', { runScripts: 'dangerously', url: 'https://supachess.test/' });
  const { window } = dom;
  window.eval(vendor);
  assert.equal(typeof window.Chess, 'function');
  assert.equal(typeof window.SupaChessRules, 'function');
  const game = new window.Chess();
  assert.equal(game.move('e4').san, 'e4');
  const endgames = fs.readFileSync(path.join(__dirname, '../TRAINING_ENDGAMES.html'), 'utf8');
  const openings = fs.readFileSync(path.join(__dirname, '../TRAINING_OPENINGS.html'), 'utf8');
  assert.match(endgames, /new Chess\(/);
  assert.match(openings, /new Chess\(/);
  dom.window.close();
});

test('les finales et Fischer n’appellent plus jquery ni chessboard CDN', () => {
  const endgames = fs.readFileSync(path.join(__dirname, '../TRAINING_ENDGAMES.html'), 'utf8');
  const fischer = fs.readFileSync(path.join(__dirname, '../fischer_game_of_century_interactive_v2.html'), 'utf8');
  assert.match(endgames, /shared\/replay-board\.js/);
  assert.match(endgames, /max-width: min\(720px, 92vw\)/);
  assert.doesNotMatch(endgames, /code\.jquery\.com/);
  assert.doesNotMatch(endgames, /chessboardjs\.com/);
  assert.doesNotMatch(fischer, /jquery-3\.6\.0/);
  const hub = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
  assert.match(hub, /id="hub-resume"/);
  const nested = fs.readFileSync(path.join(__dirname, '../web/legendary-games/kasparov_immortal.html'), 'utf8');
  assert.match(nested, /shared\/replay-board\.js/);
  assert.doesNotMatch(nested, /code\.jquery\.com/);
  assert.doesNotMatch(nested, /unpkg\.com\/@chrisoakman\/chessboardjs/);
  assert.match(nested, /width: min\(720px, 92vw\)/);
});
