"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const source = fs.readFileSync(path.join(__dirname, "..", "integrated-core.js"), "utf8");
const context = {};
vm.runInNewContext(source, context);
const core = context.ProjectIntegratedCore;
assert.ok(core, "integrated domain core must load");
function completeWorkspace() {
  const data = core.emptyWorkspace();
  data.events.push({ id: "event-1", title: "Evento controlado" });
  data.sources.push({ id: "source-1", title: "Fonte oficial", kind: "documento" });
  data.evidences.push({ id: "evidence-1", title: "Evidência delimitada", locator: "Tabela 1, p. 2", claim: "Afirmação documentada", dataClass: "observed", sourceId: "source-1" });
  for (const component of core.COMPONENTS) data.icehInputs.push({
    id: "input-" + component.id, componentId: component.id, value: 1,
    status: "validated", sourceId: "source-1", evidenceId: "evidence-1",
    unit: "unidade aprovada", period: "período aprovado", method: "método aprovado",
    normalizationVersion: "normalização aprovada", definitionApproved: true, dataClass: "observed"
  });
  return data;
}
test("workspace initializes every integrated domain collection", () => {
  const data = core.emptyWorkspace();
  assert.deepEqual(Array.from(Object.keys(data)), Array.from(core.COLLECTIONS));
});
test("evidence requires a source, locator and bounded claim", () => {
  const data = completeWorkspace(); data.evidences[0].sourceId = "missing";
  assert.throws(() => core.validateWorkspace(data), /Referência de fonte/);
  const other = completeWorkspace(); other.evidences[0].locator = "";
  assert.throws(() => core.validateWorkspace(other), /localizador/);
});
test("evidence rejects unrecognized epistemic classifications", () => { const data = completeWorkspace(); data.evidences[0].dataClass = "invented"; assert.throws(() => core.validateWorkspace(data), /Classificação epistemológica/); });
test("many-to-many relationships require explicit endpoints, roles and supporting evidence", () => {
  const data = completeWorkspace();
  data.relationships.push({id:"rel-1",fromType:"event",fromId:"event-1",toType:"evidence",toId:"evidence-1",role:"supports",evidenceId:"evidence-1"});
  assert.equal(core.validateWorkspace(data).relationships.length, 1);
  data.relationships[0].toId = "missing";
  assert.throws(() => core.validateWorkspace(data), /Referência de destino/);
});
test("causal links can target consequence cases and ICEH inputs with supporting evidence", () => {\n  const data = completeWorkspace();\n  data.consequenceCases.push({id:"case-1",eventId:"event-1",origin:"human",period:"2022",impactType:"loss"});\n  data.relationships.push({id:"rel-case",fromType:"event",fromId:"event-1",toType:"consequenceCase",toId:"case-1",role:"resulted_in",evidenceId:"evidence-1"});\n  data.relationships.push({id:"rel-iceh",fromType:"evidence",fromId:"evidence-1",toType:"icehInput",toId:"input-R1",role:"supports_component",evidenceId:"evidence-1"});\n  assert.equal(core.validateWorkspace(data).relationships.length,2);\n  data.relationships[0].toId="missing-case";\n  assert.throws(() => core.validateWorkspace(data), /Referência de destino/);\n});\ntest("causal agents require a name, category and documented role", () => { const data = completeWorkspace(); data.agents.push({id:"agent-1",name:"Instituição A",kind:"organization",role:"decision maker"}); assert.equal(core.validateWorkspace(data).agents.length,1); data.agents[0].role=""; assert.throws(() => core.validateWorkspace(data), /Agente sem nome/); });
test("indicators require a source, evidence, unit, period and method", () => {
  const data = completeWorkspace();
  data.indicators.push({id:"indicator-1",name:"Produção",value:10,unit:"índice",period:"2022",method:"série oficial",sourceId:"source-1",evidenceId:"evidence-1",dataClass:"observed"});
  assert.equal(core.validateWorkspace(data).indicators.length,1);
  data.indicators[0].evidenceId = "missing";
  assert.throws(() => core.validateWorkspace(data), /Referência do indicador/);
});
test("incidents require an explicit detection date and status", () => {
  const data = completeWorkspace();
  data.incidents.push({id:"incident-1",title:"Falha de validação",status:"open",detectedAt:"2026-12-21T10:00"});
  assert.equal(core.validateWorkspace(data).incidents.length,1);
  data.incidents[0].detectedAt = "";
  assert.throws(() => core.validateWorkspace(data), /Incidente sem título/);
});
test("consequence cases distinguish human, natural and mixed origins", () => {
  const data = completeWorkspace();
  data.consequenceCases.push({id:"case-1",eventId:"event-1",origin:"natural",period:"2022",impactType:"economic loss"});
  assert.equal(core.validateWorkspace(data).consequenceCases[0].origin, "natural");
  data.consequenceCases[0].origin = "unknown";
  assert.throws(() => core.validateWorkspace(data), /Origem do acontecimento/);
});
test("superseded ICEH input revisions remain in history without counting as active duplicates", () => { const data = completeWorkspace(); data.icehInputs.push({...data.icehInputs[0], id:"input-R1-old", status:"superseded", revision:1}); const result = core.assessIceh(data, {approved:true,version:"1.0"}); assert.equal(result.componentsPresent, 11); assert.equal(result.blockers.some(x => x.includes("Componente duplicado: R1")), false); });
test("ICEH remains blocked when methodology approval is missing", () => {
  const result = core.assessIceh(completeWorkspace(), {approved:false,version:"draft"});
  assert.equal(result.status, "blocked"); assert.equal(result.score, null);
  assert.ok(result.blockers.some(x => x.includes("Versão metodológica aprovada")));
});
test("ICEH never converts missing components or values to zero", () => {
  const data = completeWorkspace(); data.icehInputs = data.icehInputs.filter(x => x.componentId !== "F6");
  const result = core.assessIceh(data, {approved:true,version:"1.0"});
  assert.equal(result.status, "blocked"); assert.equal(result.score, null);
  assert.ok(result.blockers.some(x => x.includes("F6: entrada ausente")));
  const other = completeWorkspace(); other.icehInputs.find(x => x.componentId === "R2").value = null;
  const missing = core.assessIceh(other, {approved:true,version:"1.0"});
  assert.equal(missing.score, null); assert.ok(missing.blockers.some(x => x.includes("R2: valor ausente")));
});
test("ICEH requires source, evidence, unit, period, method and approved definition", () => {
  const data = completeWorkspace(); data.icehInputs[0].evidenceId = "";
  data.icehInputs[1].definitionApproved = false; data.icehInputs[2].unit = ""; data.icehInputs[3].dataClass = "hypothesis";
  const result = core.assessIceh(data, {approved:true,version:"1.0"});
  assert.equal(result.score, null);
  assert.ok(result.blockers.some(x => x.includes("R1: evidência rastreável ausente")));
  assert.ok(result.blockers.some(x => x.includes("R2: definição individual não aprovada")));
  assert.ok(result.blockers.some(x => x.includes("R3: unidade")));
  assert.ok(result.blockers.some(x => x.includes("R4: classe de dado")));
});
test("approved complete controlled inputs preserve exact master weights and formula", () => {
  const result = core.assessIceh(completeWorkspace(), {approved:true,version:"1.0-approved"});
  assert.equal(result.status, "calculated_in_controlled_run");
  assert.ok(Math.abs(result.R - 0.5) < 1e-12);
  assert.ok(Math.abs(result.F - 0.5) < 1e-12);
  assert.ok(Math.abs(result.score - 0.5) < 1e-12);
  assert.equal(result.componentsPresent, 11);
  assert.equal(core.COMPONENTS.find(x => x.id === "R1").withinBlockWeight, 0.1);
  assert.equal(core.COMPONENTS.find(x => x.id === "F1").withinBlockWeight, 1/12);
});
test("panel never publishes an ICEH score while the method is blocked", () => {
  const summary = core.panelSummary(completeWorkspace(), {approved:false});
  assert.equal(summary.icehStatus, "blocked"); assert.equal(summary.icehScore, null);
  assert.ok(summary.icehBlockers.length > 0);
});
