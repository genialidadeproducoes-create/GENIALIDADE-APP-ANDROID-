"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { validateBackupData } = require("../backup-validation.js");

test("legacy backups receive empty integrated collections without losing old records", () => {
  const legacy = {
    events: [{ id: "event-1", title: "Crise histórica" }],
    evidences: [{ id: "source-1", title: "Fonte", kind: "Documento oficial" }],
    causes: [], impacts: [], assessments: [], countryStudies: []
  };
  const restored = validateBackupData(legacy, []);
  assert.equal(restored.events[0].title, "Crise histórica");
  assert.deepEqual(restored.evidenceClaims, []);
  assert.deepEqual(restored.icehInputs, []);
  assert.deepEqual(restored.consequenceCases, []);
  assert.deepEqual(restored.relationships, []);
});

test("documentary claims must reference an existing source", () => {
  const data = {
    events: [], evidences: [], causes: [], impacts: [], assessments: [], countryStudies: [],
    evidenceClaims: [{ id: "claim-1", sourceId: "missing-source" }]
  };
  assert.throws(() => validateBackupData(data, []), /fonte inexistente/);
});

test("ICEH inputs must preserve source and evidence references", () => {
  const data = {
    events: [], evidences: [{ id: "source-1", title: "Fonte", kind: "Documento oficial" }],
    causes: [], impacts: [], assessments: [], countryStudies: [],
    evidenceClaims: [{ id: "claim-1", sourceId: "source-1" }],
    icehInputs: [{ id: "input-1", sourceId: "source-1", evidenceId: "claim-1" }]
  };
  const restored = validateBackupData(data, []);
  assert.equal(restored.icehInputs[0].evidenceId, "claim-1");
  const invalid = { ...data, icehInputs: [{ id: "input-2", sourceId: "source-1", evidenceId: "missing-claim" }] };
  assert.throws(() => validateBackupData(invalid, []), /evidência inexistente/);
});

test("new collections reject non-array values and duplicate record IDs", () => {
  const base = { events: [], evidences: [], causes: [], impacts: [], assessments: [], countryStudies: [] };
  assert.throws(() => validateBackupData({ ...base, relationships: {} }, []), /Lista inválida/);
  assert.throws(() => validateBackupData({ ...base, agents: [{ id: "a" }, { id: "a" }] }, []), /Identificador duplicado/);
});


require("../integrated-core.js");
const integratedCore = globalThis.ProjectIntegratedCore;

function integratedBackup() {
  return {
    events: [{ id: "event-1", title: "Evento de teste" }],
    evidences: [{ id: "source-1", title: "Fonte oficial", kind: "documento" }],
    evidenceClaims: [{
      id: "claim-1", title: "Afirmação", locator: "p. 2, tabela 1",
      claim: "Conteúdo delimitado", sourceId: "source-1", dataClass: "observed"
    }],
    agents: [
      { id: "agent-1", name: "Agente A", kind: "organization", role: "executor" },
      { id: "agent-2", name: "Agente B", kind: "organization", role: "supervisor" }
    ],
    relationships: [
      { id: "rel-1", fromType: "event", fromId: "event-1", toType: "agent", toId: "agent-1", role: "executor", evidenceId: "claim-1" },
      { id: "rel-2", fromType: "event", fromId: "event-1", toType: "agent", toId: "agent-2", role: "supervisor", evidenceId: "claim-1" }
    ],
    indicators: [{
      id: "indicator-1", name: "Indicador", value: 12, unit: "unidade",
      period: "2022", method: "método documentado", sourceId: "source-1",
      evidenceId: "claim-1", dataClass: "observed"
    }],
    consequenceCases: [{
      id: "case-1", eventId: "event-1", origin: "human",
      period: "2022", impactType: "economic"
    }],
    icehInputs: [{
      id: "input-1", componentId: "R1", value: 12,
      sourceId: "source-1", evidenceId: "claim-1"
    }],
    auditEvents: [],
    incidents: []
  };
}

test("integrated backup validates cross-collection references and preserves multiple relationship records", () => {
  const input = integratedBackup();
  const before = structuredClone(input);
  const restored = validateBackupData(input, [], integratedCore);
  assert.equal(restored.relationships.length, 2);
  assert.equal(restored.relationships[0].toId, "agent-1");
  assert.equal(restored.relationships[1].toId, "agent-2");
  assert.deepEqual(input, before);
});

test("integrated backup rejects a relationship whose target does not exist", () => {
  const input = integratedBackup();
  input.relationships[1].toId = "agent-missing";
  assert.throws(() => validateBackupData(input, [], integratedCore), /Referência de destino inexistente/);
});

test("integrated backup rejects a malformed indicator reference before import", () => {
  const input = integratedBackup();
  input.indicators[0].evidenceId = "claim-missing";
  assert.throws(() => validateBackupData(input, [], integratedCore), /Referência do indicador inexistente/);
});

test("integrated backup rejects unknown ICEH component identifiers", () => {
  const input = integratedBackup();
  input.icehInputs[0].componentId = "U99";
  assert.throws(() => validateBackupData(input, [], integratedCore), /Componente ICEH desconhecido/);
});

test("integrated backup preserves unknown extension fields and history records", () => {
  const input = integratedBackup();
  input.extension = { vendorField: "keep-me" };
  input.icehInputs.push({ ...input.icehInputs[0], id: "input-1-revision-1", revision: 1, status: "superseded" });
  const restored = validateBackupData(input, [], integratedCore);
  assert.deepEqual(restored.extension, { vendorField: "keep-me" });
  assert.equal(restored.icehInputs[1].revision, 1);
  assert.equal(restored.icehInputs[1].status, "superseded");
});
