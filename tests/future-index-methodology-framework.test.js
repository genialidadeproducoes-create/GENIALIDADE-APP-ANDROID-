"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const framework = JSON.parse(fs.readFileSync(path.join(root, "data/future-index-methodology-framework.json"), "utf8"));
const schema = JSON.parse(fs.readFileSync(path.join(root, "schemas/future-index-methodology-framework.schema.json"), "utf8"));
test("framework está em proposta e não aprova coeficientes", () => {
 assert.equal(framework.status, "proposed_not_validated");
 assert.equal(framework.decision_state.selected_family, null);
 assert.equal(framework.decision_state.approved_weights, null);
 assert.deepEqual(framework.decision_state.approved_by, []);
 assert.ok(framework.candidate_weighting_families.every(x => x.status === "candidate_only"));
});
test("ICEH 1.0 permanece autoridade exclusiva e não transfere pesos", () => {
 assert.equal(framework.scope.iceh_authority, "DOC-ICEH-005 — Versão-Mestre ICEH 1.0");
 assert.equal(framework.scope.weight_transfer_allowed, false);
 assert.equal(framework.scope.iceh_formula_preserved, "ICEH = 0,5R + 0,5F; R1–R5 = 10% cada; F1–F6 = 1/12 cada.");
});
test("as oito fases têm sequência única e entregáveis", () => {
 assert.deepEqual(framework.phases.map(x => x.sequence), [1,2,3,4,5,6,7,8]);
 assert.equal(new Set(framework.phases.map(x => x.id)).size, 8);
 assert.ok(framework.phases.every(x => x.required_outputs.length >= 3));
});
test("pesos iguais são apenas referência comparativa", () => {
 const equal = framework.candidate_weighting_families.find(x => x.id === "equal_reference");
 assert.match(equal.description, /não é presumida neutra nem adotada automaticamente/);
 assert.ok(framework.comparison_requirements.some(x => /dados ausentes/.test(x)));
 assert.ok(framework.comparison_requirements.some(x => /correlação/.test(x)));
});
test("schema restrito mantém pesos nulos até aprovação", () => {
 assert.equal(schema.additionalProperties, false);
 assert.equal(schema.properties.status.const, "proposed_not_validated");
 assert.equal(schema.properties.scope.properties.weight_transfer_allowed.const, false);
 assert.equal(schema.properties.decision_state.properties.approved_weights.type.includes("null"), true);
});
