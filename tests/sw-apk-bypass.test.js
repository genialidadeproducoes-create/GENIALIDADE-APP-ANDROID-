const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function loadFetchHandler() {
  const source = fs.readFileSync(path.join(__dirname, "../sw.js"), "utf8");
  let fetchHandler;
  const cache = {
    async match() { return undefined; },
    async put() {},
    async addAll() {}
  };
  const self = {
    location: { origin: "https://example.test" },
    addEventListener(type, handler) {
      if (type === "fetch") fetchHandler = handler;
    }
  };
  const caches = {
    async open() { return cache; }
  };
  vm.runInNewContext(source, {
    self, URL, caches, Promise,
    fetch: async () => ({ ok: true, clone() { return this; } })
  });
  assert.equal(typeof fetchHandler, "function");
  return fetchHandler;
}

test("Service Worker deixa downloads APK seguirem pelo navegador", async () => {
  const fetchHandler = loadFetchHandler();
  let intercepted = false;
  fetchHandler({
    request: {
      method: "GET",
      url: "https://example.test/downloads/app.apk?source=beta",
      mode: "no-cors"
    },
    respondWith() { intercepted = true; }
  });
  assert.equal(intercepted, false);
});

test("Service Worker continua tratando assets estáticos", async () => {
  const fetchHandler = loadFetchHandler();
  let intercepted = false;
  let responsePromise;
  fetchHandler({
    request: {
      method: "GET",
      url: "https://example.test/app.js",
      mode: "no-cors"
    },
    respondWith(promise) {
      intercepted = true;
      responsePromise = promise;
    }
  });
  assert.equal(intercepted, true);
  await responsePromise;
});
