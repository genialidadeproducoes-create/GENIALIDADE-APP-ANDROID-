"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const status = require("../iceh-component-status.js");

test("a matriz contém os onze componentes e preserva os pesos oficiais", () => {
  const items = status.list();
  assert.equal(items.length, 11);
  assert.deepEqual(items.map(x => x.component), ["R1","R2","R3","R4","R5","F1","F2","F3","F4","F5","F6"]);
  assert.deepEqual(items.map(x => x.weight), ["10%","10%","10%","10%","10%","1/12","1/12","1/12","1/12","1/12","1/12"]);
});

test("as lacunas estão classificadas sem pontuação inventada", () => {
  const items = status.list();
  const summary = status.summarize();
  assert.deepEqual({
    total: summary.total,
    pendingDefinition: summary.pendingDefinition,
    partialRule: summary.partialRule,
    partialSeries: summary.partialSeries
  }, { total:11, pendingDefinition:4, partialRule:5, partialSeries:2 });
  assert.equal(summary.finalScoreEnabled, false);
  assert.match(summary.sourceDocument, /DOC-ICEH-006/);
  assert.match(summary.sourceUrl, /^https:\/\//);
  assert.match(items.find(x => x.parameter === "U9").detail, /DOC-ICEH-007/);
  assert.match(items.find(x => x.parameter === "U9").detail, /SRC-F-018/);
  assert.match(items.find(x => x.parameter === "U9").detail, /SRC-F-003/);
  assert.match(items.find(x => x.parameter === "U1").detail, /Calculadora_ICEH/);
  assert.match(items.find(x => x.parameter === "U2").detail, /cadastro-mestre/);
  assert.match(items.find(x => x.parameter === "U5").detail, /cadastro-mestre/);
  assert.match(items.find(x => x.parameter === "U3").detail, /preservadas do cadastro-mestre/);
  for (const parameter of ["U6","U7","U8","U9","U10","U11"]) {
    assert.match(items.find(x => x.parameter === parameter).detail, /definição formal/i);
  }
  assert.match(items.find(x => x.parameter === "U6").detail, /não aprovadas para score/);

});

test("a lista devolvida não permite alterar o registro interno", () => {
  const copy = status.list();
  copy[0].weight = "100%";
  assert.equal(status.list()[0].weight, "10%");
});
