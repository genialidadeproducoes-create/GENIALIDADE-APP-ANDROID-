"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const registry = JSON.parse(fs.readFileSync(path.join(root, "data/module-architecture-registry.json"), "utf8"));
const schema = JSON.parse(fs.readFileSync(path.join(root, "schemas/module-architecture-registry.schema.json"), "utf8"));
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const dimensions = JSON.parse(fs.readFileSync(path.join(root, "data/development-dimensions.json"), "utf8"));
const packageJson = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
const serviceWorker = fs.readFileSync(path.join(root, "sw.js"), "utf8");

test("registro arquitetural mantém um produto integrado e as cinco abas oficiais", () => {
  assert.equal(registry.status, "proposed_not_validated");
  assert.deepEqual(registry.product_structure, ["Calculadora das Consequências e Causalidade", "ICEH", "Painel Integrado"]);
  assert.deepEqual(registry.primary_tabs, ["Início", "Consultar", "Análise", "Meu painel", "Mais"]);
  assert.equal(schema.properties.primary_tabs.maxItems, 5);
});

test("cada módulo possui campos, estados e ID estável sem duplicidade", () => {
  assert.ok(registry.modules.length >= 10);
  const ids = registry.modules.map(item => item.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const item of registry.modules) {
    assert.match(item.id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    assert.ok(item.name && item.scope && item.notes);
    assert.ok(["core","catalog","index","window"].includes(item.type));
    assert.ok(["em_desenvolvimento","estrutura_candidata","estrutura_planejada"].includes(item.implementation_status));
    assert.ok(["parcial_documentada_revisao_pendente","mestre_1_0_autoridade_preservada","contratos_em_revisao","fontes_e_classes_em_reconciliacao","definicao_operacional_pendente","nao_aplicavel"].includes(item.methodology_status));
  }
});

test("ICEH preserva fórmula e pesos oficiais; índices futuros não recebem pesos fictícios", () => {
  const iceh = registry.modules.find(item => item.id === "iceh-index");
  assert.ok(iceh);
  assert.equal(iceh.weight_status, "oficial_preservado");
  assert.equal(iceh.calculation_status, "bloqueado_por_gates");
  assert.match(iceh.notes, /0,5R \+ 0,5F/);
  assert.match(iceh.notes, /R1–R5 = 10% cada/);
  assert.match(iceh.notes, /F1–F6 = 1\/12 cada/);
  const future = registry.modules.filter(item => item.type === "index" && item.id !== "iceh-index");
  assert.ok(future.length >= 6);
  assert.ok(future.every(item => item.weight_status === "nao_definido"));
  assert.ok(future.every(item => item.calculation_status === "nao_implementado"));
});

test("o mapa na aba Mais representa cada módulo do registro sem declarar aprovação", () => {
  assert.match(html, /<details class="more module-architecture">/);
  for (const item of registry.modules) {
    assert.ok(html.includes('data-module-id="' + item.id + '"'), "módulo ausente da interface: " + item.id);
    assert.ok(html.includes(item.name), "nome não aparece na interface: " + item.name);
  }
});

test("as oito dimensões candidatas e seus conceitos aparecem no mapa da interface", () => {
  assert.equal(dimensions.dimensions.length, 8);
  for (const dimension of dimensions.dimensions) {
    assert.ok(html.includes('data-dimension-id="' + dimension.code + '"'), "dimensão ausente: " + dimension.code);
    assert.ok(html.includes(dimension.name));
    for (const concept of dimension.indicator_concepts) assert.ok(html.includes(concept), "conceito ausente: " + concept);
  }
});

test("registro e schema proíbem campos não previstos e separam estados de execução", () => {
  assert.equal(schema.additionalProperties, false);
  assert.deepEqual(registry.state_model.map(item => item.code), ["structured","implemented","tested","method_approved","data_partial","calculated","validated"]);
  assert.ok(registry.shared_record_contract.includes("estado_de_aprovacao"));
  assert.ok(registry.shared_record_contract.includes("estado_de_cobertura"));
  assert.ok(registry.shared_record_contract.includes("estado_de_validacao"));
  assert.ok(registry.rules.some(rule => rule.includes("Ausência") && rule.includes("zero")));
});

test("build web publica e o cache offline preserva o registro arquitetural e suas dimensões", () => {
  const build = packageJson.scripts["build:web"];
  assert.ok(build.includes("www/data"));
  assert.ok(build.includes("data/module-architecture-registry.json"));
  assert.ok(build.includes("data/development-dimensions.json"));
  assert.ok(build.includes("schemas/module-architecture-registry.schema.json"));
  for (const file of ["./data/module-architecture-registry.json","./data/development-dimensions.json","./schemas/module-architecture-registry.schema.json"]) {
    assert.ok(serviceWorker.includes(file), "arquivo não está no cache offline: " + file);
  }
  assert.match(serviceWorker, /genialidade-app-shell-v53/);
});

test("registro arquitetural aponta para framework de ponderação ainda não validado", () => {
  assert.equal(registry.future_index_methodology_framework_ref, "data/future-index-methodology-framework.json");
  assert.equal(registry.future_index_methodology_framework_status, "proposed_not_validated");
  assert.ok(registry.rules.some(rule => rule.includes("não são transferidos")));
  assert.equal(schema.properties.future_index_methodology_framework_status.const, "proposed_not_validated");
});
