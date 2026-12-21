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
