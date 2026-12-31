"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const { REQUIRED_HEADERS, parseCsv, parseM49Csv, buildStagingDocument, isIsoDate } = require("../scripts/import-m49-overview");

function csvRow(values, delimiter = ",") {
  return values.map(value => {
    const text = String(value ?? "");
    const mustQuote = text.includes('"') || text.includes("\\r") ||
      text.includes("\\n") || text.includes(delimiter);
    return mustQuote ? '"' + text.replace(/"/g, '""') + '"' : text;
  }).join(delimiter);
}

function fixtureRows(delimiter = ",") {
  const first = [
    "001","World","002","Africa","015","Northern Africa","","","Algeria","012","DZ","DZA","","",""
  ];
  const second = [
    "001","World","019","Americas","419","Latin America and the Caribbean","005","South America",
    "Brazil","076","BR","BRA","","","x"
  ];
  return [csvRow(REQUIRED_HEADERS, delimiter), csvRow(first, delimiter), csvRow(second, delimiter)].join("\r\n");
}

test("parser CSV preserva delimitadores, quebras de linha e aspas escapadas em campos citados", () => {
  const parsed = parseCsv('"Nome, alternativo","Linha 1\r\nLinha 2","Texto ""citado"""', ",");
  assert.deepEqual(parsed, [["Nome, alternativo", "Linha 1\r\nLinha 2", 'Texto "citado"']]);
});

test("parser CSV rejeita aspas em campos não citados e texto após aspas de fechamento", () => {
  assert.throws(() => parseCsv('campo"quebrado,valor', ","), /aspas em campo não delimitado/);
  assert.throws(() => parseCsv('"campo"texto,valor', ","), /caractere após aspas de fechamento/);
  assert.throws(() => parseCsv('"campo sem fechamento,valor', ","), /termina dentro de um campo entre aspas/);
});

test("importa staging M49 mantendo códigos como texto e zeros à esquerda", () => {
  const csv = fixtureRows();
  const parsed = parseM49Csv(csv);
  assert.equal(parsed.records.length, 2);
  assert.equal(parsed.records[0].m49_code, "012");
  assert.equal(parsed.records[0].iso_alpha2_code, "DZ");
  assert.equal(parsed.records[1].m49_code, "076");
  assert.equal(parsed.records[1].small_island_developing_state, true);
});

test("rejeita códigos M49 que colidem com agrupamentos globais, regionais ou sub-regionais", () => {
  const worldAggregate = fixtureRows().replace(
    "Algeria,012,DZ,DZA",
    "World,001,,"
  );
  assert.throws(() => parseM49Csv(worldAggregate), /código de agrupamento Global/);

  const regionAggregate = fixtureRows().replace(
    "Algeria,012,DZ,DZA",
    "Algeria,002,DZ,DZA"
  );
  assert.throws(() => parseM49Csv(regionAggregate), /código de agrupamento Region/);

  const subRegionAggregate = fixtureRows().replace(
    "Algeria,012,DZ,DZA",
    "Algeria,015,DZ,DZA"
  );
  assert.throws(() => parseM49Csv(subRegionAggregate), /código de agrupamento Sub-region/);

  const intermediateAggregate = fixtureRows().replace(
    "Brazil,076,BR,BRA",
    "Brazil,005,BR,BRA"
  );
  assert.throws(() => parseM49Csv(intermediateAggregate), /código de agrupamento Intermediate Region/);
});

test("preserva Country or Area como designação estatística sem atribuir soberania", () => {
  const document = buildStagingDocument(Buffer.from(fixtureRows(), "utf8"), fixtureRows(), "2026-12-31");
  for (const record of document.records) {
    assert.equal(record.entity_link_status, "UNRECONCILED");
    assert.equal(record.canonical_entity_id, null);
    assert.ok(record.limitations.some(item => item.includes("não equivale, por si só, a Estado soberano")));
  }
});

test("detecta delimitador ponto e vírgula e preserva vírgula em nomes", () => {
  const rows = fixtureRows(";");
  const quoted = rows.replace("Latin America and the Caribbean", "Latin America, Caribbean");
  const parsed = parseM49Csv(quoted);
  assert.equal(parsed.delimiter, ";");
  assert.equal(parsed.records[1].sub_region_name, "Latin America, Caribbean");
});

test("exige cabeçalho oficial completo e não aceita códigos M49 duplicados", () => {
  const headerOnly = csvRow(REQUIRED_HEADERS.slice(1));
  assert.throws(() => parseM49Csv(headerOnly), /Cabeçalho M49 incompleto/);
  const duplicate = fixtureRows().replace("Brazil,076,BR,BRA", "Brazil,012,BR,BRA");
  assert.throws(() => parseM49Csv(duplicate), /M49 Code duplicado: 012/);
});

test("rejeita códigos regionais, ISO e marcadores de classificação malformados", () => {
  const invalid = fixtureRows()
    .replace("001,World,002,Africa", "001,World,2,Africa")
    .replace("Algeria,012,DZ,DZA", "Algeria,012,DZZ,DZA")
    .replace("Brazil,076,BR,BRA", "Brazil,076,BR,BRA");
  assert.throws(() => parseM49Csv(invalid), /código\/nome de Region incompleto ou inválido/);
  const badFlag = fixtureRows().replace("Brazil,076,BR,BRA,,,x", "Brazil,076,BR,BRA,,,yes");
  assert.throws(() => parseM49Csv(badFlag), /marcador SIDS inválido/);
});

test("snapshot registra proveniência, hash e bloqueia vinculação canônica automática", () => {
  const csv = fixtureRows();
  const buffer = Buffer.from(csv, "utf8");
  const document = buildStagingDocument(buffer, csv, "2026-12-31");
  assert.equal(document.staging_status, "PENDING_REVIEW");
  assert.equal(document.canonical_registry_updated, false);
  assert.equal(document.records[0].canonical_entity_id, null);
  assert.equal(document.records[0].entity_link_status, "UNRECONCILED");
  assert.equal(document.source.input_sha256, crypto.createHash("sha256").update(buffer).digest("hex"));
  assert.equal(document.source.url, "https://unstats.un.org/unsd/methodology/m49/overview/");
});

test("declara que o CSV M49 é fornecido pelo operador e não uma captura automática", () => {
  const csv = fixtureRows();
  const document = buildStagingDocument(Buffer.from(csv, "utf8"), csv, "2026-12-31");
  assert.equal(document.source.access_method, "operator_supplied_csv_export");
  assert.match(document.source.acquisition_note, /does not fetch the live page/);
  assert.match(document.source.acquisition_note, /retain the exact source artifact/);
  assert.equal(document.staging_status, "PENDING_REVIEW");
  assert.equal(document.canonical_registry_updated, false);
  assert.equal(document.records[0].canonical_entity_id, null);
});

test("datas ISO são verificadas pelo calendário, não só pelo formato", () => {
  assert.equal(isIsoDate("2024-02-29"), true);
  assert.equal(isIsoDate("2025-02-29"), false);
  assert.equal(isIsoDate("2026-13-01"), false);
  assert.equal(isIsoDate("0000-01-01"), false);
});


test("marcadores M49 em branco permanecem desconhecidos, nunca são convertidos em falso", () => {
  const csv = fixtureRows();
  const parsed = parseM49Csv(csv);
  const algeria = parsed.records.find(record => record.country_or_area === "Algeria");
  const brazil = parsed.records.find(record => record.country_or_area === "Brazil");
  assert.equal(algeria.least_developed_country, null);
  assert.equal(algeria.land_locked_developing_country, null);
  assert.equal(algeria.small_island_developing_state, null);
  assert.equal(brazil.least_developed_country, null);
  assert.equal(brazil.land_locked_developing_country, null);
  assert.equal(brazil.small_island_developing_state, true);
  const document = buildStagingDocument(Buffer.from(csv, "utf8"), csv, "2026-12-31");
  assert.equal(document.summary.ldc_count, 0);
  assert.equal(document.summary.lldc_count, 0);
  assert.equal(document.summary.sids_count, 1);
});


test("rejeita cabeçalhos duplicados após normalização, evitando leitura ambígua de colunas", () => {
  const headers = REQUIRED_HEADERS.slice();
  headers[1] = "Global-Name";
  const duplicateHeaderCsv = [
    csvRow(headers),
    csvRow([
      "001","World","002","Africa","015","Northern Africa","","","Algeria","012","DZ","DZA","","",""
    ])
  ].join("\\r\\n");
  assert.throws(() => parseM49Csv(duplicateHeaderCsv), /cabeçalho duplicado/);
});
