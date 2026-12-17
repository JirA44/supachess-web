(function (root) {
  "use strict";

  const section = () => document.getElementById("puzzle-elo-ranking");
  const escapeHtml = (value) => String(value == null ? "" : value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);

  function getLocalStats() {
    try {
      const value = typeof root.getSupaPuzzleRankStats === "function"
        ? root.getSupaPuzzleRankStats() : null;
      return value && typeof value === "object"
        ? value : { puzzlesSolved: 0, puzzleElo: 0, topPuzzles: [] };
    } catch (_) {
      return { puzzlesSolved: 0, puzzleElo: 0, topPuzzles: [] };
    }
  }

  const ACCOUNT_STATS_PREFIX = "supachess_puzzle_elo_account_v1:";

  function getAccountStats(uid) {
    if (!uid) return { puzzlesSolved: 0, puzzleElo: 0, puzzleIds: [] };
    try {
      const stored = JSON.parse(root.localStorage.getItem(ACCOUNT_STATS_PREFIX + encodeURIComponent(uid)) || "{}");
      const puzzleIds = Array.isArray(stored.puzzleIds)
        ? [...new Set(stored.puzzleIds.filter((id) => typeof id === "string" && id.length > 0 && id.length <= 120))].slice(-5000)
        : [];
      const puzzleElo = Number.isSafeInteger(Number(stored.puzzleElo)) ? Number(stored.puzzleElo) : 0;
      return { puzzlesSolved: puzzleIds.length, puzzleElo, puzzleIds };
    } catch (_) {
      return { puzzlesSolved: 0, puzzleElo: 0, puzzleIds: [] };
    }
  }

  function recordAccountPuzzle(uid, puzzle) {
    if (!uid || !puzzle || !puzzle.id) return getAccountStats(uid);
    const current = getAccountStats(uid);
    const puzzleIds = new Set(current.puzzleIds);
    puzzleIds.add(String(puzzle.id).slice(0, 120));
    const rating = Number(puzzle.rating);
    const validRating = !puzzle.estimated && Number.isSafeInteger(rating) && rating >= 400 && rating <= 4000;
    const puzzleElo = validRating ? Math.max(current.puzzleElo, rating) : current.puzzleElo;
    const next = { puzzleIds: [...puzzleIds].slice(-5000), puzzleElo };
    try { root.localStorage.setItem(ACCOUNT_STATS_PREFIX + encodeURIComponent(uid), JSON.stringify(next)); } catch (_) {}
    return { puzzlesSolved: next.puzzleIds.length, puzzleElo: next.puzzleElo, puzzleIds: next.puzzleIds };
  }

  function renderDiscoveredPuzzles() {
    const target = document.getElementById("puzzle-discovered-ranking");
    if (!target) return;
    const data = getLocalStats();
    const puzzles = (Array.isArray(data.topPuzzles) ? data.topPuzzles.slice() : [])
      .sort((a, b) => (Number(b.rating) || 0) - (Number(a.rating) || 0)
        || String(a.title || "").localeCompare(String(b.title || ""), "fr"))
      .slice(0, 10);
    if (!puzzles.length) {
      target.innerHTML = '<p class="empty">Résous un puzzle pour commencer ton classement personnel.</p>';
      return;
    }
    target.innerHTML = '<ol class="puzzle-elo-list">' + puzzles.map((puzzle) => {
      const rating = Number.isSafeInteger(Number(puzzle.rating)) ? Number(puzzle.rating) : null;
      const title = escapeHtml(puzzle.title || ("Puzzle " + puzzle.id));
      const difficulty = rating === null ? "Cote indisponible"
        : (puzzle.estimated ? "Estimation " : "Cote puzzle ") + rating;
      const phase = escapeHtml(puzzle.phase || puzzle.theme || "");
      const url = "TRAINING_TACTICS.html?puzzle=" + encodeURIComponent(String(puzzle.id || ""));
      return '<li><a href="' + url + '">' + title + '</a><span class="puzzle-elo-meta"><strong>' +
        escapeHtml(difficulty) + '</strong>' + (phase ? " · " + phase : "") + '</span></li>';
    }).join("") + "</ol>";
  }

  function cleanName(value) {
    const name = String(value || "").replace(/[@<>]/g, "").replace(/[\r\n\t]/g, " ").trim().slice(0, 40);
    return name || "Joueur";
  }

  async function getAccountDisplayName(db, user) {
    let profileName = "";
    try {
      const profile = await db.collection("users").doc(user.uid).get();
      profileName = profile.exists ? (profile.data() || {}).displayName || "" : "";
    } catch (_) {}
    const emailName = user.email ? String(user.email).split("@")[0] : "";
    if (profileName.trim().toLocaleLowerCase() === "joueur") profileName = "";
    return cleanName(profileName || user.displayName || emailName);
  }

  function renderPlayers(records) {
    const target = document.getElementById("puzzle-player-ranking");
    if (!target) return;
    const rows = (Array.isArray(records) ? records : [])
      .filter((row) => row && Number.isSafeInteger(Number(row.puzzleElo)) && Number(row.puzzleElo) >= 400)
      .sort((a, b) => Number(b.puzzleElo) - Number(a.puzzleElo)
        || Number(b.puzzlesSolved || 0) - Number(a.puzzlesSolved || 0)
        || String(a.displayName || "").localeCompare(String(b.displayName || ""), "fr"));
    if (!rows.length) {
      target.innerHTML = '<p class="empty">Aucun compte n’a encore enregistré de puzzle résolu avec une cote.</p>';
      return;
    }
    target.innerHTML = '<ol class="puzzle-player-list">' + rows.slice(0, 10).map((row) =>
      '<li><strong>' + escapeHtml(cleanName(row.displayName)) + '</strong>' +
      '<span><b>' + Number(row.puzzleElo) + '</b> cote maximale résolue · ' +
      Number(row.puzzlesSolved || 0) + ' puzzle(s)</span></li>'
    ).join("") + "</ol>";
  }

  async function syncCurrentPlayer(db, user) {
    if (!user || !db || !user.uid) return;
    const local = getAccountStats(user.uid);
    const playerRef = db.collection("puzzle_leaderboard").doc(user.uid);
    const displayName = await getAccountDisplayName(db, user);
    await db.runTransaction(async (transaction) => {
      const snapshot = await transaction.get(playerRef);
      const previous = snapshot.exists ? (snapshot.data() || {}) : {};
      const bestRating = Math.max(Number(previous.puzzleElo) || 0, local.puzzleElo);
      const puzzlesSolved = Math.max(Number(previous.puzzlesSolved) || 0, local.puzzlesSolved);
      if (!bestRating || !puzzlesSolved) return;
      const changed = !snapshot.exists
        || Number(previous.puzzleElo) !== Math.round(bestRating)
        || Number(previous.puzzlesSolved) !== Math.floor(puzzlesSolved)
        || cleanName(previous.displayName) !== displayName;
      if (!changed) return;
      transaction.set(playerRef, {
        displayName,
        puzzleElo: Math.round(bestRating),
        puzzlesSolved: Math.floor(puzzlesSolved),
        updatedAt: root.firebase.firestore.FieldValue.serverTimestamp()
      }, { merge: true });
    });
  }

  function sanitizeChallengeModeStats(raw) {
    const played = Math.min(10000000, Math.max(0, Math.floor(Number(raw && raw.played) || 0)));
    const bestScore = Math.min(10000, Math.max(0, Math.floor(Number(raw && raw.bestScore) || 0)));
    const lastScore = Math.min(bestScore, Math.max(0, Math.floor(Number(raw && raw.lastScore) || 0)));
    const totalScore = Math.min(1000000000, Math.max(lastScore, Math.floor(Number(raw && raw.totalScore) || 0)));
    if (played < 1) return null;
    return {
      played,
      bestScore,
      totalScore,
      lastScore,
      updatedAt: (raw && raw.updatedAt) || root.firebase.firestore.FieldValue.serverTimestamp()
    };
  }

  function isRetriableFirestoreError(error) {
    const code = String(error && (error.code || error.name) || "");
    const message = String(error && error.message || error || "").toLowerCase();
    return code === "resource-exhausted"
      || code === "unavailable"
      || code === "deadline-exceeded"
      || /quota exceeded|resource.exhausted|unavailable|deadline/.test(message);
  }

  async function recordChallengeResult(challenge) {
    const mode = challenge && challenge.mode;
    const allowedModes = ["sprint3", "sprint5", "survival", "battle"];
    const score = Math.floor(Number(challenge && challenge.score));
    const runId = String(challenge && challenge.runId || "").replace(/[^A-Za-z0-9_-]/g, "").slice(0, 100);
    // Refuse 0-pt / abandoned runs so leaderboards stay free of misclick noise.
    if (!allowedModes.includes(mode) || !runId || !Number.isSafeInteger(score) || score < 1 || score > 10000) return false;
    const firebase = root.firebase;
    const user = firebase && firebase.auth && firebase.auth().currentUser;
    if (!user || !firebase.firestore) return false;
    const db = firebase.firestore();
    const displayName = await getAccountDisplayName(db, user);
    const playerRef = db.collection("puzzle_leaderboard").doc(user.uid);
    const runRef = playerRef.collection("challenge_runs").doc(runId);
    const maxAttempts = 3;
    let lastError = null;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        await db.runTransaction(async (transaction) => {
          const runSnapshot = await transaction.get(runRef);
          if (runSnapshot.exists) return;
          const snapshot = await transaction.get(playerRef);
          const previous = snapshot.exists ? snapshot.data() || {} : {};
          const previousModes = previous.challengeStats && typeof previous.challengeStats === "object" ? previous.challengeStats : {};
          const current = previousModes[mode] || {};
          // Floor every counter: Firestore rules require ints; float leftovers would reject the write.
          const next = {
            played: Math.min(10000000, Math.max(0, Math.floor(Number(current.played) || 0) + 1)),
            bestScore: Math.max(score, Math.floor(Number(current.bestScore) || 0)),
            totalScore: Math.min(1000000000, Math.max(0, Math.floor(Number(current.totalScore) || 0) + score)),
            lastScore: score,
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
          };
          // Fusion profonde : un set({merge}) remplace tout le map challengeStats.
          const mergedModes = {};
          allowedModes.forEach((key) => {
            if (key === mode) {
              mergedModes[key] = next;
              return;
            }
            const kept = sanitizeChallengeModeStats(previousModes[key]);
            if (kept) mergedModes[key] = kept;
          });
          transaction.set(playerRef, {
            displayName,
            challengeStats: mergedModes,
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
          }, { merge: true });
          transaction.set(runRef, {
            mode,
            score,
            createdAt: firebase.firestore.FieldValue.serverTimestamp()
          });
        });
        return true;
      } catch (error) {
        lastError = error;
        if (attempt >= maxAttempts || !isRetriableFirestoreError(error)) throw error;
        await new Promise((resolve) => setTimeout(resolve, 400 * attempt));
      }
    }
    if (lastError) throw lastError;
    return false;
  }

  async function loadPlayers(db) {
    const target = document.getElementById("puzzle-player-ranking");
    if (!target) return;
    target.setAttribute("aria-busy", "true");
    target.innerHTML = '<p class="empty">Chargement du classement communautaire…</p>';
    try {
      const snapshot = await db.collection("puzzle_leaderboard")
        .orderBy("puzzleElo", "desc").limit(100).get();
      renderPlayers(snapshot.docs.map((doc) => doc.data()));
    } catch (_) {
      renderLocalPlayerFallback("Classement cloud indisponible. Affichage local (sur cet appareil).");
    } finally {
      target.removeAttribute("aria-busy");
    }
  }

  function renderLocalPlayerFallback(message) {
    const target = document.getElementById("puzzle-player-ranking");
    if (!target) return;
    const local = getLocalStats();
    const elo = Number(local.puzzleElo) || 0;
    const solved = Number(local.puzzlesSolved) || 0;
    let name = "Joueur";
    try {
      name = cleanName(root.localStorage.getItem("supachess_puzzle_challenge_name_v1") || "Joueur");
    } catch (_) {}
    if (elo < 400 && !solved) {
      target.innerHTML = '<p class="empty">' + escapeHtml(message || "Aucun puzzle classé sur cet appareil pour le moment. Le cloud Firebase est optionnel.") + "</p>";
      return;
    }
    renderPlayers([{
      displayName: name + " (sur cet appareil)",
      puzzleElo: elo >= 400 ? elo : 400,
      puzzlesSolved: solved
    }]);
  }

  function init() {
    if (!section()) return;
    renderDiscoveredPuzzles();
    // Single honest first paint (avoid empty → local flicker).
    renderLocalPlayerFallback("Classement local d’abord · cloud Firebase optionnel.");
    const firebase = root.firebase;
    const refreshLocal = () => {
      renderDiscoveredPuzzles();
      renderLocalPlayerFallback("Classement local (sur cet appareil). Cloud optionnel.");
    };
    root.addEventListener("supa:puzzle-solved", async (event) => {
      renderDiscoveredPuzzles();
      const user = firebase && firebase.auth ? firebase.auth().currentUser : null;
      if (!user || !firebase || !firebase.firestore) {
        refreshLocal();
        return;
      }
      const puzzle = event && event.detail ? event.detail : {};
      recordAccountPuzzle(user.uid, puzzle);
      try {
        const db = firebase.firestore();
        try { await syncCurrentPlayer(db, user); } catch (_) {}
        try { await loadPlayers(db); } catch (_) { refreshLocal(); }
      } catch (_) {
        refreshLocal();
      }
    });
    const nameInput = document.getElementById("challenge-player-name");
    if (nameInput) nameInput.addEventListener("change", async () => {
      const user = firebase && firebase.auth ? firebase.auth().currentUser : null;
      if (!user || !firebase || !firebase.firestore) {
        refreshLocal();
        return;
      }
      try {
        const db = firebase.firestore();
        try { await syncCurrentPlayer(db, user); } catch (_) {}
        try { await loadPlayers(db); } catch (_) { refreshLocal(); }
      } catch (_) {
        refreshLocal();
      }
    });
    if (!firebase || !firebase.auth || !firebase.firestore) {
      return;
    }
    try {
      const db = firebase.firestore();
      firebase.auth().onAuthStateChanged(async (user) => {
        if (!user) {
          refreshLocal();
          return;
        }
        try { await syncCurrentPlayer(db, user); } catch (_) {}
        try {
          await loadPlayers(db);
        } catch (_) {
          renderLocalPlayerFallback("Cloud indisponible — classement local affiché.");
        }
      });
    } catch (_) {
      renderLocalPlayerFallback("Classement local affiché. Cloud Firebase indisponible.");
    }
  }

  root.SupaChessPuzzleEloRanking = { renderDiscoveredPuzzles, renderPlayers, getAccountStats, recordAccountPuzzle, recordChallengeResult, getAccountDisplayName };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})(window);
