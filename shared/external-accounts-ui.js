(function () {
  "use strict";
  const api = window.SupaExternalAccounts;
  const oauth = window.SupaLichessOAuth;
  const host = document.getElementById("external-accounts");
  if (!api || !oauth || !host) return;
  let busy = false;
  const status = document.getElementById("external-accounts-status");
  function message(text, error) {
    status.textContent = text;
    status.classList.toggle("account-error", !!error);
  }
  function setBusy(value) {
    busy = value;
    host.querySelectorAll("button,input").forEach(el => { el.disabled = value; });
  }
  function button(label, action) {
    const el = document.createElement("button");
    el.type = "button";
    el.textContent = label;
    el.addEventListener("click", () => run(action));
    return el;
  }
  async function run(action) {
    if (busy) return;
    setBusy(true);
    try { await action(); }
    catch (error) { message(error.message || "Opération impossible.", true); }
    finally { render(); setBusy(false); }
  }
  async function link(provider, name, verified) {
    const profile = await api.getProfile(provider, name, window.fetch.bind(window));
    const accounts = api.read(localStorage);
    const previous = accounts[provider];
    const same = previous && previous.username.toLowerCase() === profile.username.toLowerCase();
    if (previous && !same) throw new Error("Un autre compte est déjà lié. Délie-le avant de le remplacer.");
    accounts[provider] = { ...profile, verifiedAt: verified ? new Date().toISOString() : same ? previous.verifiedAt || null : null,
      games: same && Array.isArray(previous.games) ? previous.games : [],
      syncedAt: same ? previous.syncedAt || null : null };
    api.write(localStorage, accounts);
    message(api.LABELS[provider] + " lié. Utilise « Synchroniser » pour importer les parties.");
  }
  async function sync(provider) {
    const account = api.read(localStorage)[provider];
    if (!account) throw new Error("Compte absent.");
    const fetcher = window.fetch.bind(window);
    const profile = await api.getProfile(provider, account.username, fetcher);
    const games = await api.getGames(provider, account.username, fetcher);
    const accounts = api.read(localStorage);
    if (!accounts[provider] || accounts[provider].username !== account.username)
      throw new Error("Le compte a changé pendant la synchronisation.");
    // Keep previously imported games when they leave the recent-games window.
    const byId = new Map((accounts[provider].games || []).map(g => [g.id, g]));
    games.forEach(g => byId.set(g.id, g));
    accounts[provider] = { ...accounts[provider], ...profile, games: Array.from(byId.values()),
      syncedAt: new Date().toISOString() };
    api.write(localStorage, accounts);
    message(api.LABELS[provider] + " synchronisé · " + games.length + " partie(s) récente(s) récupérée(s).");
  }
  function render() {
    const accounts = api.read(localStorage);
    api.PROVIDERS.forEach(provider => {
      const card = document.getElementById("external-" + provider);
      const info = card.querySelector(".external-info");
      const actions = card.querySelector(".external-actions");
      const form = card.querySelector("form");
      info.replaceChildren();
      actions.replaceChildren();
      const account = accounts[provider];
      form.hidden = !!account;
      if (account) {
        const link = document.createElement("a");
        link.href = (provider === "lichess" ? "https://lichess.org/@" : "https://www.chess.com/member/") +
          encodeURIComponent(account.username);
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = account.username;
        info.append(link, account.verifiedAt ? " · identité vérifiée par Lichess" : " · pseudo public associé");
        const ratings = Object.entries(account.ratings || {}).map(([key, value]) => key + " " + value);
        const summary = document.createElement("p");
        summary.textContent = (ratings.length ? ratings.join(" · ") : "Classements indisponibles") +
          " · " + (Array.isArray(account.games) ? account.games.length : 0) + " partie(s) importée(s)" +
          (account.syncedAt ? " · synchronisé le " + new Date(account.syncedAt).toLocaleString("fr-FR") : "");
        info.append(summary);
        actions.append(button("Synchroniser", () => sync(provider)), button("Délier", async () => {
          if (!window.confirm("Délier ce compte et supprimer ses imports locaux ? Les analyses déjà enregistrées seront conservées.")) return;
          const current = api.read(localStorage);
          delete current[provider];
          api.write(localStorage, current);
          message(api.LABELS[provider] + " délié.");
        }));
        if (provider === "lichess" && !account.verifiedAt)
          actions.append(button("Vérifier avec Lichess", () => oauth.begin(window)));
      } else {
        info.textContent = "Aucun compte lié.";
        if (provider === "lichess") actions.append(button("Se connecter avec Lichess", () => oauth.begin(window)));
      }
    });
  }
  api.PROVIDERS.forEach(provider => {
    const form = document.querySelector("#external-" + provider + " form");
    form.addEventListener("submit", event => {
      event.preventDefault();
      const name = form.querySelector("input").value;
      run(async () => { await link(provider, name, false); form.reset(); });
    });
  });
  window.addEventListener("storage", event => { if (event.key === api.KEY && !busy) render(); });
  render();
  run(async () => {
    const name = await oauth.complete(window);
    if (name) await link("lichess", name, true);
  });
})();
