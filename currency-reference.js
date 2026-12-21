"use strict";

(function (root) {
  const BASE_TARGETS = Object.freeze(["USD", "EUR"]);
  const TARGETS = Object.freeze(["USD", "EUR", "BRL"]);

  function inferCurrencyCode(unit) {
    const text = String(unit || "").toUpperCase();
    if (/\bJPY\b|IENE|IENES|¥/.test(text)) return "JPY";
    if (/\bHKD\b|HK\$|DÓLAR(?:ES)? DE HONG KONG/.test(text)) return "HKD";
    if (/\bUSD\b|US\$|DÓLAR(?:ES)? AMERICANO(?:S)?|DÓLAR(?:ES)? DOS EUA/.test(text)) return "USD";
    if (/\bEUR\b|EURO|€/.test(text)) return "EUR";
    if (/\bBRL\b|R\$|REAIS/.test(text)) return "BRL";
    return null;
  }

  function convertCurrencyReference(record) {
    if (!record || typeof record !== "object") return [];
    const amount = record.value;
    const sourceCurrency = String(record.currencyCode || "").toUpperCase();
    const metadata = record.currencyReference;
    if (typeof amount !== "number" || !Number.isFinite(amount)) return [];
    if (!/^[A-Z]{3}$/.test(sourceCurrency) || !metadata || typeof metadata !== "object") return [];
    const hasDate = /^\d{4}-\d{2}-\d{2}$/.test(String(metadata.rateDate || ""));
    const hasPeriod = typeof metadata.ratePeriod === "string" && metadata.ratePeriod.trim().length > 0;
    if (!hasDate && !hasPeriod) return [];
    if (!String(metadata.rateSource || "").trim() || !String(metadata.rateMethod || "").trim()) return [];
    if (!metadata.rates || typeof metadata.rates !== "object") return [];
    const amountMultiplier = metadata.amountMultiplier === undefined ? 1 : metadata.amountMultiplier;
    if (typeof amountMultiplier !== "number" || !Number.isFinite(amountMultiplier) || amountMultiplier <= 0) return [];
    const baseAmount = amount * amountMultiplier;
    return TARGETS.filter(code => code !== sourceCurrency).flatMap(code => {
      const rate = metadata.rates[code];
      if (typeof rate !== "number" || !Number.isFinite(rate) || rate <= 0) return [];
      return [{
        currency: code,
        value: baseAmount * rate,
        rate,
        rateDate: metadata.rateDate || null,
        ratePeriod: metadata.ratePeriod || null,
        rateSource: metadata.rateSource,
        rateMethod: metadata.rateMethod
      }];
    });
  }

  const api = Object.freeze({ inferCurrencyCode, convertCurrencyReference, TARGETS, BASE_TARGETS });
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.CurrencyReference = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
