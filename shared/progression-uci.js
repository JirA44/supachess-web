/* Analyse MultiPV locale avec le moteur UCI déjà fourni par SupaChess. */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.SupaProgressionUci = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";
  const UCI = /^[a-h][1-8][a-h][1-8][qrbn]?$/;
  function parseInfo(line) {
    if (!/^info\s/.test(line) || /\b(lowerbound|upperbound)\b/.test(line)) return null;
    const depth = /\bdepth (\d+)/.exec(line);
    const pv = /\bpv ((?:[a-h][1-8][a-h][1-8][qrbn]?)(?:\s.*)?)/.exec(line);
    const score = /\bscore (cp|mate) (-?\d+)/.exec(line);
    const multi = /\bmultipv (\d+)/.exec(line);
    if (!depth || !pv || !score) return null;
    return { depth: +depth[1], index: multi ? +multi[1] : 1, type: score[1],
      value: +score[2], moves: pv[1].trim().split(/\s+/).filter(x => UCI.test(x)) };
  }
  function compareScore(a, b) {
    if (!a || !b) return null;
    function order(s) {
      if (s.type === "cp") return s.value;
      return s.value > 0 ? 100000 - s.value : -100000 - s.value;
    }
    return order(a) - order(b);
  }
  function withinTolerance(best, candidate, tolerance = 25) {
    if (!best || !candidate) return null;
    if (best.type === "mate" || candidate.type === "mate") return compareScore(candidate, best) >= 0;
    return best.value - candidate.value <= tolerance;
  }
  function analyze({ fen, selected = [], engineUrl = "stockfish.js", depth = 10, timeout = 90000,
    workerFactory = url => new Worker(url) }) {
    if (!fen || /[\r\n]/.test(fen) || selected.some(m => !UCI.test(m))) return Promise.reject(new Error("Position ou coups invalides"));
    return new Promise((resolve, reject) => {
      let worker, timer, phase = "uci", lines = new Map(), baseline = [];
      function finish(error, result) {
        clearTimeout(timer);
        if (worker) worker.terminate();
        if (error) reject(error); else resolve(result);
      }
      function send(command) { worker.postMessage(command); }
      function start(moves) {
        lines = new Map();
        const n = moves ? moves.length : 3;
        send("setoption name MultiPV value " + n);
        send("position fen " + fen);
        send("go depth " + depth + (moves ? " searchmoves " + moves.join(" ") : ""));
      }
      function ordered() {
        return [...lines.values()].sort((a, b) => a.index - b.index);
      }
      try { worker = workerFactory(engineUrl); } catch (e) { finish(e); return; }
      timer = setTimeout(() => finish(new Error("Analyse interrompue après le délai prévu.")), timeout);
      worker.onerror = () => finish(new Error("Le moteur local n’a pas pu démarrer."));
      worker.onmessage = event => {
        for (const raw of String(event.data).split(/\r?\n/)) {
          const line = raw.trim();
          if (line === "uciok" && phase === "uci") { phase = "ready"; send("isready"); continue; }
          if (line === "readyok" && phase === "ready") { phase = "baseline"; start(null); continue; }
          const info = parseInfo(line);
          if (info && (phase === "baseline" || phase === "compare")) {
            const old = lines.get(info.index);
            if (!old || info.depth >= old.depth) lines.set(info.index, info);
          }
          if (line.startsWith("bestmove ") && phase === "baseline") {
            baseline = ordered();
            if (!baseline.length) { finish(new Error("Aucune variante disponible.")); return; }
            const moves = [...new Set([...baseline.map(x => x.moves[0]), ...selected])];
            if (selected.some(m => !baseline.some(x => x.moves[0] === m))) {
              phase = "compare"; start(moves);
            } else { finish(null, { baseline, lines: baseline }); return; }
          } else if (line.startsWith("bestmove ") && phase === "compare") {
            const result = ordered();
            if (!result.length) finish(new Error("Aucune variante comparable."));
            else finish(null, { baseline, lines: result });
            return;
          }
        }
      };
      send("uci");
    });
  }
  return { parseInfo, compareScore, withinTolerance, analyze };
});
