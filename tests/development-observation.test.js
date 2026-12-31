"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const schema = JSON.parse(fs.readFileSync("schemas/development-observation.schema.json", "utf8"));
const catalog = JSON.parse(fs.readFileSync("data/development-dimensions.json", "utf8"));

function validType(value, type) {
  if (Array.isArray(type)) return type.some(item => validType(value, item));
  if (type === "null") return value === null;
  if (type === "object") return value !== null && typeof value === "object" && !Array.isArray(value);
  if (type === "array") return Array.isArray(value);
  if (type === "integer") return Number.isInteger(value);
  if (type === "number") return typeof value === "number" && Number.isFinite(value);
  return typeof value === type;
}

// Minimal deterministic evaluator for the JSON Schema keywords used by this contract.
// It deliberately fails on unknown keywords so a schema change cannot silently weaken this test.
function validate(value, rule, path = "$") {
  const errors = [];
  const known = new Set(["$schema", "$id", "title", "description", "type", "additionalProperties", "required", "properties", "enum", "pattern", "minLength", "format", "items", "uniqueItems", "allOf", "if", "then"]);
  for (const key of Object.keys(rule)) if (!known.has(key)) errors.push(`${path}: unsupported schema keyword ${key}`);
  if (rule.type && !validType(value, rule.type)) return [`${path}: expected ${JSON.stringify(rule.type)}`];
  if (rule.enum && !rule.enum.includes(value)) errors.push(`${path}: value not in enum`);
  if (typeof value === "string") {
    if (rule.minLength && value.length < rule.minLength) errors.push(`${path}: string too short`);
    if (rule.pattern && !(new RegExp(rule.pattern).test(value))) errors.push(`${path}: pattern mismatch`);
    if (rule.format === "uri") { try { const u = new URL(value); if (!u.protocol || !u.host) throw Error(); } catch { errors.push(`${path}: invalid uri`); } }
    if (rule.format === "date") {
      const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
      const valid = match && (() => {
        const year = Number(match[1]), month = Number(match[2]), day = Number(match[3]);
        const date = new Date(Date.UTC(year, month - 1, day));
        return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
      })();
      if (!valid) errors.push(`${path}: invalid date`);
    }
  }
  if (Array.isArray(value)) {
    if (rule.uniqueItems && new Set(value.map(x => JSON.stringify(x))).size !== value.length) errors.push(`${path}: duplicate items`);
    if (rule.items) value.forEach((item, i) => errors.push(...validate(item, rule.items, `${path}[${i}]`)));
  }
  if (value && typeof value === "object" && !Array.isArray(value)) {
    for (const key of rule.required || []) if (!(key in value)) errors.push(`${path}: missing ${key}`);
    if (rule.additionalProperties === false) for (const key of Object.keys(value)) if (!(key in (rule.properties || {}))) errors.push(`${path}: unexpected property ${key}`);
    for (const [key, childRule] of Object.entries(rule.properties || {})) if (key in value) errors.push(...validate(value[key], childRule, `${path}.${key}`));
  }
  for (const clause of rule.allOf || []) {
    const condition = clause.if;
    const applies = !validate(value, condition, path).length;
    if (applies && clause.then) errors.push(...validate(value, clause.then, path));
  }
  return errors;
}

function observation(overrides = {}) {
  return {
    observation_id: "obs-test-001",
    entity_id: "GEO-123e4567-e89b-12d3-a456-426614174000",
    indicator_code: "EDU.LIT.RATE",
    indicator_name: "Taxa de alfabetização",
    dimension: "education_learning",
    reference_period: "2022",
    value: 91.5,
    unit: "%",
    source: {
      institution: "UNESCO Institute for Statistics",
      dataset: "UIS",
      series_code: "LIT",
      url: "https://uis.unesco.org/",
      accessed_on: "2026-12-30"
    },
    method: "Valor transcrito da série oficial; aguardando reconciliação.",
    data_status: "observed",
    validation_status: "extracted",
    limitations: ["Exemplo sintético de teste; não é dado oficial importado."],
    ...overrides
  };
}

test("aceita observação completa e válida", () => {
  assert.deepEqual(validate(observation(), schema), []);
});

test("rejeita código externo M49 como identificador interno da observação", () => {
  const invalid = observation({ entity_id: "M49-076" });
  assert.ok(validate(invalid, schema).some(error => error.includes("pattern mismatch")));
});

test("rejeita dimensão desconhecida, URL inválida, data inválida e propriedade extra", () => {
  const bad = observation({ dimension: "intelligence_score", extra: true });
  bad.source.url = "javascript:alert(1)";
  bad.source.accessed_on = "30/12/2026";
  assert.ok(validate(bad, schema).length >= 4);
});

test("rejeita campos obrigatórios ausentes e valor com tipo inválido", () => {
  const bad = observation({ entity_id: "", value: "91,5" });
  delete bad.source.institution;
  const errors = validate(bad, schema);
  assert.ok(errors.some(x => x.includes("entity_id")));
  assert.ok(errors.some(x => x.includes("expected")));
  assert.ok(errors.some(x => x.includes("institution")));
});

test("ausência é null com justificativa; nunca se converte automaticamente em zero", () => {
  const missing = observation({ value: null, data_status: "missing", missing_reason: "A fonte não publicou a série para este período." });
  assert.deepEqual(validate(missing, schema), []);
  const noReason = observation({ value: null, data_status: "missing" });
  assert.ok(validate(noReason, schema).some(x => x.includes("missing_reason")));
  const falseZero = observation({ value: 0, data_status: "missing", missing_reason: "Série ausente." });
  assert.ok(validate(falseZero, schema).some(x => x.includes("expected")));
});

test("not_applicable e not_collected exigem valor null, não zero", () => {
  for (const data_status of ["not_applicable", "not_collected"]) {
    assert.deepEqual(validate(observation({ value: null, data_status, missing_reason: "Estado documentado." }), schema), []);
    assert.ok(validate(observation({ value: 0, data_status }), schema).length > 0);
  }
});

test("não aceita número não finito nem códigos de indicador fora do padrão", () => {
  assert.ok(validate(observation({ value: Infinity }), schema).length > 0);
  assert.ok(validate(observation({ indicator_code: "educação livre" }), schema).length > 0);
});

test("catálogo mantém oito dimensões únicas e escopo contextual sem pontuação composta", () => {
  const codes = catalog.dimensions.map(item => item.code);
  assert.equal(codes.length, 8);
  assert.equal(new Set(codes).size, 8);
  assert.equal(catalog.status, "proposed_not_validated");
  assert.equal(catalog.calculation_scope, "contextual_registry_only");
  assert.ok(catalog.rules.some(rule => /Ausência nunca é zero/.test(rule)));
  assert.ok(catalog.rules.some(rule => /Não construir nota composta/.test(rule)));
});

test("valida datas reais de calendário, incluindo ano bissexto", () => {
  const leap = observation();
  leap.source.accessed_on = "2024-02-29";
  assert.deepEqual(validate(leap, schema), []);
  for (const invalidDate of ["2025-02-29", "2026-04-31", "2026-13-01", "0000-01-01"]) {
    const bad = observation();
    bad.source.accessed_on = invalidDate;
    assert.ok(validate(bad, schema).some(error => error.includes("invalid date")), invalidDate);
  }
});

test("valida hash SHA-256 e unicidade dos vínculos de observações", () => {
  const good = observation();
  good.source.sha256 = "a".repeat(64);
  good.input_observation_ids = ["obs-a", "obs-b"];
  assert.deepEqual(validate(good, schema), []);
  const badHash = observation();
  badHash.source.sha256 = "g".repeat(64);
  assert.ok(validate(badHash, schema).some(error => error.includes("pattern mismatch")));
  const duplicateLinks = observation();
  duplicateLinks.input_observation_ids = ["obs-a", "obs-a"];
  assert.ok(validate(duplicateLinks, schema).some(error => error.includes("duplicate items")));
});

test("rejeita metadados extras dentro da fonte e status de ausência com valor numérico", () => {
  const extraSource = observation();
  extraSource.source.untracked_field = "not allowed";
  assert.ok(validate(extraSource, schema).some(error => error.includes("unexpected property")));
  for (const data_status of ["missing", "not_applicable", "not_collected"]) {
    const inconsistent = observation({ data_status, value: 12, missing_reason: "Estado sem observação numérica." });
    assert.ok(validate(inconsistent, schema).length > 0);
  }
});

test("aceita apenas URLs HTTP ou HTTPS como referência de fonte", () => {
  for (const url of ["https://example.org/dataset", "http://example.org/dataset"]) {
    assert.deepEqual(validate(observation({ source: { ...observation().source, url } }), schema), []);
  }
  for (const url of ["javascript:alert(1)", "file:///etc/passwd", "ftp://example.org/data"]) {
    const bad = observation();
    bad.source.url = url;
    assert.ok(validate(bad, schema).length > 0, url);
  }
});

test("valor null exige estado explícito de ausência ou não aplicabilidade", () => {
  for (const data_status of ["missing", "not_applicable", "not_collected"]) {
    const valid = observation({ value: null, data_status, missing_reason: "Ausência documentada." });
    assert.deepEqual(validate(valid, schema), []);
  }
  const contradictory = observation({
    value: null,
    data_status: "observed",
    missing_reason: "Estado contraditório."
  });
  assert.ok(validate(contradictory, schema).some(error => error.includes("data_status")));
});

test("rejeita credenciais embutidas em URLs de fontes", () => {
  for (const url of [
    "https://usuario:senha@example.org/dataset",
    "https://usuario@example.org/dataset"
  ]) {
    const bad = observation();
    bad.source.url = url;
    assert.ok(validate(bad, schema).some(error => error.includes("pattern mismatch")), url);
  }
});

test("rejeita URLs HTTP sem host ou com autoridade malformada", () => {
  for (const url of [
    "https:///dataset",
    "http:///dataset",
    "https://:443/dataset",
    "https://example .org/dataset"
  ]) {
    const bad = observation();
    bad.source.url = url;
    assert.ok(validate(bad, schema).some(error => error.includes("pattern mismatch")), url);
  }
});


const geographicSchema = JSON.parse(fs.readFileSync("schemas/geographic-entity.schema.json", "utf8"));

function geographicEntity(overrides = {}) {
  return {
    entity_id: "GEO-123e4567-e89b-12d3-a456-426614174000",
    canonical_name: "Brasil",
    canonical_language: "pt-BR",
    valid_from: null,
    valid_to: null,
    names: [{ name: "Brazil", language: "en", name_type: "exonym" }],
    entity_class: "un_member_state",
    identifiers: [
      { scheme: "UN-M49", code: "076", issuer: "United Nations Statistics Division", source_ref: "SRC-UNSD-M49" },
      { scheme: "ISO-3166-1", code: "BRA", issuer: "ISO", source_ref: "SRC-ISO-3166-1" }
    ],
    parent_entity_id: null,
    administrative_level: null,
    status_claims: [{ status: "UN member state", source_ref: "UN official member states list" }],
    review_status: "inventoried",
    source: {
      institution: "United Nations Statistics Division",
      dataset: "M49",
      url: "https://unstats.un.org/unsd/methodology/m49/",
      accessed_on: "2026-12-30"
    },
    limitations: ["Exemplo estrutural; requer reconciliação com a fonte primária."],
    ...overrides
  };
}

test("cadastro geográfico aceita registro rastreável e tipado", () => {
  assert.deepEqual(validate(geographicEntity(), geographicSchema), []);
});

test("cadastro geográfico rejeita classe de entidade não documentada e ID malformado", () => {
  assert.ok(validate(geographicEntity({ entity_class: "developed_country" }), geographicSchema).length > 0);
  assert.ok(validate(geographicEntity({ entity_id: "BRA" }), geographicSchema).length > 0);
});

test("cadastro geográfico exige proveniência e impede propriedades não rastreadas", () => {
  const noSource = geographicEntity();
  delete noSource.source.url;
  assert.ok(validate(noSource, geographicSchema).some(error => error.includes("url")));
  const extra = geographicEntity({ sovereignty_score: 99 });
  assert.ok(validate(extra, geographicSchema).some(error => error.includes("unexpected property")));
});

test("cadastro geográfico rejeita identificadores vazios e duplicatas exatas", () => {
  const empty = geographicEntity({ identifiers: [{ scheme: "UN-M49", code: "", issuer: "ONU" }] });
  assert.ok(validate(empty, geographicSchema).some(error => error.includes("string too short")));
  const duplicate = geographicEntity();
  duplicate.identifiers.push({ ...duplicate.identifiers[0] });
  assert.ok(validate(duplicate, geographicSchema).some(error => error.includes("duplicate items")));
});

test("cadastro geográfico preserva classes distintas para territórios e agregados", () => {
  for (const entity_class of ["territory_dependency", "autonomous_area", "disputed_area", "regional_aggregate", "administrative_subdivision"]) {
    assert.deepEqual(validate(geographicEntity({ entity_class }), geographicSchema), []);
  }
});


test("cadastro geográfico valida datas de vigência reais para códigos e status", () => {
  const leap = geographicEntity();
  leap.identifiers[0].valid_from = "2024-02-29";
  leap.status_claims[0].valid_to = "2025-12-31";
  assert.deepEqual(validate(leap, geographicSchema), []);

  for (const invalidDate of ["2025-02-29", "2026-04-31", "2026-13-01", "30/12/2026"]) {
    const badIdentifier = geographicEntity();
    badIdentifier.identifiers[0].valid_from = invalidDate;
    assert.ok(validate(badIdentifier, geographicSchema).some(error => error.includes("invalid date")), invalidDate);

    const badStatus = geographicEntity();
    badStatus.status_claims[0].valid_to = invalidDate;
    assert.ok(validate(badStatus, geographicSchema).some(error => error.includes("invalid date")), invalidDate);
  }
});

test("cadastro geográfico aceita vigência desconhecida como null, sem inventar datas", () => {
  const entity = geographicEntity();
  entity.identifiers[0].valid_from = null;
  entity.identifiers[0].valid_to = null;
  entity.status_claims[0].valid_from = null;
  entity.status_claims[0].valid_to = null;
  assert.deepEqual(validate(entity, geographicSchema), []);
});
