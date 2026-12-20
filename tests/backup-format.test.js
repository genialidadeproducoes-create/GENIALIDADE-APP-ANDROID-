"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { parseBackupText, createBackupEnvelope, stringifyBackup, FORMAT, VERSION } =
  require("../backup-format.js");
const { validateBackupData } = require("../backup-validation.js");

const sampleData = {
  events: [{ id: "event-1", title: "Evento de teste" }],
  evidences: [{ id: "evidence-1", eventId: "event-1" }],
  calculations: [{
    id: "calculation-1",
    eventId: "event-1",
    indicator: "Índice de produção",
    baseline: 100,
    observed: 120,
    unit: "índice",
    baselinePeriod: "2007",
    observedPeriod: "2009",
    source: "Instituição de teste",
    sourceUrl: "https://example.org/series",
    method: "Comparação direta",
    limitations: "Não demonstra causalidade isoladamente."
  }]
};

test("gera envelope de backup com formato, versão e data de exportação", () => {
  const envelope = createBackupEnvelope(sampleData, "2026-12-18T12:00:00.000Z");
  assert.equal(envelope.format, FORMAT);
  assert.equal(envelope.version, VERSION);
  assert.equal(envelope.exportedAt, "2026-12-18T12:00:00.000Z");
  assert.deepEqual(envelope.data, sampleData);
});

test("serializa backup JSON legível e terminado por quebra de linha", () => {
  const text = stringifyBackup(sampleData, "2026-12-18T12:00:00.000Z");
  assert.ok(text.endsWith("\n"));
  assert.match(text, /"format": "GENIALIDADE-PROJETO-INTEGRADO"/);
  assert.match(text, /"version": 1/);
  assert.match(text, /"event-1"/);
});

test("faz round-trip de exportação e importação com validação estrutural", () => {
  const text = stringifyBackup(sampleData, "2026-12-18T12:00:00.000Z");
  const parsed = parseBackupText(text);
  const restored = validateBackupData(parsed.data, []);
  assert.equal(parsed.format, FORMAT);
  assert.equal(parsed.version, VERSION);
  assert.equal(parsed.exportedAt, "2026-12-18T12:00:00.000Z");
  assert.deepEqual(restored.events, sampleData.events);
  assert.deepEqual(restored.evidences, sampleData.evidences);
  assert.deepEqual(restored.calculations, sampleData.calculations);
});

test("continua aceitando backup legado em JSON bruto sem envelope", () => {
  const parsed = parseBackupText(JSON.stringify(sampleData));
  assert.equal(parsed.format, null);
  assert.equal(parsed.version, null);
  assert.deepEqual(parsed.data, sampleData);
});

test("mantém compatibilidade com envelope legado sem identificador de formato", () => {
  const legacy = { version: 1, exportedAt: "2026-12-01", data: sampleData };
  const parsed = parseBackupText(JSON.stringify(legacy));
  assert.deepEqual(parsed.data, sampleData);
  assert.equal(parsed.version, 1);
});

test("backups antigos sem a coleção de comparações recebem lista vazia sem perder registros", () => {
  const legacyData = {
    events: [{ id: "event-1", title: "Evento antigo" }],
    evidences: [{ id: "evidence-1", eventId: "event-1" }]
  };
  const parsed = parseBackupText(JSON.stringify(legacyData));
  const restored = validateBackupData(parsed.data, []);
  assert.deepEqual(restored.events, legacyData.events);
  assert.deepEqual(restored.evidences, legacyData.evidences);
  assert.deepEqual(restored.calculations, []);
});

test("rejeita arquivo vazio ou apenas com espaços", () => {
  for (const value of ["", "   ", "\n\t"]) {
    assert.throws(() => parseBackupText(value), /Arquivo de backup vazio/);
  }
});

test("rejeita JSON malformado sem propagar erro interno do parser", () => {
  assert.throws(() => parseBackupText("{"), /Arquivo JSON inválido ou danificado/);
});

test("rejeita raiz nula, primitiva ou em array", () => {
  for (const value of ["null", "7", '"texto"', "[]"]) {
    assert.throws(() => parseBackupText(value), /Estrutura do backup inválida/);
  }
});

test("rejeita arquivos identificados como pertencentes a outro sistema", () => {
  assert.throws(
    () => parseBackupText(JSON.stringify({ format: "OUTRO-SISTEMA", version: 1, data: sampleData })),
    /Arquivo de outro sistema/
  );
});

test("rejeita versões ausentes de suporte, fracionárias ou não numéricas", () => {
  for (const version of [0, 2, 1.5, "1", null]) {
    assert.throws(
      () => parseBackupText(JSON.stringify({ format: FORMAT, version, data: sampleData })),
      /Versão de backup não suportada/
    );
  }
});

test("rejeita envelope atual sem dados ou com dados em formato inválido", () => {
  for (const payload of [
    { format: FORMAT, version: VERSION },
    { format: FORMAT, version: VERSION, data: null },
    { format: FORMAT, version: VERSION, data: [] },
    { format: FORMAT, version: VERSION, data: "texto" }
  ]) {
    assert.throws(
      () => parseBackupText(JSON.stringify(payload)),
      /Estrutura do backup inválida/
    );
  }
});

test("rejeita dados de exportação inválidos antes de gerar um arquivo", () => {
  for (const value of [null, [], "texto", 7]) {
    assert.throws(() => createBackupEnvelope(value), /Dados do backup inválidos/);
    assert.throws(() => stringifyBackup(value), /Dados do backup inválidos/);
  }
});

test("rejeita data de exportação vazia ou que não seja texto", () => {
  for (const timestamp of ["", "   ", null, 123]) {
    assert.throws(
      () => createBackupEnvelope(sampleData, timestamp),
      /Data de exportação inválida/
    );
  }
});

const projectRoot = path.join(__dirname, "..");

test("carrega módulos de catálogo, validação e formato antes da aplicação", () => {
  const html = fs.readFileSync(path.join(projectRoot, "index.html"), "utf8");
  const catalogIndex = html.indexOf('<script src="./catalogo.js"></script>');
  const validationIndex = html.indexOf('<script src="./backup-validation.js"></script>');
  const formatIndex = html.indexOf('<script src="./backup-format.js"></script>');
  const storageIndex = html.indexOf('<script src="./storage-safety.js"></script>');
  const appIndex = html.indexOf('<script src="./app.js"></script>');
  assert.ok(catalogIndex >= 0 && validationIndex > catalogIndex);
  assert.ok(formatIndex > validationIndex && storageIndex > formatIndex && appIndex > storageIndex);
});

test("inclui o módulo de formato no cache offline versionado", () => {
  const sw = fs.readFileSync(path.join(projectRoot, "sw.js"), "utf8");
  assert.match(sw, /genialidade-app-shell-v\d+/);
  assert.match(sw, /["']\.\/backup-format\.js["']/);
  assert.match(sw, /["']\.\/storage-safety\.js["']/);
});

test("copia o módulo de formato para a distribuição web", () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(projectRoot, "package.json"), "utf8"));
  assert.match(pkg.scripts["build:web"], /backup-format\.js/);
  assert.match(pkg.scripts["build:web"], /storage-safety\.js/);
});
