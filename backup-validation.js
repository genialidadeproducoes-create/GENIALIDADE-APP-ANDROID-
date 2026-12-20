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

  const COLLECTIONS = ["events", "evidences", "causes", "impacts", "assessments", "countryStudies", "calculations"];
  const EVENT_LINKED_COLLECTIONS = ["evidences", "causes", "impacts", "assessments", "calculations"];

  function emptyData() {
    return {
      events: [],
      evidences: [],
      causes: [],
      impacts: [],
      assessments: [],
      countryStudies: [],
      calculations: []
    };
  }

  // Valida e normaliza um backup sem modificar o objeto recebido.
  // A lista do catálogo é fornecida pelo aplicativo para validar as fichas nacionais.
  function validateBackupData(data, catalog) {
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
    const catalogEvents = Array.isArray(catalog) ? catalog : [];
    const eventIds = new Set([
      ...events.map(row => row.id),
      ...catalogEvents.map(event => event && event.id).filter(id => typeof id === "string" && id.trim())
    ]);
    for (const collection of EVENT_LINKED_COLLECTIONS) {
      for (const record of data[collection] || []) {
        if (record.eventId && !eventIds.has(record.eventId)) {
          throw new Error("Registro vinculado a acontecimento inexistente: " + collection);
        }
      }
    }

    const impactCategories = new Set([
    "DANO_FISICO_DIRETO",
    "PERDA_DE_PRODUCAO",
    "DESPESA_DE_RESPOSTA",
    "CUSTO_FISCAL",
    "RECONSTRUCAO",
    "TRANSFERENCIA_DE_CUSTO",
    "OUTRO"
  ]);
  const impactRequiredText = [
    "eventId", "description", "unit", "period", "scope",
    "source", "sourceUrl", "method", "limitations", "overlapGroup"
  ];
  for (const impact of data.impacts || []) {
    if (typeof impact.eventId !== "string" || !impact.eventId.trim()) {
      throw new Error("Registro de impacto sem acontecimento identificado");
    }
    if (!impactCategories.has(impact.category)) {
      throw new Error("Categoria inválida em registro de impacto");
    }
    if (typeof impact.value !== "number" || !Number.isFinite(impact.value) || impact.value < 0) {
      throw new Error("Valor inválido em registro de impacto");
    }
    for (const field of impactRequiredText) {
      if (typeof impact[field] !== "string" || !impact[field].trim()) {
        throw new Error("Campo obrigatório ausente em registro de impacto: " + field);
      }
    }
    let sourceUrl;
    try {
      sourceUrl = new URL(impact.sourceUrl);
    } catch (_) {
      throw new Error("URL inválida em registro de impacto");
    }
    if (sourceUrl.protocol !== "http:" && sourceUrl.protocol !== "https:") {
      throw new Error("URL inválida em registro de impacto");
    }
  }

  const calculationRequiredText = [
    "eventId", "indicator", "unit", "baselinePeriod", "observedPeriod",
    "source", "sourceUrl", "method", "limitations"
  ];
  for (const calculation of data.calculations || []) {
    if (typeof calculation.eventId !== "string" || !calculation.eventId.trim()) {
      throw new Error("Comparação quantitativa sem acontecimento identificado");
    }
    for (const field of ["baseline", "observed"]) {
      if (typeof calculation[field] !== "number" || !Number.isFinite(calculation[field])) {
        throw new Error("Valor inválido em comparação quantitativa: " + field);
      }
    }
    for (const field of calculationRequiredText) {
      if (typeof calculation[field] !== "string" || !calculation[field].trim()) {
        throw new Error("Campo obrigatório ausente em comparação quantitativa: " + field);
      }
    }
    let sourceUrl;
    try {
      sourceUrl = new URL(calculation.sourceUrl);
    } catch (_) {
      throw new Error("URL inválida em comparação quantitativa");
    }
    if (sourceUrl.protocol !== "http:" && sourceUrl.protocol !== "https:") {
      throw new Error("URL inválida em comparação quantitativa");
    }
  }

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

    return {
      ...emptyData(),
      ...data,
      events: data.events || [],
      evidences: data.evidences || [],
      causes: data.causes || [],
      impacts: data.impacts || [],
      assessments: data.assessments || [],
      countryStudies: data.countryStudies || [],
      calculations: data.calculations || []
    };
  }

  return { validateBackupData };
});
