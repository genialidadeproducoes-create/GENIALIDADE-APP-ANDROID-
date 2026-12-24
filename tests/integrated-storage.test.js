"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { validateBackupData } = require("../backup-validation.js");
const BackupFormat = require("../backup-format.js");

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
    evidenceClaims: [{ id: "claim-1", title: "Afirmação", locator: "p. 2, tabela 1", claim: "Conteúdo delimitado", sourceId: "source-1", dataClass: "observed" }],
    agents: [
      { id: "agent-1", name: "Agente A", kind: "organization", role: "executor" },
      { id: "agent-2", name: "Agente B", kind: "organization", role: "supervisor" }
    ],
    relationships: [
      { id: "rel-1", fromType: "event", fromId: "event-1", toType: "agent", toId: "agent-1", role: "executor", evidenceId: "claim-1" },
      { id: "rel-2", fromType: "event", fromId: "event-1", toType: "agent", toId: "agent-2", role: "supervisor", evidenceId: "claim-1" }
    ],
    indicators: [{ id: "indicator-1", name: "Indicador", value: 12, unit: "unidade", period: "2022", method: "método documentado", sourceId: "source-1", evidenceId: "claim-1", dataClass: "observed" }],
    consequenceCases: [{ id: "case-1", eventId: "event-1", origin: "human", period: "2022", impactType: "economic" }],
    icehInputs: [{ id: "input-1", componentId: "R1", value: 12, sourceId: "source-1", evidenceId: "claim-1" }],
    auditEvents: [], incidents: []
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


test("U1-U11 operational identifiers map one-to-one to R1-R5 and F1-F6 while raw IDs remain unchanged", () => {
  const input = integratedBackup();
  input.icehInputs = Array.from({ length: 11 }, (_, index) => ({
    id: "u-input-" + (index + 1),
    componentId: "U" + (index + 1),
    value: index + 1,
    sourceId: "source-1",
    evidenceId: "claim-1"
  }));
  const restored = validateBackupData(input, [], integratedCore);
  const workspace = require("../backup-validation.js").toIntegratedWorkspace(restored);
  assert.deepEqual(workspace.icehInputs.map(row => row.componentId), [
    "R1", "R2", "R3", "R4", "R5", "F1", "F2", "F3", "F4", "F5", "F6"
  ]);
  assert.deepEqual(workspace.icehInputs.map(row => row.sourceComponentId), [
    "U1", "U2", "U3", "U4", "U5", "U6", "U7", "U8", "U9", "U10", "U11"
  ]);
  assert.deepEqual(restored.icehInputs.map(row => row.componentId), [
    "U1", "U2", "U3", "U4", "U5", "U6", "U7", "U8", "U9", "U10", "U11"
  ]);
});


test("U and R/F aliases cannot create duplicate active ICEH components", () => {
  const input = integratedBackup();
  input.icehInputs = [
    { id: "u1", componentId: "U1", value: 1 },
    { id: "r1", componentId: "R1", value: 1 }
  ];
  assert.throws(() => validateBackupData(input, [], integratedCore), /duplicado após normalização: R1/);
});

test("superseded U/R/F revisions remain in history without becoming active duplicates", () => {
  const input = integratedBackup();
  input.icehInputs = [
    { id: "r1-current", componentId: "R1", value: 2, status: "pending" },
    { id: "u1-old", componentId: "U1", value: 1, status: "superseded", revision: 1 }
  ];
  const restored = validateBackupData(input, [], integratedCore);
  assert.equal(restored.icehInputs.length, 2);
  assert.equal(restored.icehInputs[1].componentId, "U1");
  assert.equal(restored.icehInputs[1].revision, 1);
});


test("local read preserves the exact raw backup when integrated reference validation fails", () => {
  const { readValidatedData } = require("../storage-safety.js");
  const invalid = integratedBackup();
  invalid.relationships[0].toId = "missing-agent";
  const raw = JSON.stringify(invalid);
  const storage = {
    value: raw,
    writes: 0,
    getItem() { return this.value; },
    setItem(_key, value) { this.writes += 1; this.value = value; }
  };
  const result = readValidatedData(storage, "db", value => validateBackupData(value, [], integratedCore), () => ({ events: [] }));
  assert.equal(result.raw, raw);
  assert.equal(storage.value, raw);
  assert.equal(storage.writes, 0);
  assert.match(result.issue, /Referência de destino inexistente/);
});

test("import path validates the backup before asking to replace local records", () => {
  const fs = require("node:fs");
  const path = require("node:path");
  const app = fs.readFileSync(path.join(__dirname, "..", "app.js"), "utf8");
  const validationIndex = app.indexOf("const restored=validateBackupData(parsed.data)");
  const confirmationIndex = app.indexOf("if(confirm(\"A importação substituirá os registros locais atuais.");
  const replacementIndex = app.indexOf("db=restored");
  assert.ok(validationIndex >= 0 && confirmationIndex > validationIndex && replacementIndex > confirmationIndex);
  assert.match(app, /StorageSafety\.readValidatedData\(\(\)=>localStorage,KEY,validateBackupData,empty\)/);
});


test("all 14 backup collections round-trip through the versioned envelope without field loss", () => {
  const input = {
    events: [{ id: "event-1", title: "Evento controlado", catalogId: "catalog-1" }],
    evidences: [{ id: "source-1", title: "Fonte primária", kind: "documento oficial", author: "Instituição A", period: "2022", url: "https://example.org/source", notes: "Fonte preservada" }],
    causes: [{ id: "cause-1", eventId: "event-1", mechanism: "Mecanismo documentado", status: "pending", extension: { keep: true } }],
    impacts: [{ id: "impact-1", eventId: "event-1", impact: "Impacto delimitado", unit: "unidade", period: "2022" }],
    assessments: [{ id: "assessment-1", eventId: "event-1", method: "Método em revisão", status: "pending", value: null }],
    countryStudies: [{ id: "study-1", catalogId: "catalog-1", country: "Brasil", periodLabel: "2022", status: "Em investigação", indicatorData: [] }],
    evidenceClaims: [{ id: "claim-1", sourceId: "source-1", title: "Afirmação", claim: "Trecho delimitado", locator: "p. 2, tabela 1", dataClass: "observed", period: "2022" }],
    agents: [{ id: "agent-1", name: "Agente A", kind: "organization", role: "executor" }, { id: "agent-2", name: "Agente B", kind: "institution", role: "supervisor" }],
    relationships: [
      { id: "rel-1", fromType: "event", fromId: "event-1", toType: "agent", toId: "agent-1", role: "executor", evidenceId: "claim-1" },
      { id: "rel-2", fromType: "event", fromId: "event-1", toType: "agent", toId: "agent-2", role: "supervisor", evidenceId: "claim-1" }
    ],
    indicators: [{ id: "indicator-1", name: "Indicador", value: 12, unit: "índice", period: "2022", method: "Método documentado", sourceId: "source-1", evidenceId: "claim-1", dataClass: "observed" }],
    consequenceCases: [{ id: "case-1", eventId: "event-1", origin: "human", period: "2022", impactType: "economic", observedImpact: "Impacto documentado" }],
    icehInputs: [{ id: "input-1", componentId: "R1", value: 12, sourceId: "source-1", evidenceId: "claim-1", unit: "índice", period: "2022", method: "Método documentado", status: "pending", dataClass: "observed" }],
    auditEvents: [{ id: "audit-1", action: "create", entityType: "event", entityId: "event-1", occurredAt: "2026-12-24T12:00:00.000Z" }],
    incidents: [{ id: "incident-1", title: "Incidente de teste", status: "open", detectedAt: "2026-12-24T12:00:00.000Z" }],
    extensionMeta: { sourceDevice: "Celular 2", preserved: true }
  };
  const serialized = BackupFormat.stringifyBackup(input, "2026-12-24T12:00:00.000Z");
  const parsed = BackupFormat.parseBackupText(serialized);
  const restored = validateBackupData(
    parsed.data,
    [{ id: "catalog-1", countries: ["Brasil"] }],
    integratedCore
  );

  assert.equal(parsed.format, BackupFormat.FORMAT);
  assert.equal(parsed.version, BackupFormat.VERSION);
  assert.deepEqual(restored, input);
  assert.deepEqual(Object.keys(restored).filter(key => Array.isArray(restored[key])).sort(), [
    "agents", "assessments", "auditEvents", "causes", "consequenceCases",
    "countryStudies", "evidenceClaims", "evidences", "events", "icehInputs",
    "impacts", "incidents", "indicators", "relationships"
  ]);
  assert.equal(restored.relationships.length, 2);
  assert.equal(restored.causes[0].extension.keep, true);
  assert.equal(restored.extensionMeta.sourceDevice, "Celular 2");
});
