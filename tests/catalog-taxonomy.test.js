"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const sandbox = { window: {} };
vm.runInNewContext(fs.readFileSync("catalogo.js", "utf8"), sandbox, { timeout: 2000 });
const dimensions = sandbox.window.CATALOG_INDICATOR_CATEGORIES;

test("mantém exatamente as sete dimensões metodológicas", () => {
  assert.deepEqual(Object.keys(dimensions).sort(), [
    "comercio", "custos_danos", "emprego_renda", "financeiro",
    "macroeconomia", "recuperacao", "social_humano"
  ]);
});

test("reconhece termos representativos de cada dimensão", () => {
  const cases = [
    ["macroeconomia", "Consumo das famílias"],
    ["macroeconomia", "Produção manufatureira"],
    ["macroeconomia", "Produção mineira"],
    ["emprego_renda", "Horas trabalhadas"],
    ["emprego_renda", "Desempregados registrados"],
    ["comercio", "Termos de troca"],
    ["financeiro", "Reservas internacionais"],
    ["social_humano", "Pessoas desabrigadas"],
    ["social_humano", "Pessoas desaparecidas"],
    ["custos_danos", "Perda patrimonial"],
    ["custos_danos", "Perdas econômicas"],
    ["recuperacao", "Tempo de reabilitação"],
    ["recuperacao", "Instalações que retomaram operações"]
  ];
  for (const [dimension, label] of cases) {
    assert.equal(dimensions[dimension].test(label), true, `${dimension} deve reconhecer: ${label}`);
  }
});

test("não confunde ausência de indicador de uma dimensão com impacto inexistente", () => {
  assert.equal(dimensions.social_humano.test("PIB real"), false);
  assert.equal(dimensions.custos_danos.test("Taxa de desemprego"), false);
  assert.equal(dimensions.recuperacao.test("Volume de exportações"), false);
});

test("mantém compatibilidade dos termos anteriores e remove o fragmento tipográfico inválido", () => {
  assert.equal(dimensions.social_humano.test("Taxa de mortalidade"), true);
  assert.equal(dimensions.custos_danos.test("Custo de reconstrução"), true);
  assert.equal(dimensions.recuperacao.test("Retomada da atividade"), true);
  assert.equal(dimensions.social_humano.test("susso"), false);
});
