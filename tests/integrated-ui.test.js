"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const app = fs.readFileSync(path.join(root, "app.js"), "utf8");
const packageJson = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
const sw = fs.readFileSync(path.join(root, "sw.js"), "utf8");

test("integrated core loads before the application script", () => {
  assert.ok(html.indexOf("./integrated-core.js") >= 0);
  assert.ok(html.indexOf("./integrated-core.js") < html.indexOf("./app.js"));
  assert.match(packageJson.scripts["build:web"], /integrated-core\.js/);
  assert.match(sw, /\.\/integrated-core\.js/);
});

test("the interface exposes documentary evidence and consequence forms", () => {
  for (const id of ["claimForm", "claimSource", "claimMsg", "consequenceForm", "consequenceEvent", "consequenceMsg"]) {
    assert.match(html, new RegExp('id="' + id + '"'));
  }
  assert.match(app, /ProjectIntegratedCore\.validateWorkspace\(coreWorkspace/);
});

test("the ICEH input form stores pending candidates only", () => {
  for (const id of ["icehInputForm", "icehSource", "icehEvidence", "icehInputMsg", "icehGate"]) {
    assert.match(html, new RegExp('id="' + id + '"'));
  }
  assert.match(app, /status:"pending",definitionApproved:false/);
  assert.match(app, /Nenhum score é publicado/);
  assert.match(app, /dado ausente não será convertido em zero/);
});

test("ICEH input revisions preserve history and supersede the active revision", () => {
  assert.match(app, /const history=db\.icehInputs\.filter/);
  assert.match(app, /item\.status!=="superseded"/);
  assert.match(app, /appendLocalAudit\("supersede"/);
});

test("the UI exposes agents, causal links, indicators and incidents", () => {
  for (const id of ["agentForm","agentMsg","relationshipForm","relationFromType","relationFromId","relationToType","relationToId","relationEvidence","relationshipMsg","indicatorForm","indicatorSource","indicatorEvidence","indicatorMsg","incidentForm","incidentMsg","auditList"]) {
    assert.match(html, new RegExp('id="' + id + '"'));
  }
  assert.match(app, /ProjectIntegratedCore\.validateWorkspace\(coreWorkspace/);
  assert.match(app, /refreshRelationSelects/);
  assert.match(app, /appendLocalAudit\("delete",type/);
});
test("the relationship editor exposes consequence cases and ICEH inputs as endpoints", () => {\n  assert.match(html, /value="consequenceCase"/);\n  assert.match(html, /value="icehInput"/);\n  assert.match(app, /consequenceCase:\\(db\\.consequenceCases\\|\\|\\[\\]\\)\\.map/);\n  assert.match(app, /icehInput:\\(db\\.icehInputs\\|\\|\\[\\]\\)\\.filter/);\n});\ntest("the panel does not promote legacy source rows into claims", () => {
  assert.match(app, /evidences:data\.evidenceClaims\|\|\[\]/);
  assert.match(app, /const sources=/);
  assert.match(app, /filter\(x=>x\.title&&x\.kind\)/);
});

test("currency fields are available in consequence, ICEH and indicator measurement forms", () => {
  assert.equal((html.match(/name="currencyCode"/g) || []).length, 3);
  assert.match(app, /currencyReferenceHtml\(x\)/);
  assert.match(app, /currencyReferenceHtml\(i\)/);
  assert.match(app, /Referências monetárias — USD, EUR e BRL/);
});
