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

test("painel SRC/EVD apresenta códigos, campos e referências distintas por indicador", () => {
  const app = fs.readFileSync(path.join(__dirname, "..", "app.js"), "utf8");
  assert.match(app, /Pendências detalhadas por ficha e indicador/);
  assert.match(app, /campos:/);
  assert.match(app, /evidência:/);
  assert.match(app, /fonte vinculada:/);
  assert.match(app, /fonte declarada:/);
  assert.match(app, /sourceEvidenceRefLabel/);
  assert.match(app, /componente: .*não classificado/);
  assert.match(app, /período: .*não informado/);
  assert.match(app, /fonte declarada: não informada/);
  assert.match(app, /fonte vinculada: não informada/);
  assert.match(app, /evidência: não informada/);
  assert.ok(app.includes("Pendências por componente R/F"));
  assert.match(app, /sourceEvidencePendingIndicators/);
  assert.match(app, /sourceEvidenceUnclassifiedCount/);
  assert.match(app, /item.extractable===false/);
  assert.match(app, /não são inferidos nem redistribuídos/);
});


test("painel executa a agregação R/F com dados mistos sem contar liberados ou inferir componentes", () => {
  const app = fs.readFileSync(path.join(__dirname, "..", "app.js"), "utf8");
  const marker = app.indexOf("sourceEvidencePendingIndicators=");
  const start = app.lastIndexOf("const ", marker);
  const end = app.indexOf("const sourceEvidenceRefLabel", marker);
  assert.ok(start >= 0 && end > start, "bloco real de agregação do painel deve existir");
  const productionAggregation = app.slice(start, end);
  const calculate = new Function("sourceEvidence", "esc", productionAggregation +
    "\n return { pending: sourceEvidencePendingIndicators, counts: sourceEvidenceComponentCounts, unclassified: sourceEvidenceUnclassifiedCount };");
  const result = calculate({
    perFiche: [
      { fichaId: "FICHA-A", indicators: [
        { indicatorId: "A-F1", component: "F1", extractable: false },
        { indicatorId: "A-R2", component: "R2", extractable: false },
        { indicatorId: "A-UNK", extractable: false },
        { indicatorId: "A-OK", component: "F1", extractable: true },
        { indicatorId: "A-NOFLAG", component: "F3" }
      ] },
      { fichaId: "FICHA-B", indicators: [
        { indicatorId: "B-F1", component: "F1", extractable: false },
        { indicatorId: "B-OTHER", component: "R7", extractable: false }
      ] }
    ]
  }, String);
  assert.equal(result.pending.length, 5);
  assert.equal(result.counts.F1, 2);
  assert.equal(result.counts.R2, 1);
  assert.equal(result.counts.F3, 0);
  assert.equal(result.unclassified, 2);
  assert.deepEqual(result.pending.map(item => item.fichaId),
    ["FICHA-A", "FICHA-A", "FICHA-A", "FICHA-B", "FICHA-B"]);
});
