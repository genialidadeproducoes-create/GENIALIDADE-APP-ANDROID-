import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

test("Service Worker deixa downloads APK seguirem pelo navegador", () => {
  const source = fs.readFileSync(new URL("../sw.js", import.meta.url), "utf8");
  let fetchHandler;
  const self = {
    location: { origin: "https://example.test" },
    addEventListener(type, handler) {
      if (type === "fetch") fetchHandler = handler;
    }
  };
  vm.runInNewContext(source, { self, URL, caches: {}, fetch() {}, Promise });
  assert.equal(typeof fetchHandler, "function");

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

test("Service Worker continua tratando assets estáticos", () => {
  const source = fs.readFileSync(new URL("../sw.js", import.meta.url), "utf8");
  let fetchHandler;
  const self = {
    location: { origin: "https://example.test" },
    addEventListener(type, handler) {
      if (type === "fetch") fetchHandler = handler;
    }
  };
  vm.runInNewContext(source, { self, URL, caches: {}, fetch() {}, Promise });
  let intercepted = false;
  fetchHandler({
    request: {
      method: "GET",
      url: "https://example.test/app.js",
      mode: "no-cors"
    },
    respondWith() { intercepted = true; }
  });
  assert.equal(intercepted, true);
});
