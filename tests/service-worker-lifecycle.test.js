"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const source = fs.readFileSync(path.join(__dirname, "..", "sw.js"), "utf8");

function harness({ networkFetch = async () => response("network") } = {}) {
  const listeners = new Map();
  const stores = new Map();
  const calls = { skipWaiting: 0, claim: 0, deleted: [], fetch: 0 };
  function response(body, ok = true) {
    return { body, ok, clone() { return response(body, ok); } };
  }
  const caches = {
    async open(name) {
      if (!stores.has(name)) {
        const entries = new Map();
        stores.set(name, {
          entries,
          async addAll(files) { for (const file of files) entries.set(file, response("precache:" + file)); },
          async put(request, value) { entries.set(typeof request === "string" ? request : request.url, value); },
          async match(request) { return entries.get(typeof request === "string" ? request : request.url); }
        });
      }
      return stores.get(name);
    },
    async keys() { return [...stores.keys()]; },
    async delete(name) { calls.deleted.push(name); return stores.delete(name); }
  };
  const self = {
    location: { origin: "https://iceh.example" },
    clients: { async claim() { calls.claim += 1; } },
    async skipWaiting() { calls.skipWaiting += 1; },
    addEventListener(type, handler) { listeners.set(type, handler); }
  };
  const context = {
    self, caches, URL,
    async fetch(request, options) { calls.fetch += 1; return networkFetch(request, options); }
  };
  vm.runInNewContext(source, context, { filename: "sw.js" });
  return { listeners, stores, calls, caches, response, async dispatch(type, event) { listeners.get(type)(event); if (event.promise) await event.promise; } };
}

test("install pré-armazena o shell e só então solicita ativação imediata", async () => {
  const h = harness();
  let promise;
  await h.dispatch("install", { waitUntil(value) { promise = value; } });
  await promise;
  const cache = h.stores.get("genialidade-app-shell-v51");
  assert.ok(cache);
  assert.ok(cache.entries.has("./index.html"));
  assert.ok(cache.entries.has("./APP_ANDROID/import-adapter-v2.js"));
  assert.equal(h.calls.skipWaiting, 1);
});

test("activate remove caches antigos e mantém apenas a versão atual", async () => {
  const h = harness();
  await h.caches.open("cache-antigo");
  await h.caches.open("genialidade-app-shell-v51");
  let promise;
  await h.dispatch("activate", { waitUntil(value) { promise = value; } });
  await promise;
  assert.deepEqual(h.calls.deleted, ["cache-antigo"]);
  assert.equal(h.calls.claim, 1);
});

test("navegação tenta rede primeiro e atualiza o cache quando recebe resposta válida", async () => {
  const h = harness({ networkFetch: async () => hResponse("versão-nova") });
  function hResponse(body) { return { body, ok: true, clone() { return hResponse(body); } }; }
  await h.caches.open("genialidade-app-shell-v51");
  let result;
  h.listeners.get("fetch")({
    request: { method: "GET", mode: "navigate", url: "https://iceh.example/consultar" },
    respondWith(value) { result = value; }
  });
  const actual = await result;
  assert.equal(actual.body, "versão-nova");
  assert.equal(h.calls.fetch, 1);
  assert.equal((await h.stores.get("genialidade-app-shell-v51").match("https://iceh.example/consultar")).body, "versão-nova");
});

test("falha de rede em navegação usa o shell em cache sem apagar os dados locais", async () => {
  const h = harness({ networkFetch: async () => { throw new Error("offline"); } });
  const cache = await h.caches.open("genialidade-app-shell-v51");
  await cache.put("./index.html", h.response("shell-preservado"));
  let result;
  h.listeners.get("fetch")({
    request: { method: "GET", mode: "navigate", url: "https://iceh.example/rota" },
    respondWith(value) { result = value; }
  });
  assert.equal((await result).body, "shell-preservado");
});

test("recursos não navegacionais usam cache primeiro e consultam rede quando ausentes", async () => {
  const h = harness({ networkFetch: async () => h.response("recurso-remoto") });
  const cache = await h.caches.open("genialidade-app-shell-v51");
  await cache.put("https://iceh.example/icon.png", h.response("recurso-em-cache"));
  let cached;
  h.listeners.get("fetch")({ request: { method: "GET", mode: "no-cors", url: "https://iceh.example/icon.png" }, respondWith(value) { cached = value; } });
  assert.equal((await cached).body, "recurso-em-cache");
  assert.equal(h.calls.fetch, 0);
  let remote;
  h.listeners.get("fetch")({ request: { method: "GET", mode: "no-cors", url: "https://iceh.example/new.png" }, respondWith(value) { remote = value; } });
  assert.equal((await remote).body, "recurso-remoto");
  assert.equal(h.calls.fetch, 1);
});

test("ignora métodos diferentes de GET e requisições de outra origem", () => {
  const h = harness();
  let respond = false;
  h.listeners.get("fetch")({ request: { method: "POST", url: "https://iceh.example/api" }, respondWith() { respond = true; } });
  h.listeners.get("fetch")({ request: { method: "GET", url: "https://externo.example/recurso" }, respondWith() { respond = true; } });
  assert.equal(respond, false);
  assert.equal(h.calls.fetch, 0);
});
