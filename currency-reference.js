"use strict";

(function (root) {
  const TARGETS = ["USD", "EUR", "BRL"];

  function validCalendarDate(value) {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(value + "T00:00:00.000Z");
    return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
  }

  function convertCurrencyReference(record) {
    if (!record || typeof record !== "object") return [];
    const amount = record.value;
    const sourceCurrency = String(record.currencyCode || "").toUpperCase();
    const metadata = record.currencyReference;
    if (typeof amount !== "number" || !Number.isFinite(amount)) return [];
    if (!/^[A-Z]{3}$/.test(sourceCurrency) || !metadata || typeof metadata !== "object") return [];
    if (!validCalendarDate(metadata.rateDate)) return [];
    if (!String(metadata.rateSource || "").trim() || !String(metadata.rateMethod || "").trim()) return [];
    if (!metadata.rates || typeof metadata.rates !== "object" || Array.isArray(metadata.rates)) return [];
    // O equivalente em reais é obrigatório para a referência monetária do painel.
    const brlRate = metadata.rates.BRL;
    if (sourceCurrency !== "BRL" &&
        (typeof brlRate !== "number" || !Number.isFinite(brlRate) || brlRate <= 0)) return [];
    return TARGETS.filter(code => code !== sourceCurrency).flatMap(code => {
      const rate = metadata.rates[code];
      if (typeof rate !== "number" || !Number.isFinite(rate) || rate <= 0) return [];
      return [{ currency: code, value: amount * rate, rate, rateDate: metadata.rateDate,
        rateSource: metadata.rateSource, rateMethod: metadata.rateMethod }];
    });
  }

  const api = Object.freeze({ convertCurrencyReference, TARGETS });
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.CurrencyReference = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
