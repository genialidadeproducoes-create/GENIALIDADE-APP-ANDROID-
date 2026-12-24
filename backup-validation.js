(function attachBackupValidation(root, factory) {
  "use strict";
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  } else {
    root.BackupValidation = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function createBackupValidation() {
  "use strict";

  const COLLECTIONS = ["events", "evidences", "causes", "impacts", "assessments", "countryStudies", "evidenceClaims", "agents", "relationships", "indicators", "consequenceCases", "icehInputs", "auditEvents", "incidents"];
  const EVENT_LINKED_COLLECTIONS = ["evidences", "causes", "impacts", "assessments", "evidenceClaims", "consequenceCases"];
  const INTEGRATED_COLLECTIONS = ["evidenceClaims", "agents", "relationships", "indicators", "consequenceCases", "icehInputs", "auditEvents", "incidents"];
  const ICEH_COMPONENT_MAP = Object.freeze({ U1: "R1", U2: "R2", U3: "R3", U4: "R4", U5: "R5", U6: "F1", U7: "F2", U8: "F3", U9: "F4", U10: "F5", U11: "F6" });

  function emptyData() {
    return Object.fromEntries(COLLECTIONS.map(key => [key, []]));
  }

  function toIntegratedWorkspace(data) {
    const icehInputs = (data.icehInputs || []).map(row => ({
      ...row,
      sourceComponentId: row.componentId,
      componentId: ICEH_COMPONENT_MAP[row.componentId] || row.componentId
    }));
    const activeComponents = new Set();
    for (const row of icehInputs) {
      if (row.status === "superseded") continue;
      if (activeComponents.has(row.componentId)) {
        throw new Error("Componente ICEH duplicado após normalização: " + row.componentId);
      }
      activeComponents.add(row.componentId);
    }
    return {
      events: (data.events || []).map(row => ({ id: row.id, title: row.title || row.name || row.id })),
      sources: (data.evidences || [])
        .filter(row => typeof row.title === "string" && row.title.trim() && typeof row.kind === "string" && row.kind.trim())
        .map(row => ({ id: row.id, title: row.title, kind: row.kind })),
      evidences: data.evidenceClaims || [],
      agents: data.agents || [],
      relationships: data.relationships || [],
      indicators: data.indicators || [],
      consequenceCases: data.consequenceCases || [],
      icehInputs,
      auditEvents: data.auditEvents || [],
      incidents: data.incidents || []
    };
  }

  // Valida e normaliza sem modificar o objeto recebido.
  // core é opcional para manter compatibilidade com consumidores/testes legados.
  function validateBackupData(data, catalog, core) {
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      throw new Error("Estrutura principal inválida");
    }

    for (const key of COLLECTIONS) {
      if (data[key] !== undefined && !Array.isArray(data[key])) {
        throw new Error("Lista inválida: " + key);
      }

      const rows = data[key] || [];
      const seen = new Set();

      for (let index = 0; index < rows.length; index += 1) {
        const row = rows[index];
        if (!row || typeof row !== "object" || Array.isArray(row) ||
            typeof row.id !== "string" || !row.id.trim()) {
          throw new Error("Registro inválido em " + key + " (item " + (index + 1) + ")");
        }
        if (seen.has(row.id)) {
          throw new Error("Identificador duplicado em " + key);
        }
        seen.add(row.id);
      }
    }

    const events = data.events || [];
    const eventIds = new Set(events.map(row => row.id));
    for (const collection of EVENT_LINKED_COLLECTIONS) {
      for (const record of data[collection] || []) {
        if (record.eventId && !eventIds.has(record.eventId)) {
          throw new Error("Registro vinculado a acontecimento inexistente: " + collection);
        }
      }
    }

    const sourceIds = new Set((data.evidences || []).map(row => row.id));
    const claimIds = new Set((data.evidenceClaims || []).map(row => row.id));
    for (const claim of data.evidenceClaims || []) {
      if (!sourceIds.has(claim.sourceId)) throw new Error("Afirmação documental vinculada a fonte inexistente");
    }
    for (const input of data.icehInputs || []) {
      if (input.sourceId && !sourceIds.has(input.sourceId)) throw new Error("Entrada ICEH vinculada a fonte inexistente");
      if (input.evidenceId && !claimIds.has(input.evidenceId)) throw new Error("Entrada ICEH vinculada a evidência inexistente");
    }

    const catalogEvents = Array.isArray(catalog) ? catalog : [];
    const catalogById = new Map(catalogEvents.map(event => [event.id, event]));
    const studyKeys = new Set();

    for (const study of data.countryStudies || []) {
      if (typeof study.catalogId !== "string" || !study.catalogId.trim() ||
          typeof study.country !== "string" || !study.country.trim()) {
        throw new Error("Ficha nacional sem acontecimento ou país identificado");
      }

      const catalogEvent = catalogById.get(study.catalogId);
      if (!catalogEvent) {
        throw new Error("Ficha nacional vinculada a acontecimento ausente do catálogo");
      }
      if (!(catalogEvent.countries || []).includes(study.country)) {
        throw new Error("País da ficha nacional não pertence ao acontecimento selecionado");
      }

      const key = study.catalogId + "::" + study.country;
      if (studyKeys.has(key)) {
        throw new Error("Ficha nacional duplicada para o mesmo acontecimento e país");
      }
      studyKeys.add(key);
    }

    const normalized = {
      ...emptyData(),
      ...data,
      ...Object.fromEntries(COLLECTIONS.map(key => [key, data[key] || []]))
    };

    if (core) {
      if (typeof core.validateWorkspace !== "function") {
        throw new Error("Núcleo integrado indisponível para validar o backup");
      }
      const hasIntegratedRecords = INTEGRATED_COLLECTIONS.some(key => normalized[key].length > 0);
      if (hasIntegratedRecords) {
        core.validateWorkspace(toIntegratedWorkspace(normalized));
      }
    }

    return normalized;
  }

  return { validateBackupData, toIntegratedWorkspace, ICEH_COMPONENT_MAP };
});
