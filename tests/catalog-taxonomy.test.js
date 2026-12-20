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

test("registra custos fiscais diretos de reestruturação bancária documentados pelo FMI em oito países de 2008", () => {
  const event = sandbox.window.EVENT_CATALOG.find(item => item.id === "crise-2008");
  assert.ok(event, "evento crise-2008 não encontrado");
  const expected = [
    ["Áustria", 19.2, "2008–2012"],
    ["Dinamarca", 5.9, "2008–2009"],
    ["Grécia", 28.7, "2008–2012"],
    ["Islândia", 37.6, "2008–2012"],
    ["Irlanda", 37.6, "2008–2012"],
    ["Espanha", 5.4, "2008–2012"],
    ["Reino Unido", 8.8, "2007–2011"],
    ["Estados Unidos", 4.5, "2007–2011"]
  ];
  for (const [country, value, period] of expected) {
    const indicators = event.countryData[country]?.indicators || [];
    const indicator = indicators.find(item => item.name === "Custo fiscal direto de reestruturação do setor financeiro");
    assert.ok(indicator, "custo fiscal não registrado: " + country);
    assert.equal(indicator.value, value, "valor divergente: " + country);
    assert.equal(indicator.unit, "% do PIB");
    assert.equal(indicator.period, period);
    assert.equal(indicator.classification, "derivado");
    assert.match(indicator.source, /FMI.*2026\/094/);
    assert.match(indicator.url, /imf\.org/);
    assert.equal(dimensions.custos_danos.test(indicator.name), true);
    assert.match(indicator.limitations, /Não somar ao compromisso bruto anunciado/);
  }
});

test("registra recapitalizações bancárias reportadas pelo FMI em Bélgica e Rússia sem confundi-las com custo fiscal total", () => {
  const event = sandbox.window.EVENT_CATALOG.find(item => item.id === "crise-2008");
  assert.ok(event, "evento crise-2008 não encontrado");
  const expected = [
    ["Bélgica", 5.8],
    ["Rússia", 2.3]
  ];
  for (const [country, value] of expected) {
    const indicators = event.countryData[country]?.indicators || [];
    const indicator = indicators.find(item => item.name === "Montante de recapitalização dos bancos");
    assert.ok(indicator, "recapitalização bancária não registrada: " + country);
    assert.equal(indicator.value, value);
    assert.equal(indicator.unit, "% do PIB");
    assert.equal(indicator.period, "2008");
    assert.equal(indicator.classification, "derivado");
    assert.match(indicator.source, /FMI.*2026\/094/);
    assert.equal(dimensions.financeiro.test(indicator.name), true);
    assert.equal(dimensions.custos_danos.test(indicator.name), false);
    assert.match(indicator.limitations, /Não somar ao custo fiscal direto da Tabela A1/);
  }
});

