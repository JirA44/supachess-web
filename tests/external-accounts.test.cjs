"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const api = require("../shared/external-accounts.js");
const oauth = require("../shared/lichess-oauth.js");
const { webcrypto, createHash } = require("node:crypto");

function storage() {
  const data = new Map();
  return { getItem: k => data.has(k) ? data.get(k) : null,
    setItem: (k,v) => data.set(k,String(v)), removeItem: k => data.delete(k) };
}
function response(data, status = 200) {
  return { ok: status >= 200 && status < 300, status,
    json: async () => data, text: async () => String(data) };
}
const lichess = { id:"abcd1234", variant:"standard", status:"mate", winner:"white",
  createdAt:1700000000000, moves:"e4 e5 Nf3 Nc6", players:{
    white:{user:{name:"Alice"}}, black:{user:{name:"Bob"}} } };
const chess = { rules:"chess", url:"https://www.chess.com/game/live/123",
  end_time:1700000000, pgn:'[White "Alice"]\n[Black "Bob"]\n\n1. e4 e5 1-0',
  white:{username:"Alice",result:"win"}, black:{username:"Bob",result:"resigned"} };

test("pseudos et liens sont validés par plateforme", () => {
  assert.equal(api.usernameFor("lichess","https://lichess.org/@/Alice"), "Alice");
  assert.equal(api.usernameFor("chesscom","https://www.chess.com/member/Alice"), "Alice");
  for (const name of ["https://evil.example/@/Alice", "a<script>", "https://chess.com/member/Alice", "../Alice"])
    assert.throws(() => api.usernameFor("lichess",name));
});
test("seules les parties terminées standard du joueur sont importées", () => {
  const l = api.lichessGame(lichess,"bob");
  assert.equal(l.userColor,"b");
  assert.match(l.pgn,/1\. e4 e5 2\. Nf3 Nc6 1-0/);
  assert.equal(api.lichessGame({...lichess,status:"started"},"Alice"),null);
  assert.equal(api.lichessGame({...lichess,variant:"chess960"},"Alice"),null);
  assert.equal(api.lichessGame(lichess,"Other"),null);
  assert.equal(api.chessGame(chess,"alice").userColor,"w");
  assert.equal(api.chessGame({...chess,black:{username:"Bob",result:"inprogress"}},"Alice"),null);
  assert.equal(api.chessGame({...chess,url:"https://evil.example/game/123"},"Alice"),null);
});
test("synchronisation Chess.com utilise les archives et élimine les doublons", async () => {
  const calls = [];
  const games = await api.getGames("chesscom","Alice",async url => {
    calls.push(url);
    if (url.endsWith("/archives")) return response({archives:[
      "https://api.chess.com/pub/player/alice/games/2026/12",
      "https://api.chess.com/pub/player/alice/games/2026/11"]});
    return response({games:[chess,chess]});
  });
  assert.equal(games.length,1);
  assert.equal(calls.length,3);
  assert.match(calls[1],/2026\/12$/);
});
test("Lichess récupère le profil et les parties sans jeton", async () => {
  const calls = [];
  const fetcher = async (url,options) => {
    calls.push([url,options]);
    return url.includes("/api/user/") ? response({username:"Alice",perfs:{rapid:{rating:1500}}})
      : response(JSON.stringify(lichess) + "\n");
  };
  assert.deepEqual((await api.getProfile("lichess","Alice",fetcher)).ratings,{rapid:1500});
  assert.equal((await api.getGames("lichess","Alice",fetcher)).length,1);
  assert.match(calls[1][0],/ongoing=false/);
  assert.equal(calls[1][1].headers.Accept,"application/x-ndjson");
  await assert.rejects(api.getProfile("lichess","Alice",async () => response({},429)),/Limite/);
});
test("les imports alimentent l’analyse locale et ne doublent pas une partie locale", () => {
  const store = storage();
  const game = api.lichessGame(lichess,"Alice");
  api.write(store,{lichess:{username:"Alice",games:[game]}});
  const analysis = require("../shared/player-analysis-data.js");
  const { Chess } = require("../shared/vendor/chess-0.10.3.js");
  let data = analysis.loadLocalAnalysis(store,Chess);
  assert.equal(data.allGames.length,1);
  assert.equal(data.allGames[0].userColor,"w");
  assert.equal(data.allGames[0].sourceLabel,"Lichess");
  assert.equal(data.allGames[0].history.length,4);
  store.setItem("supachess_games",JSON.stringify([{id:"local",pgn:game.pgn,userColor:"w"}]));
  data = analysis.loadLocalAnalysis(store,Chess);
  assert.equal(data.allGames.length,1);
  assert.equal(data.allGames[0].id,"local");
  store.setItem("supachess_games","[]");
  api.write(store,{lichess:{username:"Alice",games:[game,{...game,id:"lichess:other"}]}});
  assert.equal(analysis.loadLocalAnalysis(store,Chess).allGames.length,2);
});
function environment(href) {
  const env = { crypto:webcrypto, sessionStorage:storage(), btoa: s => Buffer.from(s,"binary").toString("base64"),
    location:{href, assign(url){ this.assigned = url; }},
    history:{replaceState(_a,_b,url){ env.location.href = url; }} };
  return env;
}
test("OAuth utilise PKCE S256, vérifie state et révoque le jeton", async () => {
  const env = environment("https://example.org/supachess/PROFIL_JOUEUR.html");
  await oauth.begin(env);
  const auth = new URL(env.location.assigned);
  const pending = JSON.parse(env.sessionStorage.getItem("supachess_lichess_oauth_v1"));
  assert.equal(auth.searchParams.get("code_challenge"),createHash("sha256").update(pending.verifier).digest("base64url"));
  env.location.href += "?code=abc&state=" + pending.state;
  const calls = [];
  env.fetch = async (url,opts) => {
    calls.push([url,opts]);
    if (opts.method === "POST") {
      assert.equal(opts.body.get("code_verifier"),pending.verifier);
      return response({access_token:"secret"});
    }
    return response(url.endsWith("/account") ? {username:"Alice"} : {});
  };
  assert.equal(await oauth.complete(env),"Alice");
  assert.equal(calls[2][1].method,"DELETE");
  assert.equal(env.sessionStorage.getItem("supachess_lichess_oauth_v1"),null);
  assert.doesNotMatch(env.location.href,/code=/);
});
test("OAuth refuse un state invalide avant toute requête", async () => {
  const env = environment("https://example.org/profile.html");
  await oauth.begin(env);
  env.location.href += "?code=abc&state=wrong";
  env.fetch = async () => { throw new Error("network must not be called"); };
  await assert.rejects(oauth.complete(env),/invalide/);
  assert.throws(() => oauth.redirectUri(environment("file:///profile.html")),/HTTPS/);
});
