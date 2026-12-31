"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { validateTerritorialEvents, isIsoDate } = require("../scripts/validate-territorial-events");

const ids = ["GEO-A", "GEO-B", "GEO-C"];
const sourceIds = ["SRC-OFFICIAL-001"];
const event = (overrides = {}) => ({
  event_id: "TERR-EVENT-001",
  event_type: "division",
  effective_date: "1991-12-26",
  predecessor_entity_ids: ["GEO-A"],
  successor_entity_ids: ["GEO-B", "GEO-C"],
  source_ref: "SRC-OFFICIAL-001",
  ...overrides
});

test("aceita divisão documentada com predecessora, sucessoras e fonte", () => {
  assert.deepEqual(validateTerritorialEvents([event()], ids, sourceIds), []);
});

test("rejeita referência de fonte territorial ausente no cadastro", () => {
  const diagnostics = validateTerritorialEvents([event({ source_ref: "SRC-NOT-REGISTERED" })], ids, sourceIds);
  assert.ok(diagnostics.some(item => item.code === "UNKNOWN_EVENT_SOURCE"));
});

test("valida datas reais no formato ISO e rejeita datas impossíveis", () => {
  assert.equal(isIsoDate("2000-02-29"), true);
  assert.equal(isIsoDate("1900-02-29"), false);
  assert.equal(isIsoDate("2026-04-31"), false);
  assert.equal(isIsoDate("0000-01-01"), false);
  assert.equal(isIsoDate("26/12/1991"), false);
});

test("detecta IDs de evento duplicados e tipo não reconhecido", () => {
  const diagnostics = validateTerritorialEvents([event(), event({ event_type: "invented" })], ids, sourceIds);
  assert.ok(diagnostics.some(item => item.code === "DUPLICATE_EVENT_ID"));
  assert.ok(diagnostics.some(item => item.code === "INVALID_EVENT_TYPE"));
});

test("exige fonte, data efetiva e relações territoriais verificáveis", () => {
  const diagnostics = validateTerritorialEvents([event({
    effective_date: "1991-02-29",
    source_ref: "",
    predecessor_entity_ids: ["GEO-NOT-REGISTERED"],
    successor_entity_ids: []
  })], ids, sourceIds);
  const codes = diagnostics.map(item => item.code);
  assert.ok(codes.includes("INVALID_EFFECTIVE_DATE"));
  assert.ok(codes.includes("MISSING_EVENT_SOURCE"));
  assert.ok(codes.includes("UNKNOWN_RELATED_ENTITY"));
  assert.ok(codes.includes("SUCCESSION_EVENT_REQUIRES_BOTH_SIDES"));
});

test("renomeação exige referência a uma única entidade sem criar sucessão fictícia", () => {
  assert.deepEqual(validateTerritorialEvents([event({
    event_type: "renaming",
    predecessor_entity_ids: ["GEO-A"],
    successor_entity_ids: ["GEO-A"]
  })], ids, sourceIds), []);
  const invalid = validateTerritorialEvents([event({
    event_type: "renaming",
    predecessor_entity_ids: ["GEO-A"],
    successor_entity_ids: ["GEO-B"]
  })], ids, sourceIds);
  assert.ok(invalid.some(item => item.code === "SINGLE_ENTITY_EVENT_REQUIRES_ONE_ENTITY"));
});

test("rejeita relações repetidas, listas inválidas e eventos sem entidades", () => {
  const diagnostics = validateTerritorialEvents([
    event({ predecessor_entity_ids: ["GEO-A", "GEO-A"] }),
    event({ event_id: "TERR-EVENT-002", predecessor_entity_ids: "GEO-A", successor_entity_ids: [] }),
    event({ event_id: "TERR-EVENT-003", predecessor_entity_ids: [], successor_entity_ids: [] })
  ], ids, sourceIds);
  const codes = diagnostics.map(item => item.code);
  assert.ok(codes.includes("DUPLICATE_RELATED_ENTITY_ID"));
  assert.ok(codes.includes("INVALID_ENTITY_RELATION_LIST"));
  assert.ok(codes.includes("EVENT_WITHOUT_ENTITIES"));
});

test("rejeita coleções e cadastros de entidades com tipos incorretos", () => {
  assert.throws(() => validateTerritorialEvents(null, ids, sourceIds), TypeError);
  assert.throws(() => validateTerritorialEvents([], "GEO-A", sourceIds), TypeError);
  assert.throws(() => validateTerritorialEvents([], ids), TypeError);
  assert.throws(() => validateTerritorialEvents([], ids, "SRC-OFFICIAL-001"), TypeError);
});

test("exige as duas listas de relações, mesmo quando uma delas é vazia", () => {
  const diagnostics = validateTerritorialEvents([event({ successor_entity_ids: undefined })], ids, sourceIds);
  assert.ok(diagnostics.some(item => item.code === "INVALID_ENTITY_RELATION_LIST" && item.field === "successor_entity_ids"));
});

test("valida nível de certeza, nota de continuidade e limitações opcionais", () => {
  const valid = event({
    certainty: "contested",
    continuity_note: "A continuidade estatística exige revisão.",
    limitations: ["Fronteiras históricas em revisão."]
  });
  assert.deepEqual(validateTerritorialEvents([valid], ids, sourceIds), []);

  const diagnostics = validateTerritorialEvents([event({
    certainty: "certain",
    continuity_note: 12,
    limitations: "sem lista"
  })], ids, sourceIds);
  const codes = diagnostics.map(item => item.code);
  assert.ok(codes.includes("INVALID_EVENT_CERTAINTY"));
  assert.ok(codes.includes("INVALID_CONTINUITY_NOTE"));
  assert.ok(codes.includes("INVALID_EVENT_LIMITATIONS"));
});

test("não aceita espaços ocultos em IDs de eventos, entidades ou referências de fonte", () => {
  const diagnostics = validateTerritorialEvents([event({
    event_id: " TERR-EVENT-001 ",
    source_ref: " SRC-OFFICIAL-001 ",
    predecessor_entity_ids: [" GEO-A "]
  })], ids, sourceIds);
  const codes = diagnostics.map(item => item.code);
  assert.ok(codes.includes("EVENT_ID_WHITESPACE"));
  assert.ok(codes.includes("EVENT_SOURCE_WHITESPACE"));
  assert.ok(codes.includes("RELATED_ENTITY_ID_WHITESPACE"));
  assert.ok(codes.includes("UNKNOWN_RELATED_ENTITY"));
});
