"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const Transaction = require("../legacy-migration-transaction.js");
require("../integrated-core.js");
require("../legacy-migration.js");
const Core = globalThis.ProjectIntegratedCore;
const Legacy = globalThis.ProjectLegacyMigration;

function memoryStorage(initial = {}) {
  const values = new Map(Object.entries(initial));
  return {
    writes: 0,
    getItem(key) { return values.has(key) ? values.get(key) : null; },
    setItem(key, value) { this.writes += 1; values.set(key, String(value)); },
    removeItem(key) { values.delete(key); },
    values
  };
}
function legacyData() {
  return {
    events: [{ id: "event-1", title: "Evento legado" }],
    evidences: [{ id: "evidence-1", eventId: "event-1", title: "Evidência sem proveniência completa" }],
    causes: [{ id: "cause-1", eventId: "event-1", mechanism: "Causa não reconciliada" }],
    impacts: [{ id: "impact-1", eventId: "event-1", description: "Impacto não reconciliado" }],
    assessments: [{ id: "assessment-1", eventId: "event-1" }],
    countryStudies: [{ id: "study-1", catalogId: "catalog-1", country: "Brasil" }]
  };
}
function makePlan(data) {
  return Legacy.planLegacyMigration(data, Core);
}
async function prepare(storage, data, sourceKey = "legacy-db") {
  const plan = makePlan(data);
  return Transaction.prepareMigration({ storage, sourceKey, plan, core: Core });
}
function exclusiveLocks() {
  let tail = Promise.resolve();
  return {
    request(_name, _options, callback) {
      const current = tail.then(() => callback());
      tail = current.catch(() => undefined);
      return current;
    }
  };
}
function seeded() {
  const data = legacyData();
  const raw = JSON.stringify(data);
  return { data, raw, storage: memoryStorage({ "legacy-db": raw }), locks: exclusiveLocks() };
}

test("prepara prévia com SHA-256 sem fazer gravações", async () => {
  const state = seeded();
  const preview = await prepare(state.storage, state.data);
  assert.equal(state.storage.writes, 0);
  assert.equal(preview.status, "review_required");
  assert.match(preview.integrity.previewToken, /^[a-f0-9]{64}$/);
  assert.equal(state.storage.getItem("legacy-db"), state.raw);
});

test("não grava sem aprovação explícita MIGRAR e confirmação", async () => {
  const state = seeded();
  const preview = await prepare(state.storage, state.data);
  const result = await Transaction.commitMigration({
    locks: state.locks,
    storage: state.storage, preview, core: Core, approvalText: "MIGRAR", confirmed: false
  });
  assert.equal(result.success, false);
  assert.equal(result.status, "approval_required");
  assert.equal(state.storage.getItem(Transaction.TARGET_KEY), null);
  assert.equal(state.storage.getItem("legacy-db"), state.raw);
});

test("recusa prévia obsoleta quando a origem muda antes do commit", async () => {
  const state = seeded();
  const preview = await prepare(state.storage, state.data);
  state.storage.setItem("legacy-db", JSON.stringify({ ...state.data, events: [] }));
  const changed = state.storage.getItem("legacy-db");
  const result = await Transaction.commitMigration({
    locks: state.locks,
    storage: state.storage, preview, core: Core, approvalText: "MIGRAR", confirmed: true
  });
  assert.equal(result.success, false);
  assert.equal(result.sourcePreserved, false);
  assert.equal(state.storage.getItem(Transaction.TARGET_KEY), null);
  assert.equal(state.storage.getItem("legacy-db"), changed);
});

test("grava apenas pacote staged verificado e mantém SRC e as demais coleções no arquivo integral", async () => {
  const state = seeded();
  const preview = await prepare(state.storage, state.data);
  const result = await Transaction.commitMigration({
    locks: state.locks,
    storage: state.storage, preview, core: Core, approvalText: "MIGRAR", confirmed: true
  });
  assert.equal(result.success, true);
  assert.equal(result.activated, false);
  assert.equal(result.status, "review_required");
  assert.equal(state.storage.getItem("legacy-db"), state.raw);
  const stored = JSON.parse(state.storage.getItem(Transaction.TARGET_KEY));
  assert.equal(stored.activated, false);
  const archived = JSON.parse(stored.source.rawJson);
  assert.equal(stored.source.rawJson, state.raw);
  assert.equal(archived.evidences.length, 1);
  assert.equal(archived.causes.length, 1);
  assert.equal(archived.impacts.length, 1);
  assert.equal(archived.assessments.length, 1);
  assert.equal(archived.countryStudies.length, 1);
  assert.deepEqual(stored.archive.collectionNames, [
    "events", "sources", "evidences", "causes", "impacts", "assessments", "countryStudies"
  ]);
  assert.deepEqual(preview.archive.sources, []);
  assert.equal(stored.blockers.length, 5);
  const inspected = await Transaction.inspectMigration({ storage: state.storage, core: Core });
  assert.equal(inspected.valid, true);
  assert.equal(inspected.sourceUnchanged, true);
});

test("não sobrescreve pacote staged existente", async () => {
  const state = seeded();
  state.storage.setItem(Transaction.TARGET_KEY, "{\"preservar\":true}");
  const old = state.storage.getItem(Transaction.TARGET_KEY);
  const preview = await prepare(state.storage, state.data);
  const result = await Transaction.commitMigration({
    locks: state.locks,
    storage: state.storage, preview, core: Core, approvalText: "MIGRAR", confirmed: true
  });
  assert.equal(result.success, false);
  assert.equal(state.storage.getItem(Transaction.TARGET_KEY), old);
});

test("remove e verifica o candidato parcialmente gravado quando setItem falha após escrever", async () => {
  const state = seeded();
  const baseSet = state.storage.setItem.bind(state.storage);
  state.storage.setItem = function(key, value) {
    baseSet(key, value);
    if (key === Transaction.TARGET_KEY) throw new Error("falha simulada depois da gravação");
  };
  const preview = await prepare(state.storage, state.data);
  const result = await Transaction.commitMigration({
    locks: state.locks,
    storage: state.storage, preview, core: Core, approvalText: "MIGRAR", confirmed: true
  });
  assert.equal(result.success, false);
  assert.equal(result.rollbackVerified, true);
  assert.equal(state.storage.getItem(Transaction.TARGET_KEY), null);
  assert.equal(state.storage.getItem(Transaction.LOCK_KEY), null);
  assert.equal(state.storage.getItem("legacy-db"), state.raw);
});

test("rollback staged exige frase REVERTER e confirmação", async () => {
  const state = seeded();
  const preview = await prepare(state.storage, state.data);
  await Transaction.commitMigration({
    locks: state.locks,
    storage: state.storage, preview, core: Core, approvalText: "MIGRAR", confirmed: true
  });
  const result = await Transaction.rollbackMigration({
    locks: state.locks,
    storage: state.storage, core: Core, approvalText: "REVERTER", confirmed: false
  });
  assert.equal(result.success, false);
  assert.notEqual(state.storage.getItem(Transaction.TARGET_KEY), null);
});

test("rollback remove somente o candidato staged e confirma preservação da origem", async () => {
  const state = seeded();
  const preview = await prepare(state.storage, state.data);
  await Transaction.commitMigration({
    locks: state.locks,
    storage: state.storage, preview, core: Core, approvalText: "MIGRAR", confirmed: true
  });
  const result = await Transaction.rollbackMigration({
    locks: state.locks,
    storage: state.storage, core: Core, approvalText: "REVERTER", confirmed: true
  });
  assert.equal(result.success, true);
  assert.equal(result.sourcePreserved, true);
  assert.equal(state.storage.getItem(Transaction.TARGET_KEY), null);
  assert.equal(state.storage.getItem("legacy-db"), state.raw);
});

test("recusa rollback quando a origem legada mudou depois do staging", async () => {
  const state = seeded();
  const preview = await prepare(state.storage, state.data);
  await Transaction.commitMigration({
    locks: state.locks,
    storage: state.storage, preview, core: Core, approvalText: "MIGRAR", confirmed: true
  });
  state.storage.setItem("legacy-db", JSON.stringify({ ...state.data, events: [] }));
  const inspected = await Transaction.inspectMigration({ storage: state.storage, core: Core });
  assert.equal(inspected.sourceUnchanged, false);
  assert.equal(inspected.sourceState, "changed");
  const result = await Transaction.rollbackMigration({
    locks: state.locks,
    storage: state.storage, core: Core, approvalText: "REVERTER", confirmed: true
  });
  assert.equal(result.success, false);
  assert.equal(result.status, "verification_failed");
  assert.notEqual(state.storage.getItem(Transaction.TARGET_KEY), null);
});

test("preserva registro staged inválido em vez de apagá-lo", async () => {
  const state = seeded();
  const corrupt = "{malformado";
  state.storage.setItem(Transaction.TARGET_KEY, corrupt);
  const result = await Transaction.rollbackMigration({
    locks: state.locks,
    storage: state.storage, core: Core, approvalText: "REVERTER", confirmed: true
  });
  assert.equal(result.success, false);
  assert.equal(state.storage.getItem(Transaction.TARGET_KEY), corrupt);
});

test("bloqueia nova transação enquanto há lock local ativo", async () => {
  const state = seeded();
  state.storage.setItem(Transaction.LOCK_KEY, "other-operation");
  const preview = await prepare(state.storage, state.data);
  const result = await Transaction.commitMigration({
    locks: state.locks,
    storage: state.storage, preview, core: Core, approvalText: "MIGRAR", confirmed: true
  });
  assert.equal(result.success, false);
  assert.equal(result.status, "locked");
  assert.equal(state.storage.getItem(Transaction.TARGET_KEY), null);
});

test("interrompe commit se outra operação assumir o bloqueio antes da gravação", async () => {
  const state = seeded();
  const preview = await prepare(state.storage, state.data);
  const racingCore = {
    validateWorkspace(workspace) {
      state.storage.setItem(Transaction.LOCK_KEY, "other-operation");
      return Core.validateWorkspace(workspace);
    }
  };
  const result = await Transaction.commitMigration({
    locks: state.locks,
    storage: state.storage, preview, core: racingCore, approvalText: "MIGRAR", confirmed: true
  });
  assert.equal(result.success, false);
  assert.match(result.message, /bloqueio local foi perdido/i);
  assert.equal(state.storage.getItem(Transaction.TARGET_KEY), null);
  assert.equal(state.storage.getItem(Transaction.LOCK_KEY), "other-operation");
  assert.equal(state.storage.getItem("legacy-db"), state.raw);
});

test("interrompe rollback se a posse do bloqueio mudar durante a verificação", async () => {
  const state = seeded();
  const preview = await prepare(state.storage, state.data);
  await Transaction.commitMigration({
    locks: state.locks,
    storage: state.storage, preview, core: Core, approvalText: "MIGRAR", confirmed: true
  });
  const stagedBefore = state.storage.getItem(Transaction.TARGET_KEY);
  const racingCore = {
    validateWorkspace(workspace) {
      state.storage.setItem(Transaction.LOCK_KEY, "other-operation");
      return Core.validateWorkspace(workspace);
    }
  };
  const result = await Transaction.rollbackMigration({
    locks: state.locks,
    storage: state.storage, core: racingCore, approvalText: "REVERTER", confirmed: true
  });
  assert.equal(result.success, false);
  assert.equal(result.status, "locked");
  assert.match(result.message, /bloqueio local foi perdido/i);
  assert.equal(state.storage.getItem(Transaction.TARGET_KEY), stagedBefore);
  assert.equal(state.storage.getItem(Transaction.LOCK_KEY), "other-operation");
  assert.equal(state.storage.getItem("legacy-db"), state.raw);
});

test("bloqueia origem JSON inválida e coleções que não correspondem ao arquivo", async () => {
  const state = seeded();
  state.storage.setItem("legacy-db", "{invalid-json");
  await assert.rejects(
    () => prepare(state.storage, state.data),
    /JSON inválido/
  );
});

test("bloqueia alterações no workspace candidato depois da prévia", async () => {
  const state = seeded();
  const preview = await prepare(state.storage, state.data);
  preview.candidateWorkspace.events[0].title = "alterado após prévia";
  const result = await Transaction.commitMigration({
    locks: state.locks,
    storage: state.storage, preview, core: Core, approvalText: "MIGRAR", confirmed: true
  });
  assert.equal(result.success, false);
  assert.equal(result.rollbackVerified, false);
  assert.equal(state.storage.getItem(Transaction.TARGET_KEY), null);
});


test("detecta alteração de metadados no pacote staged e preserva o registro para auditoria", async () => {
  const state = seeded();
  const preview = await prepare(state.storage, state.data);
  await Transaction.commitMigration({
    locks: state.locks,
    storage: state.storage, preview, core: Core, approvalText: "MIGRAR", confirmed: true
  });
  const stored = JSON.parse(state.storage.getItem(Transaction.TARGET_KEY));
  stored.counts.events = 999;
  state.storage.setItem(Transaction.TARGET_KEY, JSON.stringify(stored));
  const inspected = await Transaction.inspectMigration({ storage: state.storage, core: Core });
  assert.equal(inspected.valid, false);
  assert.equal(inspected.sourceUnchanged, true);
  assert.equal(inspected.sourceState, "unchanged");
  const result = await Transaction.rollbackMigration({
    locks: state.locks,
    storage: state.storage, core: Core, approvalText: "REVERTER", confirmed: true
  });
  assert.equal(result.success, false);
  assert.notEqual(state.storage.getItem(Transaction.TARGET_KEY), null);
});

test("confirma ausência do candidato quando a gravação falha antes de persistir", async () => {
  const state = seeded();
  const baseSet = state.storage.setItem.bind(state.storage);
  state.storage.setItem = function(key, value) {
    if (key === Transaction.TARGET_KEY) throw new Error("quota simulada antes da gravação");
    return baseSet(key, value);
  };
  const preview = await prepare(state.storage, state.data);
  const result = await Transaction.commitMigration({
    locks: state.locks,
    storage: state.storage, preview, core: Core, approvalText: "MIGRAR", confirmed: true
  });
  assert.equal(result.success, false);
  assert.equal(result.rollbackVerified, true);
  assert.equal(result.rollbackError, null);
  assert.equal(state.storage.getItem(Transaction.TARGET_KEY), null);
  assert.equal(state.storage.getItem(Transaction.LOCK_KEY), null);
  assert.equal(state.storage.getItem("legacy-db"), state.raw);
});

test("bloqueia migração e rollback quando Web Locks não está disponível", async () => {
  const state = seeded();
  const preview = await prepare(state.storage, state.data);
  const commit = await Transaction.commitMigration({
    storage: state.storage, preview, core: Core, approvalText: "MIGRAR", confirmed: true
  });
  assert.equal(commit.success, false);
  assert.equal(commit.status, "exclusive_lock_unavailable");
  assert.equal(state.storage.getItem(Transaction.TARGET_KEY), null);
  const rollback = await Transaction.rollbackMigration({
    storage: state.storage, core: Core, approvalText: "REVERTER", confirmed: true
  });
  assert.equal(rollback.success, false);
  assert.equal(rollback.status, "exclusive_lock_unavailable");
});

test("serializa duas tentativas concorrentes com um único bloqueio exclusivo compartilhado", async () => {
  const state = seeded();
  const preview = await prepare(state.storage, state.data);
  const attempt = () => Transaction.commitMigration({
    locks: state.locks,
    storage: state.storage, preview, core: Core,
    approvalText: "MIGRAR", confirmed: true
  });
  const results = await Promise.all([attempt(), attempt()]);
  assert.equal(results.filter(result => result.success === true).length, 1);
  assert.equal(results.filter(result => result.success === false).length, 1);
  assert.notEqual(state.storage.getItem(Transaction.TARGET_KEY), null);
  assert.equal(state.storage.getItem("legacy-db"), state.raw);
  assert.equal(state.storage.getItem(Transaction.LOCK_KEY), null);
});
