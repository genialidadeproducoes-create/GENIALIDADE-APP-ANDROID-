"use strict";

(function (root) {
  const BASE_TARGETS = Object.freeze(["USD", "EUR"]);
  const TARGETS = Object.freeze(["USD", "EUR", "BRL"]);

  function convertCurrencyReference(record) {
    if (!record || typeof record !== "object") return [];
    const amount = record.value;
    const sourceCurrency = String(record.currencyCode || "").toUpperCase();
    const metadata = record.currencyReference;
    if (typeof amount !== "number" || !Number.isFinite(amount)) return [];
    if (!/^[A-Z]{3}$/.test(sourceCurrency) || !metadata || typeof metadata !== "object") return [];
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(metadata.rateDate || ""))) return [];
    if (!String(metadata.rateSource || "").trim() || !String(metadata.rateMethod || "").trim()) return [];
    if (!metadata.rates || typeof metadata.rates !== "object") return [];
    return TARGETS.filter(code => code !== sourceCurrency).flatMap(code => {
      const rate = metadata.rates[code];
      if (typeof rate !== "number" || !Number.isFinite(rate) || rate <= 0) return [];
      return [{ currency: code, value: amount * rate, rate, rateDate: metadata.rateDate,
        rateSource: metadata.rateSource, rateMethod: metadata.rateMethod }];
    });
  }

  const api = Object.freeze({ convertCurrencyReference, TARGETS, BASE_TARGETS });
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.CurrencyReference = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
