/* Statistiques des coups du joueur, à partir de l’historique normalisé. */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.SupaProgressionPeriods = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";
  const QUALITY = [
    ["brilliant", "Brillant"], ["best", "Meilleur"], ["very-good", "Très bon"],
    ["good", "Bon"], ["ok", "OK"], ["inaccuracy", "Imprécision"],
    ["mistake", "Erreur"], ["blunder", "Gaffe"]
  ];
  const DAYS = { week: 7, month: 30, year: 365, all: null };
  function counts() { return Object.fromEntries(QUALITY.map(([key]) => [key, 0])); }
  function report(data, period = "month", now = new Date()) {
    if (!Object.hasOwn(DAYS, period)) throw new RangeError("Période inconnue");
    const end = new Date(now).getTime();
    if (!Number.isFinite(end)) throw new RangeError("Date invalide");
    const midnight = new Date(end);
    midnight.setUTCHours(0, 0, 0, 0);
    const start = DAYS[period] === null ? -Infinity : midnight.getTime() - (DAYS[period] - 1) * 86400000;
    const total = { games: 0, moves: 0, counts: counts() }, buckets = new Map();
    for (const game of Array.isArray(data?.allGames) ? data.allGames : []) {
      if (!game || !["w", "b"].includes(game.userColor) || !Array.isArray(game.history)) continue;
      const time = Date.parse(game.date || "");
      if (!Number.isFinite(time) || time < start || time > end) continue;
      const moves = game.history.filter(m => m.color === game.userColor && m.rated &&
        QUALITY.some(([key]) => key === (m.category === "error" ? "mistake" : m.category)));
      if (!moves.length) continue;
      const iso = new Date(time).toISOString();
      const key = period === "year" ? iso.slice(0, 7) : period === "all" ? iso.slice(0, 4) : iso.slice(0, 10);
      if (!buckets.has(key)) buckets.set(key, { key, games: 0, moves: 0, counts: counts() });
      const bucket = buckets.get(key);
      total.games++; bucket.games++;
      for (const move of moves) {
        const category = move.category === "error" ? "mistake" : move.category;
        total.moves++; bucket.moves++;
        total.counts[category]++; bucket.counts[category]++;
      }
    }
    return { period, total, buckets: [...buckets.values()].sort((a, b) => a.key.localeCompare(b.key)) };
  }
  return { QUALITY, report };
});
