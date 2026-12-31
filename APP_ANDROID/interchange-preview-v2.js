"use strict";

/**
 * Draft 0.2.0 read-only validator for all nine XLSX tables.
 * No storage, network, import, mutation, or automatic attribution.
 */
const PRIMARY_KEYS = Object.freeze({
  Acontecimentos: "evento_id",
  Agentes: "agente_id",
  Fontes: "fonte_id",
  Evidencias: "evidencia_id",
  Indicadores: "indicador_id",
  Cadeia_Causal: "relacao_id",
  Aplicacao_C1_C8_2008: "registro_id",
  ICEH_Triagem_2008: "triagem_id",
  Vinculos_Evidencia_Agentes: "vinculo_id"
});
const TABLE_NAMES = Object.freeze(Object.keys(PRIMARY_KEYS));

function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}
function nonEmpty(value) {
  return typeof value === "string" && value.trim().length > 0;
}
function refKey(ref) {
  return JSON.stringify([ref.sourceId, ref.recordId]);
}
function provenanceFields(value) {
  return isObject(value) && isObject(value.fields) ? value.fields : value;
}
function validCellProvenance(value, table) {
  if (!isObject(value) || value.sheet !== table ||
      !Number.isInteger(value.row) || value.row < 5 ||
      !nonEmpty(value.column) || !/^[A-Z]{1,3}$/.test(value.column) ||
      !nonEmpty(value.data_type)) return false;
  const match = /^([A-Z]{1,3})([1-9][0-9]*)$/.exec(value.cell || "");
  return !!match && match[1] === value.column && Number(match[2]) === value.row;
}
function validateInterchangePreviewV2(input) {
  if (!isObject(input)) throw new Error("Envelope inválido");
  if (input.contract !== "genialidade.iceh.interchange") throw new Error("Contrato não reconhecido");
  if (input.contractVersion !== "0.2.0-draft") throw new Error("Versão do contrato não reconhecida");
  if (input.mode !== "preview-only") throw new Error("Somente preview é permitido");
  if (!Array.isArray(input.sources) || !isObject(input.tables)) throw new Error("Fontes/tabelas inválidas");
  const sourceIds = new Set();
  const diagnostics = [];
  for (const source of input.sources) {
    if (!isObject(source) || !nonEmpty(source.sourceId) || !nonEmpty(source.schema) ||
        !nonEmpty(source.extractorVersion) || !nonEmpty(source.filename) ||
        !/^[a-fA-F0-9]{64}$/.test(source.sha256 || "") || !isObject(source.rawExtraction)) {
      throw new Error("Metadados de origem inválidos");
    }
    if (sourceIds.has(source.sourceId)) diagnostics.push({code:"DUPLICATE_SOURCE_ID",sourceId:source.sourceId});
    sourceIds.add(source.sourceId);
  }
  const sourceById = new Map(input.sources.map(source => [source.sourceId, source]));
  const indexes = {};
  for (const table of TABLE_NAMES) {
    if (!Array.isArray(input.tables[table])) throw new Error("Tabela ausente/inválida: " + table);
    const index = new Map();
    for (const record of input.tables[table]) {
      if (!isObject(record) || !nonEmpty(record.sourceId) || !nonEmpty(record.recordId) ||
          !isObject(record.rawRecord) || !isObject(record.provenance)) {
        throw new Error("Registro/proveniência inválido em " + table);
      }
      const fieldProvenance = provenanceFields(record.provenance);
      if (!isObject(fieldProvenance)) {
        diagnostics.push({code:"CELL_PROVENANCE_MAP_INVALID",table,recordId:record.recordId});
      } else {
        for (const field of Object.keys(record.rawRecord)) {
          const cell = fieldProvenance[field];
          if (!isObject(cell)) {
            diagnostics.push({code:"CELL_PROVENANCE_MISSING",table,recordId:record.recordId,field});
          } else if (!validCellProvenance(cell,table)) {
            diagnostics.push({code:"CELL_PROVENANCE_INVALID",table,recordId:record.recordId,field,cell});
          }
        }
      }
      if (!sourceIds.has(record.sourceId)) diagnostics.push({code:"UNKNOWN_SOURCE",table,recordId:record.recordId,sourceId:record.sourceId});
      const pk = PRIMARY_KEYS[table];
      if (!Object.prototype.hasOwnProperty.call(record.rawRecord, pk) ||
          String(record.rawRecord[pk] ?? "").trim() !== record.recordId) {
        diagnostics.push({code:"PRIMARY_KEY_MISMATCH",table,recordId:record.recordId,primaryKey:pk});
      }
      const key = refKey(record);
      if (index.has(key)) diagnostics.push({code:"DUPLICATE_RECORD_REF",table,recordId:record.recordId});
      else index.set(key,record);
    }
    indexes[table] = index;
  }
  const resolve = (ref, table, owner, field) => {
    if (!isObject(ref) || !nonEmpty(ref.sourceId) || !nonEmpty(ref.recordId)) {
      diagnostics.push({code:"MALFORMED_REFERENCE",table:owner,recordId:field,field});
      return;
    }
    if (!indexes[table].has(refKey(ref))) diagnostics.push({code:"ORPHAN_REFERENCE",table:owner,recordId:field,targetTable:table,target:ref});
  };
  const expectedSource = (record, rawField, table, refField) => {
    const value = record.rawRecord[rawField];
    if (value === null || value === undefined || value === "") return;
    if (!record.references || !record.references[refField]) {
      diagnostics.push({code:"MISSING_TYPED_REFERENCE",table,recordId:record.recordId,field:rawField});
      return;
    }
    if (String(record.references[refField].recordId) !== String(value)) {
      diagnostics.push({code:"RAW_REFERENCE_MISMATCH",table,recordId:record.recordId,field:rawField});
    }
  };
  const checkRef = (record, ownerTable, refField, targetTable) => {
    if (record.references && record.references[refField]) resolve(record.references[refField],targetTable,ownerTable,record.recordId);
  };
  for (const [table, records] of Object.entries(input.tables)) {
    if (!TABLE_NAMES.includes(table)) {
      diagnostics.push({code:"UNKNOWN_TABLE",table});
      continue;
    }
    for (const record of records) {
      if (!isObject(record) || !isObject(record.rawRecord)) continue;
      const fieldProvenance = provenanceFields(record.provenance);
      if (Object.prototype.hasOwnProperty.call(record, "references") && !isObject(record.references)) {
        diagnostics.push({code:"MALFORMED_REFERENCES",table,recordId:record.recordId});
      }
      if (table === "Agentes") {
        expectedSource(record,"fonte_principal_id",table,"sourceRef");
        checkRef(record,table,"sourceRef","Fontes");
      } else if (table === "Evidencias") {
        expectedSource(record,"fonte_id",table,"sourceRef");
        expectedSource(record,"evento_id",table,"eventRef");
        checkRef(record,table,"sourceRef","Fontes"); checkRef(record,table,"eventRef","Acontecimentos");
        if (Object.prototype.hasOwnProperty.call(record.rawRecord,"agente_id")) {
          if (!Array.isArray(record.agentCandidates)) diagnostics.push({code:"AGENT_CANDIDATES_REQUIRED",table,recordId:record.recordId});
          if (Object.prototype.hasOwnProperty.call(record,"selectedAgentId")) diagnostics.push({code:"UNAPPROVED_AGENT_SELECTION",table,recordId:record.recordId});
          else if (Array.isArray(record.agentCandidates)) {
            const ownerSource = sourceById.get(record.sourceId);
            const currentAgentCell = fieldProvenance && fieldProvenance.agente_id;
            for (const candidate of record.agentCandidates) {
              if (!isObject(candidate) || candidate.fieldName !== "agente_id" ||
                  candidate.rawValue !== record.rawRecord.agente_id ||
                  !validCellProvenance(candidate.provenance,table)) {
                diagnostics.push({code:"AGENT_CANDIDATE_PROVENANCE_INVALID",table,recordId:record.recordId});
              } else if (ownerSource && candidate.sourceVersion === ownerSource.filename &&
                  (!isObject(currentAgentCell) || candidate.provenance.sheet !== currentAgentCell.sheet ||
                   candidate.provenance.cell !== currentAgentCell.cell || candidate.provenance.row !== currentAgentCell.row ||
                   candidate.provenance.column !== currentAgentCell.column)) {
                diagnostics.push({code:"AGENT_CANDIDATE_SOURCE_CELL_MISMATCH",table,recordId:record.recordId});
              }
            }
          }
        }
      } else if (table === "Indicadores") {
        expectedSource(record,"fonte_id",table,"sourceRef");
        expectedSource(record,"evento_id",table,"eventRef");
        expectedSource(record,"evidencia_id",table,"evidenceRef");
        checkRef(record,table,"sourceRef","Fontes"); checkRef(record,table,"eventRef","Acontecimentos"); checkRef(record,table,"evidenceRef","Evidencias");
      } else if (table === "Cadeia_Causal") {
        expectedSource(record,"evento_id",table,"eventRef");
        expectedSource(record,"agente_id",table,"agentRef");
        checkRef(record,table,"eventRef","Acontecimentos"); checkRef(record,table,"agentRef","Agentes");
        if (!Array.isArray(record.references?.evidenceRefs)) diagnostics.push({code:"EVIDENCE_REFS_REQUIRED",table,recordId:record.recordId});
        else for (const ref of record.references.evidenceRefs) resolve(ref,"Evidencias",table,record.recordId);
      } else if (table === "ICEH_Triagem_2008") {
        expectedSource(record,"evidencia_id",table,"evidenceRef");
        expectedSource(record,"indicador_id",table,"indicatorRef");
        checkRef(record,table,"evidenceRef","Evidencias"); checkRef(record,table,"indicatorRef","Indicadores");
      } else if (table === "Vinculos_Evidencia_Agentes") {
        expectedSource(record,"evidencia_id",table,"evidenceRef");
        expectedSource(record,"agente_id",table,"agentRef");
        checkRef(record,table,"evidenceRef","Evidencias"); checkRef(record,table,"agentRef","Agentes");
      }
      // Application links intentionally remain raw text. Ranges and mixed REC/REL/AGT/EVT
      // references are not expanded or interpreted by this validator.
    }
  }
  return {
    valid: diagnostics.length === 0,
    mode: "preview-only",
    counts: Object.fromEntries(TABLE_NAMES.map(name => [name,input.tables[name].length])),
    diagnostics
  };
}
if (typeof module !== "undefined" && module.exports) module.exports = {validateInterchangePreviewV2,PRIMARY_KEYS,TABLE_NAMES};

if (typeof globalThis !== "undefined") globalThis.GenialidadeInterchangePreviewV2 = {validateInterchangePreviewV2,PRIMARY_KEYS,TABLE_NAMES};
