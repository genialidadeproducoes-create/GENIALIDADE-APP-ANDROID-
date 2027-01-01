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
    evidenceId: "EVD-" + id,
    evidenceLocator: "Tabela 1, linha 2",
    normalizationReference: "REGRA-" + id,
    unit: "índice",
    period: "2022",
    source: "Fonte documental de teste",
    sourceUrl: "https://example.org/" + id,
    method: "Método documentado de teste",
    classification: "observado",
    limitations: "Limitação documentada de teste",
    ruleDefinition: "Definição operacional aprovada para teste",
    universe: "Universo delimitado para teste",
    indicatorId: "SERIE-" + id,
    vintage: "vintage teste 2022",
    frequency: "anual",
    direction: "Direção documentada para teste",
    transformation: "Transformação documentada para teste",
    normalizationFormula: "N(x) conforme regra de teste",
    scale: "0 a 100",
    limits: "Limites definidos no cenário de teste",
    outlierPolicy: "Regra de extremos documentada",
    missingDataPolicy: "Regra de faltantes documentada",
    inputHash: "sha256:teste",
    calculationAuthor: "Autor de teste",
    technicalReviewer: "Revisor técnico de teste",
    methodologicalReviewer: "Revisor metodológico de teste",
    reproductionReference: "memoria/calculo/" + id,
    testReference: "teste-reproducao/" + id,
    responsibleApprover: "Aprovador de teste",
    approvalDate: "2026-12-20",
    approvalVersion: "1.0",
    approvalReference: "aprovacao/" + id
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
  assert.match(source, /ruleDefinition:row\.ruleDefinition\|\|""/);
  assert.match(source, /normalizationFormula:row\.normalizationFormula\|\|""/);
  assert.match(source, /methodologicalReviewer:row\.methodologicalReviewer\|\|""/);
  assert.match(source, /approvalReference:row\.approvalReference\|\|""/);
});

test("painel ICEH expõe metadados inválidos e componentes sem entrada para revisão", () => {
  const fs = require("node:fs");
  const source = fs.readFileSync(require.resolve("../app.js"), "utf8");
  assert.match(source, /audit\.invalidComponents/);
  assert.match(source, /audit\.missingComponents/);
  assert.match(source, /Campos pendentes por componente/);
});

test("contrato integrado de ponta a ponta: os módulos permanecem conectados e o ICEH não libera score prematuro", () => {
  const ProjectIntegration = require("../project-integration.js");
  const CausalRecordIntegrity = require("../causal-record.js");
  const ImpactCostIntegrity = require("../impact-cost-integrity.js");
  const snapshot = ProjectIntegration.build({
    catalog: [],
    events: [],
    evidences: [],
    causes: [],
    impacts: [],
    countryStudies: [],
    icehContext: { selected: false },
    master
  }, {
    calculator: { calculateChange },
    impactIntegrity: ImpactCostIntegrity,
    causalIntegrity: CausalRecordIntegrity,
    icehIntegrity: ICEH
  });

  assert.equal(snapshot.status, "INTEGRACAO_COM_PENDENCIAS");
  assert.equal(snapshot.calculator.status, "SEM_LINHA_BASE_EXPLICITA");
  assert.equal(snapshot.causality.status, "PENDENTE_REVISAO");
  assert.equal(snapshot.impacts.status, "PENDENTE_REVISAO");
  assert.equal(snapshot.iceh.status, "PENDENTE_REGRAS_COMPONENTE");
  assert.equal(snapshot.iceh.score, null);
  assert.equal(snapshot.iceh.gatePreserved, true);
  assert.equal(snapshot.panel.eventCount, 0);
  assert.equal(snapshot.panel.evidenceCount, 0);
});

test("contrato integrado: linha de base zero gera variação absoluta, mas percentual indefinido", () => {
  const change = calculateChange({
    baseline: 0,
    observed: 12,
    unit: "unidades",
    baselinePeriod: "2020",
    observedPeriod: "2021",
    source: "Fonte sintética de teste",
    sourceUrl: "https://example.org/zero-baseline",
    method: "Comparação direta em unidade comum",
    limitations: "Cenário sintético; não representa observação histórica."
  });

  assert.equal(change.status, "CALCULADO");
  assert.equal(change.absoluteChange, 12);
  assert.equal(change.percentChange, null);
});

test("contrato integrado: impactos sem evento, órfãos ou com evento duplicado ficam pendentes", () => {
  const ProjectIntegration = require("../project-integration.js");
  const events = [{ id: "event-1" }, { id: "event-duplicate" }, { id: "event-duplicate" }];
  const impacts = [
    { eventId: "event-1" },
    { eventId: "event-missing" },
    { eventId: "event-duplicate" },
    {}
  ];
  const audit = ProjectIntegration.auditEventReferences(events, impacts, []);
  assert.equal(audit.status, "PENDENTE_REFERENCIAS_EVENTO");
  assert.deepEqual(audit.duplicateEventIds, ["event-duplicate"]);
  assert.deepEqual(audit.issues.map(item => item.reason), [
    "EVENTO_INEXISTENTE", "EVENTO_AMBIGUO", "EVENT_ID_AUSENTE"
  ]);
});

test("contrato integrado: referência válida de evento permanece consistente", () => {
  const ProjectIntegration = require("../project-integration.js");
  const audit = ProjectIntegration.auditEventReferences(
    [{ id: "event-2008" }],
    [{ eventId: "event-2008" }],
    [{ eventId: "event-2008" }]
  );
  assert.equal(audit.status, "REFERENCIAS_EVENTO_CONSISTENTES");
  assert.equal(audit.issues.length, 0);
});


test("contrato integrado: impacto pode referenciar evento do catálogo histórico", () => {
  const ProjectIntegration = require("../project-integration.js");
  const CausalRecordIntegrity = require("../causal-record.js");
  const ImpactCostIntegrity = require("../impact-cost-integrity.js");
  const result = ProjectIntegration.build({
    catalog: [{ id: "catalog-event-2008", title: "Crise histórica" }],
    events: [],
    impacts: [{ eventId: "catalog-event-2008" }],
    causes: [],
    master
  }, {
    calculator: { calculateChange },
    impactIntegrity: ImpactCostIntegrity,
    causalIntegrity: CausalRecordIntegrity,
    icehIntegrity: ICEH
  });

  assert.equal(result.eventReferences.status, "REFERENCIAS_EVENTO_CONSISTENTES");
  assert.equal(result.eventReferences.eventCount, 0);
  assert.equal(result.eventReferences.catalogEventCount, 1);
  assert.equal(result.eventReferences.issues.length, 0);
});

test("contrato integrado: cadastro local prevalece sobre colisão no catálogo conforme o resolvedor do app", () => {
  const ProjectIntegration = require("../project-integration.js");
  const audit = ProjectIntegration.auditEventReferences(
    [{ id: "event-local" }],
    [{ eventId: "event-local" }],
    [],
    [{ id: "event-local" }, { id: "event-local" }]
  );

  assert.equal(audit.status, "REFERENCIAS_EVENTO_CONSISTENTES");
  assert.deepEqual(audit.duplicateEventIds, []);
  assert.equal(audit.issues.length, 0);
});

test("contrato integrado: duplicidade no catálogo sem cadastro local permanece ambígua", () => {
  const ProjectIntegration = require("../project-integration.js");
  const audit = ProjectIntegration.auditEventReferences(
    [],
    [{ eventId: "catalog-duplicate" }],
    [],
    [{ id: "catalog-duplicate" }, { id: "catalog-duplicate" }]
  );

  assert.equal(audit.status, "PENDENTE_REFERENCIAS_EVENTO");
  assert.deepEqual(audit.duplicateEventIds, ["catalog-duplicate"]);
  assert.equal(audit.issues[0].reason, "EVENTO_AMBIGUO");
});


test("contrato integrado: cadastro de pesos R1–R5 e F1–F6 coincide com a Versão-Mestre sem deriva", () => {
  require("../project-integrated-core.js");
  const Core = globalThis.ProjectIntegratedCore;
  const integrity = ICEH.getSpecification();
  const expectedIds = ["R1","R2","R3","R4","R5","F1","F2","F3","F4","F5","F6"];
  assert.deepEqual(Core.COMPONENTS.map(item => item.id), expectedIds);
  assert.deepEqual(integrity.components.map(item => item.id), expectedIds);

  for (let index = 0; index < expectedIds.length; index += 1) {
    const core = Core.COMPONENTS[index];
    const masterItem = integrity.components[index];
    assert.equal(core.block, index < 5 ? "R" : "F");
    assert.equal(core.overallWeight, index < 5 ? 0.1 : 1 / 12);
    assert.equal(core.withinBlockWeight, index < 5 ? 0.2 : 1 / 6);
    assert.equal(masterItem.numerator, 1);
    assert.equal(masterItem.denominator, index < 5 ? 10 : 12);
  }

  const exactR = integrity.components.slice(0, 5).reduce((sum, item) => sum + item.numerator / item.denominator, 0);
  const exactF = integrity.components.slice(5).reduce((sum, item) => sum + item.numerator / item.denominator, 0);
  assert.ok(Math.abs(exactR - 0.5) < 1e-12);
  assert.ok(Math.abs(exactF - 0.5) < 1e-12);
  assert.ok(Math.abs(exactR + exactF - 1) < 1e-12);
});

test("contrato integrado: tabela-mestre mantém onze componentes visíveis e nenhum agregado prematuro", () => {
  require("../project-integrated-core.js");
  const Core = globalThis.ProjectIntegratedCore;
  const workspace = Core.emptyWorkspace();
  const table = Core.buildIcehMasterResultsTable(workspace, {}, { mode: "synthetic_test", fixtureId: "empty-contract" });

  assert.equal(table.componentCountExpected, 11);
  assert.equal(table.rows.length, 11);
  assert.equal(table.calculationStatus, "blocked");
  assert.deepEqual(table.aggregate, { R: null, F: null, ICEH: null });
  assert.ok(table.rows.every(row => row.includedInScore === false));
  assert.ok(table.rows.every(row => row.weightedContribution === null));
  assert.ok(table.rows.every(row => row.status === "missing"));
});


test("contrato integrado: proxy_estimate é bloqueado e não pode entrar no cálculo ICEH", () => {
  require("../project-integrated-core.js");
  const Core = globalThis.ProjectIntegratedCore;
  const workspace = Core.emptyWorkspace();
  workspace.icehInputs.push({
    id: "input-r1-proxy",
    componentId: "R1",
    value: 12,
    valueBasis: "normalized",
    unit: "índice",
    period: "2022",
    method: "método sintético",
    dataClass: "proxy_estimate",
    status: "validated",
    sourceId: null,
    evidenceId: null,
    specificationVersion: "test-1",
    normalizationVersion: "test-1",
    definitionApproved: true
  });
  const assessment = Core.assessIceh(
    workspace,
    { approved: true, version: "test-1", specificationId: "test-master", componentSpecifications: [] },
    { mode: "synthetic_test", fixtureId: "proxy-estimate-must-block" }
  );
  assert.equal(assessment.status, "blocked");
  assert.equal(assessment.score, null);
  assert.ok(assessment.blockers.includes(
    "R1: classe de dado ausente ou não elegível para cálculo; proxy_estimate não é aceito."
  ));
  assert.equal(assessment.canPersist, false);
  assert.equal(assessment.canPublish, false);
});
