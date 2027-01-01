"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");

test("painel preserva a visão histórica e apresenta reconciliação posterior separada", () => {
  const historical = html.indexOf('id="projectClosure"');
  const updates = html.indexOf('id="projectUpdatesReconciliation"');
  assert.ok(historical >= 0, "visão histórica de 20/12 deve permanecer");
  assert.ok(updates > historical, "atualização deve vir depois do quadro histórico");
  const historicalBlock = html.slice(historical, updates);
  const updateBlock = html.slice(updates, html.indexOf("</section>", updates));
  assert.match(historicalBlock, /20\/12\/2026/);
  assert.match(updateBlock, /31\/12\/2026/);
  for (const id of ["PEND-001","PEND-002","PEND-003","PEND-004","PEND-005","PEND-006"]) {
    assert.match(updateBlock, new RegExp(id));
  }
  assert.match(updateBlock, /#83<\/a> permanece aberta, Draft e não mesclada/);
  assert.match(updateBlock, /HEAD atual <code>86e4338<\/code>/);
  assert.match(updateBlock, /CI push #1456 e pull_request #1457 concluídos com sucesso/);
  assert.match(updateBlock, /HEAD <code>89d6fe2<\/code>/);
  assert.match(updateBlock, /HEAD <code>89d6fe2<\/code> também havia passado nos testes #1444 e #1445/);
  assert.match(updateBlock, /PR.*#84.*permanece aberta, Draft e não mesclada/);
  assert.match(updateBlock, /HEAD <code>2e0b0b9<\/code>/);
  assert.match(updateBlock, /CI push #1449 e pull_request #1450 concluídos com sucesso/);
  assert.match(updateBlock, /não comprovam reconciliação documental das 90 fichas/);
  assert.match(updateBlock, /aprovação metodológica/);
  assert.doesNotMatch(updateBlock, /430 no total|ab27c7b|#1321|#1322/);
});

test("painel não declara concluídas as pendências que continuam abertas", () => {
  const updates = html.slice(html.indexOf('id="projectUpdatesReconciliation"'));
  const updateBlock = updates.slice(0, updates.indexOf("</section>"));
  assert.match(updateBlock, /regras individuais pendentes/);
  assert.match(updateBlock, /sem score/);
  assert.match(updateBlock, /causalidade não validada/);
  assert.match(updateBlock, /Pendente de reconciliação documental/);
});
