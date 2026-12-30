"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { validateGeographicHierarchy } = require("../scripts/validate-geographic-hierarchy");

function entity(entity_id, parent_entity_id = null) {
  return { entity_id, parent_entity_id };
}

test("aceita hierarquia válida com raiz e vários níveis", () => {
  const records = [
    entity("GEO-root"),
    entity("GEO-state", "GEO-root"),
    entity("GEO-city", "GEO-state")
  ];
  assert.deepEqual(validateGeographicHierarchy(records), []);
});

test("detecta ciclo simples e ciclo com três entidades sem repetir o diagnóstico", () => {
  const records = [
    entity("GEO-a", "GEO-b"),
    entity("GEO-b", "GEO-a"),
    entity("GEO-c", "GEO-d"),
    entity("GEO-d", "GEO-e"),
    entity("GEO-e", "GEO-c")
  ];
  const diagnostics = validateGeographicHierarchy(records);
  const cycles = diagnostics.filter(item => item.code === "HIERARCHY_CYCLE");
  assert.equal(cycles.length, 2);
  assert.deepEqual(cycles[0].entity_ids, ["GEO-a", "GEO-b", "GEO-a"]);
  assert.deepEqual(cycles[1].entity_ids, ["GEO-c", "GEO-d", "GEO-e", "GEO-c"]);
});

test("detecta autorreferência, pai inexistente e ID duplicado", () => {
  const diagnostics = validateGeographicHierarchy([
    entity("GEO-self", "GEO-self"),
    entity("GEO-orphan", "GEO-absent"),
    entity("GEO-duplicate"),
    entity("GEO-duplicate")
  ]);
  const codes = diagnostics.map(item => item.code);
  assert.ok(codes.includes("SELF_PARENT"));
  assert.ok(codes.includes("MISSING_PARENT"));
  assert.ok(codes.includes("DUPLICATE_ENTITY_ID"));
});

test("não confunde ciclos independentes nem pais ausentes com ciclos", () => {
  const diagnostics = validateGeographicHierarchy([
    entity("GEO-root"),
    entity("GEO-child", "GEO-root"),
    entity("GEO-orphan", "GEO-unknown")
  ]);
  assert.equal(diagnostics.filter(item => item.code === "HIERARCHY_CYCLE").length, 0);
  assert.equal(diagnostics.filter(item => item.code === "MISSING_PARENT").length, 1);
});

test("rejeita entrada que não seja uma coleção", () => {
  assert.throws(() => validateGeographicHierarchy(null), TypeError);
});

test("distingue raiz nula de identificador de pai vazio ou inválido", () => {
  const diagnostics = validateGeographicHierarchy([
    entity("GEO-root", null),
    entity("GEO-empty", ""),
    entity("GEO-whitespace", "   "),
    entity("GEO-number", 42),
    entity("GEO-undefined")
  ]);
  assert.equal(diagnostics.filter(item => item.code === "INVALID_PARENT_ID").length, 3);
  assert.deepEqual(diagnostics.filter(item => item.code === "INVALID_PARENT_ID").map(item => item.entity_id), [
    "GEO-empty", "GEO-whitespace", "GEO-number"
  ]);
  assert.deepEqual(diagnostics.filter(item => item.code === "INVALID_ENTITY_ID"), []);
});

test("rejeita IDs de entidade vazios, só com espaços e objetos em vez de registros", () => {
  const diagnostics = validateGeographicHierarchy([
    entity(""),
    entity("   "),
    [],
    null
  ]);
  assert.equal(diagnostics.filter(item => item.code === "INVALID_ENTITY_ID").length, 4);
});
