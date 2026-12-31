"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Ajv2020 = require("ajv/dist/2020").default;
const addFormats = require("ajv-formats");

const root = path.resolve(__dirname, "..");
const readJson = relative => JSON.parse(fs.readFileSync(path.join(root, relative), "utf8"));
const registry = readJson("data/module-architecture-registry.json");
const registrySchema = readJson("schemas/module-architecture-registry.schema.json");
const framework = readJson("data/future-index-methodology-framework.json");
const frameworkSchema = readJson("schemas/future-index-methodology-framework.schema.json");
const ajv = new Ajv2020({ allErrors: true, strict: true });
addFormats(ajv);
const validateRegistry = ajv.compile(registrySchema);
const validateFramework = ajv.compile(frameworkSchema);
const clone = value => structuredClone(value);

test("registros reais atendem aos schemas Draft 2020-12", () => {
  assert.equal(validateRegistry(registry), true, JSON.stringify(validateRegistry.errors));
  assert.equal(validateFramework(framework), true, JSON.stringify(validateFramework.errors));
});

test("schema do registro bloqueia abas fora da ordem oficial", () => {
  const invalid = clone(registry);
  [invalid.primary_tabs[0], invalid.primary_tabs[1]] = [invalid.primary_tabs[1], invalid.primary_tabs[0]];
  assert.equal(validateRegistry(invalid), false);
});

test("schema do registro bloqueia módulos ausentes e IDs duplicados", () => {
  const missing = clone(registry);
  missing.modules.pop();
  assert.equal(validateRegistry(missing), false);
  const duplicate = clone(registry);
  duplicate.modules[1].id = duplicate.modules[0].id;
  assert.equal(validateRegistry(duplicate), false);
});

test("schema do registro bloqueia códigos de estado duplicados", () => {
  const invalid = clone(registry);
  invalid.state_model[1].code = invalid.state_model[0].code;
  assert.equal(validateRegistry(invalid), false);
});

test("schema do framework bloqueia fases duplicadas ou fora de ordem", () => {
  const duplicate = clone(framework);
  duplicate.phases[1].id = duplicate.phases[0].id;
  assert.equal(validateFramework(duplicate), false);
  const reordered = clone(framework);
  [reordered.phases[0], reordered.phases[1]] = [reordered.phases[1], reordered.phases[0]];
  assert.equal(validateFramework(reordered), false);
});

test("schema do framework bloqueia famílias candidatas duplicadas", () => {
  const invalid = clone(framework);
  invalid.candidate_weighting_families[1].id = invalid.candidate_weighting_families[0].id;
  assert.equal(validateFramework(invalid), false);
});

test("schema do framework impede aprovação parcial e aceita registro completo coerente", () => {
  const selectedWithoutApproval = clone(framework);
  selectedWithoutApproval.decision_state.selected_family = "equal_reference";
  assert.equal(validateFramework(selectedWithoutApproval), false);

  const weightsWithoutApproval = clone(framework);
  weightsWithoutApproval.decision_state.approved_weights = { dimension_a: 0.5, dimension_b: 0.5 };
  assert.equal(validateFramework(weightsWithoutApproval), false);

  const incompleteApproval = clone(framework);
  incompleteApproval.decision_state.selected_family = "equal_reference";
  incompleteApproval.decision_state.approved_weights = { dimension_a: 0.5, dimension_b: 0.5 };
  incompleteApproval.decision_state.approved_by = ["revisor"];
  incompleteApproval.decision_state.approved_on = "2026-12-31";
  incompleteApproval.decision_state.method_version = "1.0";
  assert.equal(validateFramework(incompleteApproval), true);
});

test("schema exige metadados completos e estados válidos em cada módulo", () => {
  const missing = clone(registry);
  delete missing.modules[0].methodology_status;
  assert.equal(validateRegistry(missing), false);

  const invalidStatus = clone(registry);
  invalidStatus.modules[0].implementation_status = "concluido";
  assert.equal(validateRegistry(invalidStatus), false);

  const extraField = clone(registry);
  extraField.modules[0].unreviewed_weight = 0.5;
  assert.equal(validateRegistry(extraField), false);
});

test("schema exige rótulo e significado em cada estado do ciclo de vida", () => {
  const missing = clone(registry);
  delete missing.state_model[0].meaning;
  assert.equal(validateRegistry(missing), false);
});

test("schema rejeita individualmente a ausência de cada campo obrigatório do módulo", () => {
  const required = ["id","name","type","scope","implementation_status","methodology_status","data_status","calculation_status","weight_status","notes"];
  for (const field of required) {
    const invalid = clone(registry);
    delete invalid.modules[0][field];
    assert.equal(validateRegistry(invalid), false, "campo aceito sem obrigatoriedade: " + field);
  }
});
