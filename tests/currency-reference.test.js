"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { convertCurrencyReference } = require("../currency-reference.js");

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

test("não apresenta conversões parciais quando falta a referência obrigatória em reais", () => {
  const metadata = { ...valid.currencyReference, rates: { EUR: 0.009, USD: 0.012 } };
  assert.deepEqual(convertCurrencyReference({ ...valid, currencyReference: metadata }), []);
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

test("rejeita datas impossíveis mesmo quando o formato AAAA-MM-DD está correto", () => {
  for (const rateDate of ["2020-02-30", "2021-04-31", "2023-13-01", "2023-00-10"]) {
    const metadata = { ...valid.currencyReference, rateDate };
    assert.deepEqual(convertCurrencyReference({ ...valid, currencyReference: metadata }), []);
  }
});

test("rejeita objeto de taxas em formato de array", () => {
  const metadata = { ...valid.currencyReference, rates: [0.5, 0.6, 5.1] };
  assert.deepEqual(convertCurrencyReference({ ...valid, currencyReference: metadata }), []);
});
