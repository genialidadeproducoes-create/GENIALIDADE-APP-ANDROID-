"use strict";

const EVENT_TYPES = new Set([
  "succession", "division", "merger", "secession",
  "transfer", "renaming", "status_change", "boundary_change"
]);
const CERTAINTY_LEVELS = new Set(["documented", "contested", "uncertain", "under_review"]);

function isIsoDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value.slice(0, 4) === "0000") return false;
  const date = new Date(value + "T00:00:00.000Z");
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}
/**
 * Audita eventos territoriais sem reescrever entidades nem inferir soberania.
 * entityIds deve ser um conjunto/array de IDs existentes no cadastro mestre.
 */
function validateTerritorialEvents(events, entityIds, sourceIds) {
  if (!Array.isArray(events)) throw new TypeError("events deve ser um array");
  if (!(Array.isArray(entityIds) || entityIds instanceof Set)) {
    throw new TypeError("entityIds deve ser um array ou Set");
  }
  if (!(Array.isArray(sourceIds) || sourceIds instanceof Set)) {
    throw new TypeError("sourceIds deve ser um array ou Set");
  }

  const knownIds = new Set(entityIds);
  const knownSourceIds = new Set(sourceIds);
  const diagnostics = [];
  const seenEventIds = new Map();

  events.forEach((event, index) => {
    if (!event || typeof event !== "object" || Array.isArray(event)) {
      diagnostics.push({ code: "INVALID_EVENT", event_index: index });
      return;
    }

    const eventId = event.event_id;
    if (typeof eventId !== "string" || eventId.trim() === "") {
      diagnostics.push({ code: "INVALID_EVENT_ID", event_index: index });
    } else {
      if (eventId !== eventId.trim()) {
        diagnostics.push({ code: "EVENT_ID_WHITESPACE", event_index: index, event_id: eventId });
      }
      if (seenEventIds.has(eventId)) {
        diagnostics.push({ code: "DUPLICATE_EVENT_ID", event_id: eventId, event_indices: [seenEventIds.get(eventId), index] });
      } else {
        seenEventIds.set(eventId, index);
      }
    }

    if (!EVENT_TYPES.has(event.event_type)) {
      diagnostics.push({ code: "INVALID_EVENT_TYPE", event_id: eventId ?? null, event_type: event.event_type ?? null });
    }
    if (!isIsoDate(event.effective_date)) {
      diagnostics.push({ code: "INVALID_EFFECTIVE_DATE", event_id: eventId ?? null, value: event.effective_date ?? null });
    }
    if (event.published_date !== undefined && event.published_date !== null && !isIsoDate(event.published_date)) {
      diagnostics.push({ code: "INVALID_PUBLISHED_DATE", event_id: eventId ?? null, value: event.published_date });
    }
    if (typeof event.source_ref !== "string" || event.source_ref.trim() === "") {
      diagnostics.push({ code: "MISSING_EVENT_SOURCE", event_id: eventId ?? null });
    } else if (event.source_ref !== event.source_ref.trim()) {
      diagnostics.push({ code: "EVENT_SOURCE_WHITESPACE", event_id: eventId ?? null, source_ref: event.source_ref });
    } else if (!knownSourceIds.has(event.source_ref)) {
      diagnostics.push({ code: "UNKNOWN_EVENT_SOURCE", event_id: eventId ?? null, source_ref: event.source_ref });
    }

    if (event.certainty !== undefined && !CERTAINTY_LEVELS.has(event.certainty)) {
      diagnostics.push({ code: "INVALID_EVENT_CERTAINTY", event_id: eventId ?? null, certainty: event.certainty });
    }
    if (event.continuity_note !== undefined && typeof event.continuity_note !== "string") {
      diagnostics.push({ code: "INVALID_CONTINUITY_NOTE", event_id: eventId ?? null });
    }
    if (event.limitations !== undefined &&
        (!Array.isArray(event.limitations) || event.limitations.some(item => typeof item !== "string"))) {
      diagnostics.push({ code: "INVALID_EVENT_LIMITATIONS", event_id: eventId ?? null });
    }

    for (const field of ["predecessor_entity_ids", "successor_entity_ids"]) {
      if (!Array.isArray(event[field])) {
        diagnostics.push({ code: "INVALID_ENTITY_RELATION_LIST", event_id: eventId ?? null, field });
      }
    }
    const predecessors = Array.isArray(event.predecessor_entity_ids) ? event.predecessor_entity_ids : [];
    const successors = Array.isArray(event.successor_entity_ids) ? event.successor_entity_ids : [];
    if (predecessors.length + successors.length === 0) {
      diagnostics.push({ code: "EVENT_WITHOUT_ENTITIES", event_id: eventId ?? null });
    }

    for (const [field, ids] of [["predecessor_entity_ids", predecessors], ["successor_entity_ids", successors]]) {
      const local = new Set();
      for (const id of ids) {
        if (typeof id !== "string" || id.trim() === "") {
          diagnostics.push({ code: "INVALID_RELATED_ENTITY_ID", event_id: eventId ?? null, field, entity_id: id ?? null });
        } else {
          if (id !== id.trim()) {
            diagnostics.push({ code: "RELATED_ENTITY_ID_WHITESPACE", event_id: eventId ?? null, field, entity_id: id });
          }
          if (local.has(id)) {
            diagnostics.push({ code: "DUPLICATE_RELATED_ENTITY_ID", event_id: eventId ?? null, field, entity_id: id });
          } else {
            local.add(id);
          }
          if (!knownIds.has(id)) {
            diagnostics.push({ code: "UNKNOWN_RELATED_ENTITY", event_id: eventId ?? null, field, entity_id: id });
          }
        }
      }
    }

    if (event.event_type === "renaming" || event.event_type === "status_change" || event.event_type === "boundary_change") {
      const affected = new Set([...predecessors, ...successors]);
      if (affected.size !== 1 || predecessors.length + successors.length === 0) {
        diagnostics.push({ code: "SINGLE_ENTITY_EVENT_REQUIRES_ONE_ENTITY", event_id: eventId ?? null });
      }
    } else if (predecessors.length === 0 || successors.length === 0) {
      diagnostics.push({ code: "SUCCESSION_EVENT_REQUIRES_BOTH_SIDES", event_id: eventId ?? null, event_type: event.event_type });
    }
  });

  return diagnostics;
}

module.exports = { EVENT_TYPES, CERTAINTY_LEVELS, isIsoDate, validateTerritorialEvents };
