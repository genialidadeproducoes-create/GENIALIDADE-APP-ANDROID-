"use strict";

/**
 * Audita a hierarquia e referências de um cadastro geográfico.
 * A função é deliberadamente não destrutiva: não corrige, funde nem reclassifica entidades.
 */

const GEO_ENTITY_ID_PATTERN = /^GEO-[A-Fa-f0-9]{8}-[A-Fa-f0-9]{4}-[A-Fa-f0-9]{4}-[A-Fa-f0-9]{4}-[A-Fa-f0-9]{12}$/;

function isGeoEntityId(value) {
  return typeof value === "string" && GEO_ENTITY_ID_PATTERN.test(value);
}

function isIsoDate(value) {
  if (typeof value !== "string") return false;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1 || month < 1 || month > 12 || day < 1) return false;
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return day <= days[month - 1];
}

function auditValidityRange(diagnostics, record, entityId, index, kind) {
  if (!record || typeof record !== "object" || Array.isArray(record)) return;
  const from = record.valid_from;
  const to = record.valid_to;
  if (from !== undefined && from !== null && !isIsoDate(from)) {
    diagnostics.push({ code: "INVALID_VALID_FROM_DATE", entity_id: entityId, record_index: index, record_kind: kind, value: from });
  }
  if (to !== undefined && to !== null && !isIsoDate(to)) {
    diagnostics.push({ code: "INVALID_VALID_TO_DATE", entity_id: entityId, record_index: index, record_kind: kind, value: to });
  }
  if (isIsoDate(from) && isIsoDate(to) && to < from) {
    diagnostics.push({ code: "INVERTED_VALIDITY_RANGE", entity_id: entityId, record_index: index, record_kind: kind, valid_from: from, valid_to: to });
  }
}

/**
 * @param {Array<object>} entities
 * @param {Array<string>|Set<string>} [sourceIds] IDs do cadastro de fontes.
 *        Se omitidos e houver status_claims, a integridade referencial fica pendente.
 * @returns {Array<object>} Diagnósticos; nenhum registro é alterado.
 */
function validateGeographicHierarchy(entities, sourceIds) {
  if (!Array.isArray(entities)) {
    throw new TypeError("entities deve ser um array");
  }
  if (sourceIds !== undefined && !(Array.isArray(sourceIds) || sourceIds instanceof Set)) {
    throw new TypeError("sourceIds deve ser um array ou Set");
  }

  const knownSourceIds = sourceIds === undefined ? null : new Set(sourceIds);
  const diagnostics = [];
  const byId = new Map();

  entities.forEach((entity, index) => {
    if (!entity || typeof entity !== "object" || Array.isArray(entity) ||
        typeof entity.entity_id !== "string" || entity.entity_id.trim().length === 0) {
      diagnostics.push({ code: "INVALID_ENTITY_ID", entity_index: index });
      return;
    }
    if (entity.entity_id !== entity.entity_id.trim()) {
      diagnostics.push({ code: "ENTITY_ID_WHITESPACE", entity_index: index, entity_id: entity.entity_id });
    }
    if (!isGeoEntityId(entity.entity_id)) {
      diagnostics.push({ code: "INVALID_ENTITY_ID_FORMAT", entity_index: index, entity_id: entity.entity_id });
    }
    if (byId.has(entity.entity_id)) {
      diagnostics.push({ code: "DUPLICATE_ENTITY_ID", entity_id: entity.entity_id, entity_indices: [byId.get(entity.entity_id).index, index] });
      return;
    }
    byId.set(entity.entity_id, { entity, index });
  });

  for (const [entityId, record] of byId) {
    const item = record.entity;
    const parentId = item.parent_entity_id;
    if (parentId !== undefined && parentId !== null) {
      if (typeof parentId !== "string" || parentId.trim().length === 0) {
        diagnostics.push({ code: "INVALID_PARENT_ID", entity_id: entityId, parent_entity_id: parentId });
      } else {
        if (parentId !== parentId.trim() || !isGeoEntityId(parentId)) {
          diagnostics.push({ code: "INVALID_PARENT_ID_FORMAT", entity_id: entityId, parent_entity_id: parentId });
        }
        if (parentId === entityId) {
          diagnostics.push({ code: "SELF_PARENT", entity_id: entityId, parent_entity_id: parentId });
        } else if (!byId.has(parentId)) {
          diagnostics.push({ code: "MISSING_PARENT", entity_id: entityId, parent_entity_id: parentId });
        }
      }
    }

    if (item.identifiers !== undefined && !Array.isArray(item.identifiers)) {
      diagnostics.push({ code: "INVALID_IDENTIFIERS_LIST", entity_id: entityId });
    } else if (Array.isArray(item.identifiers)) {
      item.identifiers.forEach((identifier, index) => auditValidityRange(diagnostics, identifier, entityId, index, "identifier"));
    }

    if (item.status_claims !== undefined && !Array.isArray(item.status_claims)) {
      diagnostics.push({ code: "INVALID_STATUS_CLAIMS_LIST", entity_id: entityId });
    } else if (Array.isArray(item.status_claims)) {
      item.status_claims.forEach((claim, index) => {
        auditValidityRange(diagnostics, claim, entityId, index, "status_claim");
        if (!claim || typeof claim !== "object" || Array.isArray(claim) ||
            typeof claim.source_ref !== "string" || claim.source_ref.trim().length === 0) {
          diagnostics.push({ code: "MISSING_STATUS_CLAIM_SOURCE", entity_id: entityId, claim_index: index });
        } else if (claim.source_ref !== claim.source_ref.trim()) {
          diagnostics.push({ code: "STATUS_CLAIM_SOURCE_WHITESPACE", entity_id: entityId, claim_index: index, source_ref: claim.source_ref });
        } else if (knownSourceIds === null) {
          diagnostics.push({ code: "SOURCE_REGISTRY_NOT_PROVIDED", entity_id: entityId, claim_index: index, source_ref: claim.source_ref });
        } else if (!knownSourceIds.has(claim.source_ref)) {
          diagnostics.push({ code: "UNKNOWN_STATUS_CLAIM_SOURCE", entity_id: entityId, claim_index: index, source_ref: claim.source_ref });
        }
      });
    }
  }

  // Caminhamento iterativo por cadeia de pais: evita estouro de pilha em hierarquias profundas.
  const completed = new Set();
  for (const startId of byId.keys()) {
    if (completed.has(startId)) continue;
    const path = [];
    const position = new Map();
    let currentId = startId;

    while (currentId && byId.has(currentId) && !completed.has(currentId)) {
      if (position.has(currentId)) {
        const cycle = path.slice(position.get(currentId));
        cycle.push(currentId);
        diagnostics.push({ code: "HIERARCHY_CYCLE", entity_ids: cycle });
        break;
      }
      position.set(currentId, path.length);
      path.push(currentId);
      const parentId = byId.get(currentId).entity.parent_entity_id;
      if (typeof parentId !== "string" || !byId.has(parentId)) break;
      currentId = parentId;
    }
    for (const id of path) completed.add(id);
  }

  return diagnostics;
}

module.exports = { GEO_ENTITY_ID_PATTERN, isGeoEntityId, isIsoDate, validateGeographicHierarchy };
