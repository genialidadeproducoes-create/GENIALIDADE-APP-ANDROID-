"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { convertCurrencyReference, inferCurrencyCode, BASE_TARGETS } = require("../currency-reference.js");
const source = fs.readFileSync(path.join(__dirname, "..", "catalogo.js"), "utf8");
const context = { window: {} };
vm.runInNewContext(source, context);
const events = context.window.EVENT_CATALOG;

test("USD and EUR are the primary reference currencies", () => {
  assert.deepEqual(Array.from(BASE_TARGETS), ["USD", "EUR"]);
});

test("Japan direct-damage estimate has a sourced historical JPY conversion", () => {
  const event = events.find(item => item.id === "japao-2011");
  assert.ok(event);
  const indicators = event.countryData["Japão"].indicators;
  const damage = indicators.find(item => item.name === "Dano direto estimado a bens e infraestrutura");
  assert.equal(damage.currencyCode, "JPY");
  assert.equal(inferCurrencyCode(damage.unit), "JPY");
  const converted = convertCurrencyReference(damage);
  assert.deepEqual(converted.map(item => item.currency), ["USD", "EUR", "BRL"]);
  assert.ok(Math.abs(converted[0].value / 1e9 - 206.9303293743) < 1e-8);
  assert.ok(Math.abs(converted[1].value / 1e9 - 142.7819272683) < 1e-8);
  assert.match(damage.currencyReference.rateSource, /Banco Mundial/);
  assert.match(damage.currencyReference.ratePeriod, /2011 Q2/);
});

test("multi-year Japanese reconstruction budgets are not converted using one quarter's FX rate", () => {
  const event = events.find(item => item.id === "japao-2011");
  const budgets = event.countryData["Japão"].indicators.filter(item => /Orçamento estimado/.test(item.name));
  assert.equal(budgets.length, 2);
  assert.ok(budgets.every(item => inferCurrencyCode(item.unit) === "JPY"));
  assert.ok(budgets.every(item => convertCurrencyReference(item).length === 0));
});

test("Hong Kong Asian crisis research includes financial, asset and real-economy dimensions", () => {
  const event = events.find(item => item.id === "crise-asiatica-1997");
  assert.ok(event);
  const hk = event.countryData["Hong Kong"].indicators;
  assert.ok(hk.length >= 5);
  for (const term of ["Queda dos preços de ativos", "Diferencial médio da taxa de juros", "Duração da recessão", "Queda do mercado acionário"]) {
    assert.ok(hk.some(item => item.name.includes(term)), "missing: " + term);
  }
  assert.ok(event.causes.length >= 5);
  assert.ok(event.sequence.length >= 5);
  assert.ok(event.impacts.length >= 6);
  assert.ok(event.sources.some(item => /Federal Reserve History/.test(item[0])));
});
