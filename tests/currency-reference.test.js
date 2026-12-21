"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { inferCurrencyCode, inferCurrencyScale, convertCurrencyReference } = require("../currency-reference.js");

const valid = {
  value: 1000,
  currencyCode: "JPY",
  currencyReference: {
    rateDate: "2011-03-11",
    rateSource: "Fonte cambial oficial de exemplo",
    rateMethod: "Taxa histórica média documentada para a data de referência",
    rates: { USD: 0.012, EUR: 0.009, BRL: 0.02 }
  }
};

test("converte moeda original para USD, EUR e BRL usando taxas fornecidas", () => {
  const result = convertCurrencyReference(valid);
  assert.deepEqual(result.map(x => x.currency), ["USD", "EUR", "BRL"]);
  assert.deepEqual(result.map(x => x.value), [12, 9, 20]);
});

test("não apresenta a moeda de origem como conversão redundante", () => {
  const result = convertCurrencyReference({ ...valid, currencyCode: "USD" });
  assert.deepEqual(result.map(x => x.currency), ["EUR", "BRL"]);
});

test("não inventa conversão quando não há metadados cambiais", () => {
  assert.deepEqual(convertCurrencyReference({ value: 10, currencyCode: "JPY" }), []);
});

test("rejeita taxa ausente, zero, negativa ou não numérica", () => {
  for (const rate of [undefined, 0, -1, "0.2", NaN, Infinity]) {
    const rates = { ...valid.currencyReference.rates, USD: rate };
    assert.equal(convertCurrencyReference({ ...valid, currencyReference: { ...valid.currencyReference, rates } })
      .some(x => x.currency === "USD"), false);
  }
});

test("exige data, fonte e método da taxa para rastreabilidade", () => {
  for (const patch of [{ rateDate: "" }, { rateSource: "" }, { rateMethod: "" }]) {
    const metadata = { ...valid.currencyReference, ...patch };
    assert.deepEqual(convertCurrencyReference({ ...valid, currencyReference: metadata }), []);
  }
});

test("não converte valor textual ou não finito", () => {
  assert.deepEqual(convertCurrencyReference({ ...valid, value: "1000" }), []);
  assert.deepEqual(convertCurrencyReference({ ...valid, value: Infinity }), []);
});

test("preserva sinal e precisão matemática sem arredondamento silencioso", () => {
  const result = convertCurrencyReference({ ...valid, value: -12.345 });
  assert.ok(Math.abs(result[0].value - (-0.14814)) < 1e-12);
});

test("infers only unambiguous currency codes from monetary units", () => {
  assert.equal(inferCurrencyCode("trilhões de ienes (JPY)"), "JPY");
  assert.equal(inferCurrencyCode("trilhões de JPY"), "JPY");
  assert.equal(inferCurrencyCode("bilhões de US$"), "USD");
  assert.equal(inferCurrencyCode("bilhões de euros"), "EUR");
  assert.equal(inferCurrencyCode("bilhões de HKD"), "HKD");
  assert.equal(inferCurrencyScale("trilhões de JPY"), 1e12);
  assert.equal(inferCurrencyScale("bilhões de USD"), 1e9);
  assert.equal(inferCurrencyScale("milhões de EUR"), 1e6);
  assert.equal(inferCurrencyCode("pessoas"), null);
  assert.equal(inferCurrencyCode("dólares"), null);
});

test("applies an explicit amount multiplier for values expressed in trillions or other scaled units", () => {
  const record = {...valid, value:16.9, currencyReference:{...valid.currencyReference,amountMultiplier:1e12}};
  const result = convertCurrencyReference(record);
  assert.ok(Math.abs(result[0].value - 16.9e12 * (1/81.67)) < 0.01);
});
test("accepts a documented quarterly average instead of mislabeling it as a daily spot rate", () => {
  const record = {
    value: 16.9e12, currencyCode: "JPY",
    currencyReference: {
      ratePeriod: "2011 Q2 average",
      rateSource: "World Bank historical exchange rates",
      rateMethod: "Cross-rates from documented quarterly averages",
      rates: { USD: 1/81.67, EUR: 0.69/81.67, BRL: 1.59/81.67 }
    }
  };
  const result = convertCurrencyReference(record);
  assert.deepEqual(result.map(x => x.currency), ["USD", "EUR", "BRL"]);
  assert.ok(Math.abs(result[0].value - 206930329374.31124) < 0.01);
  assert.equal(result[0].ratePeriod, "2011 Q2 average");
});
