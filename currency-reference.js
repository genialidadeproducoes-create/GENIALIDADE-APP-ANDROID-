"use strict";

(function (root) {
  const BASE_TARGETS = Object.freeze(["USD", "EUR"]);
  const TARGETS = Object.freeze(["USD", "EUR", "BRL"]);

  function inferCurrencyCode(unit) {
    const text = String(unit || "").toUpperCase();
    if (text.includes("JPY") || text.includes("IENE") || text.includes("¥")) return "JPY";
    if (text.includes("HKD") || text.includes("HK$") || text.includes("DÓLAR DE HONG KONG")) return "HKD";
    if (text.includes("USD") || text.includes("US$") || text.includes("DÓLAR AMERICANO") || text.includes("DÓLAR DOS EUA")) return "USD";
    if (text.includes("EUR") || text.includes("EURO") || text.includes("€")) return "EUR";
    if (text.includes("BRL") || text.includes("R$") || text.includes("REAIS")) return "BRL";
    return null;
  }

  function inferCurrencyScale(unit) {
    const text = String(unit || "").toLowerCase();
    if (/trilh(?:ão|ões)|trillion/.test(text)) return 1e12;
    if (/bilh(?:ão|ões)|billion/.test(text)) return 1e9;
    if (/milh(?:ão|ões)|million/.test(text)) return 1e6;
    if (/milhares|thousand/.test(text)) return 1e3;
    return 1;
  }

  function displayScale(value) {
    const amount = Math.abs(value);
    if (amount >= 1e12) return { scale: 1e12, label: "trilhões" };
    if (amount >= 1e9) return { scale: 1e9, label: "bilhões" };
    if (amount >= 1e6) return { scale: 1e6, label: "milhões" };
    if (amount >= 1e3) return { scale: 1e3, label: "milhares" };
    return { scale: 1, label: "" };
  }

  function convertCurrencyReference(record) {
    if (!record || typeof record !== "object") return [];
    const amount = record.value;
    const sourceCurrency = String(record.currencyCode || "").toUpperCase();
    const metadata = record.currencyReference;
    if (typeof amount !== "number" || !Number.isFinite(amount)) return [];
    if (!/^[A-Z]{3}$/.test(sourceCurrency) || !metadata || typeof metadata !== "object") return [];
    const dateText = String(metadata.rateDate || "");
    const hasDate = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(dateText);
    const hasPeriod = typeof metadata.ratePeriod === "string" && metadata.ratePeriod.trim().length > 0;
    if (!hasDate && !hasPeriod) return [];
    if (!String(metadata.rateSource || "").trim() || !String(metadata.rateMethod || "").trim()) return [];
    if (!metadata.rates || typeof metadata.rates !== "object") return [];
    const scale = Number.isFinite(record.amountScale) ? record.amountScale
      : Number.isFinite(metadata.amountMultiplier) ? metadata.amountMultiplier
      : inferCurrencyScale(record.unit);
    if (!(scale > 0)) return [];
    return TARGETS.filter(code => code !== sourceCurrency).flatMap(code => {
      const rate = metadata.rates[code];
      if (typeof rate !== "number" || !Number.isFinite(rate) || rate <= 0) return [];
      const convertedValue = amount * scale * rate;
      const presentation = displayScale(convertedValue);
      return [{
        currency: code,
        value: convertedValue,
        displayValue: convertedValue / presentation.scale,
        displayUnit: presentation.label,
        displayScale: presentation.scale,
        rate,
        rateDate: metadata.rateDate || null,
        ratePeriod: metadata.ratePeriod || null,
        rateSource: metadata.rateSource,
        rateMethod: metadata.rateMethod
      }];
    });
  }

  const api = Object.freeze({ inferCurrencyCode, inferCurrencyScale, convertCurrencyReference, TARGETS, BASE_TARGETS });
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.CurrencyReference = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
