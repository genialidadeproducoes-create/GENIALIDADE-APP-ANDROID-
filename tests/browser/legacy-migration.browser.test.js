"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require("playwright");

const ROOT = path.resolve(__dirname, "../..");
const SOURCE_KEY = "genialidade-projeto-integrado-v1";

function serve() {
  const server = http.createServer((req, res) => {
    let pathname;
    try { pathname = decodeURIComponent(new URL(req.url, "http://127.0.0.1").pathname); }
    catch (_) { res.writeHead(400).end("Bad request"); return; }
    const file = path.resolve(ROOT, "." + pathname);
    if (file !== ROOT && !file.startsWith(ROOT + path.sep)) {
      res.writeHead(403).end("Forbidden"); return;
    }
    fs.readFile(file, (error, data) => {
      if (error) { res.writeHead(404).end("Not found"); return; }
      const type = file.endsWith(".js") ? "text/javascript; charset=utf-8" :
        file.endsWith(".html") ? "text/html; charset=utf-8" : "application/octet-stream";
      res.writeHead(200, { "content-type": type, "cache-control": "no-store" });
      res.end(data);
    });
  });
  return new Promise(resolve => server.listen(0, "127.0.0.1", () =>
    resolve({ server, url: "http://127.0.0.1:" + server.address().port })));
}

function legacyData() {
  return {
    events: [{ id: "event-1", title: "Evento legado" }],
    evidences: [{ id: "evidence-1", eventId: "event-1", title: "Evidência sem proveniência completa" }],
    causes: [{ id: "cause-1", eventId: "event-1", mechanism: "Causa não reconciliada" }],
    impacts: [{ id: "impact-1", eventId: "event-1", description: "Impacto não reconciliado" }],
    assessments: [{ id: "assessment-1", eventId: "event-1" }],
    countryStudies: [{ id: "study-1", catalogId: "catalog-1", country: "Brasil" }]
  };
}

test("duas abas reais compartilham Web Locks; apenas uma grava e rollback preserva a origem", { timeout: 120000 }, async () => {
  const { server, url } = await serve();
  let browser;
  try {
    browser = await chromium.launch({ headless: true });
    const context = await browser.newContext();
    const first = await context.newPage();
    const second = await context.newPage();
    await Promise.all([
      first.goto(url + "/tests/browser/migration-lock.html"),
      second.goto(url + "/tests/browser/migration-lock.html")
    ]);

    const supported = await first.evaluate(() => !!navigator.locks && typeof navigator.locks.request === "function");
    assert.equal(supported, true, "O navegador de teste precisa oferecer Web Locks API.");

    const raw = JSON.stringify(legacyData());
    await first.evaluate(({ key, value }) => localStorage.setItem(key, value), { key: SOURCE_KEY, value: raw });
    assert.equal(await second.evaluate(key => localStorage.getItem(key), SOURCE_KEY), raw,
      "As duas abas devem compartilhar a mesma origem e o mesmo localStorage.");

    const prepareInTab = () => window.LegacyMigrationTransaction.prepareMigration({
      storage: localStorage,
      sourceKey: "genialidade-projeto-integrado-v1",
      plan: window.ProjectLegacyMigration.planLegacyMigration(
        JSON.parse(localStorage.getItem("genialidade-projeto-integrado-v1")),
        window.ProjectIntegratedCore
      ),
      core: window.ProjectIntegratedCore
    });
    const [previewA, previewB] = await Promise.all([
      first.evaluate(prepareInTab),
      second.evaluate(prepareInTab)
    ]);

    const commitInTab = preview => window.LegacyMigrationTransaction.commitMigration({
      storage: localStorage,
      preview,
      core: window.ProjectIntegratedCore,
      approvalText: "MIGRAR",
      confirmed: true
    });
    const results = await Promise.all([
      first.evaluate(commitInTab, previewA),
      second.evaluate(commitInTab, previewB)
    ]);

    assert.equal(results.filter(result => result.success === true).length, 1,
      "Exatamente uma das duas abas pode concluir a gravação.");
    assert.equal(results.filter(result => result.success === false).length, 1,
      "A segunda aba deve ser recusada após a primeira concluir.");
    assert.equal(await first.evaluate(key => localStorage.getItem(key), SOURCE_KEY), raw,
      "A origem legada deve permanecer byte a byte idêntica.");

    const inspection = await first.evaluate(async () =>
      window.LegacyMigrationTransaction.inspectMigration({ storage: localStorage, core: window.ProjectIntegratedCore })
    );
    assert.equal(inspection.valid, true);
    assert.equal(inspection.sourceUnchanged, true);

    const rollback = await second.evaluate(async () =>
      window.LegacyMigrationTransaction.rollbackMigration({
        storage: localStorage,
        core: window.ProjectIntegratedCore,
        approvalText: "REVERTER",
        confirmed: true
      })
    );
    assert.equal(rollback.success, true, "Rollback real deve remover apenas o pacote staged íntegro.");
    assert.equal(rollback.sourcePreserved, true);
    assert.equal(await first.evaluate(key => localStorage.getItem(key), SOURCE_KEY), raw);
    assert.equal(await first.evaluate(key => localStorage.getItem(key), "genialidade-projeto-integrado-core-migration-v1"), null);
    await context.close();
  } finally {
    if (browser) await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
});


test("exporta backup pela interface e restaura o conteúdo em armazenamento local real", { timeout: 120000 }, async () => {
  const { server, url } = await serve();
  let browser;
  try {
    browser = await chromium.launch({ headless: true });
    const context = await browser.newContext({ acceptDownloads: true });
    const page = await context.newPage();
    const original = {
      events: [{ id: "event-original", title: "Registro original recuperável" }],
      evidences: [], causes: [], impacts: [], assessments: [], countryStudies: [], icehCandidates: []
    };
    const changed = {
      events: [{ id: "event-temporario", title: "Registro temporário" }],
      evidences: [], causes: [], impacts: [], assessments: [], countryStudies: [], icehCandidates: []
    };
    await page.addInitScript(({ key, value }) => { if (localStorage.getItem(key) === null) localStorage.setItem(key, JSON.stringify(value)); },
      { key: SOURCE_KEY, value: original });
    await page.goto(url + "/index.html");
    await page.locator("#exportBtn").waitFor({ state: "visible" });
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.locator("#exportBtn").click()
    ]);
    const backupPath = await download.path();
    assert.ok(backupPath, "O navegador deve gerar um arquivo de backup baixável.");
    const backupText = fs.readFileSync(backupPath, "utf8");
    const parsed = JSON.parse(backupText);
    assert.equal(parsed.format, "GENIALIDADE-PROJETO-INTEGRADO");
    assert.deepEqual(parsed.data.events, original.events);

    await page.evaluate(({ key, value }) => localStorage.setItem(key, JSON.stringify(value)),
      { key: SOURCE_KEY, value: changed });
    await page.reload();
    assert.deepEqual(await page.evaluate(key => JSON.parse(localStorage.getItem(key)).events, SOURCE_KEY),
      changed.events);

    page.once("dialog", dialog => dialog.accept());
    await page.locator("#importFile").setInputFiles({
      name: "backup-genialidade-projeto.json",
      mimeType: "application/json",
      buffer: Buffer.from(backupText, "utf8")
    });
    await page.waitForFunction(() =>
      document.querySelector("#backupMsg")?.textContent.includes("Backup importado e salvo")
    );
    const restored = await page.evaluate(key => JSON.parse(localStorage.getItem(key)), SOURCE_KEY);
    assert.deepEqual(restored.events, original.events);
    assert.deepEqual(restored.evidences, original.evidences);
    assert.deepEqual(restored.causes, original.causes);
    assert.deepEqual(restored.impacts, original.impacts);
    assert.deepEqual(restored.assessments, original.assessments);
    assert.deepEqual(restored.countryStudies, original.countryStudies);
    assert.deepEqual(restored.icehCandidates, original.icehCandidates);
    await context.close();
  } finally {
    if (browser) await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
});

test("Tabela-Mestre persiste candidatos após recarga e exporta CSV pela interface real", { timeout: 120000 }, async () => {
  const { server, url } = await serve();
  let browser;
  try {
    browser = await chromium.launch({ headless: true });
    const context = await browser.newContext({ acceptDownloads: true });
    const page = await context.newPage();
    const candidate = {
      id: "candidate-r1-browser",
      eventId: "event-iceh-browser",
      componentId: "R1",
      value: 42.5,
      country: "Brasil",
      period: "2022",
      unit: "pontos candidatos",
      source: "Fonte de teste controlado",
      sourceUrl: "https://example.org/iceh-source",
      method: "Fixture de software; não representa dado empírico",
      classification: "observado",
      evidence: "Tabela de teste, linha 1",
      limitations: "Valor sintético usado exclusivamente para testar persistência e exportação.",
      status: "PENDENTE_RECONCILIACAO",
      validated: false,
      normalized: false
    };
    const original = {
      events: [{ id: "event-iceh-browser", title: "Evento ICEH de teste" }],
      evidences: [],
      causes: [],
      impacts: [],
      assessments: [],
      countryStudies: [],
      icehCandidates: [candidate]
    };
    await page.addInitScript(({ key, value }) => {
      if (localStorage.getItem(key) === null) localStorage.setItem(key, JSON.stringify(value));
    }, { key: SOURCE_KEY, value: original });

    await page.goto(url + "/index.html");
    await page.locator('nav button[data-tab="painel"]').click();
    await page.locator("#icehMasterResults tbody tr").first().waitFor({ state: "visible" });
    assert.equal(await page.locator("#icehMasterResults tbody tr").count(), 11);
    assert.match(await page.locator("#icehMasterResults").innerText(), /Agregado bloqueado/);
    const beforeReload = await page.evaluate(key => JSON.parse(localStorage.getItem(key)), SOURCE_KEY);
    assert.deepEqual(beforeReload.icehCandidates, [candidate]);

    await page.reload();
    await page.locator('nav button[data-tab="painel"]').click();
    await page.locator("#icehMasterResults tbody tr").first().waitFor({ state: "visible" });
    assert.equal(await page.locator("#icehMasterResults tbody tr").count(), 11);
    const r1Text = await page.locator("#icehMasterResults tbody tr").filter({ hasText: "R1" }).first().innerText();
    assert.match(r1Text, /42,5/);
    assert.match(await page.locator("#icehMasterResults").innerText(), /Agregado bloqueado/);

    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.locator("#icehMasterExportCsv").click()
    ]);
    const csvPath = await download.path();
    assert.ok(csvPath, "O navegador deve disponibilizar o CSV real para leitura.");
    const csv = fs.readFileSync(csvPath, "utf8");
    assert.ok(csv.startsWith("\uFEFF"), "O CSV deve preservar BOM UTF-8.");
    assert.match(csv, /"R1";/);
    assert.match(csv, /"42\.5"/);
    assert.match(csv, /"Evento ICEH de teste"/);
    assert.match(csv, /"Agregado ICEH";""/, "O agregado deve continuar vazio enquanto o gate estiver bloqueado.");
    const afterExport = await page.evaluate(key => JSON.parse(localStorage.getItem(key)), SOURCE_KEY);
    assert.deepEqual(afterExport.icehCandidates, [candidate]);
    await context.close();
  } finally {
    if (browser) await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
});
