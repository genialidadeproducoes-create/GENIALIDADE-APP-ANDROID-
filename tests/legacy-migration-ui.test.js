"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const read = name => fs.readFileSync(path.join(root, name), "utf8");
const html = read("index.html");
const app = read("app.js");
const planner = read("legacy-migration.js");
const transaction = read("legacy-migration-transaction.js");
const preview = read("legacy-migration-preview.js");
const serviceWorker = read("sw.js");
const packageJson = JSON.parse(read("package.json"));

test("carrega ponte ICEH, núcleo, planejador, transação e prévia antes da inicialização da interface", () => {
  const ordered = [
    "project-integration.js",
    "integrated-core.js",
    "legacy-migration.js",
    "legacy-migration-transaction.js",
    "legacy-migration-preview.js",
    "app.js"
  ].map(file => html.indexOf('<script src="./' + file + '"></script>'));
  assert.ok(ordered.every(index => index >= 0));
  for (let i = 1; i < ordered.length; i++) assert.ok(ordered[i - 1] < ordered[i]);
});

test("interface usa o mesmo armazenamento local e conecta a prévia staged ao núcleo real", () => {
  assert.match(app, /const KEY="genialidade-projeto-integrado-v1"/);
  assert.match(app, /initIcehIntegrity\(\);[\s\S]*window\.LegacyMigrationPreview\?\.init/);
  assert.match(app, /core:window\.ProjectIntegratedCore/);
  assert.match(app, /migration:window\.ProjectLegacyMigration/);
  assert.match(app, /transaction:window\.LegacyMigrationTransaction/);
  assert.match(app, /sourceKey:KEY/);
});

test("cadastros SRC e EVD são separados e não convertem vínculos legados por semelhança",()=>{
  assert.match(html,/id="sourceForm"/);
  assert.match(html,/id="evidenceForm"/);
  assert.match(html,/name="sourceId" id="evidenceSourceSelect"/);
  assert.match(html,/name="claim"/);
  assert.match(html,/name="locator"/);
  assert.match(app,/function findUniqueById/);
  assert.match(app,/row\.sourceId===linkedSource\.id/);
  assert.match(app,/VÍNCULO SRC\/EVD PENDENTE/);
  assert.match(app,/if\(type==="source"&&\(db\.evidences/);
});

test("aprovação explícita é nomeada, acessível e reiniciada a cada nova prévia", () => {
  assert.match(html, /id="migrationApprovalInput"[^>]*aria-label=/);
  assert.match(html, /id="migrationApprovalCheck"[^>]*type="checkbox"/);
  assert.match(html, /Digite MIGRAR/);
  assert.match(html, /REVERTER/);
  assert.match(preview, /if\(input\)input\.value="";\s*if\(checkbox\)checkbox\.checked=false;\s*if\(panel\)panel\.hidden=true/);
  assert.match(preview, /result\.status!=="approval_required"/);
});

test("todos os módulos staged fazem parte do pacote web e do cache offline v53", () => {
  const files = ["integrated-core.js", "legacy-migration.js", "legacy-migration-transaction.js", "legacy-migration-preview.js"];
  for (const file of files) {
    assert.ok(packageJson.scripts["build:web"].includes(file), "build web não inclui " + file);
    assert.ok(packageJson.scripts["check:syntax"].includes(file), "check de sintaxe não inclui " + file);
    assert.ok(serviceWorker.includes('"./' + file + '"'), 'cache offline não inclui ' + file);
  }
  assert.match(serviceWorker, /genialidade-app-shell-v54/);
});

test("migração arquiva as sete coleções e mantém SRC/EVD legados sem conversão automática", () => {
  assert.match(planner, /LEGACY_COLLECTIONS=Object\.freeze\(\["events","sources","evidences","causes","impacts","assessments","countryStudies"\]\)/);
  assert.match(planner, /legacy\.sources===undefined/);
  assert.match(planner, /sources:"Fontes SRC precisam ser preservadas/);
  assert.match(planner, /canCommit:false/);
  assert.match(planner, /legacyArchive:deepFreeze\(archive\)/);
  assert.match(planner, /Esquema legado não comprova afirmação delimitada/);
  assert.match(transaction, /activated: false/);
  assert.doesNotMatch(transaction, /activated:\s*true/);
  assert.match(transaction, /approvalText !== "MIGRAR"/);
  assert.match(transaction, /approvalText !== "REVERTER"/);
});
