"use strict";

const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

const SOURCE_URL = "https://unstats.un.org/unsd/methodology/m49/overview/";
const REQUIRED_HEADERS = [
  "Global Code",
  "Global Name",
  "Region Code",
  "Region Name",
  "Sub-region Code",
  "Sub-region Name",
  "Intermediate Region Code",
  "Intermediate Region Name",
  "Country or Area",
  "M49 Code",
  "ISO-alpha2 Code",
  "ISO-alpha3 Code",
  "Least Developed Countries (LDC)",
  "Land Locked Developing Countries (LLDC)",
  "Small Island Developing States (SIDS)"
];

function normalizeHeader(value) {
  return String(value || "")
    .normalize("NFKD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "");
}

function parseCsv(text, delimiter) {
  if (typeof text !== "string") throw new TypeError("CSV deve ser texto.");
  if (typeof delimiter !== "string" || delimiter.length !== 1 || /["\r\n]/.test(delimiter)) {
    throw new TypeError("Delimitador CSV inválido.");
  }

  const rows = [];
  let row = [];
  let field = "";
  let quoted = false;
  let quoteClosed = false;

  const pushRecord = () => {
    row.push(field);
    if (row.some(value => value.trim() !== "")) rows.push(row);
    row = [];
    field = "";
    quoteClosed = false;
  };

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    const next = text[index + 1];

    if (quoted) {
      if (char === '"') {
        if (next === '"') {
          field += '"';
          index += 1;
        } else {
          quoted = false;
          quoteClosed = true;
        }
      } else {
        field += char;
      }
      continue;
    }

    if (quoteClosed) {
      if (char === delimiter) {
        row.push(field);
        field = "";
        quoteClosed = false;
      } else if (char === "\n" || char === "\r") {
        if (char === "\r" && next === "\n") index += 1;
        pushRecord();
      } else {
        throw new Error("CSV possui caractere após aspas de fechamento na posição " + (index + 1) + ".");
      }
      continue;
    }

    if (char === delimiter) {
      row.push(field);
      field = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && next === "\n") index += 1;
      pushRecord();
    } else if (char === '"') {
      if (field.length !== 0) {
        throw new Error("CSV possui aspas em campo não delimitado na posição " + (index + 1) + ".");
      }
      quoted = true;
    } else {
      field += char;
    }
  }

  if (quoted) throw new Error("CSV termina dentro de um campo entre aspas.");
  if (field.length > 0 || row.length > 0 || quoteClosed) {
    row.push(field);
    if (row.some(value => value.trim() !== "")) rows.push(row);
  }
  return rows;
}

function detectCsv(text) {
  const delimiters = [",", ";", "\t"];
  const candidates = delimiters.map(delimiter => {
    try {
      const rows = parseCsv(text, delimiter);
      const headers = new Set((rows[0] || []).map(normalizeHeader));
      const matched = REQUIRED_HEADERS.filter(header => headers.has(normalizeHeader(header))).length;
      return { delimiter, rows, matched, error: null };
    } catch (error) {
      return { delimiter, rows: [], matched: -1, error };
    }
  }).sort((a, b) => b.matched - a.matched || (b.rows[0]?.length || 0) - (a.rows[0]?.length || 0));

  const validCandidates = candidates.filter(candidate => candidate.error === null);
  if (!validCandidates.length) {
    throw new Error("CSV inválido em todos os delimitadores avaliados: " +
      candidates.map(candidate => candidate.delimiter === "\t" ? "TAB" : candidate.delimiter)
        .map((label, index) => label + ": " + candidates[index].error.message).join("; "));
  }

  const selected = validCandidates[0];
  const normalizedHeaders = (selected.rows[0] || []).map(normalizeHeader);
  const seenHeaders = new Set();
  const duplicateHeaders = new Set();
  normalizedHeaders.forEach(header => {
    if (seenHeaders.has(header)) duplicateHeaders.add(header);
    seenHeaders.add(header);
  });
  if (duplicateHeaders.size) {
    throw new Error("CSV possui cabeçalho duplicado: " + Array.from(duplicateHeaders).join(", "));
  }
  if (selected.matched !== REQUIRED_HEADERS.length) {
    const present = new Set((selected.rows[0] || []).map(normalizeHeader));
    const missing = REQUIRED_HEADERS.filter(header => !present.has(normalizeHeader(header)));
    throw new Error("Cabeçalho M49 incompleto. Campos ausentes: " + missing.join(", "));
  }
  return selected;
}

function isIsoDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  if (year < 1 || month < 1 || month > 12 || day < 1) return false;
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return day <= days[month - 1];
}

function parseFlag(value, label, rowNumber, errors) {
  const normalized = String(value || "").trim().toLowerCase();
  if (normalized === "") return null;
  if (normalized === "x") return true;
  errors.push("linha " + rowNumber + ": marcador " + label + " inválido: " + value);
  return null;
}

function parseM49Csv(csvText) {
  const normalizedText = String(csvText || "").replace(/^\uFEFF/, "");
  const detected = detectCsv(normalizedText);
  const rows = detected.rows;
  const headers = rows[0].map(normalizeHeader);
  const indexByHeader = new Map(headers.map((header, index) => [header, index]));
  const get = (row, header) => String(row[indexByHeader.get(normalizeHeader(header))] ?? "").trim();
  const errors = [];
  const records = [];
  const seenM49 = new Set();

  rows.slice(1).forEach((row, rowIndex) => {
    const rowNumber = rowIndex + 2;
    if (row.length !== rows[0].length) {
      errors.push("linha " + rowNumber + ": quantidade de colunas diferente do cabeçalho.");
      return;
    }

    const record = {
      source_row: rowNumber,
      global_code: get(row, "Global Code"),
      global_name: get(row, "Global Name"),
      region_code: get(row, "Region Code") || null,
      region_name: get(row, "Region Name") || null,
      sub_region_code: get(row, "Sub-region Code") || null,
      sub_region_name: get(row, "Sub-region Name") || null,
      intermediate_region_code: get(row, "Intermediate Region Code") || null,
      intermediate_region_name: get(row, "Intermediate Region Name") || null,
      country_or_area: get(row, "Country or Area"),
      m49_code: get(row, "M49 Code"),
      iso_alpha2_code: get(row, "ISO-alpha2 Code") || null,
      iso_alpha3_code: get(row, "ISO-alpha3 Code") || null,
      least_developed_country: parseFlag(get(row, "Least Developed Countries (LDC)"), "LDC", rowNumber, errors),
      land_locked_developing_country: parseFlag(get(row, "Land Locked Developing Countries (LLDC)"), "LLDC", rowNumber, errors),
      small_island_developing_state: parseFlag(get(row, "Small Island Developing States (SIDS)"), "SIDS", rowNumber, errors)
    };

    if (!record.country_or_area) errors.push("linha " + rowNumber + ": Country or Area vazio.");
    if (!/^\d{3}$/.test(record.m49_code)) errors.push("linha " + rowNumber + ": M49 Code deve conter exatamente três dígitos.");
    const aggregateCodes = [
      ["Global", record.global_code],
      ["Region", record.region_code],
      ["Sub-region", record.sub_region_code],
      ["Intermediate Region", record.intermediate_region_code]
    ];
    for (const [label, code] of aggregateCodes) {
      if (code && record.m49_code === code) {
        errors.push("linha " + rowNumber + ": M49 Code coincide com o código de agrupamento " + label + "; linha não reconhecida como país ou área.");
      }
    }
    if (!/^\d{3}$/.test(record.global_code)) errors.push("linha " + rowNumber + ": Global Code inválido.");
    for (const [label, code, name] of [
      ["Region", record.region_code, record.region_name],
      ["Sub-region", record.sub_region_code, record.sub_region_name],
      ["Intermediate Region", record.intermediate_region_code, record.intermediate_region_name]
    ]) {
      if ((code && !/^\d{3}$/.test(code)) || (name && !code) || (code && !name)) {
        errors.push("linha " + rowNumber + ": código/nome de " + label + " incompleto ou inválido.");
      }
    }
    if (record.iso_alpha2_code && !/^[A-Z]{2}$/.test(record.iso_alpha2_code)) {
      errors.push("linha " + rowNumber + ": ISO-alpha2 inválido.");
    }
    if (record.iso_alpha3_code && !/^[A-Z]{3}$/.test(record.iso_alpha3_code)) {
      errors.push("linha " + rowNumber + ": ISO-alpha3 inválido.");
    }
    if (seenM49.has(record.m49_code)) errors.push("linha " + rowNumber + ": M49 Code duplicado: " + record.m49_code);
    seenM49.add(record.m49_code);
    records.push(record);
  });

  if (records.length === 0) errors.push("O arquivo não contém linhas de país ou área.");
  if (errors.length) throw new Error("CSV M49 rejeitado; nenhum arquivo de saída foi gerado:\n- " + errors.join("\n- "));

  return {
    delimiter: detected.delimiter === "\t" ? "TAB" : detected.delimiter,
    records
  };
}

function buildStagingDocument(csvBuffer, csvText, accessedOn) {
  if (!isIsoDate(accessedOn)) throw new Error("--accessed-on deve ser uma data ISO válida (AAAA-MM-DD).");
  const parsed = parseM49Csv(csvText);
  const records = parsed.records.map(record => ({
    ...record,
    source_ref: "SRC-UNSD-M49",
    entity_link_status: "UNRECONCILED",
    canonical_entity_id: null,
    limitations: [
      "Unidade publicada como Country or Area no M49; não equivale, por si só, a Estado soberano.",
      "Código estatístico preservado como texto; não inferir reconhecimento político, fronteiras ou status jurídico.",
      "Vinculação ao cadastro geográfico canônico depende de reconciliação independente."
    ]
  }));

  return {
    schema_version: 1,
    dataset: "UNSD-M49-country-or-area-overview",
    staging_status: "PENDING_REVIEW",
    canonical_registry_updated: false,
    source: {
      source_ref: "SRC-UNSD-M49",
      url: SOURCE_URL,
      access_method: "operator_supplied_csv_export",
      acquisition_note: "The importer does not fetch the live page or verify an official CSV endpoint. The operator must export or compile the submitted CSV from the official M49 table and retain the exact source artifact for review.",
      accessed_on: accessedOn,
      source_version: "Live overview export; no release/version field supplied with the CSV.",
      input_sha256: crypto.createHash("sha256").update(csvBuffer).digest("hex")
    },
    import_rules: [
      "This file is a staging snapshot, not the canonical geographic registry.",
      "No GEO identifier or political/legal entity class is assigned by this importer.",
      "M49 codes remain strings to preserve leading zeroes.",
      "No country, area, region or sub-region is merged by name alone.",
      "No application score or ICEH calculation is modified."
    ],
    summary: {
      record_count: records.length,
      unique_m49_code_count: new Set(records.map(record => record.m49_code)).size,
      ldc_count: records.filter(record => record.least_developed_country).length,
      lldc_count: records.filter(record => record.land_locked_developing_country).length,
      sids_count: records.filter(record => record.small_island_developing_state).length,
      delimiter: parsed.delimiter
    },
    records
  };
}

function parseArgs(args) {
  const values = {};
  for (let index = 0; index < args.length; index += 1) {
    const argument = args[index];
    if (argument === "--force") {
      values.force = true;
    } else if (argument.startsWith("--")) {
      values[argument.slice(2)] = args[index + 1];
      index += 1;
    } else {
      throw new Error("Argumento não reconhecido: " + argument);
    }
  }
  return values;
}

function main(argv = process.argv.slice(2)) {
  const options = parseArgs(argv);
  if (!options.input || !options.output || !options["accessed-on"]) {
    throw new Error("Uso: node scripts/import-m49-overview.js --input arquivo.csv --output data/staging/unsd-m49-overview.json --accessed-on AAAA-MM-DD [--force]");
  }
  const inputPath = path.resolve(options.input);
  const outputPath = path.resolve(options.output);
  if (!fs.existsSync(inputPath)) throw new Error("Arquivo de entrada não encontrado: " + inputPath);
  if (fs.existsSync(outputPath) && !options.force) {
    throw new Error("Arquivo de saída já existe; use --force somente após revisão explícita.");
  }

  const csvBuffer = fs.readFileSync(inputPath);
  const document = buildStagingDocument(csvBuffer, csvBuffer.toString("utf8"), options["accessed-on"]);
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, JSON.stringify(document, null, 2) + "\n", { flag: options.force ? "w" : "wx" });
  process.stdout.write(JSON.stringify({
    output: outputPath,
    record_count: document.summary.record_count,
    input_sha256: document.source.input_sha256,
    staging_status: document.staging_status,
    canonical_registry_updated: document.canonical_registry_updated
  }, null, 2) + "\n");
}

if (require.main === module) {
  try {
    main();
  } catch (error) {
    process.stderr.write(error.message + "\n");
    process.exitCode = 1;
  }
}

module.exports = { REQUIRED_HEADERS, normalizeHeader, parseCsv, parseM49Csv, isIsoDate, buildStagingDocument };
