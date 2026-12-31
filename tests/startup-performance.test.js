"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const app = fs.readFileSync(path.join(root, "app.js"), "utf8");

test("a tela principal não monta auditorias e painéis pesados de forma síncrona", () => {
  const start = app.indexOf("function render(){");
  const end = app.indexOf("\nfunction renderProjectIntegration()", start);
  assert.ok(start >= 0 && end > start);
  const body = app.slice(start, end);
  assert.match(body, /scheduleDeferredPanels\(\)/);
  assert.doesNotMatch(body, /initIcehIntegrity\(\)|renderDashboard\(\)/);
});

test("painéis adiados aguardam o carregamento e o período ocioso do WebView", () => {
  const start = app.indexOf("function scheduleDeferredPanels()");
  const end = app.indexOf("\nfunction render(){", start);
  assert.ok(start >= 0 && end > start);
  const scheduler = app.slice(start, end);
  assert.match(scheduler, /document\.readyState==="complete"/);
  assert.match(scheduler, /addEventListener\("load",queueWhenReady,\{once:true\}\)/);
  assert.match(scheduler, /requestIdleCallback\(run,\{timeout:3000\}\)/);
  assert.match(scheduler, /setTimeout\(run,250\)/);
  assert.match(scheduler, /runReadOnlyChecks/);
  assert.match(scheduler, /initIcehIntegrity\(\)/);
  assert.match(scheduler, /renderDashboard\(\)/);
});

test("a partida inicial não repete a auditoria ICEH nem os diagnósticos síncronos", () => {
  const startupMarker = app.indexOf("let startupStepStartedAt = ICEH_STARTUP_CLOCK()");
  const start = app.lastIndexOf("\ntry{\n", startupMarker);
  const end = app.indexOf("}catch(error){", start);
  assert.ok(start >= 0 && end > start);
  const startup = app.slice(start, end);
  assert.doesNotMatch(startup, /initIcehIntegrity\(\)|runReadOnlyChecks|renderDashboard\(\)/);
  assert.equal((app.match(/runReadOnlyChecks/g) || []).length, 1);
  assert.ok(app.includes('icehStartupLog("deferred-panels"'));
});

test("atualizações após gravação continuam agendando a atualização dos painéis", () => {
  const start = app.indexOf("function render(){");
  const end = app.indexOf("\nfunction renderProjectIntegration()", start);
  const body = app.slice(start, end);
  assert.match(body, /scheduleDeferredPanels\(\)/);
  assert.ok(app.indexOf("scheduleDeferredPanels();") < app.indexOf("initCatalog();"));
});
