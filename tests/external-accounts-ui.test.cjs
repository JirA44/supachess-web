"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const api = require("../shared/external-accounts.js");

class Element {
  constructor() {
    this.children = [];
    this.handlers = {};
    this.classList = { toggle() {} };
    this.value = "";
    this.textContent = "";
  }
  append(...items) { this.children.push(...items); }
  replaceChildren(...items) { this.children = items; }
  addEventListener(name, fn) { this.handlers[name] = fn; }
  querySelector(name) { return this.parts[name]; }
  querySelectorAll() { return []; }
  reset() { this.parts.input.value = ""; }
}
const settle = () => new Promise(resolve => setImmediate(resolve));
test("interface : associer, synchroniser puis délier un compte", async () => {
  const cards = {}, data = new Map(), host = new Element(), status = new Element();
  for (const p of api.PROVIDERS) {
    const card = cards[p] = new Element(), form = new Element();
    form.parts = { input: new Element() };
    card.parts = { ".external-info": new Element(), ".external-actions": new Element(), form };
  }
  const document = {
    getElementById(id) {
      if (id === "external-accounts") return host;
      if (id === "external-accounts-status") return status;
      return cards[id.replace("external-", "")];
    },
    querySelector(selector) { return cards[selector.split(/[ -]/)[1]].parts.form; },
    createElement() { return new Element(); }
  };
  const storage = { getItem: k => data.get(k) || null, setItem: (k,v) => data.set(k,v) };
  const fetch = async url => {
    const body = url.includes("/api/user/") ? { username:"Alice", perfs:{rapid:{rating:1500}} } : "";
    return { ok:true, status:200, json:async()=>body, text:async()=>"" };
  };
  const window = { SupaExternalAccounts:api, SupaLichessOAuth:{complete:async()=>null},
    fetch, confirm:()=>true, addEventListener() {} };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,"../shared/external-accounts-ui.js"),"utf8"),
    { window, document, localStorage:storage, Date, Map });
  await settle();
  const form = cards.lichess.parts.form;
  form.parts.input.value = "Alice";
  form.handlers.submit({ preventDefault() {} });
  await settle();
  assert.equal(api.read(storage).lichess.username,"Alice");
  assert.equal(form.hidden,true);
  const actions = cards.lichess.parts[".external-actions"];
  await actions.children[0].handlers.click();
  assert.ok(api.read(storage).lichess.syncedAt);
  await actions.children[1].handlers.click();
  assert.equal(api.read(storage).lichess,undefined);
  assert.equal(form.hidden,false);
});
