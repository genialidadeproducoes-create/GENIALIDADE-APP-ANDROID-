#!/usr/bin/env node
"use strict";

// Auditoria estrutural do catálogo nacional.
// Ausência de dado é registrada como pendência, nunca convertida em zero.
const fs = require("node:fs");
const vm = require("node:vm");
const { inspectEntityLabels } = require("./entity-label-normalization");

const source = fs.readFileSync("catalogo.js", "utf8");
const sandbox = { window: {} };
vm.runInNewContext(source, sandbox, { timeout: 2000 });
const events = sandbox.window.EVENT_CATALOG;

if (!Array.isArray(events)) {
  console.error("ERRO: EVENT_CATALOG não foi carregado.");
  process.exit(2);
}

const appSource = fs.readFileSync("app.js", "utf8");
const catalogDetailsUiChecks = {
  method: appSource.includes("Como interpretar:") && appSource.includes("i.method"),
  classification: appSource.includes("Classificação do dado:") && appSource.includes("i.classification"),
  limitations: appSource.includes("Limitações e ressalvas:") && appSource.includes("i.limitations"),
  source: appSource.includes("Fonte de referência cadastrada:") && appSource.includes("i.source"),
  classificationSummary: appSource.includes("const classificationCounts=") && appSource.includes("Indicadores por classificação:"),
  categoryCoverage: appSource.includes("window.CATALOG_INDICATOR_CATEGORIES") && appSource.includes("Cobertura nominal por dimensão:") && appSource.includes("dimensionCoverageHtml")
};
const missingCatalogDetailsUi = Object.entries(catalogDetailsUiChecks)
  .filter(([, passed]) => !passed)
  .map(([field]) => field);
if (missingCatalogDetailsUi.length) {
  throw new Error("Detalhes metodológicos não exibidos no aplicativo: " + missingCatalogDetailsUi.join(", "));
}

const categories = sandbox.window.CATALOG_INDICATOR_CATEGORIES;
if (!categories || Object.keys(categories).length !== 7) {
  throw new Error("Critérios compartilhados das sete dimensões não foram carregados.");
}

const isCountry = value => {
  if (typeof sandbox.window.isCatalogCountryLabel !== "function") {
    throw new Error("Função compartilhada de classificação de países não carregada.");
  }
  return sandbox.window.isCatalogCountryLabel(value);
};
const countryFilterChecks = [
  ["Países Baixos", true],
  ["países europeus", false],
  ["países importadores de petróleo", false],
  ["países de todos os continentes", false],
  ["países da União Europeia", false],
  ["países importadores de energia e alimentos", false],
  ["outros países do Oceano Índico", false],
  ["Global", false],
  ["a definir por evento", false],
  ["Brasil", true],
  ["  Países   Baixos  ", true],
  ["países   europeus", false]
];
for (const [label, expected] of countryFilterChecks) {
  if (isCountry(label) !== expected) {
    throw new Error("Falha na classificação de rótulo do catálogo: " + label);
  }
}
const report = [];
let missingRecords = 0;
let missingMetadata = 0;
let invalidNumericValues = 0;
let invalidSourceUrls = 0;
let invalidClassifications = 0;
let emptyIndicatorRecords = 0;
let invalidIndicatorCollections = 0;
let duplicateCountryLabels = 0;
let normalizedCountryLabelCollisions = 0;
let countryDataKeyNormalizationMismatches = 0;
let duplicateIndicatorMeasurements = 0;
const metadataFields = ["name", "value", "unit", "period", "method", "source", "url", "classification", "limitations"];
const missingFieldsByName = Object.fromEntries(metadataFields.map(field => [field, 0]));
const classificationDistribution = { observado: 0, derivado: 0, estimativa: 0, proxy: 0 };

for (const event of events) {
  const rawLabels = event.countries || [];
  const countries = rawLabels.filter(isCountry);
  const excludedLabels = rawLabels.filter(value => !isCountry(value));
  const duplicateLabels = countries.filter((country, index) => countries.indexOf(country) !== index);
  duplicateCountryLabels += duplicateLabels.length;
  const data = event.countryData || {};
  const labelDiagnostics = inspectEntityLabels(countries, Object.keys(data));
  normalizedCountryLabelCollisions += labelDiagnostics.normalizedCollisions.length;
  countryDataKeyNormalizationMismatches += labelDiagnostics.keyNormalizationMismatches.length;
  const rows = countries.map(country => {
    const record = data[country];
    if (!record) {
      missingRecords++;
      return { country, status: "SEM_FICHA_NACIONAL", indicators: 0, missing: Object.keys(categories) };
    }

    const validIndicatorCollection = Array.isArray(record.indicators);
    if (!validIndicatorCollection) invalidIndicatorCollections++;
    const indicators = validIndicatorCollection ? record.indicators : [];
    if (indicators.length === 0) emptyIndicatorRecords++;
    const missing = Object.entries(categories)
      .filter(([, pattern]) => !indicators.some(item => pattern.test(String(item.name || ""))))
      .map(([name]) => name);

    const seenIndicatorSignatures = new Set();
    const duplicateIndicatorNames = [];
    for (const item of indicators) {
      const signature = [
        item.name, item.unit, item.period, item.source, item.url
      ].map(value => String(value ?? "").trim().toLocaleLowerCase("pt-BR")).join("\u001f");
      if (seenIndicatorSignatures.has(signature)) {
        duplicateIndicatorMeasurements++;
        duplicateIndicatorNames.push(item.name || "(sem nome)");
      } else {
        seenIndicatorSignatures.add(signature);
      }
      for (const field of metadataFields) {
        if (item[field] === undefined || item[field] === null || item[field] === "") {
          missingMetadata++;
          missingFieldsByName[field]++;
        }
      }

      if (typeof item.value !== "number" || !Number.isFinite(item.value)) invalidNumericValues++;

      let validSourceUrl = false;
      try {
        const parsedUrl = new URL(String(item.url || ""));
        validSourceUrl = parsedUrl.protocol === "https:" || parsedUrl.protocol === "http:";
      } catch (_) {}
      if (!validSourceUrl) invalidSourceUrls++;

      const classification = String(item.classification || "").toLocaleLowerCase("pt-BR");
      if (!Object.prototype.hasOwnProperty.call(classificationDistribution, classification)) {
        invalidClassifications++;
      } else {
        classificationDistribution[classification]++;
      }
    }

    return {
      country,
      status: missing.length ? "FICHA_PARCIAL" : "COBERTURA_CATEGORIAS_PRESENTE",
      indicators: indicators.length,
      duplicateIndicators: duplicateIndicatorNames,
      missing
    };
  });

  report.push({
    eventId: event.id,
    eventName: event.name || event.title || event.id,
    countriesListed: countries.length,
    countriesWithRecords: rows.filter(row => row.status !== "SEM_FICHA_NACIONAL").length,
    countriesWithoutRecords: rows.filter(row => row.status === "SEM_FICHA_NACIONAL").length,
    catalogCountryDataKeys: Object.keys(data),
    orphanCountryDataKeys: Object.keys(data).filter(country => !countries.includes(country)),
    duplicateCountryLabels: [...new Set(duplicateLabels)],
    normalizedCountryLabelCollisions: labelDiagnostics.normalizedCollisions,
    countryDataKeyNormalizationMismatches: labelDiagnostics.keyNormalizationMismatches,
    normalizedOrphanCountryDataKeys: labelDiagnostics.orphanDataKeys,
    emptyIndicatorRecords: rows.filter(row => row.indicators === 0 && row.status !== "SEM_FICHA_NACIONAL").map(row => row.country),
    excludedLabels,
    rows
  });
}

const allCountryRows = report.flatMap(event => event.rows);
const categoryCoverage = Object.keys(categories).map(category => {
  const covered = allCountryRows.filter(row => !row.missing.includes(category)).length;
  const missing = allCountryRows.length - covered;
  return {
    category,
    slotsTotal: allCountryRows.length,
    slotsWithMatchingIndicator: covered,
    slotsWithoutMatchingIndicator: missing,
    coveragePercent: allCountryRows.length ? Number((covered / allCountryRows.length * 100).toFixed(1)) : 0
  };
});
const summary = {
  generatedAt: new Date().toISOString(),
  rule: "Ausência de indicador significa dado pendente/desconhecido, nunca valor zero.",
  catalogDetailsUiChecks,
  categories: Object.keys(categories),
  events: report.length,
  countriesListed: report.reduce((n, event) => n + event.countriesListed, 0),
  countriesWithRecords: report.reduce((n, event) => n + event.countriesWithRecords, 0),
  countriesWithoutRecords: missingRecords,
  indicatorMetadataFieldsMissing: missingMetadata,
  indicatorMissingFieldsByName: missingFieldsByName,
  indicatorNumericValuesInvalid: invalidNumericValues,
  indicatorSourceUrlsInvalid: invalidSourceUrls,
  indicatorClassificationsInvalid: invalidClassifications,
  countryRecordsWithEmptyIndicatorLists: emptyIndicatorRecords,
  invalidIndicatorCollections,
  duplicateCountryLabels,
  normalizedCountryLabelCollisions,
  countryDataKeyNormalizationMismatches,
  normalizedOrphanCountryDataKeys: report.flatMap(event => event.normalizedOrphanCountryDataKeys.map(country => ({eventId: event.eventId, country}))),
  duplicateIndicatorMeasurements,
  classificationDistribution,
  countryEventSlotsWithAtLeastOneIndicator: allCountryRows.filter(row => row.indicators > 0).length,
  countryEventSlotsWithoutIndicators: allCountryRows.filter(row => row.indicators === 0).length,
  countryRecordsWithAllDetectedCategories: allCountryRows.filter(row => row.missing.length === 0).length,
  countryRecordsWithCategoryGaps: allCountryRows.filter(row => row.missing.length > 0).length,
  categoryCoverageDetection: "Correspondência por padrões nos nomes dos indicadores; ausência de correspondência é pendência de classificação/registro, não prova de inexistência do impacto.",
  categoryCoverage,
  orphanCountryDataKeys: report.flatMap(event => event.orphanCountryDataKeys.map(country => ({eventId: event.eventId, country}))),
  coverageByEvent: report.map(({eventId, countriesListed, countriesWithRecords, countriesWithoutRecords, catalogCountryDataKeys, orphanCountryDataKeys, duplicateCountryLabels, normalizedCountryLabelCollisions, countryDataKeyNormalizationMismatches, normalizedOrphanCountryDataKeys, emptyIndicatorRecords, excludedLabels, rows}) => ({eventId, countriesListed, countriesWithRecords, countriesWithoutRecords, catalogCountryDataKeys, orphanCountryDataKeys, duplicateCountryLabels, normalizedCountryLabelCollisions, countryDataKeyNormalizationMismatches, normalizedOrphanCountryDataKeys, emptyIndicatorRecords, excludedLabels, missingCountries: rows.filter(row => row.status === "SEM_FICHA_NACIONAL").map(row => row.country), partialCountries: rows.filter(row => row.status === "FICHA_PARCIAL").map(row => ({country: row.country, indicators: row.indicators, duplicateIndicators: row.duplicateIndicators, missing: row.missing}))})),
  report
};

fs.mkdirSync("reports", { recursive: true });
fs.writeFileSync("reports/auditoria-catalogo.json", JSON.stringify(summary, null, 2) + "\n");
console.log(JSON.stringify({
  events: summary.events,
  catalogDetailsUiChecks: summary.catalogDetailsUiChecks,
  countriesListed: summary.countriesListed,
  countriesWithRecords: summary.countriesWithRecords,
  countriesWithoutRecords: summary.countriesWithoutRecords,
  indicatorMetadataFieldsMissing: summary.indicatorMetadataFieldsMissing,
  indicatorMissingFieldsByName: summary.indicatorMissingFieldsByName,
  indicatorNumericValuesInvalid: summary.indicatorNumericValuesInvalid,
  indicatorSourceUrlsInvalid: summary.indicatorSourceUrlsInvalid,
  indicatorClassificationsInvalid: summary.indicatorClassificationsInvalid,
  countryRecordsWithEmptyIndicatorLists: summary.countryRecordsWithEmptyIndicatorLists,
  invalidIndicatorCollections: summary.invalidIndicatorCollections,
  duplicateCountryLabels: summary.duplicateCountryLabels,
  normalizedCountryLabelCollisions: summary.normalizedCountryLabelCollisions,
  countryDataKeyNormalizationMismatches: summary.countryDataKeyNormalizationMismatches,
  normalizedOrphanCountryDataKeys: summary.normalizedOrphanCountryDataKeys,
  duplicateIndicatorMeasurements: summary.duplicateIndicatorMeasurements,
  classificationDistribution: summary.classificationDistribution,
  countryEventSlotsWithAtLeastOneIndicator: summary.countryEventSlotsWithAtLeastOneIndicator,
  countryEventSlotsWithoutIndicators: summary.countryEventSlotsWithoutIndicators,
  countryRecordsWithAllDetectedCategories: summary.countryRecordsWithAllDetectedCategories,
  countryRecordsWithCategoryGaps: summary.countryRecordsWithCategoryGaps,
  categoryCoverage: summary.categoryCoverage,
  orphanCountryDataKeys: summary.orphanCountryDataKeys,
  coverageByEvent: summary.coverageByEvent,
  report: "reports/auditoria-catalogo.json"
}, null, 2));

if (process.env.AUDIT_STRICT === "1" && (missingRecords > 0 || missingMetadata > 0 || invalidNumericValues > 0 || invalidSourceUrls > 0 || invalidClassifications > 0 || emptyIndicatorRecords > 0 || invalidIndicatorCollections > 0 || duplicateCountryLabels > 0 || duplicateIndicatorMeasurements > 0 || summary.orphanCountryDataKeys.length > 0)) {
  process.exitCode = 1;
}
