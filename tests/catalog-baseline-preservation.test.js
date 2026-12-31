"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const fixture = JSON.parse(fs.readFileSync("tests/fixtures/catalog-ficha-baseline-90.json", "utf8"));
const sandbox = { window: {} };
vm.runInNewContext(fs.readFileSync("catalogo.js", "utf8"), sandbox, { timeout: 5000 });

const events = sandbox.window.EVENT_CATALOG;
const isCatalogCountryLabel = sandbox.window.isCatalogCountryLabel;
const pairKey = pair => pair.event_id + "\u001f" + pair.entity_name;
const currentPairs = events.flatMap(event =>
  Object.keys(event.countryData || {}).map(entity_name => ({ event_id: event.id, entity_name }))
);
const currentKeys = new Set(currentPairs.map(pairKey));

test("preserva integralmente as 90 fichas país–acontecimento do snapshot histórico", () => {
  assert.ok(Array.isArray(events), "EVENT_CATALOG precisa ser uma lista");
  assert.equal(fixture.ficha_count, 90);
  assert.equal(fixture.pairs.length, 90);
  assert.equal(new Set(fixture.pairs.map(pairKey)).size, 90, "o snapshot de referência não pode conter IDs duplicados");

  const missing = fixture.pairs.filter(pair => !currentKeys.has(pairKey(pair)));
  assert.deepEqual(missing, [], "nenhuma ficha do snapshot histórico pode desaparecer");
});

test("mantém chaves event_id + entity_name únicas no catálogo atual", () => {
  const keys = currentPairs.map(pairKey);
  assert.equal(new Set(keys).size, keys.length, "fichas duplicadas no catálogo atual");
  assert.ok(currentPairs.length >= fixture.ficha_count);
});

test("toda entidade nacional listada tem ficha vinculada e agregados permanecem fora do cadastro nacional", () => {
  assert.equal(typeof isCatalogCountryLabel, "function");
  for (const event of events) {
    const listed = Array.from(event.countries || []).filter(isCatalogCountryLabel).sort();
    const records = Object.keys(event.countryData || {}).sort();
    assert.deepEqual(records, listed, "divergência entre countries e countryData no evento " + event.id);
    for (const name of records) {
      assert.equal(isCatalogCountryLabel(name), true, "rótulo agregado não pode virar ficha nacional: " + name);
    }
  }
});
