"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { expectedCurrencyFromUnit, inspectCurrencyRecord, auditCurrencyRecords } = require("../currency-audit.js");

test("reconhece códigos monetários explicitamente presentes na unidade", () => {
  assert.equal(expectedCurrencyFromUnit("US$ bilhões"), "USD");
  assert.equal(expectedCurrencyFromUnit("EUR bilhões"), "EUR");
  assert.equal(expectedCurrencyFromUnit("CHF bilhões"), "CHF");
  assert.equal(expectedCurrencyFromUnit("trilhões de ienes (JPY)"), "JPY");
  assert.equal(expectedCurrencyFromUnit("% do PIB"), null);
  assert.equal(expectedCurrencyFromUnit("NEURO unidades"), null);
  assert.equal(expectedCurrencyFromUnit("valor expresso em euros"), null);
  assert.equal(expectedCurrencyFromUnit("valor em EUR"), "EUR");
});

test("identifica moeda original ausente sem inventar código", () => {
  const result = inspectCurrencyRecord({ unit: "US$ bilhões" });
  assert.deepEqual(result.issues, ["MOEDA_ORIGINAL_NAO_DECLARADA"]);
  assert.equal(result.conversionStatus, "NAO_APLICAVEL");
});

test("identifica divergência entre unidade e código declarado", () => {
  const result = inspectCurrencyRecord({ unit: "EUR bilhões", currencyCode: "USD" });
  assert.ok(result.issues.includes("MOEDA_DECLARADA_DIVERGE_DA_UNIDADE"));
});

test("marca conversão como pendente sem taxa histórica completa", () => {
  const result = inspectCurrencyRecord({ unit: "trilhões de JPY", currencyCode: "JPY" });
  assert.equal(result.conversionStatus, "CONVERSAO_PENDENTE");
});

test("aceita conversão rastreável apenas com data real, fonte, método e taxa positiva", () => {
  const record = {
    unit: "US$ bilhões",
    currencyCode: "USD",
    currencyReference: {
      rateDate: "2020-02-29",
      rateSource: "Banco central — série histórica identificada",
      rateMethod: "Taxa média anual documentada",
      rates: { EUR: 0.9, BRL: 5.1 }
    }
  };
  assert.equal(inspectCurrencyRecord(record).conversionStatus, "CONVERSAO_RASTREAVEL");
  record.currencyReference.rates = { EUR: 0.9 };
  assert.equal(inspectCurrencyRecord(record).conversionStatus, "CONVERSAO_PENDENTE",
    "taxa para EUR sem taxa BRL não conclui a conversão de referência do painel");
  record.currencyReference.rates = { EUR: 0.9, BRL: 5.1 };
  record.currencyReference.rateDate = "2020-02-30";
  assert.equal(inspectCurrencyRecord(record).conversionStatus, "CONVERSAO_PENDENTE");
});

test("audita cobertura e pendências por evento e país sem alterar os dados", () => {
  const events = [{ id: "evento-x", countryData: { Brasil: { indicators: [
    { name: "Orçamento", unit: "US$ bilhões" },
    { name: "PIB", unit: "%", currencyCode: "USD" }
  ] } } }];
  const report = auditCurrencyRecords(events);
  assert.equal(report.monetaryIndicators, 1);
  assert.equal(report.monetaryIndicatorsMissingCurrencyCode, 1);
  assert.equal(report.currencyCodesWithoutRecognizedMonetaryUnit, 1);
  assert.equal(events[0].countryData.Brasil.indicators[0].currencyCode, undefined);
});
