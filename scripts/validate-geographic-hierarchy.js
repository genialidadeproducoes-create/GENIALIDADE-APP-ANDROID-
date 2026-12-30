"use strict";

/**
 * Valida relações pai-filho do cadastro geográfico.
 * Não altera registros nem tenta corrigir hierarquias automaticamente.
 */
function validateGeographicHierarchy(entities) {
  if (!Array.isArray(entities)) {
    throw new TypeError("entities deve ser um array");
  }

  const diagnostics = [];
  const byId = new Map();

  entities.forEach((entity, index) => {
    if (!entity || typeof entity !== "object" || Array.isArray(entity) ||
        typeof entity.entity_id !== "string" || entity.entity_id.trim().length === 0) {
      diagnostics.push({ code: "INVALID_ENTITY_ID", entity_index: index });
      return;
    }
    if (byId.has(entity.entity_id)) {
      diagnostics.push({ code: "DUPLICATE_ENTITY_ID", entity_id: entity.entity_id, entity_indices: [byId.get(entity.entity_id).index, index] });
      return;
    }
    byId.set(entity.entity_id, { entity, index });
  });

  for (const [entityId, record] of byId) {
    const parentId = record.entity.parent_entity_id;
    if (parentId === undefined || parentId === null) continue;
    if (typeof parentId !== "string" || parentId.trim().length === 0) {
      diagnostics.push({ code: "INVALID_PARENT_ID", entity_id: entityId, parent_entity_id: parentId });
    } else if (parentId === entityId) {
      diagnostics.push({ code: "SELF_PARENT", entity_id: entityId, parent_entity_id: parentId });
    } else if (!byId.has(parentId)) {
      diagnostics.push({ code: "MISSING_PARENT", entity_id: entityId, parent_entity_id: parentId });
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

module.exports = { validateGeographicHierarchy };
