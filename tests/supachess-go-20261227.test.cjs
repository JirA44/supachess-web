'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');

test('la méthode Fischer ne parle plus de trading', () => {
  const html = fs.readFileSync(path.join(root, 'FISCHER_ACADEMY.html'), 'utf8');
  assert.doesNotMatch(html, /trading/i);
  assert.match(html, /Information complète, avenir inconnu/);
});

test('l’accueil n’a plus le caractère de remplacement dans progrès', () => {
  const raw = fs.readFileSync(path.join(root, 'index.html'));
  assert.equal(raw.includes(Buffer.from([0xef, 0xbf, 0xbd])), false);
  assert.match(raw.toString('utf8'), /suis tes progrès/);
});

test('les cartes de maîtrise du profil ouvrent un exercice ciblé', () => {
  const html = fs.readFileSync(path.join(root, 'PROFIL_JOUEUR.html'), 'utf8');
  assert.match(html, /DOMAIN_EXERCISES/);
  assert.match(html, /TRAINING_OPENINGS\.html/);
  assert.match(html, /TRAINING_ENDGAMES\.html/);
  assert.match(html, /<a class="elo-card"/);
});

test('les cartes radar de l’analyse joueur sont des liens d’exercice', () => {
  const html = fs.readFileSync(path.join(root, 'PLAYER_ANALYSIS.html'), 'utf8');
  assert.match(html, /axisExercise/);
  assert.match(html, /<a class="radar-key-card"/);
  assert.match(html, /TRAINING_TACTICS\.html/);
  assert.match(html, /TACTICAL_DEFENSE\.html/);
});

test('la partie Fischer v2 pointe vers le hub et garde un plateau carré', () => {
  const html = fs.readFileSync(path.join(root, 'fischer_game_of_century_interactive_v2.html'), 'utf8');
  assert.doesNotMatch(html, /ChessNova Chess Engine/);
  assert.match(html, /Retour au hub SupaChess/);
  assert.match(html, /id="pgnContent"/);
  assert.match(html, /aspect-ratio: 1 \/ 1/);
  assert.match(html, /board\.resize\(\)/);
  assert.match(html, /\.pgn-section \{\s*display: none;/);
  assert.match(html, /shared\/vendor\/chess-0\.10\.3\.js/);
  assert.match(html, /shared\/replay-board\.js/);
  assert.doesNotMatch(html, /code\.jquery\.com/);
  assert.doesNotMatch(html, /chessboardjs@1\.0\.0/);
  assert.match(html, /min\(720px/);
  assert.match(html, /isAnnotatedBrilliant/);
  assert.doesNotMatch(html, /brilliantEmojis/);
  assert.match(html, /17… Be6!! dame/);
});

test('le plateau tactique par défaut est large', () => {
  const html = fs.readFileSync(path.join(root, 'TRAINING_TACTICS.html'), 'utf8');
  assert.match(html, /:root \{ --sc-board-max: 720px; \}/);
  assert.match(html, /data-board-size="large"\] \{ --sc-board-max: 720px; \}/);
  assert.match(html, /calc\(var\(--sc-board-max, 720px\) \+ 56px\)/);
  assert.doesNotMatch(html, /max-width: 600px; width: 90%/);
});

test('le protocole plateau 1.1.5 ne masque plus un échiquier de 64 cases pour un léger débordement', () => {
  const protocol = fs.readFileSync(path.join(root, 'shared/chessboard-protocol.js'), 'utf8');
  const globalJs = fs.readFileSync(path.join(root, 'shared/site-global-v1.13.14801.js'), 'utf8');
  assert.match(protocol, /VERSION = '1\.1\.5'/);
  assert.match(protocol, /ready-with-warning/);
  assert.match(globalJs, /chessboard-protocol\.js\?v=1\.1\.5/);
  assert.match(protocol, /supaBoardValidatedFen/);
  assert.match(globalJs, /grid-template-columns:minmax\(0,1fr\) 40px/);
});
