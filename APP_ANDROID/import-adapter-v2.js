"use strict";

/*
 * Adaptador de intercâmbio e staging do projeto integrado GENIALIDADE ICEH.
 * Preview only: no storage, network, import, scoring, or production side effects.
 */
const TABLES = Object.freeze([
  "Acontecimentos", "Agentes", "Fontes", "Evidencias", "Indicadores",
  "Cadeia_Causal", "Aplicacao_C1_C8_2008", "ICEH_Triagem_2008",
  "Vinculos_Evidencia_Agentes"
]);
const PK = Object.freeze({
  Acontecimentos:"evento_id", Agentes:"agente_id", Fontes:"fonte_id",
  Evidencias:"evidencia_id", Indicadores:"indicador_id",
  Cadeia_Causal:"relacao_id", Aplicacao_C1_C8_2008:"registro_id",
  ICEH_Triagem_2008:"triagem_id", Vinculos_Evidencia_Agentes:"vinculo_id"
});
const REF_TARGET = Object.freeze({
  sourceRef:"Fontes", eventRef:"Acontecimentos", evidenceRef:"Evidencias",
  agentRef:"Agentes", indicatorRef:"Indicadores"
});
const RAW_REFS = Object.freeze({
  Agentes:[["fonte_principal_id","sourceRef"]],
  Evidencias:[["fonte_id","sourceRef"],["evento_id","eventRef"]],
  Indicadores:[["fonte_id","sourceRef"],["evento_id","eventRef"],["evidencia_id","evidenceRef"]],
  Cadeia_Causal:[["evento_id","eventRef"],["agente_id","agentRef"]],
  ICEH_Triagem_2008:[["evidencia_id","evidenceRef"],["indicador_id","indicatorRef"]],
  Vinculos_Evidencia_Agentes:[["evidencia_id","evidenceRef"],["agente_id","agentRef"]]
});
const TABLE_REF_FIELDS = Object.freeze({
  Acontecimentos:[],
  Agentes:["sourceRef"],
  Fontes:[],
  Evidencias:["sourceRef","eventRef"],
  Indicadores:["sourceRef","eventRef","evidenceRef"],
  Cadeia_Causal:["eventRef","agentRef","evidenceRefs"],
  Aplicacao_C1_C8_2008:[],
  ICEH_Triagem_2008:["evidenceRef","indicatorRef"],
  Vinculos_Evidencia_Agentes:["evidenceRef","agentRef"]
});
const EXTRACTOR_SCHEMAS = new Set([
  "genialidade.xlsx-extraction.v1",
  "genialidade.xlsx-extraction.v2"
]);
const EXTRACTOR_FK_RULES = Object.freeze({
  Agentes:[["fonte_principal_id","sourceRef"]],
  Evidencias:[["fonte_id","sourceRef"],["evento_id","eventRef"]],
  Indicadores:[["fonte_id","sourceRef"],["evento_id","eventRef"],["evidencia_id","evidenceRef"]],
  Cadeia_Causal:[["evento_id","eventRef"],["agente_id","agentRef"]],
  ICEH_Triagem_2008:[["evidencia_id","evidenceRef"],["indicador_id","indicatorRef"]],
  Vinculos_Evidencia_Agentes:[["evidencia_id","evidenceRef"],["agente_id","agentRef"]]
});
const CONTRACT = "genialidade.iceh.interchange";
const VERSION = "0.2.0-draft";
const MODE = "preview-only";
const DEST_FORMAT = "GENIALIDADE-ICEH-STAGING";
const own = (o,k) => Object.prototype.hasOwnProperty.call(o,k);
const obj = v => v !== null && typeof v === "object" && !Array.isArray(v);
const nonEmpty = v => typeof v === "string" && v.trim().length > 0;
function clone(v) { return JSON.parse(JSON.stringify(v)); }
function canonical(v) {
  if (v === null || typeof v !== "object") return JSON.stringify(v);
  if (Array.isArray(v)) return "[" + v.map(canonical).join(",") + "]";
  return "{" + Object.keys(v).sort().map(k => JSON.stringify(k)+":"+canonical(v[k])).join(",") + "}";
}
function sha256Hex(text) {
  if (typeof text !== "string") throw new TypeError("SHA-256 input must be text.");
  const bytes = new TextEncoder().encode(text);
  const paddedLength = Math.ceil((bytes.length + 9) / 64) * 64;
  const data = new Uint8Array(paddedLength);
  data.set(bytes);
  data[bytes.length] = 0x80;
  const view = new DataView(data.buffer);
  const bitLength = bytes.length * 8;
  view.setUint32(paddedLength - 8, Math.floor(bitLength / 0x100000000), false);
  view.setUint32(paddedLength - 4, bitLength >>> 0, false);
  const constants = new Uint32Array([
    0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
    0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
    0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
    0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
    0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
    0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
    0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
    0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2
  ]);
  const state = new Uint32Array([
    0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,
    0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19
  ]);
  const rotateRight = (value, shift) => (value >>> shift) | (value << (32 - shift));
  const words = new Uint32Array(64);
  for (let offset = 0; offset < paddedLength; offset += 64) {
    for (let i = 0; i < 16; i++) words[i] = view.getUint32(offset + i * 4, false);
    for (let i = 16; i < 64; i++) {
      const x = words[i - 15], y = words[i - 2];
      const s0 = rotateRight(x,7) ^ rotateRight(x,18) ^ (x >>> 3);
      const s1 = rotateRight(y,17) ^ rotateRight(y,19) ^ (y >>> 10);
      words[i] = (words[i - 16] + s0 + words[i - 7] + s1) >>> 0;
    }
    let [aa,bb,cc,dd,ee,ff,gg,hh] = state;
    for (let i = 0; i < 64; i++) {
      const sum1 = rotateRight(ee,6) ^ rotateRight(ee,11) ^ rotateRight(ee,25);
      const choose = (ee & ff) ^ (~ee & gg);
      const temp1 = (hh + sum1 + choose + constants[i] + words[i]) >>> 0;
      const sum0 = rotateRight(aa,2) ^ rotateRight(aa,13) ^ rotateRight(aa,22);
      const majority = (aa & bb) ^ (aa & cc) ^ (bb & cc);
      const temp2 = (sum0 + majority) >>> 0;
      hh=gg; gg=ff; ff=ee; ee=(dd+temp1)>>>0;
      dd=cc; cc=bb; bb=aa; aa=(temp1+temp2)>>>0;
    }
    state[0]=(state[0]+aa)>>>0; state[1]=(state[1]+bb)>>>0;
    state[2]=(state[2]+cc)>>>0; state[3]=(state[3]+dd)>>>0;
    state[4]=(state[4]+ee)>>>0; state[5]=(state[5]+ff)>>>0;
    state[6]=(state[6]+gg)>>>0; state[7]=(state[7]+hh)>>>0;
  }
  return Array.from(state, value => value.toString(16).padStart(8,"0")).join("");
}
function freezeDeep(v) {
  if (v && typeof v === "object" && !Object.isFrozen(v)) {
    Object.freeze(v); Object.values(v).forEach(freezeDeep);
  }
  return v;
}
function key(sourceId, recordId) { return JSON.stringify([sourceId, recordId]); }
function qEntry(scope, location, code, original, reason) {
  return {scope, location:clone(location), code, reason, original:clone(original)};
}
function isSourceValid(s) {
  return obj(s) && Object.keys(s).every(k => ["sourceId","schema","extractorVersion","filename","sha256","rawExtraction"].includes(k)) &&
    nonEmpty(s.sourceId) && nonEmpty(s.schema) && nonEmpty(s.extractorVersion) && nonEmpty(s.filename) &&
    typeof s.sha256 === "string" && /^[a-fA-F0-9]{64}$/.test(s.sha256) && obj(s.rawExtraction);
}
function validateRecord(r, table) {
  if (!obj(r)) return "RECORD_NOT_OBJECT";
  const allowed = ["sourceId","recordId","rawRecord","provenance","references","agentCandidates"];
  if (Object.keys(r).some(k => !allowed.includes(k))) return "RECORD_HAS_UNDECLARED_FIELDS";
  if (!nonEmpty(r.sourceId) || !nonEmpty(r.recordId) || !obj(r.rawRecord) || !obj(r.provenance)) return "RECORD_ID_OR_PAYLOAD_INVALID";
  if (!own(r.rawRecord, PK[table]) || r.rawRecord[PK[table]] !== r.recordId) return "PRIMARY_KEY_MISMATCH";
  if (own(r,"references")) {
    if (!obj(r.references) || Object.keys(r.references).some(k => !["sourceRef","eventRef","evidenceRef","agentRef","indicatorRef","evidenceRefs"].includes(k))) return "MALFORMED_REFERENCES";
    for (const [field,value] of Object.entries(r.references)) {
      if (field === "evidenceRefs") {
        if (!Array.isArray(value) || value.some(x => !validRef(x))) return "MALFORMED_EVIDENCE_REFERENCES";
      } else if (!validRef(value)) return "MALFORMED_TYPED_REFERENCE";
    }
  }
  if (own(r,"agentCandidates")) {
    if (table !== "Evidencias") return "AGENT_CANDIDATES_NOT_ALLOWED_FOR_TABLE";
    if (!Array.isArray(r.agentCandidates) || r.agentCandidates.some(c =>
      !obj(c) || !nonEmpty(c.sourceVersion) || !nonEmpty(c.fieldName) ||
      !(typeof c.rawValue === "string" || c.rawValue === null) || !obj(c.provenance) ||
      Object.keys(c).some(k => !["sourceVersion","fieldName","rawValue","provenance"].includes(k)))) return "INVALID_AGENT_CANDIDATES";
    if (!own(r.rawRecord,"agente_id") || r.agentCandidates.length === 0 ||
      r.agentCandidates.some(c => c.fieldName !== "agente_id" || c.rawValue !== r.rawRecord.agente_id))
      return "AGENT_CANDIDATES_DO_NOT_MATCH_RAW_FIELD";
  }
  if (r.references && Object.keys(r.references).some(field =>
    !(TABLE_REF_FIELDS[table] || []).includes(field))) return "REFERENCE_FIELD_NOT_ALLOWED_FOR_TABLE";
  if (table === "Vinculos_Evidencia_Agentes") {
    for (const [rawField,refField] of [["evidencia_id","evidenceRef"],["agente_id","agentRef"]]) {
      const raw = r.rawRecord[rawField];
      const ref = r.references && r.references[refField];
      if (!nonEmpty(raw) || !validRef(ref) || ref.recordId !== raw) return "LINK_ENDPOINT_REQUIRED_OR_MISMATCHED";
    }
  }
  for (const [rawField,refField] of (RAW_REFS[table] || [])) {
    const raw = r.rawRecord[rawField];
    const ref = r.references && r.references[refField];
    if (raw === undefined || raw === null || raw === "") {
      if (ref !== undefined) return "RAW_REFERENCE_MISMATCH";
      continue;
    }
    if (typeof raw !== "string") return "RAW_REFERENCE_NOT_TEXT";
    if (!validRef(ref) || ref.recordId !== raw) return "RAW_REFERENCE_MISMATCH";
  }
  if (table === "Cadeia_Causal" && !Array.isArray(r.references && r.references.evidenceRefs)) return "EVIDENCE_REFS_REQUIRED";
  if (table === "Evidencias" && own(r.rawRecord,"agente_id") && !own(r,"agentCandidates")) return "AGENT_CANDIDATES_REQUIRED";
  return null;
}
function validRef(v) {
  return obj(v) && Object.keys(v).length === 2 && nonEmpty(v.sourceId) && nonEmpty(v.recordId);
}

function parseExplicitEvidenceIds(value) {
  let ids;
  if (Array.isArray(value)) ids=value;
  else if (typeof value==="string") ids=value.split(";");
  else return {ok:false,reason:"NOT_STRING_OR_ARRAY"};
  if (!ids.length) return {ok:false,reason:"EMPTY_LIST"};
  const normalized=ids.map(id=>typeof id==="string"?id.trim():null);
  if (normalized.some(id=>!id || !/^EVD-[A-Za-z0-9][A-Za-z0-9-]*$/.test(id)))
    return {ok:false,reason:"TOKEN_NOT_EXPLICIT_EVIDENCE_ID"};
  if (new Set(normalized).size!==normalized.length)
    return {ok:false,reason:"DUPLICATE_EVIDENCE_ID"};
  return {ok:true,ids:normalized};
}

function extractorRejectedEntries(sources) {
  const entries=[];
  (sources || []).forEach((source,sourceIndex)=>{
    if (!obj(source) || !obj(source.rawExtraction) || !obj(source.rawExtraction.extraction)) return;
    const rejectedRows=source.rawExtraction.extraction.rejected_rows;
    if (!obj(rejectedRows)) return;
    for (const [table,rows] of Object.entries(rejectedRows)) {
      if (!Array.isArray(rows)) continue;
      rows.forEach((row,rowIndex)=>{
        const sourceRow=obj(row) && Number.isInteger(row.source_row) ? row.source_row : null;
        const location={sourceIndex,sourceId:source.sourceId,table,rowIndex,sourceRow};
        const code=obj(row) && nonEmpty(row.rejection) ? row.rejection : "EXTRACTOR_REJECTED_ROW";
        entries.push(qEntry("extractor-rejected-row",location,code,row,
          "Linha recusada pelo extrator; preservada integralmente para revisão, sem promoção ao registro tipado."));
      });
    }
  });
  return entries;
}
function extractorGateIssues(sources) {
  const issues=[];
  (sources || []).forEach((source,sourceIndex)=>{
    if (!obj(source) || !obj(source.rawExtraction) || !obj(source.rawExtraction.extraction)) {
      issues.push({sourceIndex,sourceId:obj(source)?(source.sourceId || null):null,
        code:"EXTRACTOR_PAYLOAD_MISSING_OR_MALFORMED",detail:null});
      return;
    }
    const raw=source.rawExtraction;
    const extraction=raw.extraction;
    const add=(code,detail)=>issues.push({sourceIndex,sourceId:source.sourceId,code,detail});
    if (!EXTRACTOR_SCHEMAS.has(extraction.schema)) add("UNSUPPORTED_EXTRACTOR_SCHEMA",extraction.schema || null);
    if (extraction.structural_complete!==true) add("EXTRACTOR_STRUCTURE_NOT_APPROVED",extraction.structural_complete ?? null);
    const cacheComplete=extraction.formula_cache_complete;
    const cacheIssues=extraction.formula_cache_issues;
    if (typeof cacheComplete!=="boolean") {
      add("EXTRACTOR_FORMULA_CACHE_FLAG_INVALID",cacheComplete ?? null);
    }
    if (!Array.isArray(cacheIssues)) {
      add("EXTRACTOR_FORMULA_CACHE_ISSUES_MISSING_OR_MALFORMED",null);
    } else {
      const malformedCacheIssues=cacheIssues.filter(issue=>!obj(issue) ||
        !nonEmpty(issue.sheet) || !nonEmpty(issue.cell) || !nonEmpty(issue.cache_state));
      if (malformedCacheIssues.length) add("EXTRACTOR_FORMULA_CACHE_ISSUE_ENTRIES_MALFORMED",malformedCacheIssues.length);
      if (typeof cacheComplete==="boolean" &&
          ((cacheComplete && cacheIssues.length>0) || (!cacheComplete && cacheIssues.length===0))) {
        add("EXTRACTOR_FORMULA_CACHE_MANIFEST_MISMATCH",
          {formula_cache_complete:cacheComplete,formula_cache_issue_count:cacheIssues.length});
      }
    }
    if (cacheComplete!==true) add("EXTRACTOR_FORMULA_CACHE_NOT_APPROVED",cacheComplete ?? null);
    if (extraction.import_ready!==true) add("EXTRACTOR_IMPORT_GATE_NOT_APPROVED",extraction.import_ready ?? null);
    if (Array.isArray(extraction.issues) && extraction.issues.length) add("EXTRACTOR_DIAGNOSTICS_PRESENT",extraction.issues.length);
    const rejected=extraction.rejected_rows;
    if (obj(rejected)) {
      const rejectedCount=Object.values(rejected).reduce((n,rows)=>n+(Array.isArray(rows)?rows.length:0),0);
      if (rejectedCount) add("EXTRACTOR_REJECTED_ROWS_PRESENT",rejectedCount);
      if (Object.values(rejected).some(rows=>!Array.isArray(rows))) add("EXTRACTOR_REJECTED_ROWS_MALFORMED",null);
    } else add("EXTRACTOR_REJECTED_ROWS_MISSING",null);
    const report=raw.reproducibilityReport;
    const hash=extraction.source && extraction.source.sha256;
    const reportValid=obj(report) && obj(report.source) &&
      report.reproducible===true && report.runs_identical===true &&
      report.source.unchanged===true &&
      report.source.expected_sha256===hash &&
      report.source.sha256_before===hash &&
      report.source.sha256_after===hash &&
      report.extractor_version===extraction.extractor_version &&
      typeof report.output_sha256==="string" && /^[a-fA-F0-9]{64}$/.test(report.output_sha256) &&
      report.output_sha256===report.repeat_output_sha256;
    if (!reportValid) add("REPRODUCIBILITY_REPORT_MISSING_OR_MISMATCHED",null);
    const bridge=raw.adapterBridge;
    if (!obj(bridge) || !Array.isArray(bridge.mappingDiagnostics)) add("ADAPTER_MAPPING_REPORT_MISSING",null);
    else if (bridge.mappingDiagnostics.length) add("ADAPTER_MAPPING_REQUIRES_REVIEW",bridge.mappingDiagnostics.length);
  });
  return issues;
}
function buildEnvelopeFromExtractor(extraction,reproducibilityReport=null) {
  if (!obj(extraction) || !EXTRACTOR_SCHEMAS.has(extraction.schema)) throw new Error("Schema de extrator não reconhecido.");
  if (!obj(extraction.source) || !nonEmpty(extraction.source.filename) ||
      !nonEmpty(extraction.extractor_version) ||
      typeof extraction.source.sha256!=="string" || !/^[a-fA-F0-9]{64}$/.test(extraction.source.sha256)) {
    throw new Error("Metadados do workbook extraído inválidos; nenhum dado foi convertido.");
  }
  if (!obj(extraction.tables)) throw new Error("Coleções do extrator inválidas.");
  const sourceId="xlsx-sha256:"+extraction.source.sha256.toLowerCase();
  const mappingDiagnostics=[];
  const tables={};
  for (const table of Object.keys(extraction.tables)) {
    if (!TABLES.includes(table) || !Array.isArray(extraction.tables[table])) {
      tables[table]=clone(extraction.tables[table]);
      if (!TABLES.includes(table)) mappingDiagnostics.push({code:"UNKNOWN_EXTRACTOR_TABLE",table});
      else mappingDiagnostics.push({code:"MALFORMED_EXTRACTOR_TABLE",table});
    }
  }
  for (const table of TABLES) {
    if (!Array.isArray(extraction.tables[table])) continue;
    tables[table]=extraction.tables[table].map((record,rowIndex)=>{
      if (!obj(record)) return record;
      const rawRecord=record.values;
      const provenance=obj(record.provenance) ? {
        fields:clone(record.provenance),
        extractorRecord:{
          ...(own(record,"record_id_raw") ? {record_id_raw:clone(record.record_id_raw)} : {}),
          ...(own(record,"record_id_normalized") ? {record_id_normalized:clone(record.record_id_normalized)} : {}),
          ...(own(record,"unmapped_cells") ? {unmapped_cells:clone(record.unmapped_cells)} : {})
        }
      } : record.provenance;
      const mapped={
        sourceId,
        recordId:record.record_id,
        rawRecord:rawRecord,
        provenance
      };
      const references={};
      if (obj(rawRecord)) {
        for (const [rawField,referenceField] of (EXTRACTOR_FK_RULES[table] || [])) {
          const value=rawRecord[rawField];
          if (value===undefined || value===null || value==="") continue;
          if (typeof value==="string" && nonEmpty(value)) {
            references[referenceField]={sourceId,recordId:value};
          }
        }
        if (table==="Cadeia_Causal") {
          if (own(rawRecord,"evidencia_ids")) {
            const parsed=parseExplicitEvidenceIds(rawRecord.evidencia_ids);
            if (parsed.ok) references.evidenceRefs=parsed.ids.map(recordId=>({sourceId,recordId}));
            else {
              references.evidenceRefs=clone(rawRecord.evidencia_ids);
              mappingDiagnostics.push({code:"CAUSAL_EVIDENCE_IDS_UNSAFE_OR_AMBIGUOUS",reason:parsed.reason,table,rowIndex,recordId:record.record_id});
            }
          } else {
            references.evidenceRefs=[];
            mappingDiagnostics.push({code:"CAUSAL_EVIDENCE_FIELD_NOT_ESTABLISHED",table,rowIndex,recordId:record.record_id});
          }
        }
        if (Object.keys(references).length) mapped.references=references;
        if (table==="Evidencias" && own(rawRecord,"agente_id")) {
          const value=rawRecord.agente_id;
          if (typeof value==="string" || value===null) {
            const candidateProvenance=obj(record.provenance) && obj(record.provenance.agente_id)
              ? clone(record.provenance.agente_id) : {};
            mapped.agentCandidates=[{
              sourceVersion:extraction.source.filename,
              fieldName:"agente_id",
              rawValue:value,
              provenance:candidateProvenance
            }];
          } else {
            mappingDiagnostics.push({code:"LEGACY_AGENT_VALUE_NOT_REPRESENTABLE_AS_CANDIDATE",table,rowIndex,recordId:record.record_id});
          }
        }
      } else {
        mappingDiagnostics.push({code:"EXTRACTOR_VALUES_NOT_OBJECT",table,rowIndex,recordId:record.record_id || null});
      }
      if (!nonEmpty(record.record_id)) mappingDiagnostics.push({code:"EXTRACTOR_RECORD_ID_NOT_TEXT",table,rowIndex});
      return mapped;
    });
  }
  const validateCountManifest=(manifestName,manifest,actualForTable)=>{
    if (!obj(manifest)) {
      mappingDiagnostics.push({code:manifestName+"_MISSING"});
      return;
    }
    for (const table of TABLES) {
      if (!own(manifest,table)) {
        mappingDiagnostics.push({code:manifestName+"_KEY_MISSING",table});
        continue;
      }
      const declared=manifest[table];
      if (!Number.isInteger(declared) || declared<0) {
        mappingDiagnostics.push({code:manifestName+"_VALUE_INVALID",table,declared});
        continue;
      }
      const actual=actualForTable(table);
      if (actual===null || declared!==actual)
        mappingDiagnostics.push({code:manifestName+"_MISMATCH",table,declared,actual});
    }
    for (const table of Object.keys(manifest)) {
      if (!TABLES.includes(table))
        mappingDiagnostics.push({code:manifestName+"_UNDECLARED_KEY",table});
    }
  };
  validateCountManifest("EXTRACTOR_RECORD_COUNTS",extraction.record_counts,
    table=>Array.isArray(extraction.tables[table]) ? extraction.tables[table].length : null);
  if (!obj(extraction.rejected_rows)) {
    mappingDiagnostics.push({code:"EXTRACTOR_REJECTED_ROWS_MISSING"});
  } else {
    for (const table of TABLES) {
      if (!own(extraction.rejected_rows,table)) {
        mappingDiagnostics.push({code:"EXTRACTOR_REJECTED_ROWS_KEY_MISSING",table});
      } else if (!Array.isArray(extraction.rejected_rows[table])) {
        mappingDiagnostics.push({code:"EXTRACTOR_REJECTED_ROWS_VALUE_INVALID",table});
      }
    }
    for (const table of Object.keys(extraction.rejected_rows)) {
      if (!TABLES.includes(table))
        mappingDiagnostics.push({code:"EXTRACTOR_REJECTED_ROWS_UNDECLARED_KEY",table});
    }
  }
  validateCountManifest("EXTRACTOR_REJECTED_COUNTS",extraction.rejected_row_counts,
    table=>obj(extraction.rejected_rows) && Array.isArray(extraction.rejected_rows[table])
      ? extraction.rejected_rows[table].length : null);
  const rawExtraction={
    extraction:clone(extraction),
    reproducibilityReport:reproducibilityReport===null ? null : clone(reproducibilityReport),
    adapterBridge:{version:"1.0.0-draft",mappingDiagnostics:clone(mappingDiagnostics)}
  };
  const envelope={
    contract:CONTRACT,contractVersion:VERSION,mode:MODE,
    sources:[{
      sourceId,schema:extraction.schema,extractorVersion:extraction.extractor_version,
      filename:extraction.source.filename,sha256:extraction.source.sha256,rawExtraction
    }],
    tables
  };
  return {envelope,mappingDiagnostics,sourceId};
}

function compareSourceDestination(source, destination, quarantine) {
  const differences = [];
  if (!obj(source) || !Array.isArray(source.sources) || !obj(source.tables) ||
      !obj(destination) || !obj(destination.tables) || !Array.isArray(quarantine)) {
    return {passed:false, differences:[{code:"INVALID_COMPARISON_INPUT"}]};
  }
  if (destination.format!==DEST_FORMAT || destination.version!==1 || destination.mode!==MODE ||
      destination.contract!==CONTRACT || destination.contractVersion!==VERSION) {
    differences.push({code:"DESTINATION_HEADER_MISMATCH"});
  }
  const destinationKeys=["format","version","mode","contract","contractVersion","sources","tables"];
  if (Object.keys(destination).some(k=>!destinationKeys.includes(k))) differences.push({code:"DESTINATION_UNDECLARED_FIELD"});
  if (!Array.isArray(destination.sources)) differences.push({code:"DESTINATION_SOURCES_INVALID"});
  const destinationTableNames=Object.keys(destination.tables);
  for (const table of TABLES) {
    if (!Array.isArray(destination.tables[table])) differences.push({code:"DESTINATION_TABLE_MISSING_OR_INVALID",table});
  }
  for (const table of destinationTableNames) {
    if (!TABLES.includes(table)) differences.push({code:"DESTINATION_UNKNOWN_TABLE",table});
  }
  const qRows = new Map();
  const qSources = new Map();
  const qOther = [];
  for (const q of quarantine) {
    if (!obj(q) || !obj(q.location) || !nonEmpty(q.code) || !nonEmpty(q.reason) || !own(q,"original")) {
      differences.push({code:"MALFORMED_QUARANTINE"}); continue;
    }
    if (q.scope === "record") {
      const k = String(q.location.table) + "|" + String(q.location.sourceIndex);
      if (qRows.has(k)) differences.push({code:"DUPLICATE_QUARANTINE_RECORD",location:q.location});
      qRows.set(k,q);
    } else if (q.scope === "source") {
      const k = String(q.location.sourceIndex);
      if (qSources.has(k)) differences.push({code:"DUPLICATE_QUARANTINE_SOURCE",sourceId:q.location.sourceId});
      qSources.set(k,q);
    } else qOther.push(q);
  }
  const sourceIds = new Set((source.sources || []).filter(obj).map(s=>s.sourceId));
  const destSources = Array.isArray(destination.sources) ? destination.sources : [];
  for (let i=0;i<(source.sources || []).length;i++) {
    const s = source.sources[i];
    const qs = qSources.get(String(i));
    if (!obj(s) && !qs) {
      differences.push({code:"SOURCE_ROW_NOT_ACCOUNTED_FOR",sourceIndex:i});
      continue;
    }
    if (!obj(s)) continue;
    const matches = destSources.filter(x=>obj(x) && x.sourceId===s.sourceId);
    if (qs && matches.length) differences.push({code:"SOURCE_IN_BOTH_DESTINATION_AND_QUARANTINE",sourceId:s.sourceId});
    else if (qs) {
      if (canonical(qs.original)!==canonical(s) || qs.location.sourceIndex!==i || qs.location.sourceId!==(s && s.sourceId || null))
        differences.push({code:"QUARANTINE_SOURCE_CHANGED",sourceId:s.sourceId});
    } else if (matches.length!==1 || canonical(matches[0])!==canonical(s)) {
      differences.push({code:"SOURCE_METADATA_NOT_PRESERVED",sourceId:s.sourceId});
    }
  }
  const expectedDestinationSources=source.sources.filter((s,i)=>obj(s)&&!qSources.has(String(i)));
  if (canonical(destSources)!==canonical(expectedDestinationSources))
    differences.push({code:"DESTINATION_SOURCE_ORDER_OR_CONTENT_MISMATCH"});
  for (const d of destSources) if (!sourceIds.has(d && d.sourceId)) differences.push({code:"EXTRA_DESTINATION_SOURCE",sourceId:d && d.sourceId});
  for (const table of TABLES) {
    const originRows = Array.isArray(source.tables[table]) ? source.tables[table] : [];
    const destRows = Array.isArray(destination.tables[table]) ? destination.tables[table] : [];
    const used = new Set();
    for (let i=0;i<originRows.length;i++) {
      const row = originRows[i];
      const q = qRows.get(table + "|" + i);
      if (!obj(row)) {
        if (!q) differences.push({code:"SOURCE_RECORD_NOT_ACCOUNTED_FOR",table,index:i});
        continue;
      }
      const k = key(row.sourceId,row.recordId)+"|"+table;
      const atDest = [];
      destRows.forEach((d,j)=>{if (obj(d)&&d.sourceId===row.sourceId&&d.recordId===row.recordId) atDest.push(j);});
      if (atDest.length>1) differences.push({code:"DUPLICATE_DESTINATION_RECORD",table,sourceId:row.sourceId,recordId:row.recordId});
      if (q && atDest.length) differences.push({code:"RECORD_IN_DESTINATION_AND_QUARANTINE",table,sourceId:row.sourceId,recordId:row.recordId});
      if (q) {
        if (canonical(q.original)!==canonical(row)) differences.push({code:"QUARANTINE_RECORD_CHANGED",table,sourceId:row.sourceId,recordId:row.recordId});
        if (q.location.sourceIndex!==i || q.location.table!==table ||
            q.location.sourceId!==(row && row.sourceId || null) || q.location.recordId!==(row && row.recordId || null))
          differences.push({code:"QUARANTINE_RECORD_LOCATION_CHANGED",table,sourceId:row.sourceId,recordId:row.recordId});
      } else if (atDest.length===1) {
        used.add(atDest[0]);
        if (canonical(destRows[atDest[0]])!==canonical(row)) differences.push({code:"DESTINATION_RECORD_CHANGED",table,sourceId:row.sourceId,recordId:row.recordId});
      } else differences.push({code:"SOURCE_RECORD_NOT_ACCOUNTED_FOR",table,sourceId:row.sourceId,recordId:row.recordId});
    }
    destRows.forEach((d,j)=>{if (!used.has(j) && !originRows.some(r=>obj(r)&&r.sourceId===d?.sourceId&&r.recordId===d?.recordId)) differences.push({code:"EXTRA_DESTINATION_RECORD",table,index:j});});
    const expectedDestinationRows=originRows.filter((row,i)=>obj(row)&&!qRows.has(table+"|"+i));
    if (canonical(destRows)!==canonical(expectedDestinationRows))
      differences.push({code:"DESTINATION_ROW_ORDER_OR_CONTENT_MISMATCH",table});
  }
  for (const q of qRows.values()) {
    const rows = source.tables[q.location.table];
    const row = Array.isArray(rows) ? rows[q.location.sourceIndex] : null;
    if (!Array.isArray(rows) || !Number.isInteger(q.location.sourceIndex) ||
        q.location.sourceIndex<0 || q.location.sourceIndex>=rows.length ||
        canonical(row)!==canonical(q.original) ||
        q.location.sourceId!==(row && row.sourceId || null) ||
        q.location.recordId!==(row && row.recordId || null))
      differences.push({code:"UNLINKED_OR_CHANGED_QUARANTINE_RECORD",location:q.location});
  }
  for (const q of qSources.values()) {
    const sourceRow = (source.sources || [])[q.location.sourceIndex];
    if (!Number.isInteger(q.location.sourceIndex) || q.location.sourceIndex<0 ||
        q.location.sourceIndex>=(source.sources || []).length ||
        canonical(sourceRow)!==canonical(q.original) ||
        q.location.sourceId!==(sourceRow && sourceRow.sourceId || null))
      differences.push({code:"UNLINKED_OR_CHANGED_QUARANTINE_SOURCE",sourceId:q.location.sourceId});
  }
  const expectedStructural = new Map();
  for (const rejected of extractorRejectedEntries(source.sources)) {
    expectedStructural.set(canonical([rejected.scope,rejected.location]),rejected);
  }
  for (const field of Object.keys(source).filter(k=>!["contract","contractVersion","mode","sources","tables"].includes(k))) {
    expectedStructural.set(canonical(["envelope-field",{field}]),{scope:"envelope-field",location:{field},code:"UNDECLARED_ENVELOPE_FIELD",original:source[field]});
  }
  for (const table of Object.keys(source.tables).filter(k=>!TABLES.includes(k))) {
    expectedStructural.set(canonical(["table",{table}]),{scope:"table",location:{table},code:"UNKNOWN_TABLE",original:source.tables[table]});
  }
  for (const table of TABLES) {
    if (!Array.isArray(source.tables[table])) {
      expectedStructural.set(canonical(["table",{table}]),{scope:"table",location:{table},code:"MISSING_OR_INVALID_TABLE",
        original:own(source.tables,table)?source.tables[table]:null});
    }
  }
  const actualStructural = new Map();
  for (const q of qOther) {
    if (!obj(q) || !obj(q.location) || !nonEmpty(q.scope) || !own(q,"original") || !own(q,"code") || !own(q,"reason")) {
      differences.push({code:"INVALID_STRUCTURAL_QUARANTINE"});
      continue;
    }
    const locationKey=canonical([q.scope,q.location]);
    if (actualStructural.has(locationKey)) differences.push({code:"DUPLICATE_STRUCTURAL_QUARANTINE",location:q.location});
    actualStructural.set(locationKey,q);
  }
  for (const [locationKey,expected] of expectedStructural) {
    const actual=actualStructural.get(locationKey);
    if (!actual || actual.scope!==expected.scope || actual.code!==expected.code ||
        canonical(actual.location)!==canonical(expected.location) || canonical(actual.original)!==canonical(expected.original)) {
      differences.push({code:"STRUCTURAL_QUARANTINE_MISSING_OR_CHANGED",location:expected.location});
    }
  }
  for (const [locationKey,actual] of actualStructural) {
    if (!expectedStructural.has(locationKey)) differences.push({code:"UNEXPECTED_STRUCTURAL_QUARANTINE",location:actual.location});
  }
  return {passed:differences.length===0,differences,sourceRecordCount:TABLES.reduce((n,t)=>n+(Array.isArray(source.tables[t])?source.tables[t].length:0),0)};
}
function buildLosslessImportPreview(input) {
  const snapshot = clone(input);
  if (!obj(snapshot) || snapshot.contract!==CONTRACT || snapshot.contractVersion!==VERSION || snapshot.mode!==MODE)
    throw new Error("Somente contrato ICEH 0.2.0-draft em preview-only é aceito.");
  if (!Array.isArray(snapshot.sources) || !obj(snapshot.tables)) throw new Error("Envelope inválido; nenhuma importação ou persistência foi executada.");
  const quarantine = [];
  const structuralIssues = [];
  const sourceCounts = new Map();
  for (const s of snapshot.sources) if (obj(s) && nonEmpty(s.sourceId)) sourceCounts.set(s.sourceId,(sourceCounts.get(s.sourceId)||0)+1);
  const acceptedSources = [];
  const goodSourceIds = new Set();
  snapshot.sources.forEach((s,i)=>{
    const invalid = !isSourceValid(s) || sourceCounts.get(s && s.sourceId)!==1;
    if (invalid) {
      quarantine.push(qEntry("source",{sourceIndex:i,sourceId:s && s.sourceId || null},
        isSourceValid(s)?"DUPLICATE_SOURCE_ID":"INVALID_SOURCE_METADATA",s,"Metadados inválidos ou identidade de fonte duplicada."));
      structuralIssues.push("SOURCE_METADATA_INVALID_OR_DUPLICATE");
    } else { acceptedSources.push(clone(s)); goodSourceIds.add(s.sourceId); }
  });
  for (const k of Object.keys(snapshot).filter(k=>!["contract","contractVersion","mode","sources","tables"].includes(k))) {
    quarantine.push(qEntry("envelope-field",{field:k},"UNDECLARED_ENVELOPE_FIELD",snapshot[k],"Campo extra preservado em quarentena."));
    structuralIssues.push("UNDECLARED_ENVELOPE_FIELD");
  }
  const unknownTables = Object.keys(snapshot.tables).filter(k=>!TABLES.includes(k));
  unknownTables.forEach(t=>{
    quarantine.push(qEntry("table",{table:t},"UNKNOWN_TABLE",snapshot.tables[t],"Tabela não reconhecida preservada integralmente."));
    structuralIssues.push("UNKNOWN_TABLE");
  });
  const rejected = new Map();
  const rows = {};
  for (const table of TABLES) {
    rows[table] = [];
    if (!Array.isArray(snapshot.tables[table])) {
      quarantine.push(qEntry("table",{table},"MISSING_OR_INVALID_TABLE",own(snapshot.tables,table)?snapshot.tables[table]:null,"Coleção obrigatória ausente ou incompatível."));
      structuralIssues.push("MISSING_OR_INVALID_TABLE:"+table);
      continue;
    }
    const ids = new Map();
    snapshot.tables[table].forEach((r,i)=>{
      let code = validateRecord(r,table);
      if (!code && !goodSourceIds.has(r.sourceId)) code = "UNKNOWN_OR_QUARANTINED_SOURCE";
      if (!code) {
        const k=key(r.sourceId,r.recordId);
        ids.set(k,(ids.get(k)||0)+1);
      }
      if (code) {
        rejected.set(table+"|"+i,code);
        quarantine.push(qEntry("record",{table,sourceIndex:i,sourceId:r && r.sourceId || null,recordId:r && r.recordId || null},code,r,"Registro retido sem coerção; revisar incompatibilidade."));
      } else rows[table].push({sourceIndex:i,record:clone(r)});
    });
    for (let i=0;i<snapshot.tables[table].length;i++) {
      const r=snapshot.tables[table][i];
      if (validateRecord(r,table) || !obj(r) || !goodSourceIds.has(r.sourceId)) continue;
      if (ids.get(key(r.sourceId,r.recordId))>1) {
        const rowKey=table+"|"+i;
        if (!rejected.has(rowKey)) {
          rejected.set(rowKey,"DUPLICATE_COMPOSITE_RECORD_ID");
          quarantine.push(qEntry("record",{table,sourceIndex:i,sourceId:r.sourceId,recordId:r.recordId},
            "DUPLICATE_COMPOSITE_RECORD_ID",r,"Identidade composta duplicada; nenhuma cópia é selecionada."));
        }
      }
    }
  }
  // Cross-check an explicit primary Evidence.agente_id against the
  // independent Evidence-Agent link table. A mismatch is not resolved by
  // choosing either value: quarantine the evidence and let dependent link
  // rows be quarantined by the normal reference cascade.
  const linkedAgentsByEvidence = new Map();
  for (const item of rows.Vinculos_Evidencia_Agentes) {
    if (rejected.has("Vinculos_Evidencia_Agentes|"+item.sourceIndex)) continue;
    const link = item.record;
    const evidenceId = link.rawRecord.evidencia_id;
    const agentId = link.rawRecord.agente_id;
    if (!nonEmpty(evidenceId) || !nonEmpty(agentId)) continue;
    const relationKey = key(link.sourceId,evidenceId);
    if (!linkedAgentsByEvidence.has(relationKey)) linkedAgentsByEvidence.set(relationKey,new Set());
    linkedAgentsByEvidence.get(relationKey).add(agentId);
  }
  for (const item of rows.Evidencias) {
    const rowKey = "Evidencias|"+item.sourceIndex;
    if (rejected.has(rowKey)) continue;
    const rawAgentId = item.record.rawRecord.agente_id;
    if (!nonEmpty(rawAgentId)) continue;
    const linkedAgents = linkedAgentsByEvidence.get(key(item.record.sourceId,item.record.recordId));
    if (linkedAgents && !linkedAgents.has(rawAgentId)) {
      rejected.set(rowKey,"EVIDENCE_AGENT_LINK_MISMATCH");
      quarantine.push(qEntry("record",
        {table:"Evidencias",sourceIndex:item.sourceIndex,sourceId:item.record.sourceId,recordId:item.record.recordId},
        "EVIDENCE_AGENT_LINK_MISMATCH",item.record,
        "agente_id direto não aparece entre os agentes dos vínculos explícitos da mesma evidência; nenhuma atribuição foi escolhida."));
      structuralIssues.push("EVIDENCE_AGENT_LINK_MISMATCH");
    }
  }
  let changed=true;
  while (changed) {
    changed=false;
    const validIndex = {};
    for (const table of TABLES) {
      validIndex[table]=new Set(rows[table].filter(x=>!rejected.has(table+"|"+x.sourceIndex)).map(x=>key(x.record.sourceId,x.record.recordId)));
    }
    for (const table of TABLES) {
      for (const item of rows[table]) {
        const rowKey=table+"|"+item.sourceIndex;
        if (rejected.has(rowKey)) continue;
        const refs=item.record.references || {};
        const targets=[];
        for (const [field,target] of Object.entries(REF_TARGET)) if (refs[field]) targets.push([field,target,refs[field]]);
        for (const r of refs.evidenceRefs || []) targets.push(["evidenceRefs","Evidencias",r]);
        const bad=targets.find(([f,t,r])=>!validIndex[t].has(key(r.sourceId,r.recordId)));
        if (bad) {
          rejected.set(rowKey,"ORPHAN_OR_QUARANTINED_REFERENCE");
          quarantine.push(qEntry("record",{table,sourceIndex:item.sourceIndex,sourceId:item.record.sourceId,recordId:item.record.recordId},
            "ORPHAN_OR_QUARANTINED_REFERENCE",item.record,"Referência "+bad[0]+" não resolve para registro aceito."));
          structuralIssues.push("REFERENCE_QUARANTINE");
          changed=true;
        }
      }
    }
  }
  const destinationTables={};
  const recordMap=[];
  for (const table of TABLES) {
    const acceptedRows=rows[table].filter(x=>!rejected.has(table+"|"+x.sourceIndex));
    destinationTables[table]=acceptedRows.map(x=>clone(x.record));
    acceptedRows.forEach((item,destinationIndex)=>{
      recordMap.push({table,sourceIndex:item.sourceIndex,sourceId:item.record.sourceId,
        recordId:item.record.recordId,destinationIndex});
    });
  }
  quarantine.push(...extractorRejectedEntries(snapshot.sources));
  const upstreamIssues=extractorGateIssues(snapshot.sources);
  // Formula-cache completeness and import_ready are downstream calculation/
  // integration gates, not integrity requirements for reviewing raw preview data.
  // Keep both as visible advisories; never use them to authorize import or scoring.
  const previewAdvisoryCodes=new Set([
    "EXTRACTOR_FORMULA_CACHE_NOT_APPROVED",
    "EXTRACTOR_IMPORT_GATE_NOT_APPROVED"
  ]);
  const previewAdvisories=upstreamIssues.filter(issue=>previewAdvisoryCodes.has(issue.code));
  const previewBlockingIssues=upstreamIssues.filter(issue=>!previewAdvisoryCodes.has(issue.code));
  const upstreamReviewPassed=previewBlockingIssues.length===0;
  const quarantinedSources=new Set(quarantine.filter(q=>q.scope==="source").map(q=>q.location.sourceId));
  const destination={format:DEST_FORMAT,version:1,mode:MODE,contract:CONTRACT,contractVersion:VERSION,
    sources:acceptedSources.filter(s=>!quarantinedSources.has(s.sourceId)),tables:destinationTables};
  const reconciliation=compareSourceDestination(snapshot,destination,quarantine);
  const readyForHumanReview=reconciliation.passed && quarantine.length===0 &&
    structuralIssues.length===0 && upstreamReviewPassed;
  return {
    adapter:"iceh-lossless-staging",adapterVersion:"1.0.0-draft",mode:MODE,
    sourceSnapshot:freezeDeep(snapshot),sourceSnapshotCanonical:canonical(snapshot),
    destination,quarantine,recordMap,reconciliation,structuralIssues,upstreamIssues,
    previewAdvisories,previewBlockingIssues,
    gates:{preservationPassed:reconciliation.passed,quarantineEmpty:quarantine.length===0,
      upstreamExtractorPassed:upstreamIssues.length===0,upstreamReviewPassed,
      readyForHumanReview,
      integrationBlocked:true,canCommit:false,canPersist:false,canReleaseScores:false}
  };
}
const API={TABLES,PK,canonical,sha256Hex,buildEnvelopeFromExtractor,buildLosslessImportPreview,compareSourceDestination};
if(typeof module!=="undefined"&&module.exports) module.exports=API;
if(typeof globalThis!=="undefined") globalThis.GenialidadeImportAdapterV2=API;
