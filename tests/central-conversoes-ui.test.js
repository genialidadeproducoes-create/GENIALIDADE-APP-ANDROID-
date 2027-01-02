"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const html = fs.readFileSync(path.join(root, "central-conversoes.html"), "utf8");
const script = fs.readFileSync(path.join(root, "central-conversoes.js"), "utf8");
const ids = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]));

test("todos os seletores estáticos do controlador existem no HTML", () => {
  const selectors = [...script.matchAll(/\$\("([^"]+)"\)/g)].map(match => match[1]);
  const missing = [...new Set(selectors)].filter(id => !ids.has(id));
  assert.deepEqual(missing, []);
});

test("cada categoria de conversão possui campos e saídas no HTML", () => {
  const block = script.match(/const definitions=\{([\s\S]*?)\n \};/);
  assert.ok(block, "catálogo de unidades não localizado");
  const categories = [...block[1].matchAll(/^\s*([A-Za-z][\w]*):\{rational:/gm)].map(match => match[1]);
  assert.ok(categories.length > 0, "nenhuma categoria foi localizada");
  for (const category of categories) {
    for (const suffix of ["Value", "From", "To", "Result", "Meta"]) {
      assert.ok(ids.has(category + suffix), "campo ausente: " + category + suffix);
    }
  }
  const buttons = new Set([...html.matchAll(/data-convert="([^"]+)"/g)].map(match => match[1]));
  assert.deepEqual([...buttons].sort(), categories.filter(category => category !== "time").sort());
  assert.ok(ids.has("timeConvert"), "controle dedicado da categoria tempo ausente");
});

test("cada aba aponta para um painel existente", () => {
  const panels = new Set([...html.matchAll(/<section id="([^"]+)" class="panel/g)].map(match => match[1]));
  const tabs = [...html.matchAll(/data-panel="([^"]+)"/g)].map(match => match[1]);
  assert.ok(tabs.length > 0);
  assert.deepEqual(tabs.filter(panel => !panels.has(panel)), []);
});



test("catálogo explicita a convenção do mmHg e não mascara truncamento do PSI", () => {
  assert.ok(script.includes("Milímetro de mercúrio convencional (mmHg; Hg a 0 °C, g₀)"));
  assert.ok(script.includes('["PSI (lbf/in²)","6894.757293168","1"]'));
  assert.ok(script.includes("Aritmética exata em relação aos fatores cadastrados; isso não certifica a exatidão metrológica do fator nem da medição"));
});

test("interface explica a diferença entre mmHg convencional e Torr", () => {
  assert.ok(html.includes("O mmHg cadastrado segue a convenção de mercúrio a 0 °C e gravidade padrão; não é idêntico ao Torr por definição"));
});

test("a aba angular oferece seletores independentes para as quatro grandezas", () => {
  for (const dimension of ["angle","angularVelocity","angularFrequency","angularAcceleration"]) {
    for (const suffix of ["Value","From","To","Result","Meta"]) {
      assert.ok(ids.has(dimension + suffix), "campo angular ausente: " + dimension + suffix);
    }
    assert.ok(html.includes('data-angular-convert="' + dimension + '"'), "controle angular ausente: " + dimension);
  }
  for (const id of ["rotationW0","rotationAlpha","rotationTime","rotationTorqueWork","rotationAngleWork","rotationTorquePower","rotationOmegaPower"]) {
    assert.ok(ids.has(id), "entrada rotacional ausente: " + id);
  }
});

test("cálculos rotacionais não preenchem dados demonstrativos e exigem todas as entradas", () => {
  const requiredIds = ["rotationW0","rotationAlpha","rotationTime","rotationTorqueWork","rotationAngleWork","rotationTorquePower","rotationOmegaPower"];
  for (const id of requiredIds) {
    const match = html.match(new RegExp('<input\\b[^>]*\\bid="' + id + '"[^>]*>'));
    assert.ok(match, "campo não localizado: " + id);
    assert.match(match[0], /\\brequired(?:\\s|>|=)/, "campo não marcado como obrigatório: " + id);
    assert.doesNotMatch(match[0], /\\bvalue\\s*=/, "campo possui valor demonstrativo: " + id);
  }
});
