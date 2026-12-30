/* Données locales, planification et exercices de progression. */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.SupaProgression = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";
  const KEY = "supachess_concept_training_v1";
  const INTERVALS = [1, 3, 7, 14, 30];
  const RANKING = [
    ["Puzzles tactiques avec calcul", 10], ["Analyse de ses parties", 10],
    ["Parties lentes et analyse", 9.5], ["Calcul des variantes", 9],
    ["Finales", 9], ["Exercices positionnels", 8.5],
    ["Révision espacée des erreurs", 8.5], ["Parties de grands maîtres étudiées activement", 8],
    ["Ouvertures ciblées", 7], ["Blitz et bullet", 4]
  ];
  const LINKS = [
    ["Puzzles tactiques", "TRAINING_TACTICS.html"],
    ["Analyse de parties", "PLAYER_ANALYSIS.html"],
    ["Finales", "TRAINING_ENDGAMES.html"],
    ["Stratégie et variantes", "ENTRAINEMENT_VARIANTES_STRATEGIE.html"],
    ["Études de parties", "ENGINE_STUDIES.html"],
    ["Ouvertures", "TRAINING_OPENINGS.html"],
    ["Profil joueur", "PROFIL_JOUEUR.html"]
  ];
  function empty() { return { version: 1, lessons: {}, reviews: {}, recalls: {}, recognitions: {}, events: [] }; }
  function read(storage) {
    try {
      const s = JSON.parse(storage.getItem(KEY) || "null");
      if (!s || s.version !== 1) return empty();
      return { version: 1, lessons: s.lessons && typeof s.lessons === "object" ? s.lessons : {},
        reviews: s.reviews && typeof s.reviews === "object" ? s.reviews : {},
        recalls: s.recalls && typeof s.recalls === "object" ? s.recalls : {},
        recognitions: s.recognitions && typeof s.recognitions === "object" ? s.recognitions : {},
        events: Array.isArray(s.events) ? s.events : [] };
    } catch (_) { return empty(); }
  }
  function save(storage, state) {
    try { storage.setItem(KEY, JSON.stringify(state)); return true; } catch (_) { return false; }
  }
  // Motifs géométriques de la variante proposée. Ils restent à vérifier dans la suite.
  function detectMotifs(board, move) {
    const pieces = new Map();
    board.board().forEach((row, rank) => row.forEach((p, file) => {
      if (p) pieces.set("abcdefgh"[file] + (8 - rank), p);
    }));
    const piece = pieces.get(move.to);
    if (!piece) return [];
    const dirs = {
      n: [[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]],
      k: [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]],
      r: [[1,0],[-1,0],[0,1],[0,-1]], b: [[1,1],[1,-1],[-1,1],[-1,-1]]
    };
    const vectors = piece.type === "q" ? dirs.r.concat(dirs.b) :
      piece.type === "p" ? [[1, piece.color === "w" ? 1 : -1],[-1, piece.color === "w" ? 1 : -1]] :
      dirs[piece.type] || [];
    const sliding = ["q", "r", "b"].includes(piece.type), targets = [], pins = [];
    const values = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };
    for (const [dx, dy] of vectors) {
      let x = "abcdefgh".indexOf(move.to[0]) + dx, y = +move.to[1] + dy, first = null;
      while (x >= 0 && x < 8 && y >= 1 && y <= 8) {
        const p = pieces.get("abcdefgh"[x] + y);
        if (p) {
          if (!first && p.color !== piece.color) {
            targets.push(p); first = p;
            if (!sliding) break;
          } else {
            if (first && p.color !== piece.color && values[p.type] > values[first.type]) {
              pins.push(p.type === "k" ? "pin" : "relative-pin");
            }
            break;
          }
        }
        if (!sliding) break;
        x += dx; y += dy;
      }
    }
    const motifs = [...pins];
    if (targets.some(p => p.type === "k") && targets.some(p => p.type === "q")) motifs.push("royal-fork");
    if (piece.type === "p" && targets.filter(p => p.type !== "p").length >= 2) motifs.push("pawn-fork");
    return [...new Set(motifs)];
  }
  function dayAfter(now, days) {
    return new Date(new Date(now).getTime() + days * 86400000).toISOString();
  }
  function isDue(record, now) {
    return !record || !record.nextReview || Date.parse(record.nextReview) <= new Date(now).getTime();
  }
  function recordAttempt(state, { id, kind, skill, lessonId, success, assisted = false, seconds = 0 }, now = new Date().toISOString()) {
    if (!id || !["lesson", "personal", "recall", "recognition"].includes(kind) || typeof success !== "boolean") throw new TypeError("Essai invalide");
    const records = kind === "lesson" ? state.lessons : kind === "recall" ? (state.recalls || (state.recalls = {})) :
      kind === "recognition" ? (state.recognitions || (state.recognitions = {})) : state.reviews;
    const old = records[id] || {};
    let stage = Number.isInteger(old.stage) ? Math.max(0, Math.min(INTERVALS.length - 1, old.stage)) : 0;
    // Une répétition immédiate ne fait pas avancer artificiellement le calendrier.
    if (success && !assisted && isDue(old, now)) stage = old.nextReview ? Math.min(stage + 1, INTERVALS.length - 1) : 0;
    if (!success || assisted) stage = 0;
    const nextReview = success && !assisted && old.nextReview && !isDue(old, now)
      ? old.nextReview : dayAfter(now, INTERVALS[stage]);
    records[id] = { stage, nextReview, attempts: (old.attempts || 0) + 1,
      correct: (old.correct || 0) + (success && !assisted ? 1 : 0), lastAt: now,
      learned: !!old.learned || (success && !assisted) };
    state.events.push({ id, kind, skill: String(skill || ""), ...(lessonId ? { lessonId } : {}), success, assisted: !!assisted,
      seconds: Number.isFinite(seconds) ? Math.max(0, Math.round(seconds)) : 0, at: now });
    return records[id];
  }
  function personalExercises(data, Chess) {
    if (!data || !Array.isArray(data.allGames) || typeof Chess !== "function") return [];
    const byId = new Map();
    for (const game of data.allGames) {
      if (!["w", "b"].includes(game.userColor) || !Array.isArray(game.history)) continue;
      for (const move of game.history) {
        if (move.color !== game.userColor || !["blunder", "mistake", "inaccuracy"].includes(move.category)) continue;
        if (!move.fenBefore || !/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(move.bestMoveUci || "")) continue;
        try {
          const board = new Chess(move.fenBefore);
          if (board.turn() !== game.userColor) continue;
          const uci = move.bestMoveUci;
          const best = board.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] || "q" });
          if (!best) continue;
          const id = move.fenBefore.split(" ").slice(0, 4).join(" ") + "|" + uci;
          if (byId.has(id)) continue;
          const skill = move.phase === "endgame" ? "Finales" : move.phase === "opening" ? "Ouvertures" :
            Array.isArray(move.tactical) && move.tactical.length ? "Calcul tactique" : "Milieu de partie";
          byId.set(id, { id, fen: move.fenBefore, uci, san: best.san, played: move.san, motifs: detectMotifs(board, best),
            skill, category: move.category, lossCp: Number.isFinite(move.lossCp) ? move.lossCp : null,
            opponent: game.opponent || "", ply: move.ply, gameId: game.id });
        } catch (_) { /* Une position invalide ne devient jamais un exercice. */ }
      }
    }
    return [...byId.values()].sort((a, b) => (b.lossCp || 0) - (a.lossCp || 0));
  }
  function nextPersonal(exercises, state, now) {
    return exercises.filter(x => isDue(state.reviews[x.id], now));
  }
  function recallQueue(cards, state, now, limit = 5) {
    const records = state.recalls || {};
    const date = new Date(now).getTime();
    const due = cards.filter(c => records[c.id] && isDue(records[c.id], now))
      .sort((a, b) => Date.parse(records[a.id].nextReview) - Date.parse(records[b.id].nextReview));
    const unseen = cards.filter(c => !records[c.id]);
    const offset = unseen.length ? Math.floor(date / 86400000) % unseen.length : 0;
    const rotated = unseen.slice(offset).concat(unseen.slice(0, offset));
    const chosen = [], themes = new Set();
    const count = Math.max(0, Math.min(20, Math.floor(limit)));
    for (const pool of [due, rotated]) {
      for (const card of pool) {
        if (chosen.length >= count) break;
        if (!themes.has(card.lessonId)) { chosen.push(card); themes.add(card.lessonId); }
      }
      for (const card of pool) {
        if (chosen.length >= count) break;
        if (!chosen.includes(card)) chosen.push(card);
      }
    }
    return chosen;
  }
  function gameMetrics(data, Chess) {
    const games = (data && Array.isArray(data.allGames) ? data.allGames : [])
      .filter(g => ["w", "b"].includes(g.userColor) && Array.isArray(g.history))
      .filter(g => g.history.some(m => m.color === g.userColor && m.rated) && Number.isFinite(Date.parse(g.date || "")))
      .sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
    const rows = games.slice(0, 10)
      .map(g => {
        const moves = g.history.filter(m => m.color === g.userColor && m.rated);
        const errors = moves.filter(m => ["blunder", "mistake"].includes(m.category)).length;
        const phases = {};
        for (const move of moves) {
          const phase = ["opening", "middle", "endgame"].includes(move.phase) ? move.phase : "unknown";
          if (!phases[phase]) phases[phase] = { moves: 0, errors: 0 };
          phases[phase].moves++;
          if (["blunder", "mistake"].includes(move.category)) phases[phase].errors++;
        }
        const exercises = personalExercises({ allGames: [g] }, Chess)
          .filter(p => ["blunder", "mistake"].includes(p.category));
        const motifs = {};
        for (const p of exercises) for (const motif of p.motifs) motifs[motif] = (motifs[motif] || 0) + 1;
        return { date: Date.parse(g.date || ""), moves: moves.length, errors, phases, motifs, covered: exercises.length };
      });
    function summarize(rows) {
      const moves = rows.reduce((a, g) => a + g.moves, 0);
      const errors = rows.reduce((a, g) => a + g.errors, 0);
      const phases = {}, motifs = {};
      let covered = 0;
      for (const row of rows) {
        covered += row.covered;
        for (const [phase, v] of Object.entries(row.phases)) {
          if (!phases[phase]) phases[phase] = { moves: 0, errors: 0 };
          phases[phase].moves += v.moves; phases[phase].errors += v.errors;
        }
        for (const [motif, n] of Object.entries(row.motifs)) motifs[motif] = (motifs[motif] || 0) + n;
      }
      return { games: rows.length, moves, errors, per100: moves ? errors * 100 / moves : null, phases, motifs, covered };
    }
    return { recent: summarize(rows.slice(0, 5)), previous: summarize(rows.slice(5, 10)), total: games.length };
  }
  function eventMetrics(events) {
    const skills = new Map();
    const weeks = new Map();
    const seen = new Set();
    let firstAttempts = 0, firstCorrect = 0;
    for (const e of events) {
      if (!e || !["lesson", "personal", "recall", "recognition"].includes(e.kind) || typeof e.success !== "boolean") continue;
      const key = e.kind + "|" + e.id;
      if (!seen.has(key)) {
        seen.add(key); firstAttempts++;
        if (e.success && !e.assisted) firstCorrect++;
      }
      const skill = e.skill || "Autres";
      if (!skills.has(skill)) skills.set(skill, { skill, attempts: 0, correct: 0 });
      const row = skills.get(skill);
      row.attempts++;
      if (e.success && !e.assisted) row.correct++;
      const date = new Date(e.at);
      if (!Number.isFinite(date.getTime())) continue;
      date.setUTCHours(0, 0, 0, 0);
      date.setUTCDate(date.getUTCDate() - (date.getUTCDay() + 6) % 7);
      const week = date.toISOString().slice(0, 10);
      if (!weeks.has(week)) weeks.set(week, { week, attempts: 0, correct: 0 });
      const w = weeks.get(week);
      w.attempts++;
      if (e.success && !e.assisted) w.correct++;
    }
    return { skills: [...skills.values()], weeks: [...weeks.values()].sort((a, b) => a.week.localeCompare(b.week)),
      firstAttempts, firstCorrect };
  }
  function plan(minutes) {
    const total = [15, 30, 60, 90].includes(Number(minutes)) ? Number(minutes) : 60;
    const concepts = Math.round(total * 0.4);
    const practice = Math.round(total * 0.25);
    const analysis = Math.round(total * 0.2);
    return [
      { title: "Leçons et rappel des concepts", minutes: concepts },
      { title: "Application et puzzles ciblés", minutes: practice },
      { title: "Analyse de ses erreurs", minutes: analysis },
      { title: "Parties lentes, moyenne hebdomadaire", minutes: total - concepts - practice - analysis }
    ];
  }
  function recommendLessons(lessons, state, personal, now) {
    const failed = new Map(), errors = new Map();
    for (const e of state.events.slice(-100)) {
      if (["lesson", "recall", "recognition"].includes(e.kind) && (!e.success || e.assisted)) {
        const id = e.kind === "lesson" ? e.id : e.lessonId;
        if (id) failed.set(id, (failed.get(id) || 0) + 1);
      }
    }
    for (const p of personal) errors.set(p.skill, (errors.get(p.skill) || 0) + 1);
    const related = {
      "Calcul tactique": ["Tactique", "Calcul"], "Milieu de partie": ["Stratégie", "Calcul"],
      "Finales": ["Finales"], "Ouvertures": ["Ouvertures"]
    };
    return lessons.map((lesson, index) => {
      const rec = state.lessons[lesson.id];
      const due = !!rec && isDue(rec, now);
      const misses = failed.get(lesson.id) || 0;
      const relatedErrors = [...errors].reduce((n, [skill, count]) =>
        n + ((related[skill] || []).includes(lesson.group) ? count : 0), 0);
      const motifMatches = personal.filter(p => Array.isArray(p.motifs) && p.motifs.includes(lesson.id)).length;
      const score = (due ? 30 : 0) + Math.min(misses, 5) * 8 + Math.min(relatedErrors, 10) + Math.min(motifMatches, 10) * 3 +
        (!rec?.learned ? 3 : 0);
      const reason = due ? "révision due" : misses ? "question à revoir" : motifMatches ? "motif possible dans tes parties" :
        relatedErrors ? "thème lié aux parties" : !rec?.learned ? "à découvrir" : "déjà étudiée";
      return { lesson, score, reason, index };
    }).filter(x => x.score > 0).sort((a, b) => b.score - a.score || a.index - b.index);
  }
  return { KEY, INTERVALS, RANKING, LINKS, empty, read, save, isDue, recordAttempt,
    personalExercises, nextPersonal, recallQueue, gameMetrics, eventMetrics, plan, recommendLessons, detectMotifs };
});
