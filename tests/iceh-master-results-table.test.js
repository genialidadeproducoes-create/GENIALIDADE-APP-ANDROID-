"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
require("../integrated-core.js");
const Core = globalThis.ProjectIntegratedCore;
const TEST_EXECUTION = Object.freeze({ mode: "synthetic_test", fixtureId: "ICEH-APP-TABLE-SYNTHETIC-001" });

function makeWorkspace(status = "candidate", value = 100) {
  const workspace = Core.emptyWorkspace();
  for (const component of Core.COMPONENTS) {
    const sourceId = "source-" + component.id;
    const evidenceId = "evidence-" + component.id;
    workspace.sources.push({
      id: sourceId,
      title: "Fonte sintética " + component.id,
      kind: "test",
      responsible: "Responsável sintético",
      url: "https://example.org/source-" + component.id,
      locator: "Registro sintético exclusivo de teste"
    });
    workspace.evidences.push({
      id: evidenceId,
      title: "Evidência sintética " + component.id,
      locator: "Tabela de teste",
      claim: "Cenário sintético exclusivo de teste",
      sourceId,
      dataClass: "observed"
    });
    workspace.icehInputs.push({
      id: "input-" + component.id,
      componentId: component.id,
      value,
      status,
      sourceId,
      evidenceId,
      unit: "índice sintético",
      period: "2022 (teste)",
      method: "Método sintético de teste",
      dataClass: "observed",
      normalizationVersion: "normalizacao-teste-1",
      specificationVersion: "spec-teste-1",
      valueBasis: "normalized",
      definitionApproved: status === "validated"
    });
  }
  return workspace;
}

function makeApprovedMethodology(workspace) {
  return {
    approved: true,
    version: "1.0",
    specificationId: "ICEH-SPEC-TEST-1",
    componentSpecifications: Core.COMPONENTS.map(component => {
      const row = workspace.icehInputs.find(item => item.componentId === component.id);
      return {
        componentId: component.id,
        version: "spec-teste-1",
        definition: "Definição sintética exclusiva de teste",
        unit: row.unit,
        direction: "higher_is_worse",
        limits: "0 a 100 (teste)",
        scale: "0 a 100 (teste)",
        normalization: row.normalizationVersion,
        sourceId: row.sourceId,
        evidenceId: row.evidenceId,
        approvedBy: "Revisor de teste",
        approvedAt: "2026-12-22T00:00:00Z",
        status: "approved"
      };
    })
  };
}

test("Tabela-Mestre sempre apresenta os 11 componentes e preserva ausências como null", () => {
  const table = Core.buildIcehMasterResultsTable(Core.emptyWorkspace(), { approved: true, version: "1.0" });
  assert.equal(table.rows.length, 11);
  assert.equal(table.componentCountExpected, 11);
  assert.equal(table.aggregate.R, null);
  assert.equal(table.aggregate.F, null);
  assert.equal(table.aggregate.ICEH, null);
  assert.ok(table.rows.every(row => row.resultValue === null && row.weightedContribution === null));
});

test("valores candidatos são preservados, mas não entram no agregado nem recebem contribuição", () => {
  const workspace = makeWorkspace("candidate", 42.5);
  workspace.sources[0].url = "https://example.org/source-1";
  workspace.evidences[0].locator = "p. 12, tabela 3";
  workspace.icehInputs[0].sourceUrl = "https://example.org/source-1";
  workspace.icehInputs[0].originalEvidenceId = "DOC-EVD-001";
  workspace.icehInputs[0].evidenceLocator = "p. 12, tabela 3";
  const table = Core.buildIcehMasterResultsTable(workspace, { approved: true, version: "1.0" });
  assert.equal(table.rows.length, 11);
  assert.equal(table.rows.find(row => row.componentId === "R1").resultValue, 42.5);
  assert.equal(table.rows.find(row => row.componentId === "R1").status, "present_blocked");
  const r1 = table.rows.find(row => row.componentId === "R1");
  assert.equal(r1.weightedContribution, null);
  assert.equal(r1.sourceUrl, "https://example.org/source-1");
  assert.equal(r1.evidenceReferenceId, "DOC-EVD-001");
  assert.equal(r1.evidenceLocator, "p. 12, tabela 3");
  assert.equal(table.aggregate.ICEH, null);
  assert.equal(table.calculationStatus, "blocked");
});

test("Tabela-Mestre recupera URL da fonte e localizador da evidência vinculada", () => {
  const workspace = makeWorkspace("candidate", 18);
  delete workspace.icehInputs[0].sourceUrl;
  delete workspace.icehInputs[0].evidenceLocator;
  workspace.sources[0].url = "https://example.org/registro-primario";
  workspace.icehInputs[0].sourceId = null;
  const table = Core.buildIcehMasterResultsTable(workspace, { approved: true, version: "1.0" });
  const r1 = table.rows.find(row => row.componentId === "R1");
  assert.equal(r1.sourceId, "source-R1");
  assert.equal(r1.sourceTitle, "Fonte sintética R1");
  assert.equal(r1.sourceUrl, "https://example.org/registro-primario");
  assert.equal(r1.evidenceTitle, "Evidência sintética R1");
  assert.equal(r1.evidenceLocator, "Tabela de teste");
  assert.equal(r1.weightedContribution, null);
  assert.equal(table.aggregate.ICEH, null);
});

test("fixture sintética validada confere os onze componentes mas não produz score nem contribuição persistível", () => {
  const workspace = makeWorkspace("validated", 100);
  const table = Core.buildIcehMasterResultsTable(workspace, makeApprovedMethodology(workspace), TEST_EXECUTION);
  assert.equal(table.calculationStatus, "test_only");
  assert.equal(table.aggregate.R, null);
  assert.equal(table.aggregate.F, null);
  assert.equal(table.aggregate.ICEH, null);
  assert.equal(table.rows.find(row => row.componentId === "R1").weightedContribution, null);
  assert.equal(table.rows.find(row => row.componentId === "F1").weightedContribution, null);
  assert.equal(table.rows.find(row => row.componentId === "R1").includedInScore, false);
});

test("execução empírica candidata permanece bloqueada até a aprovação G1-G6", () => {
  const workspace = makeWorkspace("validated", 100);
  const result = Core.assessIceh(workspace, makeApprovedMethodology(workspace), {
    mode: "empirical_candidate", caseId: "UKR-2022", runId: "UNAPPROVED-APP-001"
  });
  assert.equal(result.status, "blocked");
  assert.equal(result.score, null);
  assert.equal(result.canPersist, false);
  assert.equal(result.canPublish, false);
  assert.ok(result.blockers.some(item => item.includes("G1–G6")));
});

test("núcleo ICEH rejeita divergência entre a fonte da entrada e a fonte da evidência", () => {
  const workspace = makeWorkspace("validated", 100);
  workspace.sources.push({ ...workspace.sources[0], id: "source-other", title: "Outra fonte" });
  workspace.evidences[0].sourceId = "source-other";
  const result = Core.assessIceh(workspace, makeApprovedMethodology(workspace), TEST_EXECUTION);
  assert.equal(result.status, "blocked");
  assert.equal(result.score, null);
  assert.ok(result.blockers.some(item => item.includes("fonte da entrada diverge da fonte da evidência")));
  assert.ok(result.blockers.some(item => item.includes("fonte da especificação diverge da fonte da evidência")));
});

test("componente duplicado bloqueia o agregado e fica explícito nos bloqueios", () => {
  const workspace = makeWorkspace("validated", 100);
  workspace.icehInputs.push({ ...workspace.icehInputs[0], id: "input-R1-duplicate", value: 90 });
  const table = Core.buildIcehMasterResultsTable(workspace, makeApprovedMethodology(workspace), TEST_EXECUTION);
  assert.equal(table.calculationStatus, "blocked");
  assert.equal(table.aggregate.ICEH, null);
  assert.ok(table.blockers.includes("Componente duplicado: R1"));
});

test("resultados históricos preliminares aparecem em campo separado e não alteram o score", () => {
  const methodology = {
    approved: true,
    version: "1.0",
    preliminaryResults: [
      { component: "R4", parameter: "U4", displayValue: "86,88/100", status: "PRELIMINAR_NAO_VALIDADO", description: "Teste histórico", limitations: "Não validado" },
      { component: "F1", parameter: "U6", displayValue: "100/100", status: "PRELIMINAR_NAO_VALIDADO", description: "Teste histórico", limitations: "Não validado" }
    ],
    preliminarySource: { id: "DOC-ICEH-003", title: "Matriz de rastreabilidade", url: "https://example.org/matriz" }
  };
  const table = Core.buildIcehMasterResultsTable(Core.emptyWorkspace(), methodology);
  const r4 = table.rows.find(row => row.componentId === "R4");
  assert.equal(r4.preliminaryResult, "86,88/100");
  assert.equal(r4.preliminaryStatus, "PRELIMINAR_NAO_VALIDADO");
  assert.equal(r4.preliminarySourceId, "DOC-ICEH-003");
  assert.equal(r4.resultValue, null);
  assert.equal(r4.weightedContribution, null);
  assert.equal(table.aggregate.ICEH, null);
  assert.equal(table.rows.find(row => row.componentId === "R1").preliminaryResult, null);
});

test("CSV exporta as 11 linhas, metadados, preliminares e bloqueios sem inventar agregado", () => {
  const table = Core.buildIcehMasterResultsTable(Core.emptyWorkspace(), {
    approved: true,
    version: "1.0",
    preliminaryResults: [{ component: "R4", parameter: "U4", displayValue: "86,88/100", status: "PRELIMINAR_NAO_VALIDADO", description: "Histórico", limitations: "Pendente" }],
    preliminarySource: { id: "DOC-ICEH-003", title: "Matriz histórica", url: "https://example.org/matriz" },
    preliminaryContext: { eventTitle: "Guerra na Ucrânia", country: "Ucrânia", period: "2022" },
    candidateContext: { eventId: "event-1", eventTitle: "Evento de teste", country: "Brasil", period: "2022" }
  });
  const csv = Core.icehMasterResultsToCsv(table);
  assert.ok(csv.startsWith("\uFEFF"));
  assert.match(csv, /Guerra na Ucrânia/);
  assert.match(csv, /Evento de teste/);
  assert.match(csv, /86,88\/100/);
  assert.match(csv, /DOC-ICEH-003/);
  assert.match(csv, /Agregado ICEH/);
  assert.equal(table.aggregate.ICEH, null);
});

test("interface do aplicativo apresenta a tabela e separa preliminares históricos", () => {
  const fs = require("node:fs");
  const app = fs.readFileSync(require.resolve("../app.js"), "utf8");
  const html = fs.readFileSync(require.resolve("../index.html"), "utf8");
  assert.match(app, /function buildIcehMasterTableForSelectedContext/);
  assert.match(app, /valueBasis:row\.normalized===true&&row\.valueBasis==="normalized"\?"normalized":null/);
  assert.doesNotMatch(app, /valueBasis:row\.classification/);
  assert.match(app, /approved:!!master&&specification\.calculationEnabled===true/);
  assert.match(app, /specificationId:specification\.specificationId\|\|null/);
  assert.match(app, /componentSpecifications:specification\.componentSpecifications\|\|\[\]/);
  assert.match(app, /function renderIcehMasterResults/);
  assert.match(app, /candidateContext\.addEventListener\("change",initIcehIntegrity\)/);
  assert.match(app, /dataset\.icehContextRefresh="true"/);
  assert.match(app, /Resultados preliminares históricos permanecem em seção separada/);
  assert.match(app, /Método, base e versões/);
  assert.match(app, /row\.specificationVersion/);
  assert.match(app, /row\.evidenceId/);
  assert.match(app, /row\.sourceId/);
  assert.match(app, /preliminaryResults:specification\.preliminaryResults/);
  assert.match(app, /Resultado histórico preliminar \(não validado\)/);
  assert.match(app, /icehMasterResultsToCsv/);
  assert.match(app, /icehMasterExportCsv/);
  assert.match(app, /preliminaryContextLabel/);
  assert.match(app, /Contexto dos preliminares históricos/);
  assert.match(html, /id="icehMasterResults"/);
  assert.ok(html.indexOf('id="icehCandidateContext"') < html.indexOf('id="icehMasterResults"'));
  assert.ok(html.indexOf('id="icehMasterResults"') < html.indexOf('id="icehCandidateRegistry"'));
});


test("CSV neutraliza textos que poderiam ser interpretados como fórmulas de planilha", () => {
  const workspace = makeWorkspace("candidate", 12);
  workspace.sources[0].title = "=HYPERLINK(1,1)";
  workspace.evidences[1].title = "+CMD";
  workspace.icehInputs[2].sourceUrl = "@SUM(1,1)";
  const table = Core.buildIcehMasterResultsTable(workspace, { approved: true, version: "1.0" });
  const csv = Core.icehMasterResultsToCsv(table);
  const prefix = String.fromCharCode(34, 39);
  assert.ok(csv.includes(prefix + "=HYPERLINK"));
  assert.ok(csv.includes(prefix + "+CMD"));
  assert.ok(csv.includes(prefix + "@SUM"));
  assert.ok(csv.includes(String.fromCharCode(34) + "12" + String.fromCharCode(34)));
});


test("núcleo integrado exige metadados canônicos e URL segura para cada fonte SRC", () => {
  const missingResponsible = makeWorkspace();
  missingResponsible.sources[0].responsible = " ";
  assert.throws(
    () => Core.validateWorkspace(missingResponsible),
    /Fonte SRC sem metadado obrigatório: responsible/
  );

  const invalidUrl = makeWorkspace();
  invalidUrl.sources[0].url = "javascript:alert(1)";
  assert.throws(
    () => Core.validateWorkspace(invalidUrl),
    /URL HTTP\(S\) inválida em fonte SRC/
  );

  const credentialUrl = makeWorkspace();
  credentialUrl.sources[0].url = "https://usuario:senha@example.org/fonte";
  assert.throws(
    () => Core.validateWorkspace(credentialUrl),
    /URL HTTP\(S\) inválida em fonte SRC/
  );
});

test("núcleo integrado rejeita classe epistemológica fora do vocabulário EVD canônico", () => {
  const workspace = makeWorkspace();
  workspace.evidences[0].dataClass = "observado-sem-definição";
  assert.throws(
    () => Core.validateWorkspace(workspace),
    /Classificação epistemológica da evidência inválida/
  );
});
