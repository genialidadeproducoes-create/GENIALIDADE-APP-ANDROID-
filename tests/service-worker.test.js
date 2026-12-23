"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

function loadWorker() {
  const listeners = {};
  const calls = [];
  const self = {
    location: { origin: "https://app.test" },
    addEventListener(name, handler) {
      listeners[name] = handler;
    },
    skipWaiting: async () => {},
    clients: { claim: async () => {} }
  };
  const cache = {
    addAll: async () => {},
    match: async () => null,
    put: async () => {}
  };
  const caches = {
    open: async () => cache,
    keys: async () => ["genialidade-app-shell-v34"],
    delete: async () => true
  };
  const fetch = async (...args) => {
    calls.push(args);
    return { ok: true, clone: () => ({}) };
  };
  const source = fs.readFileSync(path.join(__dirname, "..", "sw.js"), "utf8");
  vm.runInNewContext(source, { self, caches, fetch, URL, Promise });
  return { listeners, calls };
}

test("APK downloads bypass service-worker interception", () => {
  const { listeners } = loadWorker();
  let intercepted = false;
  listeners.fetch({
    request: {
      method: "GET",
      url: "https://app.test/downloads/iceh-app-release.apk?download=1",
      mode: "cors"
    },
    respondWith() {
      intercepted = true;
    }
  });
  assert.equal(intercepted, false);
});

test("same-origin static assets remain handled by the service worker", async () => {
  const { listeners } = loadWorker();
  let response;
  listeners.fetch({
    request: {
      method: "GET",
      url: "https://app.test/app.js",
      mode: "cors"
    },
    respondWith(value) {
      response = value;
    }
  });
  assert.equal(typeof response?.then, "function");
  await response;
});

test("navigation requests retain the network-first fallback path", async () => {
  const { listeners, calls } = loadWorker();
  let response;
  listeners.fetch({
    request: {
      method: "GET",
      url: "https://app.test/index.html",
      mode: "navigate"
    },
    respondWith(value) {
      response = value;
    }
  });
  assert.equal(typeof response?.then, "function");
  await response;
  assert.equal(calls.length, 1);
  assert.equal(calls[0][1].cache, "no-store");
});
