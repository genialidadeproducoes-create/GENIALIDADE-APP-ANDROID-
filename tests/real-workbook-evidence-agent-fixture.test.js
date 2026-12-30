"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { validateBackupData, auditEvidenceAgentConflicts } = require("../backup-validation.js");
const { stringifyBackup, parseBackupText } = require("../backup-format.js");
const fixture = require("./fixtures/evag-2008-controlled-xlsx.json");

const EXPECTED_LINK_IDS = [
  "EVAG-2008-001",
  "EVAG-2008-002",
  "EVAG-2008-003",
  "EVAG-2008-004",
  "EVAG-2008-005"
];

test("valida os cinco vínculos explícitos extraídos da candidata XLSX controlada", () => {
  const result = validateBackupData(fixture, []);

  assert.equal(result.evidenceAgentLinks.length, 5);
  assert.deepEqual(result.evidenceAgentLinks.map(link => link.id), EXPECTED_LINK_IDS);

  const evidenceById = new Map(result.evidences.map(item => [item.id, item]));
  const agentIds = new Set(result.agents.map(item => item.id));
  for (const link of result.evidenceAgentLinks) {
    assert.ok(evidenceById.has(link.evidenceId), "evidência precisa existir: " + link.evidenceId);
    assert.ok(agentIds.has(link.agentId), "agente precisa existir: " + link.agentId);
    assert.equal(link.eventId, "EVT-2008-001");
    assert.equal(link.status, "PAPEL_DOCUMENTADO");
    assert.equal(link.validated, false);
    assert.equal(link.causalAttribution, false);
    assert.equal(link.legalResponsibility, false);
  }

  assert.equal(
    result.evidenceAgentLinks.filter(link => link.evidenceId === "EVD-2008-007").length,
    3,
    "a evidência AIG preserva os três papéis explícitos distintos"
  );
});

test("preserva separadamente o agente legado de EVD e não cria vínculos implícitos", () => {
  const result = validateBackupData(fixture, []);
  const legacyAgentByEvidence = new Map(
    result.evidences.map(item => [item.id, item.agentId])
  );

  assert.deepEqual([...legacyAgentByEvidence.entries()], [
    ["EVD-2008-005", "AGT-2008-004"],
    ["EVD-2008-006", "AGT-2008-003"],
    ["EVD-2008-007", "AGT-2008-005"]
  ]);

  const explicitPairs = new Set(
    result.evidenceAgentLinks.map(link => link.evidenceId + "::" + link.agentId)
  );
  assert.equal(explicitPairs.has("EVD-2008-005::AGT-2008-004"), false);
  assert.equal(explicitPairs.has("EVD-2008-006::AGT-2008-003"), false);
  assert.equal(result.evidenceAgentLinks.length, 5);
});

test("round-trip de backup preserva os IDs reais, os papéis e os limites documentados", () => {
  const serialized = stringifyBackup(fixture, "2026-12-23T23:00:00.000Z");
  const parsed = parseBackupText(serialized);
  const restored = validateBackupData(parsed.data, []);

  assert.deepEqual(restored.evidenceAgentLinks, fixture.evidenceAgentLinks);
  assert.deepEqual(
    restored.evidences.map(item => [item.id, item.agentId, item.sourceId]),
    fixture.evidences.map(item => [item.id, item.agentId, item.sourceId])
  );
  assert.ok(restored.evidenceAgentLinks.every(link => link.notes && link.notes.length > 30));
});


test("preserva status literal da XLSX e não declara a correspondência interna aprovada", () => {
  const expectedRawStatus = [
    ["EVAG-2008-001", "Vínculo documental — escopo delimitado"],
    ["EVAG-2008-002", "Vínculo documental"],
    ["EVAG-2008-003", "Vínculo documental — apoio conjunto"],
    ["EVAG-2008-004", "Vínculo documental — apoio conjunto"],
    ["EVAG-2008-005", "Vínculo documental — beneficiária"]
  ];

  const result = validateBackupData(fixture, []);
  assert.deepEqual(
    result.evidenceAgentLinks.map(link => [link.id, link.sourceStatusRaw]),
    expectedRawStatus
  );
  assert.ok(result.evidenceAgentLinks.every(link => link.status === "PAPEL_DOCUMENTADO"));
  assert.ok(result.evidenceAgentLinks.every(link => link.statusMappingApproved === false));
  assert.ok(result.evidenceAgentLinks.every(link => link.statusMappingVersion === null));

  const serialized = stringifyBackup(fixture, "2026-12-25T00:00:00.000Z");
  const restored = validateBackupData(parseBackupText(serialized).data, []);
  assert.deepEqual(
    restored.evidenceAgentLinks.map(link => [link.id, link.sourceStatusRaw]),
    expectedRawStatus
  );
  assert.ok(restored.evidenceAgentLinks.every(link => link.statusMappingApproved === false));
});


test("identifica os dois conflitos de atribuição nas evidências controladas de 2008", () => {
  const report = auditEvidenceAgentConflicts(fixture);
  assert.equal(report.reviewRequired, true);
  assert.deepEqual(
    report.conflicts.map(item => [item.evidenceId, item.directAgentId, item.linkedAgentIds]),
    [
      ["EVD-2008-005", "AGT-2008-004", ["AGT-2008-006"]],
      ["EVD-2008-006", "AGT-2008-003", ["AGT-2008-005"]]
    ]
  );
  assert.equal(
    report.conflicts.some(item => item.evidenceId === "EVD-2008-007"),
    false,
    "EVD-2008-007 tem o agente legado entre os vínculos explícitos"
  );
});
