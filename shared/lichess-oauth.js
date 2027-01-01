/* Lichess authorization code flow with PKCE. The token is used once and revoked. */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.SupaLichessOAuth = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";
  const KEY = "supachess_lichess_oauth_v1";
  const CLIENT = "supachess-web";
  function base64url(bytes, env) {
    return env.btoa(Array.from(bytes, b => String.fromCharCode(b)).join(""))
      .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function random(env) { return base64url(env.crypto.getRandomValues(new Uint8Array(32)), env); }
  function redirectUri(env) {
    const url = new URL(env.location.href);
    if (url.protocol !== "https:" && !(url.protocol === "http:" && url.hostname === "localhost"))
      throw new Error("La connexion Lichess nécessite HTTPS ou localhost.");
    return url.origin + url.pathname;
  }
  async function begin(env) {
    const redirect = redirectUri(env);
    if (!env.crypto || !env.crypto.subtle) throw new Error("Connexion sécurisée indisponible.");
    const verifier = random(env), state = random(env);
    const digest = await env.crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
    const challenge = base64url(new Uint8Array(digest), env);
    env.sessionStorage.setItem(KEY, JSON.stringify({ verifier, state, redirect, created: Date.now() }));
    const url = new URL("https://lichess.org/oauth");
    url.search = new URLSearchParams({ response_type: "code", client_id: CLIENT, redirect_uri: redirect,
      code_challenge_method: "S256", code_challenge: challenge, state }).toString();
    env.location.assign(url.href);
  }
  async function complete(env) {
    const url = new URL(env.location.href);
    if (!url.searchParams.has("code") && !url.searchParams.has("error")) return null;
    let pending;
    try { pending = JSON.parse(env.sessionStorage.getItem(KEY) || "null"); } catch (_) {}
    if (!pending) return null;
    env.sessionStorage.removeItem(KEY);
    // Remove the authorization code from the address bar before any network request.
    env.history.replaceState(null, "", url.origin + url.pathname);
    if (url.searchParams.get("state") !== pending.state || pending.redirect !== redirectUri(env) ||
        !Number.isFinite(pending.created) || Date.now() - pending.created > 600000 || Date.now() < pending.created)
      throw new Error("La demande de connexion a expiré ou son état est invalide.");
    if (url.searchParams.has("error") || !url.searchParams.get("code")) throw new Error("Connexion Lichess annulée.");
    const body = new URLSearchParams({ grant_type: "authorization_code", client_id: CLIENT,
      redirect_uri: pending.redirect, code_verifier: pending.verifier, code: url.searchParams.get("code") });
    const tokenResponse = await env.fetch("https://lichess.org/api/token", { method: "POST", body });
    if (!tokenResponse.ok) throw new Error("Échange Lichess impossible.");
    const token = (await tokenResponse.json()).access_token;
    if (!token) throw new Error("Jeton Lichess absent.");
    const headers = { Authorization: "Bearer " + token };
    try {
      const response = await env.fetch("https://lichess.org/api/account", { headers });
      if (!response.ok) throw new Error("Vérification du compte Lichess impossible.");
      const profile = await response.json();
      if (!profile.username) throw new Error("Profil Lichess invalide.");
      return profile.username;
    } finally {
      // The public API suffices for later synchronizations.
      try { await env.fetch("https://lichess.org/api/token", { method: "DELETE", headers }); } catch (_) {}
    }
  }
  return { begin, complete, redirectUri };
});
