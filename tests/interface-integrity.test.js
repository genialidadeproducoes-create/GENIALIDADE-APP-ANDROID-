"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const packageJson = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));

function idsFor(pattern, source, group = 1) {
  return [...source.matchAll(pattern)].map(match => match[group]);
}

const sectionIds = new Set(idsFor(/<section\\b[^>]*\\bid=["']([^"']+)["']/g, html));
const elementIds = new Set(idsFor(/\\bid=["']([^"']+)["']/g, html));

test("cada aba principal aponta para uma seção existente", () => {
  const tabs = [...html.matchAll(/<button\\b([^>]*?)data-tab=["']([^"']+)["']([^>]*)>/g)];
  assert.ok(tabs.length > 0, "a navegação principal deve declarar abas");
  for (const tab of tabs) {
    const attributes = tab[1] + " " + tab[3];
    const target = tab[2];
    const controls = attributes.match(/aria-controls=["']([^"']+)["']/);
    assert.ok(controls, "a aba " + target + " deve declarar aria-controls");
    assert.equal(controls[1], target, "data-tab e aria-controls devem apontar para o mesmo destino");
    assert.ok(sectionIds.has(target), "a aba " + target + " deve possuir uma seção correspondente");
  }
});

test("cada atalho interno aponta para uma seção existente", () => {
  const targets = idsFor(/data-open-view=["']([^"']+)["']/g, html);
  assert.ok(targets.length > 0, "devem existir atalhos internos");
  for (const target of targets) {
    assert.ok(sectionIds.has(target), "destino interno inexistente: " + target);
  }
});

test("todos os scripts locais referenciados no HTML são incluídos no build web", () => {
  const scripts = idsFor(/<script\\b[^>]*\\bsrc=["']\\.\\/([^"']+)["']/g, html);
  const build = packageJson.scripts && packageJson.scripts["build:web"];
  assert.equal(typeof build, "string", "build:web deve estar definido");
  const copyCommand = build.match(/\\bcp\\s+(.+?)\\s+www\\//);
  assert.ok(copyCommand, "build:web deve copiar explicitamente os arquivos para www/");
  const copied = new Set(copyCommand[1].trim().split(/\\s+/).map(value => value.replace(/^\\.\\//, "")));
  for (const script of scripts) {
    assert.ok(copied.has(script), "script referenciado, mas ausente do pacote web: " + script);
    assert.ok(fs.existsSync(path.join(root, script)), "arquivo de script inexistente: " + script);
  }
});

test("módulos de integridade são carregados antes do aplicativo principal", () => {
  const scripts = idsFor(/<script\\b[^>]*\\bsrc=["']\\.\\/([^"']+)["']/g, html);
  const appIndex = scripts.indexOf("app.js");
  assert.ok(appIndex > 0, "app.js deve estar incluído");
  for (const dependency of ["backup-validation.js", "backup-format.js", "storage-safety.js", "dimension-status.js", "iceh-integrity.js"]) {
    assert.ok(scripts.indexOf(dependency) >= 0, "módulo obrigatório ausente: " + dependency);
    assert.ok(scripts.indexOf(dependency) < appIndex, dependency + " deve ser carregado antes de app.js");
  }
});
