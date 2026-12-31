"use strict";

const pathModule = require("node:path");

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { validateGeographicHierarchy, isGeoEntityId, isIsoDate } = require("../scripts/validate-geographic-hierarchy");

const labels = new Map();
let nextLabelId = 1;
function geoId(label) {
  const key = String(label);
  if (!labels.has(key)) labels.set(key, nextLabelId++);
  return "GEO-00000000-0000-4000-8000-" + String(labels.get(key)).padStart(12, "0");
}
function entity(label, parentLabel = null, overrides = {}) {
  return {
    entity_id: geoId(label),
    canonical_language: "pt-BR",
    valid_from: null,
    valid_to: null,
    parent_entity_id: parentLabel === null ? null : geoId(parentLabel),
    identifiers: [],
    status_claims: [],
    ...overrides
  };
}

test("aceita hierarquia válida com raiz e vários níveis", () => {
  const records = [
    entity("root"),
    entity("state", "root"),
    entity("city", "state")
  ];
  assert.deepEqual(validateGeographicHierarchy(records), []);
});

test("detecta ciclo simples e ciclo com três entidades sem repetir o diagnóstico", () => {
  const records = [
    entity("a", "b"),
    entity("b", "a"),
    entity("c", "d"),
    entity("d", "e"),
    entity("e", "c")
  ];
  const diagnostics = validateGeographicHierarchy(records);
  const cycles = diagnostics.filter(item => item.code === "HIERARCHY_CYCLE");
  assert.equal(cycles.length, 2);
  assert.deepEqual(cycles[0].entity_ids, [geoId("a"), geoId("b"), geoId("a")]);
  assert.deepEqual(cycles[1].entity_ids, [geoId("c"), geoId("d"), geoId("e"), geoId("c")]);
});

test("detecta autorreferência, pai inexistente e ID duplicado", () => {
  const diagnostics = validateGeographicHierarchy([
    entity("self", "self"),
    entity("orphan", "absent"),
    entity("duplicate"),
    entity("duplicate")
  ]);
  const codes = diagnostics.map(item => item.code);
  assert.ok(codes.includes("SELF_PARENT"));
  assert.ok(codes.includes("MISSING_PARENT"));
  assert.ok(codes.includes("DUPLICATE_ENTITY_ID"));
});

test("não confunde ciclos independentes nem pais ausentes com ciclos", () => {
  const diagnostics = validateGeographicHierarchy([
    entity("root"),
    entity("child", "root"),
    entity("orphan", "unknown")
  ]);
  assert.equal(diagnostics.filter(item => item.code === "HIERARCHY_CYCLE").length, 0);
  assert.equal(diagnostics.filter(item => item.code === "MISSING_PARENT").length, 1);
});

test("rejeita entrada que não seja uma coleção ou cadastro de fontes com tipo incorreto", () => {
  assert.throws(() => validateGeographicHierarchy(null), TypeError);
  assert.throws(() => validateGeographicHierarchy([], "SRC-001"), TypeError);
});

test("rejeita IDs fora do formato UUID canônico, hífens deslocados e espaços", () => {
  assert.equal(isGeoEntityId(geoId("valid")), true);
  for (const invalid of [
    "GEO-root",
    "GEO-123e4567-e89b-12d3-a456426614174000",
    "GEO-123e4567-e89b-12d3-a456-42661417400Z",
    " GEO-123e4567-e89b-12d3-a456-426614174000",
    "GEO-123e4567--e89b-12d3-a456-426614174000"
  ]) {
    assert.equal(isGeoEntityId(invalid), false, invalid);
  }
  const malformed = entity("malformed", null, { entity_id: "GEO-root" });
  const invalidParent = entity("child-bad-parent", "valid", { parent_entity_id: "GEO-root" });
  const diagnostics = validateGeographicHierarchy([malformed, invalidParent]);
  assert.ok(diagnostics.some(item => item.code === "INVALID_ENTITY_ID_FORMAT"));
  assert.ok(diagnostics.some(item => item.code === "INVALID_PARENT_ID_FORMAT"));
});

test("rejeita IDs de entidade vazios, só com espaços e objetos em vez de registros", () => {
  const diagnostics = validateGeographicHierarchy([
    { entity_id: "", identifiers: [], status_claims: [] },
    { entity_id: "   ", identifiers: [], status_claims: [] },
    [],
    null
  ]);
  assert.equal(diagnostics.filter(item => item.code === "INVALID_ENTITY_ID").length, 4);
});

test("verifica referências de fontes de alegações de status sem validar automaticamente", () => {
  const record = entity("status", null, {
    status_claims: [{ status: "member", source_ref: "SRC-001", valid_from: "1945-10-24", valid_to: null }]
  });
  assert.ok(validateGeographicHierarchy([record]).some(item => item.code === "SOURCE_REGISTRY_NOT_PROVIDED"));
  assert.ok(validateGeographicHierarchy([record], ["SRC-002"]).some(item => item.code === "UNKNOWN_STATUS_CLAIM_SOURCE"));
  assert.deepEqual(validateGeographicHierarchy([record], ["SRC-001"]), []);
  const missing = entity("missing-source", null, {
    status_claims: [{ status: "under_review", source_ref: "  " }]
  });
  assert.ok(validateGeographicHierarchy([missing], []).some(item => item.code === "MISSING_STATUS_CLAIM_SOURCE"));
});

test("permite reutilização temporal não sobreposta do mesmo código e separa emissores", () => {
  const record = entity("historical-identifiers", null, {
    identifiers: [
      { scheme: "SOURCE-CODE", code: "001", issuer: "ORG-A", source_ref: "SRC-A", valid_from: "2000-01-01", valid_to: "2009-12-31" },
      { scheme: "SOURCE-CODE", code: "001", issuer: "ORG-A", source_ref: "SRC-A", valid_from: "2010-01-01", valid_to: "2019-12-31" },
      { scheme: "SOURCE-CODE", code: "001", issuer: "ORG-B", source_ref: "SRC-B", valid_from: "2000-01-01", valid_to: "2019-12-31" }
    ]
  });
  const diagnostics = validateGeographicHierarchy([record], ["SRC-A", "SRC-B"]);
  assert.equal(diagnostics.filter(item => item.code === "DUPLICATE_EXTERNAL_IDENTIFIER").length, 0);
});

test("detecta vigências sobrepostas para o mesmo esquema, emissor e código", () => {
  const record = entity("overlapping-identifiers", null, {
    identifiers: [
      { scheme: "SOURCE-CODE", code: "001", issuer: "ORG-A", source_ref: "SRC-A", valid_from: "2000-01-01", valid_to: "2010-06-30" },
      { scheme: "SOURCE-CODE", code: "001", issuer: "ORG-A", source_ref: "SRC-A", valid_from: "2010-06-30", valid_to: "2020-12-31" }
    ]
  });
  const diagnostics = validateGeographicHierarchy([record], ["SRC-A"]);
  assert.equal(diagnostics.filter(item => item.code === "DUPLICATE_EXTERNAL_IDENTIFIER").length, 1);
});

test("rejeita datas impossíveis e intervalos de vigência invertidos", () => {
  assert.equal(isIsoDate("2000-02-29"), true);
  assert.equal(isIsoDate("1900-02-29"), false);
  assert.equal(isIsoDate("2026-04-31"), false);
  assert.equal(isIsoDate("0001-01-01"), true);
  assert.equal(isIsoDate("0000-01-01"), false);
  const record = entity("range", null, {
    identifiers: [{ scheme: "UN-M49", code: "076", issuer: "UNSD", valid_from: "2020-05-01", valid_to: "2020-04-30" }],
    status_claims: [{ status: "status", source_ref: "SRC-001", valid_from: "2024-01-01", valid_to: "2023-12-31" }]
  });
  const diagnostics = validateGeographicHierarchy([record], ["SRC-001"]);
  assert.equal(diagnostics.filter(item => item.code === "INVERTED_VALIDITY_RANGE").length, 2);
});

test("detecta hierarquia profunda sem recursão ou estouro de pilha", () => {
  const records = [];
  const count = 3000;
  for (let index = 0; index < count; index += 1) {
    records.push(entity("deep-" + index, index === 0 ? null : "deep-" + (index - 1)));
  }
  assert.deepEqual(validateGeographicHierarchy(records), []);
});

test("distingue lista de fontes vazia de referência não fornecida", () => {
  const record = entity("source", null, { status_claims: [{ status: "claim", source_ref: "SRC-X" }] });
  const noRegistry = validateGeographicHierarchy([record]);
  const emptyRegistry = validateGeographicHierarchy([record], []);
  assert.equal(noRegistry.filter(item => item.code === "SOURCE_REGISTRY_NOT_PROVIDED").length, 1);
  assert.equal(emptyRegistry.filter(item => item.code === "UNKNOWN_STATUS_CLAIM_SOURCE").length, 1);
});

test("schema geográfico exige UUID canônico e data ISO no acesso à fonte", () => {
  const schemaPath = path.resolve(__dirname, "../schemas/geographic-entity.schema.json");
  const schema = JSON.parse(fs.readFileSync(schemaPath, "utf8"));
  const strictId = "^GEO-[0-9A-Fa-f]{8}-[0-9A-Fa-f]{4}-[1-8][0-9A-Fa-f]{3}-[89ABab][0-9A-Fa-f]{3}-[0-9A-Fa-f]{12}$";
  assert.equal(schema.properties.entity_id.pattern, strictId);
  assert.equal(schema.properties.parent_entity_id.pattern, strictId);
  assert.equal(schema.properties.source.properties.accessed_on.format, "date");
});

test("exige fonte e identificador externo sem duplicidade e vigência da própria entidade", () => {
  const record = entity("provenance", null, {
    canonical_language: "pt-BR",
    valid_from: "2020-05-01",
    valid_to: "2020-04-30",
    identifiers: [
      { scheme: "UN-M49", code: "076", issuer: "UNSD", source_ref: "SRC-001" },
      { scheme: "UN-M49", code: "076", issuer: "UNSD", source_ref: "SRC-001" }
    ]
  });
  const diagnostics = validateGeographicHierarchy([record], ["SRC-001"]);
  assert.ok(diagnostics.some(item => item.code === "INVERTED_VALIDITY_RANGE" && item.record_kind === "entity"));
  assert.ok(diagnostics.some(item => item.code === "DUPLICATE_EXTERNAL_IDENTIFIER"));
  const missingSource = entity("missing-identifier-source", null, {
    canonical_language: "pt-BR",
    valid_from: null,
    valid_to: null,
    identifiers: [{ scheme: "ISO-3166-1", code: "BR", issuer: "ISO" }]
  });
  assert.ok(validateGeographicHierarchy([missingSource], []).some(item => item.code === "MISSING_IDENTIFIER_SOURCE"));
});


test("M49 não é usado como classificação de desenvolvimento e as fontes temáticas permanecem separadas", () => {
  const registry = JSON.parse(fs.readFileSync(path.join(__dirname, "../data/geographic-source-registry.json"), "utf8"));
  const m49 = registry.sources.find(source => source.source_id === "SRC-UNSD-M49");
  const worldBank = registry.sources.find(source => source.source_id === "SRC-WB-INCOME-GROUPS");
  const undp = registry.sources.find(source => source.source_id === "SRC-UNDP-HDR-HDI");
  const unesco = registry.sources.find(source => source.source_id === "SRC-UNESCO-UIS");

  assert.ok(m49.not_authoritative_for.includes("classificação geral de desenvolvimento socioeconômico"));
  assert.match(m49.interpretation_note, /não define estágio de desenvolvimento/);
  assert.ok(worldBank.authority_scope.some(item => item.includes("low, lower-middle, upper-middle e high income")));
  assert.ok(worldBank.not_authoritative_for.includes("classificação universal de desenvolvimento humano ou social"));
  assert.ok(undp.authority_scope.some(item => item.includes("Índice de Desenvolvimento Humano")));
  assert.ok(undp.not_authoritative_for.includes("descrição completa de todas as dimensões do desenvolvimento"));
  assert.ok(unesco.authority_scope.some(item => item.includes("educação, ciência, cultura e demografia")));
  assert.ok(unesco.not_authoritative_for.includes("classificação geral de desenvolvimento socioeconômico de países"));

  for (const source of [m49, worldBank, undp, unesco]) {
    assert.equal(source.data_imported, false, source.source_id + " não pode ser marcado como importado sem evidência");
  }
  assert.ok(registry.rules.some(rule => rule.includes("M49 não deve ser usado para classificar nível de desenvolvimento")));
  assert.ok(registry.rules.some(rule => rule.includes("Não consolidar fontes M49, Banco Mundial, PNUD e UNESCO")));
});


test("registro geográfico mantém proveniência mínima, IDs únicos e estado de importação explícito", () => {
  const registryPath = pathModule.resolve(__dirname, "../data/geographic-source-registry.json");
  const registry = JSON.parse(fs.readFileSync(registryPath, "utf8"));
  assert.equal(registry.registry_id, "iceh-geographic-source-registry");
  assert.equal(registry.status, "proposed_not_validated");
  assert.equal(registry.data_imported, false);
  assert.ok(Array.isArray(registry.sources) && registry.sources.length > 0);
  assert.ok(Array.isArray(registry.rules) && registry.rules.length > 0);

  const seen = new Set();
  for (const source of registry.sources) {
    assert.ok(source && typeof source === "object" && !Array.isArray(source));
    assert.equal(typeof source.source_id, "string");
    assert.ok(source.source_id.trim().length > 0);
    assert.ok(!seen.has(source.source_id), "source_id duplicado: " + source.source_id);
    seen.add(source.source_id);
    assert.equal(typeof source.institution, "string");
    assert.ok(source.institution.trim().length > 0);
    assert.equal(typeof source.dataset, "string");
    assert.ok(source.dataset.trim().length > 0);
    assert.match(source.url, /^https:\/\//);
    assert.ok(Array.isArray(source.authority_scope) && source.authority_scope.length > 0);
    assert.ok(source.authority_scope.every(item => typeof item === "string" && item.trim().length > 0), source.source_id + " possui escopo de autoridade vazio ou inválido");
    assert.ok(Array.isArray(source.not_authoritative_for) && source.not_authoritative_for.length > 0);
    assert.ok(source.not_authoritative_for.every(item => typeof item === "string" && item.trim().length > 0), source.source_id + " possui limite de autoridade vazio ou inválido");
    assert.equal(typeof source.interpretation_note, "string");
    assert.ok(source.interpretation_note.trim().length > 0);
    assert.match(source.accessed_on, /^\d{4}-\d{2}-\d{2}$/);
    assert.equal(new Date(source.accessed_on + "T00:00:00.000Z").toISOString().slice(0, 10), source.accessed_on, source.source_id + " possui data de acesso impossível");
    assert.equal(source.data_imported, false, source.source_id + " não pode ser marcado como importado sem dados reconciliados");
  }
});


test("registro geográfico preserva os oito domínios de fonte previstos sem declarar importação", () => {
  const registry = JSON.parse(fs.readFileSync(path.join(__dirname, "../data/geographic-source-registry.json"), "utf8"));
  const requiredSourceIds = [
    "SRC-UNSD-M49",
    "SRC-ISO-3166-1",
    "SRC-WB-COUNTRY-API",
    "SRC-WB-AGGREGATES",
    "SRC-UN-SALB",
    "SRC-WB-INCOME-GROUPS",
    "SRC-UNDP-HDR-HDI",
    "SRC-UNESCO-UIS"
  ];
  const actualSourceIds = registry.sources.map(source => source.source_id);
  assert.equal(new Set(actualSourceIds).size, actualSourceIds.length, "o registro não pode conter source_id duplicado");
  for (const sourceId of requiredSourceIds) {
    assert.ok(actualSourceIds.includes(sourceId), "domínio de fonte ausente: " + sourceId);
  }
  assert.equal(registry.accessed_on, "2026-12-31");
  assert.equal(new Date(registry.accessed_on + "T00:00:00.000Z").toISOString().slice(0, 10), registry.accessed_on);
  assert.equal(new Set(registry.rules).size, registry.rules.length, "regras repetidas devem ser reconciliadas");
  assert.ok(registry.sources.every(source => source.data_imported === false));
  assert.equal(registry.data_imported, false);
  assert.equal(registry.status, "proposed_not_validated");
});
