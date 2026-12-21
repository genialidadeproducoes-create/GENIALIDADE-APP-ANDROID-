"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");

const { calculateChange } = require("../consequence-calculator.js");
const { assess, analyzeOverlap } = require("../impact-cost-integrity.js");
const ICEH = require("../iceh-integrity.js");

const master = ICEH.getTrustedMasterReference();

function completeComponent(id) {
  return {
    value: 100,
    normalized: true,
    validation: "Validado",
    evidence: "EVD-" + id,
    normalizationReference: "REGRA-" + id,
    unit: "índice",
    period: "2022",
    source: "Fonte documental de teste",
    sourceUrl: "https://example.org/" + id,
    method: "Método documentado de teste",
    classification: "observado",
    limitations: "Limitação documentada de teste"
  };
}

function allComponents() {
  return Object.fromEntries(
    ICEH.getSpecification().components.map(item => [item.id, completeComponent(item.id)])
  );
}

test("contrato integrado: a Calculadora produz variação rastreável sem criar score ICEH", () => {
  const change = calculateChange({
    baseline: 100,
    observed: 80,
    unit: "índice",
    baselinePeriod: "2007",
    observedPeriod: "2008",
    source: "Fonte oficial de teste",
    sourceUrl: "https://example.org/series",
    method: "Comparação direta entre períodos equivalentes",
    limitations: "Variação não demonstra causalidade isoladamente."
  });

  assert.equal(change.status, "CALCULADO");
  assert.equal(change.absoluteChange, -20);
  assert.equal(change.percentChange, -20);
  assert.equal(Object.hasOwn(change, "score"), false);
  assert.equal(Object.hasOwn(change, "iceh"), false);
});

test("contrato integrado: custos completos continuam sujeitos a revisão e sobreposição", () => {
  const first = {
    id: "impact-1",
    eventId: "event-2008",
    category: "PERDA_DE_PRODUCAO",
    description: "Perda de produção — registro de teste",
    value: 100,
    unit: "milhões de USD",
    period: "2008",
    scope: "País e período de teste",
    source: "Fonte documental de teste",
    sourceUrl: "https://example.org/impact-1",
    method: "Método de teste",
    limitations: "Registro sintético, não é dado histórico",
    overlapGroup: "event-2008|production|2008"
  };
  const second = {
    ...first,
    id: "impact-2",
    category: "CUSTO_FISCAL",
    value: 40
  };

  const review = assess(first);
  const overlaps = analyzeOverlap([first, second]);

  assert.equal(review.status, "COMPLETO_PARA_REVISAO");
  assert.equal(review.validated, false);
  assert.equal(overlaps.length, 1);
  assert.deepEqual(overlaps[0].records, ["impact-1", "impact-2"]);
  assert.equal(Object.hasOwn(overlaps[0], "total"), false);
});

test("contrato integrado: entradas preenchidas não liberam ICEH enquanto as regras dos 11 componentes estiverem pendentes", () => {
  const result = ICEH.evaluate({ master, components: allComponents() });
  const expected = ICEH.getSpecification().components.map(item => item.id);

  assert.equal(result.status, "PENDENTE_REGRAS_COMPONENTE");
  assert.equal(result.score, null);
  assert.deepEqual(result.pendingRuleComponents, expected);
  assert.equal(result.masterVersion, "ICEH-MESTRE-1.0");
});

test("contrato integrado: falha de metadados na Calculadora não pode alimentar componente ICEH", () => {
  const change = calculateChange({
    baseline: 100,
    observed: 80,
    unit: "índice",
    baselinePeriod: "2007",
    observedPeriod: "2008",
    source: "Fonte sem URL",
    sourceUrl: "",
    method: "Método informado",
    limitations: "Limitação informada"
  });
  const result = ICEH.evaluate({
    master,
    components: { R1: { value: change.percentChange, validation: "Validado" } }
  });

  assert.equal(change.status, "PENDENTE");
  assert.equal(result.status, "PENDENTE_REGRAS_COMPONENTE");
  assert.equal(result.score, null);
  assert.equal(result.missingComponents.length, 11);
  assert.ok(result.missingComponents.includes("R1"));
});

test("ponte de candidatos ICEH envia ID documental, não o localizador textual como evidência", () => {
  const fs = require("node:fs");
  const source = fs.readFileSync(require.resolve("../app.js"), "utf8");
  assert.match(source, /evidence:row\.evidenceId\|\|""/);
  assert.match(source, /evidenceId:row\.evidenceId\|\|""/);
  assert.match(source, /evidenceLocator:row\.evidence\|\|""/);
});
