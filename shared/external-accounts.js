/* Public chess accounts and completed games. No passwords or persistent tokens. */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.SupaExternalAccounts = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";
  const KEY = "supachess_external_accounts_v1";
  const OAUTH_KEY = "supachess_lichess_oauth_v1";
  const PROVIDERS = ["lichess", "chesscom"];
  const LABELS = { lichess: "Lichess", chesscom: "Chess.com" };
  const MAX_GAMES = 50;

  function read(storage) {
    try {
      const data = JSON.parse(storage.getItem(KEY) || "{}");
      return Object.fromEntries(PROVIDERS.filter(p => data && data[p] &&
        typeof data[p].username === "string").map(p => [p, data[p]]));
    } catch (_) { return {}; }
  }
  function write(storage, accounts) {
    // Let quota and storage errors reach the UI. setItem is atomic.
    storage.setItem(KEY, JSON.stringify(accounts));
  }
  function usernameFor(provider, input) {
    if (!PROVIDERS.includes(provider)) throw new Error("Plateforme inconnue.");
    let name = String(input || "").trim();
    if (/^https?:\/\//i.test(name)) {
      let url;
      try { url = new URL(name); } catch (_) { throw new Error("Adresse de profil invalide."); }
      const host = url.hostname.toLowerCase();
      const parts = url.pathname.split("/").filter(Boolean);
      if (url.protocol !== "https:" || url.port || url.username || url.password)
        throw new Error("Utilise une adresse HTTPS de profil.");
      if (provider === "lichess" && ["lichess.org", "www.lichess.org"].includes(host) &&
          parts.length === 2 && parts[0] === "@") name = parts[1];
      else if (provider === "chesscom" && ["chess.com", "www.chess.com"].includes(host) &&
          parts.length === 2 && parts[0] === "member") name = parts[1];
      else throw new Error("Adresse de profil incorrecte pour cette plateforme.");
    }
    if (!/^[a-zA-Z0-9_-]{2,30}$/.test(name)) throw new Error("Pseudo invalide.");
    return name;
  }
  async function request(url, fetcher, options) {
    const response = await fetcher(url, options);
    if (response.status === 404) throw new Error("Compte ou ressource introuvable.");
    if (response.status === 429) throw new Error("Limite de requêtes atteinte. Réessaie plus tard.");
    if (!response.ok) throw new Error("La plateforme a renvoyé une erreur HTTP " + response.status + ".");
    return response;
  }
  async function getProfile(provider, input, fetcher) {
    const name = usernameFor(provider, input);
    const base = provider === "lichess" ? "https://lichess.org/api/user/" : "https://api.chess.com/pub/player/";
    const profile = await (await request(base + encodeURIComponent(name), fetcher)).json();
    if (!profile || !profile.username || profile.disabled) throw new Error("Profil indisponible.");
    const ratings = {};
    if (provider === "lichess") {
      ["bullet", "blitz", "rapid", "classical", "puzzle"].forEach(k => {
        const n = profile.perfs && profile.perfs[k] && profile.perfs[k].rating;
        if (Number.isFinite(n)) ratings[k] = n;
      });
    } else {
      const stats = await (await request(base + encodeURIComponent(profile.username) + "/stats", fetcher)).json();
      ["bullet", "blitz", "rapid", "daily"].forEach(k => {
        const entry = stats["chess_" + k];
        const n = entry && (entry.last || entry.best) && (entry.last || entry.best).rating;
        if (Number.isFinite(n)) ratings[k] = n;
      });
    }
    return { username: usernameFor(provider, profile.username), ratings };
  }
  function sameName(a, b) { return String(a || "").toLowerCase() === String(b || "").toLowerCase(); }
  function headerValue(s) { return String(s || "?").replace(/[\r\n]/g, " ").replace(/\\/g, "\\\\").replace(/"/g, '\\"'); }
  function lichessGame(g, username) {
    if (!g || g.variant !== "standard" || !["mate","resign","draw","outoftime","timeout","stalemate","cheat","variantEnd","unknownFinish"].includes(g.status) ||
        !g.id || !g.moves || g.initialFen && g.initialFen !== "startpos") return null;
    const players = g.players || {};
    const white = players.white && players.white.user && players.white.user.name;
    const black = players.black && players.black.user && players.black.user.name;
    const w = sameName(white, username), b = sameName(black, username);
    if (w === b) return null;
    const result = g.winner === "white" ? "1-0" : g.winner === "black" ? "0-1" : "1/2-1/2";
    const date = Number.isFinite(g.createdAt) ? new Date(g.createdAt).toISOString().slice(0, 10) : "";
    const moves = String(g.moves).trim().split(/\s+/).map((m, i) => i % 2 === 0 ? (i / 2 + 1) + ". " + m : m).join(" ");
    const pgn = '[Event "Lichess"]\n[White "' + headerValue(white) + '"]\n[Black "' + headerValue(black) +
      '"]\n[Date "' + (date ? date.replace(/-/g, ".") : "????.??.??") + '"]\n[Result "' + result + '"]\n\n' + moves + " " + result;
    return { id: "lichess:" + g.id, externalProvider: "lichess", pgn, userColor: w ? "w" : "b",
      date, trainingAidsUsed: null, externalUrl: "https://lichess.org/" + encodeURIComponent(g.id) };
  }
  function chessGame(g, username) {
    if (!g || g.rules !== "chess" || !g.pgn || !g.url || !g.white || !g.black) return null;
    const finished = ["win","lose","checkmated","resigned","timeout","agreed","stalemate","repetition","insufficient","50move","timevsinsufficient","abandoned"];
    if (!finished.includes(g.white.result) || !finished.includes(g.black.result)) return null;
    const w = sameName(g.white.username, username), b = sameName(g.black.username, username);
    if (w === b) return null;
    let url;
    try { url = new URL(g.url); } catch (_) { return null; }
    if (url.protocol !== "https:" || !["chess.com","www.chess.com"].includes(url.hostname)) return null;
    const date = Number.isFinite(g.end_time) ? new Date(g.end_time * 1000).toISOString().slice(0, 10) : "";
    return { id: "chesscom:" + url.pathname, externalProvider: "chesscom", pgn: String(g.pgn),
      userColor: w ? "w" : "b", date, trainingAidsUsed: null, externalUrl: url.href };
  }
  async function getGames(provider, input, fetcher) {
    const name = usernameFor(provider, input);
    let games = [];
    if (provider === "lichess") {
      const url = "https://lichess.org/api/games/user/" + encodeURIComponent(name) +
        "?max=" + MAX_GAMES + "&finished=true&ongoing=false&moves=true";
      const response = await request(url, fetcher, { headers: { Accept: "application/x-ndjson" } });
      const lines = (await response.text()).split("\n").filter(x => x.trim());
      games = lines.map(x => lichessGame(JSON.parse(x), name)).filter(Boolean);
    } else {
      const base = "https://api.chess.com/pub/player/" + encodeURIComponent(name) + "/games";
      const archives = await (await request(base + "/archives", fetcher)).json();
      if (!Array.isArray(archives.archives)) throw new Error("Archives indisponibles.");
      // Only request URLs constructed from validated year/month values.
      const months = archives.archives.map(u => String(u).match(/\/games\/(\d{4})\/(0[1-9]|1[0-2])$/))
        .filter(Boolean).map(m => m[1] + "/" + m[2]).sort().reverse().slice(0, 12);
      for (const month of months) {
        const data = await (await request(base + "/" + month, fetcher)).json();
        if (!Array.isArray(data.games)) throw new Error("Archive illisible.");
        games.push(...data.games.map(g => chessGame(g, name)).filter(Boolean));
        if (games.length >= MAX_GAMES) break;
      }
    }
    const unique = new Map(games.map(g => [g.id, g]));
    return Array.from(unique.values()).sort((a,b) => b.date.localeCompare(a.date)).slice(0, MAX_GAMES);
  }
  function importedGames(storage) {
    const accounts = read(storage);
    return PROVIDERS.flatMap(p => Array.isArray(accounts[p] && accounts[p].games) ? accounts[p].games : [])
      .filter(g => g && typeof g.pgn === "string" && (g.userColor === "w" || g.userColor === "b"));
  }
  return { KEY, OAUTH_KEY, PROVIDERS, LABELS, MAX_GAMES, read, write, usernameFor, getProfile,
    getGames, importedGames, lichessGame, chessGame, request };
});
