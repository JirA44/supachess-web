'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { Chess } = require('../shared/vendor/chess-0.10.3.js');
const { lessons } = require('../shared/progression-lessons.js');
const T = require('../shared/progression-training.js');
const U = require('../shared/progression-uci.js');
const date = '2026-12-29T12:00:00.000Z';

test('remédiation : variantes légales et priorité aux notions ratées', () => {
  const M = require('../shared/progression-remediation.js');
  const { cards: original } = require('../shared/progression-recall.js');
  assert.equal(M.cards.length, 10);
  assert.equal(new Set(M.cards.map(c => c.lessonId)).size, 10);
  for (const card of M.cards) {
    assert.ok(lessons.some(l => l.id === card.lessonId));
    assert.ok(!original.some(c => c.fen === card.fen));
    const board = new Chess(card.fen);
    assert.equal(board.in_check(), false, card.id);
    const opponent = new Chess(card.fen.replace(' w ', ' b '));
    assert.equal(opponent.in_check(), false, card.id);
    assert.equal(board.move(card.move)?.san, card.move, card.id);
    if (card.lessonId === 'back-rank') assert.ok(board.in_checkmate());
  }
  const state = T.empty();
  const target = M.cards.at(-1);
  T.recordAttempt(state, { id: 'old', kind: 'recognition', lessonId: target.lessonId,
    skill: 'Identification', success: false }, date);
  assert.equal(M.queue(state, date, 5)[0].id, target.id);
  T.recordAttempt(state, { id: target.id, kind: 'recognition', lessonId: target.lessonId,
    skill: 'Identification', success: true }, date);
  assert.ok(M.queue(state, date, 20).includes(target), 'application encore à faire');
  T.recordAttempt(state, { id: target.id, kind: 'recall', lessonId: target.lessonId,
    skill: 'Application', success: true }, date);
  assert.ok(!M.queue(state, date, 20).includes(target));
  assert.ok(M.queue(state, '2027-01-02T12:00:00Z', 20).includes(target));
});

test('identification sans indice et révisions indépendantes', () => {
  const { options } = require('../shared/progression-recognition.js');
  const { cards } = require('../shared/progression-recall.js');
  const state = T.empty();
  for (const card of cards) {
    const choices = options(card, lessons);
    assert.equal(choices.length, 4);
    assert.equal(new Set(choices).size, 4);
    assert.ok(choices.includes(card.lessonId));
    assert.ok(choices.every(id => lessons.some(l => l.id === id)));
    assert.deepEqual(options(card, lessons), choices);
  }
  const card = cards[0];
  const rec = T.recordAttempt(state, { id: card.id, kind: 'recognition', lessonId: card.lessonId,
    skill: 'Identification', success: false }, date);
  assert.equal(state.recognitions[card.id], rec);
  assert.deepEqual(state.recalls, {});
  assert.equal(T.recallQueue(cards, { recalls: state.recognitions }, date, 5).includes(card), false);
  assert.ok(T.recommendLessons(lessons, state, [], date).some(x => x.lesson.id === card.lessonId && x.reason === 'question à revoir'));
});

test('les exemples sont légaux et les réponses sont définies', () => {
  assert.equal(lessons.length, 21);
  assert.equal(new Set(lessons.map(l => l.id)).size, lessons.length);
  for (const l of lessons) {
    const board = new Chess(l.fen);
    assert.ok(l.definition && l.cues.length && l.explanation && l.question, l.id);
    assert.ok(l.correct >= 0 && l.correct < l.answers.length, l.id);
    for (const san of l.line) assert.ok(board.move(san), l.id + ': ' + san);
  }
  for (const id of ['mate-queen', 'back-rank']) {
    const l = lessons.find(x => x.id === id), board = new Chess(l.fen);
    l.line.forEach(m => board.move(m));
    assert.ok(board.in_checkmate(), id);
  }
});

test('rappels légaux, distincts des exemples et reliés aux leçons', () => {
  const { cards } = require('../shared/progression-recall.js');
  assert.equal(cards.length, 19);
  assert.equal(new Set(cards.map(c => c.id)).size, cards.length);
  assert.equal(new Set(cards.map(c => c.fen)).size, cards.length);
  for (const card of cards) {
    const board = new Chess(card.fen), lesson = lessons.find(l => l.id === card.lessonId);
    assert.ok(lesson && card.prompt && card.explanation, card.id);
    assert.notEqual(card.fen, lesson.fen, card.id);
    assert.equal(board.in_check(), false, card.id);
    assert.equal(board.move(card.move)?.san, card.move, card.id);
    if (card.lessonId === 'back-rank') assert.ok(board.in_checkmate(), card.id);
  }
});

test('séance de rappel, échéances et migration des données existantes', () => {
  const { cards } = require('../shared/progression-recall.js');
  const s = T.read({ getItem: () => JSON.stringify({ version: 1, lessons: {}, reviews: {}, events: [] }) });
  assert.deepEqual(s.recalls, {});
  const first = T.recallQueue(cards, s, date, 5);
  assert.equal(first.length, 5);
  assert.equal(new Set(first.map(c => c.lessonId)).size, 5);
  const card = first[0];
  const r = T.recordAttempt(s, { id: card.id, kind: 'recall', lessonId: card.lessonId, skill: 'Tactique', success: false }, date);
  assert.equal(r.learned, false);
  assert.ok(!T.recallQueue(cards, s, date, 20).includes(card));
  assert.equal(T.recallQueue(cards, s, r.nextReview, 20)[0].id, card.id);
  assert.ok(T.recommendLessons(lessons, s, [], date).some(x => x.lesson.id === card.lessonId && x.reason === 'question à revoir'));
  assert.equal(T.eventMetrics(s.events).firstAttempts, 1);
});

test('révisions espacées, aide et répétition immédiate', () => {
  const s = T.empty(), attempt = { id: 'pin', kind: 'lesson', skill: 'Tactique', success: true };
  let r = T.recordAttempt(s, attempt, date);
  assert.equal(r.nextReview, '2026-12-30T12:00:00.000Z');
  r = T.recordAttempt(s, attempt, date);
  assert.equal(r.stage, 0);
  r = T.recordAttempt(s, attempt, r.nextReview);
  assert.equal(r.stage, 1);
  assert.equal(r.nextReview, '2027-01-02T12:00:00.000Z');
  r = T.recordAttempt(s, { ...attempt, assisted: true }, r.nextReview);
  assert.equal(r.stage, 0);
  assert.equal(r.correct, 3);
  assert.equal(s.events.length, 4);
  assert.equal(T.isDue(r, date), false);
});

test('stockage indisponible ou corrompu', () => {
  assert.deepEqual(T.read(null), T.empty());
  assert.deepEqual(T.read({ getItem: () => '{' }), T.empty());
  assert.equal(T.save({ setItem() { throw Error('quota'); } }, T.empty()), false);
  let value;
  const store = { getItem: () => value, setItem: (_, v) => { value = v; } };
  const state = T.empty();
  assert.equal(T.save(store, state), true);
  assert.deepEqual(T.read(store), state);
});

test('motifs géométriques après le coup proposé', () => {
  for (const id of ['royal-fork', 'pawn-fork']) {
    const l = lessons.find(x => x.id === id), board = new Chess(l.fen);
    const move = board.move(l.line[0]);
    assert.ok(T.detectMotifs(board, move).includes(id));
  }
  const board = new Chess('4k3/4n3/8/8/8/8/8/R5K1 w - - 0 1');
  const move = board.move('Re1');
  assert.ok(T.detectMotifs(board, move).includes('pin'));
});

test('positions personnelles légales, dédupliquées et limitées au camp du joueur', () => {
  const fen = lessons[0].fen;
  const move = { color: 'w', category: 'mistake', fenBefore: fen, bestMoveUci: 'e1e7', san: 'Kh1', ply: 1, lossCp: 80 };
  const game = { id: 'g', userColor: 'w', history: [
    move, move, { ...move, color: 'b' }, { ...move, bestMoveUci: 'a1a8' },
    { ...move, category: 'best' }, { ...move, fenBefore: 'invalid' }
  ] };
  const result = T.personalExercises({ allGames: [game] }, Chess);
  assert.equal(result.length, 1);
  assert.equal(result[0].san, 'Rxe7+');
  const state = T.empty();
  T.recordAttempt(state, { id: result[0].id, kind: 'personal', success: true }, date);
  assert.equal(T.nextPersonal(result, state, date).length, 0);
  assert.equal(T.nextPersonal(result, state, '2026-12-31').length, 1);
});

test('mesures et recommandations utilisent des observations et des coups notés', () => {
  const s = T.empty();
  T.recordAttempt(s, { id: 'royal-fork', kind: 'lesson', skill: 'Tactique', success: false }, date);
  const rec = T.recommendLessons(lessons, s, [], date);
  assert.equal(rec[0].lesson.id, 'royal-fork');
  const metrics = T.eventMetrics(s.events);
  assert.equal(metrics.skills[0].correct, 0);
  assert.equal(metrics.weeks[0].week, '2026-12-28');
  const games = Array.from({ length: 10 }, (_, i) => ({
    userColor: 'w', date: '2026-12-' + String(i + 1).padStart(2, '0'),
    history: [{ color: 'w', rated: true, category: i > 4 ? 'mistake' : 'good' },
      { color: 'b', rated: true, category: 'blunder' }]
  }));
  const m = T.gameMetrics({ allGames: games });
  assert.equal(m.recent.per100, 100);
  assert.equal(m.previous.per100, 0);
  for (const minutes of [15, 30, 60, 90]) {
    assert.equal(T.plan(minutes).reduce((a, x) => a + x.minutes, 0), minutes);
  }
});

test('lecture UCI, bornes et tolérance', () => {
  const p = U.parseInfo('info depth 11 multipv 2 score cp 24 nodes 123 pv e2e4 e7e5');
  assert.deepEqual(p.moves, ['e2e4', 'e7e5']);
  assert.equal(p.index, 2);
  assert.equal(U.parseInfo('info depth 8 score cp 10 lowerbound pv e2e4'), null);
  assert.equal(U.withinTolerance({ type: 'cp', value: 30 }, { type: 'cp', value: 5 }), true);
  assert.equal(U.withinTolerance({ type: 'cp', value: 30 }, { type: 'cp', value: 4 }), false);
  assert.equal(U.withinTolerance({ type: 'mate', value: 3 }, { type: 'cp', value: 500 }), false);
});

test('MultiPV compare aussi les coups hors des trois premiers', async () => {
  const commands = [];
  let worker;
  worker = {
    terminate() {},
    postMessage(command) {
      commands.push(command);
      const emit = data => queueMicrotask(() => worker.onmessage({ data }));
      if (command === 'uci') emit('uciok');
      if (command === 'isready') emit('readyok');
      if (command.startsWith('go ')) {
        const moves = command.includes('searchmoves') ? command.split('searchmoves ')[1].split(' ') : ['e2e4', 'd2d4', 'g1f3'];
        emit(moves.map((m, i) => 'info depth 11 multipv ' + (i + 1) + ' score cp ' + (40 - i * 10) + ' pv ' + m).join('\n') + '\nbestmove ' + moves[0]);
      }
    }
  };
  const r = await U.analyze({ fen: lessons.find(l => l.id === 'development').fen, selected: ['a2a3'], workerFactory: () => worker });
  assert.equal(r.lines.length, 4);
  assert.ok(commands.some(c => c.includes('searchmoves e2e4 d2d4 g1f3 a2a3')));
  await assert.rejects(U.analyze({ fen: 'bad\nquit' }));
});
