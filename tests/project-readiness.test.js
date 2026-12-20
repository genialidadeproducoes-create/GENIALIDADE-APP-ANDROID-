"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { summarize } = require("../project-readiness.js");
const { calculateChange } = require("../consequence-calculator.js");
const { assess: assessCausal } = require("../causal-record.js");
const { assess: assessImpact, analyzeOverlap } = require("../impact-cost-integrity.js");

const indicator = {
  baselineValue: 100,
  value: 120,
  unit: "índice",
  baselinePeriod: "2007",
  period: "2009",
  source: "Fonte oficial",
  url: "https://example.org/series",
  method: "Comparação direta",
  limitations: "Não demonstra causalidade isoladamente."
};

const causal = {
  eventId: "event-1",
  agent: "Instituição",
  action: "Decisão documentada",
  mechanism: "Canal de transmissão",
  sequence: "Sequência descrita",
  affected: "Setores afetados",
  counterfactual: "Cenário alternativo",
  competingFactors: "Fatores concorrentes",
  attributionMethod: "Método descrito",
  evidence: "Relatório",
  sourceUrl: "https://example.org/evidence",
  period: "2008–2009",
  limitations: "Limitações conhecidas"
};

const impact = {
  eventId: "event-1",
  category: "DANO_FISICO_DIRETO",
  description: "Dano documentado",
  value: 100,
  unit: "milhões de USD",
  period: "2022",
  scope: "Região avaliada",
  source: "Relatório técnico",
  sourceUrl: "https://example.org/damage",
  method: "Método declarado",
  limitations: "Estimativa sujeita a revisão",
  overlapGroup: "event-1|assets|2022"
};

const dependencies = {
  calculator: { calculateChange },
  causalIntegrity: { assess: assessCausal },
  impactIntegrity: { assess: assessImpact, analyzeOverlap }
};

test("separa linha de base ausente de comparação calculável", () => {
  const result = summarize({
    indicators: [indicator, { name: "Sem base", value: 12, unit: "pontos" }],
    ...dependencies
  });

  assert.deepEqual(result.comparisons, {
    total: 2,
    baselineAvailable: 1,
    baselineMissing: 1,
    calculable: 1,
    pending: 1,
    metadataPending: 0
  });
});

test("mantém comparação pendente quando há linha de base, mas faltam metadados", () => {
  const result = summarize({
    indicators: [{ ...indicator, url: "", source: "" }],
    ...dependencies
  });

  assert.equal(result.comparisons.baselineAvailable, 1);
  assert.equal(result.comparisons.calculable, 0);
  assert.equal(result.comparisons.metadataPending, 1);
});

test("registra cadeias causais completas apenas para revisão, nunca validadas", () => {
  const result = summarize({
    causes: [causal, { ...causal, counterfactual: "" }],
    ...dependencies
  });

  assert.deepEqual(result.causalRecords, {
    total: 2,
    completeForReview: 1,
    pending: 1,
    validated: 0
  });
});

test("registra impactos completos para revisão e sinaliza sobreposição sem somar valores", () => {
  const result = summarize({
    impacts: [impact, { ...impact, id: "impact-2", description: "Outro registro do mesmo grupo", value: 80 }],
    ...dependencies
  });

  assert.deepEqual(result.impactRecords, {
    total: 2,
    completeForReview: 2,
    pending: 0,
    possibleOverlapGroups: 1,
    validated: 0
  });
  assert.match(result.note, /revisão humana/);
});

test("entradas ausentes ou não array são tratadas como coleções vazias sem erro", () => {
  const result = summarize({
    indicators: null,
    causes: {},
    impacts: undefined,
    ...dependencies
  });

  assert.equal(result.comparisons.total, 0);
  assert.equal(result.causalRecords.total, 0);
  assert.equal(result.impactRecords.total, 0);
});
