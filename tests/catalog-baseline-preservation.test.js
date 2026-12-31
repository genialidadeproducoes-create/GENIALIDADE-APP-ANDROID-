"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs");
const vm = require("node:vm");

const fixture = JSON.parse(fs.readFileSync("tests/fixtures/catalog-ficha-baseline-90.json", "utf8"));
const sandbox = { window: {} };
vm.runInNewContext(fs.readFileSync("catalogo.js", "utf8"), sandbox, { timeout: 5000 });

const events = sandbox.window.EVENT_CATALOG;
const isCatalogCountryLabel = sandbox.window.isCatalogCountryLabel;
const pairKey = pair => pair.event_id + "\u001f" + pair.entity_name;
const currentPairs = events.flatMap(event =>
  Object.keys(event.countryData || {}).map(entity_name => ({ event_id: event.id, entity_name }))
);
const currentKeys = new Set(currentPairs.map(pairKey));

test("preserva integralmente as 90 fichas país–acontecimento do snapshot histórico", () => {
  assert.ok(Array.isArray(events), "EVENT_CATALOG precisa ser uma lista");
  assert.equal(fixture.ficha_count, 90);
  assert.equal(fixture.pairs.length, 90);
  assert.equal(new Set(fixture.pairs.map(pairKey)).size, 90, "o snapshot de referência não pode conter IDs duplicados");

  const missing = fixture.pairs.filter(pair => !currentKeys.has(pairKey(pair)));
  assert.deepEqual(missing, [], "nenhuma ficha do snapshot histórico pode desaparecer");
});

const contentBaseline = JSON.parse(fs.readFileSync("tests/fixtures/catalog-ficha-content-baseline-90.json", "utf8"));
const currentRecordMap = new Map(events.flatMap(event =>
  Object.entries(event.countryData || {}).map(([entity_name, record]) => [pairKey({ event_id: event.id, entity_name }) , record])
));
function canonicalJson(value) {
  if (Array.isArray(value)) return "[" + value.map(canonicalJson).join(",") + "]";
  if (value && typeof value === "object") {
    return "{" + Object.keys(value).sort().map(key => JSON.stringify(key) + ":" + canonicalJson(value[key])).join(",") + "}";
  }
  return JSON.stringify(value);
}
function indicatorHash(indicator) {
  return crypto.createHash("sha256").update(canonicalJson(indicator), "utf8").digest("hex");
}

test("preserva o conteúdo dos 423 indicadores originais ou registra cada revisão pendente", () => {
  assert.equal(contentBaseline.reference_commit, fixture.reference_commit);
  assert.equal(contentBaseline.reference_catalog_blob_sha, fixture.reference_blob_sha);
  assert.equal(contentBaseline.baseline_fiche_count, 90);
  assert.equal(contentBaseline.records.length, 90);
  assert.equal(contentBaseline.baseline_indicator_object_count, 423);
  assert.equal(contentBaseline.revisions.length, 9);

  const revisionsByOriginalHash = new Map(contentBaseline.revisions.map(revision => [revision.original_sha256, revision]));
  const usedRevisions = new Set();
  let checkedIndicators = 0;

  for (const baselineRecord of contentBaseline.records) {
    const key = baselineRecord.event_id + "\u001f" + baselineRecord.entity_name;
    const currentRecord = currentRecordMap.get(key);
    assert.ok(currentRecord, "ficha histórica ausente: " + key);
    const currentIndicators = (currentRecord.indicators || []).filter(item => item && typeof item === "object");
    const currentHashes = new Set(currentIndicators.map(indicatorHash));

    const currentNonIndicatorHash = indicatorHash(Object.fromEntries(
      Object.entries(currentRecord).filter(([field]) => field !== "indicators")
    ));
    assert.equal(
      currentNonIndicatorHash,
      baselineRecord.non_indicator_fields_sha256,
      "campos não relacionados aos indicadores foram alterados: " + key
    );

    for (const originalHash of baselineRecord.original_indicator_hashes) {
      checkedIndicators += 1;
      if (currentHashes.has(originalHash)) continue;

      const revision = revisionsByOriginalHash.get(originalHash);
      assert.ok(revision, "indicador original removido/alterado sem registro: " + key + " / " + originalHash);
      assert.equal(revision.event_id, baselineRecord.event_id);
      assert.equal(revision.entity_name, baselineRecord.entity_name);
      assert.equal(revision.status, "PENDING_REVIEW", "revisões históricas precisam permanecer pendentes até aprovação");
      assert.equal(revision.approval_reference, null);
      assert.ok(Array.isArray(revision.changed_fields) && revision.changed_fields.length > 0);
      assert.ok(currentHashes.has(revision.current_sha256), "versão revisada declarada não existe no catálogo: " + key);
      assert.ok(!currentHashes.has(revision.original_sha256), "revisão declarada não corresponde a uma substituição: " + key);

      const currentRevision = currentIndicators.find(indicator => indicatorHash(indicator) === revision.current_sha256);
      assert.ok(currentRevision, "objeto revisado não foi localizado: " + key);
      assert.equal(revision.original_value, revision.current_value, "valor numérico de origem não pode mudar nesta revisão: " + key);
      assert.equal(revision.original_unit, revision.current_unit, "unidade original não pode mudar nesta revisão: " + key);
      assert.equal(revision.original_period, revision.current_period, "período original não pode mudar nesta revisão: " + key);
      assert.equal(revision.original_source, revision.current_source, "fonte original não pode mudar nesta revisão: " + key);
      assert.ok(
        revision.changed_fields.every(field => field === "classification" || field === "limitations") &&
          revision.changed_fields.includes("limitations"),
        "somente classificação e limitações podem ser revisadas neste lote: " + key
      );
      assert.equal(currentRevision.value, revision.original_value);
      assert.equal(currentRevision.unit, revision.original_unit);
      assert.equal(currentRevision.period, revision.original_period);
      assert.equal(currentRevision.source, revision.original_source);
      usedRevisions.add(originalHash);
    }
  }

  assert.equal(checkedIndicators, 423);
  assert.equal(usedRevisions.size, contentBaseline.revisions.length, "manifesto contém revisões sem correspondência real");
});

test("reconcilia os 23 valores e períodos da Figura 3.4 da OCDE", () => {
  const event = events.find(item => item.id === "crise-2008");
  assert.ok(event, "evento crise-2008 precisa existir");
  const indicatorName = "Variação da pobreza de renda ancorada no padrão de 2005";
  const expected = {
    "Austrália": { value: 0.2, period: "2008–2010" },
    "Nova Zelândia": { value: 0.8, period: "2008–2010" },
    "Coreia do Sul": { value: -0.4, period: "2007–2010" },
    "México": { value: 2.1, period: "2008–2010" },
    "Estados Unidos": { value: 0.3, period: "2008–2010" },
    "Alemanha": { value: -1.1, period: "2008–2010" },
    "França": { value: 0.4, period: "2008–2010" },
    "Reino Unido": { value: -0.6, period: "2007–2010" },
    "Islândia": { value: 1.9, period: "2007–2010 (2010 provisório)" },
    "Irlanda": { value: 3.7, period: "2007–2010 (2010 provisório)" },
    "Espanha": { value: 5.1, period: "2007–2010 (2010 provisório)" },
    "Grécia": { value: 5.1, period: "2007–2010 (2010 provisório)" },
    "Itália": { value: 2.1, period: "2008–2010 (2010 provisório)" },
    "Portugal": { value: -1.7, period: "2007–2010 (2010 provisório)" },
    "Países Baixos": { value: 0.6, period: "2007–2010" },
    "Bélgica": { value: -0.7, period: "2007–2010 (2010 provisório)" },
    "Áustria": { value: -0.2, period: "2007–2010 (2010 provisório)" },
    "Noruega": { value: 0.3, period: "2008–2010" },
    "Suécia": { value: -0.1, period: "2008–2010" },
    "Dinamarca": { value: -0.5, period: "2007–2010" },
    "Finlândia": { value: -0.1, period: "2008–2010 (2010 provisório)" },
    "Japão": { value: 0.8, period: "2006–2009" },
    "Canadá": { value: -0.2, period: "2007–2010" }
  };

  assert.equal(Object.keys(expected).length, 23);
  for (const [country, expectedValue] of Object.entries(expected)) {
    const record = event.countryData[country];
    assert.ok(record, "ficha da Figura 3.4 ausente: " + country);
    const matches = (record.indicators || []).filter(item => item.name === indicatorName);
    assert.equal(matches.length, 1, "deve haver um valor para " + country);
    const indicator = matches[0];
    assert.equal(indicator.value, expectedValue.value, "leitura aproximada da barra divergente: " + country);
    assert.equal(indicator.unit, "p.p.");
    assert.equal(indicator.period, expectedValue.period, "janela temporal/nota de provisório divergente: " + country);
    assert.equal(indicator.classification, "estimativa");
    assert.match(indicator.source, /OCDE.*Figure 3\.4/);
  }
});

test("reconcilia as 42 leituras aproximadas das Figuras 3.5, 3.6 e 3.14 da OCDE", () => {
  const event = events.find(item => item.id === "crise-2008");
  assert.ok(event, "evento crise-2008 precisa existir");
  const expected = [
    // Figura 3.5 — patrimônio financeiro e habitacional, 2007=100.
    ["Estados Unidos", "Recuperação do patrimônio financeiro líquido das famílias — índice anual (2007=100)", 73, "índice (2007=100)", "2008", "3.5"],
    ["Estados Unidos", "Recuperação do patrimônio financeiro líquido das famílias — índice anual (2007=100)", 80, "índice (2007=100)", "2009", "3.5"],
    ["Estados Unidos", "Recuperação do patrimônio financeiro líquido das famílias — índice anual (2007=100)", 88, "índice (2007=100)", "2010", "3.5"],
    ["Estados Unidos", "Recuperação do patrimônio financeiro líquido das famílias — índice anual (2007=100)", 87.5, "índice (2007=100)", "2011", "3.5"],
    ["Estados Unidos", "Recuperação do patrimônio habitacional das famílias — índice anual (2007=100)", 97, "índice (2007=100)", "2008", "3.5"],
    ["Estados Unidos", "Recuperação do patrimônio habitacional das famílias — índice anual (2007=100)", 94.5, "índice (2007=100)", "2009", "3.5"],
    ["Estados Unidos", "Recuperação do patrimônio habitacional das famílias — índice anual (2007=100)", 94, "índice (2007=100)", "2010", "3.5"],
    ["Estados Unidos", "Recuperação do patrimônio habitacional das famílias — índice anual (2007=100)", 94.5, "índice (2007=100)", "2011", "3.5"],
    ["Reino Unido", "Recuperação do patrimônio habitacional das famílias — índice anual (2007=100)", 89, "índice (2007=100)", "2008", "3.5"],
    ["Reino Unido", "Recuperação do patrimônio habitacional das famílias — índice anual (2007=100)", 91, "índice (2007=100)", "2009", "3.5"],
    ["Reino Unido", "Recuperação do patrimônio habitacional das famílias — índice anual (2007=100)", 94, "índice (2007=100)", "2010", "3.5"],
    ["Reino Unido", "Recuperação do patrimônio habitacional das famílias — índice anual (2007=100)", 92.5, "índice (2007=100)", "2011", "3.5"],
    ["Países Baixos", "Recuperação do patrimônio habitacional das famílias — índice anual (2007=100)", 107, "índice (2007=100)", "2008", "3.5"],
    ["Países Baixos", "Recuperação do patrimônio habitacional das famílias — índice anual (2007=100)", 111, "índice (2007=100)", "2009", "3.5"],
    ["Países Baixos", "Recuperação do patrimônio habitacional das famílias — índice anual (2007=100)", 114, "índice (2007=100)", "2010", "3.5"],
    ["Países Baixos", "Recuperação do patrimônio habitacional das famílias — índice anual (2007=100)", 109.5, "índice (2007=100)", "2011", "3.5"],
    ["Japão", "Recuperação do patrimônio financeiro líquido das famílias — índice anual (2007=100)", 96, "índice (2007=100)", "2008", "3.5"],
    ["Japão", "Recuperação do patrimônio financeiro líquido das famílias — índice anual (2007=100)", 101, "índice (2007=100)", "2009", "3.5"],
    ["Japão", "Recuperação do patrimônio financeiro líquido das famílias — índice anual (2007=100)", 104, "índice (2007=100)", "2010", "3.5"],
    ["Japão", "Recuperação do patrimônio habitacional das famílias — índice anual (2007=100)", 104, "índice (2007=100)", "2008", "3.5"],
    ["Japão", "Recuperação do patrimônio habitacional das famílias — índice anual (2007=100)", 101.5, "índice (2007=100)", "2009", "3.5"],

    // Figura 3.6 — população que considera os custos de habitação um forte encargo.
    ["Irlanda", "Habitação — percentual da população que considera os custos um forte encargo", 20.5, "% da população", "2007", "3.6"],
    ["Irlanda", "Habitação — percentual da população que considera os custos um forte encargo", 23.5, "% da população", "2008", "3.6"],
    ["Irlanda", "Habitação — percentual da população que considera os custos um forte encargo", 28.5, "% da população", "2009", "3.6"],
    ["Irlanda", "Habitação — percentual da população que considera os custos um forte encargo", 31, "% da população", "2010", "3.6"],
    ["Espanha", "Habitação — percentual da população que considera os custos um forte encargo", 49, "% da população", "2007", "3.6"],
    ["Espanha", "Habitação — percentual da população que considera os custos um forte encargo", 51.5, "% da população", "2008", "3.6"],
    ["Espanha", "Habitação — percentual da população que considera os custos um forte encargo", 52, "% da população", "2009", "3.6"],
    ["Espanha", "Habitação — percentual da população que considera os custos um forte encargo", 50.5, "% da população", "2010", "3.6"],
    ["Grécia", "Habitação — percentual da população que considera os custos um forte encargo", 28.5, "% da população", "2007", "3.6"],
    ["Grécia", "Habitação — percentual da população que considera os custos um forte encargo", 30.5, "% da população", "2008", "3.6"],
    ["Grécia", "Habitação — percentual da população que considera os custos um forte encargo", 30, "% da população", "2009", "3.6"],
    ["Grécia", "Habitação — percentual da população que considera os custos um forte encargo", 32, "% da população", "2010", "3.6"],
    ["Itália", "Habitação — percentual da população que considera os custos um forte encargo", 56, "% da população", "2007", "3.6"],
    ["Itália", "Habitação — percentual da população que considera os custos um forte encargo", 58.5, "% da população", "2008", "3.6"],
    ["Itália", "Habitação — percentual da população que considera os custos um forte encargo", 55.5, "% da população", "2009", "3.6"],
    ["Itália", "Habitação — percentual da população que considera os custos um forte encargo", 54, "% da população", "2010", "3.6"],

    // Figura 3.14 — saúde autorreferida, índice 2007=100.
    ["França", "Índice de população que declara saúde ruim (2007=100)", 110, "índice", "2007–2011", "3.14"],
    ["Irlanda", "Índice de população que declara saúde ruim (2007=100)", 120, "índice", "2007–2011", "3.14"],
    ["Grécia", "Índice de população que declara saúde ruim (2007=100)", 110, "índice", "2007–2011", "3.14"],
    ["Itália", "Índice de população que declara saúde ruim (2007=100)", 108, "índice", "2007–2011", "3.14"],
    ["Portugal", "Índice de população que declara saúde ruim (2007=100)", 95, "índice", "2007–2011", "3.14"]
  ];

  assert.equal(expected.length, 42);
  for (const [country, name, value, unit, period, figure] of expected) {
    const record = event.countryData[country];
    assert.ok(record, "ficha da Figura " + figure + " ausente: " + country);
    const matches = (record.indicators || []).filter(item => item.name === name && item.period === period);
    assert.equal(matches.length, 1, "série/ano duplicado ou ausente: " + country + " / " + figure + " / " + period);
    const indicator = matches[0];
    assert.equal(indicator.value, value, "leitura aproximada divergente: " + country + " / " + figure + " / " + period);
    assert.equal(indicator.unit, unit);
    assert.equal(indicator.classification, "estimativa");
    assert.match(indicator.source, new RegExp("OCDE.*Figure " + figure.replace(".", "\\.") ));
  }
});

test("reconcilia oito medidas da crise asiática com as Tabelas A1 e A2 do FMI", () => {
  const event = events.find(item => item.id === "crise-asiatica-1997");
  assert.ok(event, "evento da crise asiática precisa existir");
  const expected = [
    ["Tailândia", "Montante de recapitalização dos bancos", 18.8, "% do PIB", "1997–1998", "A2"],
    ["Indonésia", "Montante de recapitalização dos bancos", 37.3, "% do PIB", "1997–1998", "A2"],
    ["Coreia do Sul", "Montante de recapitalização dos bancos", 19.31, "% do PIB", "1997–1998", "A2"],
    ["Malásia", "Montante de recapitalização dos bancos", 16.4, "% do PIB", "1997–1998", "A2"],
    ["Coreia do Sul", "Perda acumulada do produto real em relação à tendência", 57.6, "% do PIB tendencial acumulado em quatro anos", "1997–2000 (janela [T,T+3]); episódio bancário 1997–1998", "A1"],
    ["Coreia do Sul", "Custo fiscal direto de reestruturação do setor financeiro", 31.2, "% do PIB", "Episódio bancário 1997–1998", "A1"],
    ["Coreia do Sul", "Pico de liquidez bancária — razão de suporte de liquidez", 27.4, "% dos depósitos e passivos com não residentes", "Episódio bancário 1997–1998", "A1"],
    ["Coreia do Sul", "Pico de inadimplência bancária (NPLs)", 17.7, "% do total de empréstimos", "Episódio bancário 1997–1998", "A1"]
  ];

  assert.equal(expected.length, 8);
  for (const [country, name, value, unit, period, table] of expected) {
    const record = event.countryData[country];
    assert.ok(record, "ficha do FMI ausente: " + country);
    const matches = (record.indicators || []).filter(item => item.name === name && item.period === period);
    assert.equal(matches.length, 1, "medida/tabela ausente ou duplicada: " + country + " / " + name);
    const indicator = matches[0];
    assert.equal(indicator.value, value, "valor da Tabela " + table + " divergente: " + country + " / " + name);
    assert.equal(indicator.unit, unit);
    assert.match(indicator.source, new RegExp("FMI.*Tabela " + table));
    assert.match(indicator.url, /wpiea2026094-source-pdf\.pdf$/);
  }
});

test("mantém os três dados documentais do Pânico de 1893 e o múltiplo da Bolha do Mar do Sul", () => {
  const panic = events.find(item => item.id === "panico-1893");
  assert.ok(panic, "Pânico de 1893 precisa existir");
  const us = panic.countryData["Estados Unidos"];
  assert.ok(us, "ficha dos Estados Unidos ausente");
  const panicExpected = [
    ["Produção industrial — variação", -15.3, "%", "1892–1894"],
    ["Desemprego — limite inferior da faixa estimada", 17, "% (limite inferior da faixa)", "1893 (estimativa citada na fonte)"],
    ["Desemprego — limite superior da faixa estimada", 19, "% (limite superior da faixa)", "1893 (estimativa citada na fonte)"]
  ];
  for (const [name, value, unit, period] of panicExpected) {
    const matches = (us.indicators || []).filter(item => item.name === name && item.period === period);
    assert.equal(matches.length, 1, "indicador do Pânico de 1893 ausente/duplicado: " + name);
    assert.equal(matches[0].value, value);
    assert.equal(matches[0].unit, unit);
    assert.equal(matches[0].source, "Federal Reserve History — Banking Panics of the Gilded Age");
    assert.equal(matches[0].url, "https://www.federalreservehistory.org/essays/banking-panics-of-the-gilded-age");
  }

  const bubble = events.find(item => item.id === "bolha-mar-do-sul-1720");
  assert.ok(bubble, "Bolha do Mar do Sul precisa existir");
  const uk = bubble.countryData["Grã-Bretanha"];
  assert.ok(uk, "ficha da Grã-Bretanha ausente");
  const shares = (uk.indicators || []).filter(item => item.name === "Valorização das ações da South Sea Company");
  assert.equal(shares.length, 1);
  assert.equal(shares[0].value, 8);
  assert.equal(shares[0].unit, "vezes o valor anterior (aproximação reportada)");
  assert.equal(shares[0].period, "Primeira metade de 1720");
  assert.match(shares[0].source, /Stuart Banner.*Cambridge University Press/);
});

test("mantém chaves event_id + entity_name únicas no catálogo atual", () => {
  const keys = currentPairs.map(pairKey);
  assert.equal(new Set(keys).size, keys.length, "fichas duplicadas no catálogo atual");
  assert.ok(currentPairs.length >= fixture.ficha_count);
});

test("toda entidade nacional listada tem ficha vinculada e agregados permanecem fora do cadastro nacional", () => {
  assert.equal(typeof isCatalogCountryLabel, "function");
  for (const event of events) {
    const listed = Array.from(event.countries || []).filter(isCatalogCountryLabel).sort();
    const records = Object.keys(event.countryData || {}).sort();
    assert.deepEqual(records, listed, "divergência entre countries e countryData no evento " + event.id);
    for (const name of records) {
      assert.equal(isCatalogCountryLabel(name), true, "rótulo agregado não pode virar ficha nacional: " + name);
    }
  }
});
