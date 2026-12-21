"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { readValidatedData, writeSnapshot } = require("../storage-safety.js");
const fs = require("node:fs");
const path = require("node:path");

function fakeStorage(initialValue = null, options = {}) {
  return {
    value: initialValue,
    writes: 0,
    getItem() {
      if (options.failRead) throw new Error("Leitura bloqueada");
      return this.value;
    },
    setItem(_key, value) {
      this.writes += 1;
      if (options.failWrite) throw new Error("QuotaExceededError");
      this.value = String(value);
    }
  };
}

const empty = () => ({ events: [], evidences: [] });
const validate = value => {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("Dados locais inválidos");
  }
  return { ...empty(), ...value };
};

test("inicializa dados vazios quando não existe chave local", () => {
  const storage = fakeStorage(null);
  const result = readValidatedData(storage, "db", validate, empty);
  assert.deepEqual(result.data, empty());
  assert.equal(result.issue, null);
  assert.equal(result.raw, null);
  assert.equal(result.snapshot, JSON.stringify(empty()));
  assert.equal(storage.writes, 0);
});

test("carrega, valida e prepara snapshot de dados locais válidos", () => {
  const original = { events: [{ id: "event-1" }] };
  const storage = fakeStorage(JSON.stringify(original));
  const result = readValidatedData(storage, "db", validate, empty);
  assert.deepEqual(result.data.events, original.events);
  assert.deepEqual(JSON.parse(result.snapshot), result.data);
  assert.equal(result.issue, null);
  assert.equal(result.raw, null);
  assert.equal(storage.writes, 0);
});

test("preserva o conteúdo bruto quando o JSON local está corrompido", () => {
  const raw = "{ JSON quebrado";
  const storage = fakeStorage(raw);
  const result = readValidatedData(storage, "db", validate, empty);
  assert.deepEqual(result.data, empty());
  assert.match(result.issue, /JSON/);
  assert.equal(result.raw, raw);
  assert.equal(storage.value, raw);
  assert.equal(storage.writes, 0);
});

test("preserva o conteúdo bruto quando a validação estrutural falha", () => {
  const raw = JSON.stringify([]);
  const storage = fakeStorage(raw);
  const result = readValidatedData(storage, "db", validate, empty);
  assert.deepEqual(result.data, empty());
  assert.equal(result.issue, "Dados locais inválidos");
  assert.equal(result.raw, raw);
  assert.equal(storage.value, raw);
  assert.equal(storage.writes, 0);
});

test("registra falha de leitura sem inventar conteúdo bruto", () => {
  const storage = fakeStorage(null, { failRead: true });
  const result = readValidatedData(storage, "db", validate, empty);
  assert.deepEqual(result.data, empty());
  assert.equal(result.issue, "Leitura bloqueada");
  assert.equal(result.raw, null);
  assert.equal(storage.writes, 0);
});

test("grava snapshot válido e atualiza a cópia de referência", () => {
  const storage = fakeStorage(null);
  const data = { events: [{ id: "event-1" }] };
  const result = writeSnapshot(storage, "db", data, JSON.stringify(empty()));
  assert.equal(result.success, true);
  assert.deepEqual(JSON.parse(storage.value), data);
  assert.equal(result.snapshot, storage.value);
  assert.deepEqual(result.restoredData, data);
  assert.equal(result.error, null);
});

test("quando a gravação falha, retorna os dados do último snapshot válido", () => {
  const previous = { events: [{ id: "saved-before" }] };
  const previousSnapshot = JSON.stringify(previous);
  const storage = fakeStorage("conteúdo anterior", { failWrite: true });
  const result = writeSnapshot(storage, "db", { events: [{ id: "new" }] }, previousSnapshot);
  assert.equal(result.success, false);
  assert.deepEqual(result.restoredData, previous);
  assert.equal(result.snapshot, previousSnapshot);
  assert.equal(storage.value, "conteúdo anterior");
  assert.match(result.error.message, /QuotaExceededError/);
});

test("falha de serialização não chama o armazenamento e recupera o snapshot", () => {
  const circular = {};
  circular.self = circular;
  const storage = fakeStorage("inalterado");
  const previousSnapshot = JSON.stringify(empty());
  const result = writeSnapshot(storage, "db", circular, previousSnapshot);
  assert.equal(result.success, false);
  assert.equal(storage.writes, 0);
  assert.deepEqual(result.restoredData, empty());
  assert.equal(result.snapshot, previousSnapshot);
  assert.equal(storage.value, "inalterado");
});

test("informa quando também não é possível interpretar a cópia anterior", () => {
  const storage = fakeStorage("inalterado", { failWrite: true });
  const result = writeSnapshot(storage, "db", { events: [] }, "{snapshot corrompido");
  assert.equal(result.success, false);
  assert.equal(result.restoredData, null);
  assert.ok(result.restoreError instanceof Error);
  assert.equal(storage.value, "inalterado");
});

test("interface diferencia cópia bruta preservada de falha de leitura", () => {
  const app = fs.readFileSync(path.join(__dirname, "..", "app.js"), "utf8");
  assert.match(app, /const recoveryAvailable=loadIssueRaw!==null/);
  assert.match(app, /dados locais originais estão protegidos e a cópia bruta foi preservada/i);
  assert.match(app, /não há cópia bruta disponível para exportação/);
  assert.match(app, /não há cópia bruta disponível/);
});

test("captura falha ao acessar a própria propriedade do armazenamento", () => {
  const result = readValidatedData(
    () => { throw new Error("Acesso ao armazenamento bloqueado"); },
    "db",
    validate,
    empty
  );
  assert.deepEqual(result.data, empty());
  assert.equal(result.issue, "Acesso ao armazenamento bloqueado");
  assert.equal(result.raw, null);
  assert.equal(result.writes, undefined);
});

test("restaura a última cópia quando o acesso ao armazenamento é bloqueado", () => {
  const previous = { events: [{ id: "safe-before" }] };
  const result = writeSnapshot(
    () => { throw new Error("Acesso ao armazenamento bloqueado"); },
    "db",
    { events: [{ id: "new" }] },
    JSON.stringify(previous)
  );
  assert.equal(result.success, false);
  assert.deepEqual(result.restoredData, previous);
  assert.match(result.error.message, /Acesso ao armazenamento bloqueado/);
});

test("aplicativo centraliza todas as leituras e gravações em StorageSafety", () => {
  const app = fs.readFileSync(path.join(__dirname, "..", "app.js"), "utf8");
  assert.match(app, /readValidatedData\(\(\)=>localStorage/);
  assert.match(app, /writeSnapshot\(\(\)=>localStorage/);
  assert.doesNotMatch(app, /localStorage\s*\.\s*(getItem|setItem)\s*\(/);
});

test("restaura e verifica no armazenamento quando uma gravação falha após escrita parcial", () => {
  const previous = { events: [{ id: "before-partial-write" }] };
  const previousSnapshot = JSON.stringify(previous);
  const storage = {
    value: previousSnapshot,
    writes: 0,
    getItem() { return this.value; },
    setItem(_key, value) {
      this.writes += 1;
      this.value = String(value);
      if (this.writes === 1) throw new Error("Falha após escrita parcial");
    }
  };
  const result = writeSnapshot(storage, "db", { events: [{ id: "new" }] }, previousSnapshot);
  assert.equal(result.success, false);
  assert.equal(result.storageRestored, true);
  assert.equal(storage.value, previousSnapshot);
  assert.deepEqual(result.restoredData, previous);
  assert.equal(storage.writes, 2);
});

test("não afirma restauração persistente quando a tentativa de rollback também falha", () => {
  const previous = { events: [{ id: "before-failure" }] };
  const previousSnapshot = JSON.stringify(previous);
  const storage = {
    value: previousSnapshot,
    writes: 0,
    getItem() { return this.value; },
    setItem(_key, value) {
      this.writes += 1;
      if (this.writes === 1) {
        this.value = String(value);
        throw new Error("Falha na gravação após escrita parcial");
      }
      throw new Error("Falha no rollback antes da restauração");
    }
  };
  const result = writeSnapshot(storage, "db", { events: [{ id: "new" }] }, previousSnapshot);
  assert.equal(result.success, false);
  assert.equal(result.storageRestored, false);
  assert.match(result.restoreError.message, /Falha no rollback/);
  assert.notEqual(storage.value, previousSnapshot);
  assert.deepEqual(result.restoredData, previous);
});

test("confirma a gravação apenas depois de ler o snapshot persistido", () => {
  const storage = fakeStorage(null);
  const data = { events: [{ id: "verified-write" }] };
  const result = writeSnapshot(storage, "db", data, JSON.stringify(empty()));
  assert.equal(result.success, true);
  assert.equal(result.storageVerified, true);
  assert.equal(storage.value, result.snapshot);
});


test("mantém o conteúdo bruto inválido como snapshot de rollback durante recuperação por importação", () => {
  const app = fs.readFileSync(path.join(__dirname, "..", "app.js"), "utf8");
  assert.match(app, /persistedSnapshot=state\.issue\?state\.raw:state\.snapshot/);
});

test("restaura exatamente o JSON bruto corrompido após falha na importação de recuperação", () => {
  const raw = "{ legado corrompido";
  const storage = {
    value: raw,
    writes: 0,
    getItem() { return this.value; },
    setItem(_key, value) {
      this.writes += 1;
      this.value = String(value);
      if (this.writes === 1) throw new Error("Falha ao importar backup");
    }
  };
  const result = writeSnapshot(storage, "db", { events: [{ id: "imported" }] }, raw);
  assert.equal(result.success, false);
  assert.equal(result.storageRestored, true);
  assert.equal(storage.value, raw);
  assert.equal(result.restoredData, null);
  assert.equal(storage.writes, 2);
});
