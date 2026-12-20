"use strict";

const RECOGNIZED_UNIT_CURRENCIES = [
  { code: "USD", pattern: /(?:US\$|\bUSD\b)/i },
  { code: "EUR", pattern: /\bEUR\b/i },
  { code: "CHF", pattern: /\bCHF\b/i },
  { code: "JPY", pattern: /\bJPY\b|\bienes?\b/i }
];

function expectedCurrencyFromUnit(unit) {
  const value = String(unit || "");
  const matches = RECOGNIZED_UNIT_CURRENCIES.filter(item => item.pattern.test(value));
  return matches.length === 1 ? matches[0].code : null;
}

function validCalendarDate(value) {
  if (typeof value !== "string" || !/^[\d]{4}-[\d]{2}-[\d]{2}$/.test(value)) return false;
  const date = new Date(value + "T00:00:00.000Z");
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function inspectCurrencyRecord(record) {
  const expected = expectedCurrencyFromUnit(record && record.unit);
  const declared = String(record && record.currencyCode || "").toUpperCase();
  const metadata = record && record.currencyReference;
  const issues = [];
  if (expected && !declared) issues.push("MOEDA_ORIGINAL_NAO_DECLARADA");
  if (expected && declared && expected !== declared) issues.push("MOEDA_DECLARADA_DIVERGE_DA_UNIDADE");
  if (!expected && declared) issues.push("CODIGO_MONETARIO_SEM_UNIDADE_RECONHECIDA");

  let conversionStatus = "NAO_APLICAVEL";
  if (expected && declared === expected) {
    const rates = metadata && metadata.rates;
    // O painel apresenta equivalentes em reais; uma taxa para outra moeda
    // não basta para declarar a conversão de referência concluída.
    const validBrlRate = declared !== "BRL" && rates &&
      typeof rates.BRL === "number" && Number.isFinite(rates.BRL) && rates.BRL > 0;
    const complete = metadata && validCalendarDate(metadata.rateDate) &&
      typeof metadata.rateSource === "string" && metadata.rateSource.trim() &&
      typeof metadata.rateMethod === "string" && metadata.rateMethod.trim() && validBrlRate;
    conversionStatus = complete ? "CONVERSAO_RASTREAVEL" : "CONVERSAO_PENDENTE";
  }
  return { expectedCurrency: expected, declaredCurrency: declared || null, issues, conversionStatus };
}

function auditCurrencyRecords(events) {
  const summary = {
    monetaryIndicators: 0,
    monetaryIndicatorsWithCurrencyCode: 0,
    monetaryIndicatorsMissingCurrencyCode: 0,
    monetaryIndicatorsWithCurrencyMismatch: 0,
    monetaryIndicatorsWithTraceableConversion: 0,
    monetaryIndicatorsWithConversionPending: 0,
    currencyCodesWithoutRecognizedMonetaryUnit: 0,
    issues: []
  };
  for (const event of Array.isArray(events) ? events : []) {
    for (const [country, countryRecord] of Object.entries(event.countryData || {})) {
      for (const indicator of Array.isArray(countryRecord.indicators) ? countryRecord.indicators : []) {
        const result = inspectCurrencyRecord(indicator);
        if (result.expectedCurrency) {
          summary.monetaryIndicators++;
          if (result.declaredCurrency) summary.monetaryIndicatorsWithCurrencyCode++;
          if (result.issues.includes("MOEDA_ORIGINAL_NAO_DECLARADA")) summary.monetaryIndicatorsMissingCurrencyCode++;
          if (result.issues.includes("MOEDA_DECLARADA_DIVERGE_DA_UNIDADE")) summary.monetaryIndicatorsWithCurrencyMismatch++;
          if (result.conversionStatus === "CONVERSAO_RASTREAVEL") summary.monetaryIndicatorsWithTraceableConversion++;
          if (result.conversionStatus === "CONVERSAO_PENDENTE") summary.monetaryIndicatorsWithConversionPending++;
        } else if (result.issues.includes("CODIGO_MONETARIO_SEM_UNIDADE_RECONHECIDA")) {
          summary.currencyCodesWithoutRecognizedMonetaryUnit++;
        }
        if (result.issues.length) summary.issues.push({
          eventId: event.id, country, indicator: indicator.name || "(sem nome)",
          unit: indicator.unit || null, ...result
        });
      }
    }
  }
  return summary;
}

module.exports = { expectedCurrencyFromUnit, inspectCurrencyRecord, auditCurrencyRecords };
