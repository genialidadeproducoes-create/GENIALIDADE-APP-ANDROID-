"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const geo = JSON.parse(fs.readFileSync(path.join(root, "schemas", "geographic-entity.schema.json"), "utf8"));
const territorial = JSON.parse(fs.readFileSync(path.join(root, "schemas", "territorial-event.schema.json"), "utf8"));
const observation = JSON.parse(fs.readFileSync(path.join(root, "schemas", "development-observation.schema.json"), "utf8"));
const sourceRegistry = JSON.parse(fs.readFileSync(path.join(root, "data", "geographic-source-registry.json"), "utf8"));

test("schemas do projeto não usam domínio .example como identificador de produção", () => {
  for (const schema of [geo, territorial, observation]) {
    assert.equal(typeof schema.$schema, "string");
    assert.equal(schema.$schema, "https://json-schema.org/draft/2020-12/schema");
    assert.ok(!String(schema.$id || "").includes(".example"));
  }
});

test("entidade geográfica exige idioma canônico e vigência temporal", () => {
  for (const field of ["entity_id", "canonical_name", "canonical_language", "entity_class", "identifiers", "status_claims", "review_status", "valid_from", "valid_to", "source", "limitations"]) {
    assert.ok(geo.required.includes(field), "campo obrigatório ausente: " + field);
  }
  assert.equal(geo.properties.valid_from.format, "date");
  assert.equal(geo.properties.valid_to.format, "date");
  assert.deepEqual(geo.properties.valid_from.type, ["string", "null"]);
  assert.deepEqual(geo.properties.valid_to.type, ["string", "null"]);
});

test("IDs GEO exigem UUID canônico e não aceitam apenas 36 caracteres arbitrários", () => {
  const pattern = new RegExp(geo.properties.entity_id.pattern);
  assert.ok(pattern.test("GEO-123e4567-e89b-12d3-a456-426614174000"));
  assert.ok(!pattern.test("GEO-123456789012345678901234567890123456"));
  assert.equal(geo.properties.parent_entity_id.pattern, geo.properties.entity_id.pattern);
});

test("identificadores externos guardam referência de proveniência", () => {
  const identifiers = geo.properties.identifiers.items;
  assert.ok(identifiers.required.includes("source_ref"));
  assert.equal(identifiers.properties.valid_from.format, "date");
  assert.equal(identifiers.properties.valid_to.format, "date");
  assert.equal(geo.properties.source.properties.accessed_on.format, "date");
});

test("referência geométrica preserva dataset, versão, licença, CRS e origem", () => {
  const geometry = geo.properties.geometry_reference;
  assert.ok(geometry);
  for (const field of ["provider", "dataset", "version", "source_ref", "license", "coordinate_reference_system", "accessed_on"]) {
    assert.ok(geometry.required.includes(field), "campo geométrico sem proveniência: " + field);
  }
  assert.equal(geometry.properties.accessed_on.format, "date");
  assert.ok(geometry.properties.sha256);
});

test("registro de fontes mundiais fica em rascunho e não afirma importação", () => {
  assert.equal(sourceRegistry.status, "proposed_not_validated");
  assert.equal(sourceRegistry.data_imported, false);
  const ids = sourceRegistry.sources.map(source => source.source_id);
  for (const id of ["SRC-UNSD-M49", "SRC-ISO-3166-1", "SRC-WB-COUNTRY-API", "SRC-WB-AGGREGATES"]) {
    assert.ok(ids.includes(id), "fonte ausente: " + id);
  }
  for (const source of sourceRegistry.sources) {
    assert.match(source.url, /^https:\/\//);
    assert.equal(source.data_imported, false);
    assert.ok(Array.isArray(source.authority_scope) && source.authority_scope.length > 0);
    assert.ok(Array.isArray(source.not_authoritative_for) && source.not_authoritative_for.length > 0);
  }
  const m49 = sourceRegistry.sources.find(source => source.source_id === "SRC-UNSD-M49");
  assert.ok(m49.not_authoritative_for.includes("soberania"));
});

test("SALB é fonte separada para unidades administrativas subnacionais, sem ser usada como prova de soberania", () => {
  const salb = sourceRegistry.sources.find(source => source.source_id === "SRC-UN-SALB");
  const m49 = sourceRegistry.sources.find(source => source.source_id === "SRC-UNSD-M49");
  assert.ok(salb, "fonte SALB deve estar registrada");
  assert.ok(m49, "fonte M49 deve continuar registrada");
  assert.notEqual(salb.source_id, m49.source_id);
  assert.match(salb.url, /^https:\/\/salb\.un\.org\//);
  assert.match(salb.methodology_url, /^https:\/\/www\.un\.org\//);
  assert.equal(salb.data_imported, false);
  assert.ok(salb.authority_scope.some(value => /unidades administrativas subnacionais/i.test(value)));
  assert.ok(salb.not_authoritative_for.some(value => /soberania/i.test(value)));
  assert.ok(salb.not_authoritative_for.some(value => /delimitação de fronteiras/i.test(value)));
  assert.match(salb.interpretation_note, /variam por país/i);
  assert.equal(sourceRegistry.data_imported, false);
});

test("IDs de fontes mundiais são únicos e SALB não amplia automaticamente o universo geográfico", () => {
  const ids = sourceRegistry.sources.map(source => source.source_id);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(sourceRegistry.rules.some(rule => /Não importar uma lista final nem anunciar contagem mundial/i.test(rule)));
});

test("regras de fonte mantêm unidade estatística, agregado e status político separados", () => {
  assert.ok(sourceRegistry.rules.some(rule => /não prova afiliação política ou soberania/i.test(rule)));
  assert.ok(sourceRegistry.rules.some(rule => /agregados do Banco Mundial/i.test(rule)));
  assert.ok(sourceRegistry.rules.some(rule => /não unir registros/i.test(rule)));
});
