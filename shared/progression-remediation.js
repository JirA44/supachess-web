/* Positions de transfert symétriques avec un pion blanc supplémentaire. */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.SupaProgressionRemediation = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";
  const cards = [
  {
    "id": "transfer-pin-bishop",
    "lessonId": "pin",
    "fen": "3k4/8/5n2/8/7B/8/P7/1K6 w - - 0 1",
    "move": "Bg5",
    "explanation": "Le fou g5 attaque f6 sur la diagonale qui mène au roi d8."
  },
  {
    "id": "transfer-relative-bishop",
    "lessonId": "relative-pin",
    "fen": "1k6/8/3q4/4n3/8/6B1/P7/1K6 w - - 0 1",
    "move": "Bf4",
    "explanation": "Le cavalier reste libre de bouger légalement, mais la dame serait exposée."
  },
  {
    "id": "transfer-royal-c",
    "lessonId": "royal-fork",
    "fen": "6q1/3k4/8/3N4/8/8/P7/1K6 w - - 0 1",
    "move": "Nf6+",
    "explanation": "Nf6+ attaque simultanément le roi d7 et la dame g8."
  },
  {
    "id": "transfer-pawn-e",
    "lessonId": "pawn-fork",
    "fen": "1k6/8/2b1n3/8/3P4/8/P5B1/1K6 w - - 0 1",
    "move": "d5",
    "explanation": "Le pion d5 attaque le cavalier e6 et le fou c6. Le fou g2 soutient d5."
  },
  {
    "id": "transfer-skewer-f",
    "lessonId": "skewer",
    "fen": "2q5/2k5/8/8/8/8/P7/1K1R4 w - - 0 1",
    "move": "Rc1+",
    "explanation": "La tour c1 attaque le roi c7, avec la dame c8 derrière lui."
  },
  {
    "id": "transfer-discovery-e",
    "lessonId": "discovery",
    "fen": "3k4/3q4/8/8/8/3N4/P7/1K1R4 w - - 0 1",
    "move": "Nf4",
    "explanation": "Le cavalier quitte la colonne d et la tour attaque la dame d7."
  },
  {
    "id": "transfer-back-queen",
    "lessonId": "back-rank",
    "fen": "1k6/ppp5/8/8/8/8/P2Q4/1K6 w - - 0 1",
    "move": "Qd8#",
    "explanation": "La dame d8 mate le roi enfermé par ses pions."
  },
  {
    "id": "transfer-knight-d",
    "lessonId": "knight-fork",
    "fen": "1k6/4q3/5b2/8/8/2N5/P7/1K6 w - - 0 1",
    "move": "Nd5",
    "explanation": "Le cavalier d5 attaque e7 et f6."
  },
  {
    "id": "transfer-deflection",
    "lessonId": "deflection",
    "fen": "1kr5/ppp5/8/Q7/8/7B/P7/1K1R4 w - - 0 1",
    "move": "Qxc7+",
    "explanation": "Après Rxc7, Rd8+ exploite le déplacement de la tour. D’autres réponses au premier échec existent."
  },
  {
    "id": "transfer-blockade-e",
    "lessonId": "blockade",
    "fen": "1k6/8/8/8/3p4/8/P7/1KN5 w - - 0 1",
    "move": "Nd3",
    "explanation": "Le cavalier d3 bloque l’avance immédiate du pion d4."
  }
];
  function queue(state, now, limit = 5) {
    const latest = new Map();
    for (const e of state.events || []) {
      if (!["recognition", "recall", "lesson"].includes(e.kind)) continue;
      const lessonId = e.kind === "lesson" ? e.id : e.lessonId;
      if (lessonId) latest.set(lessonId, e);
    }
    const records = state.recognitions || {}, moves = state.recalls || {};
    const time = new Date(now).getTime();
    return cards.filter(c => !records[c.id] || !moves[c.id] ||
      Date.parse(records[c.id].nextReview) <= time || Date.parse(moves[c.id].nextReview) <= time)
      .map((c, i) => {
        const last = latest.get(c.lessonId);
        return { c, i, priority: last && (!last.success || last.assisted) ? 2 : last ? 0 : 1 };
      }).sort((a,b) => b.priority - a.priority || a.i - b.i)
      .slice(0, Math.max(0, Math.min(20, limit))).map(x => x.c);
  }
  return { cards, queue };
});
