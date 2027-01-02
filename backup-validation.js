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

  const COLLECTIONS = ["events", "evidences", "causes", "impacts", "assessments", "countryStudies", "icehCandidates"];
  const EVENT_LINKED_COLLECTIONS = ["evidences", "causes", "impacts", "assessments", "icehCandidates"];

  function emptyData() {
    return {
      events: [],
      evidences: [],
      causes: [],
      impacts: [],
      assessments: [],
      countryStudies: [],
      icehCandidates: [],
      srcEvdRegistry: { tables: { Fontes: [], Evidencias: [] } }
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

    if (data.srcEvdRegistry !== undefined) {
      const registry = data.srcEvdRegistry;
      if (!registry || typeof registry !== "object" || Array.isArray(registry) ||
          !registry.tables || typeof registry.tables !== "object" || Array.isArray(registry.tables)) {
        throw new Error("Registro SRC/EVD inválido: contêiner ou tabelas ausentes");
      }
      for (const table of ["Fontes", "Evidencias"]) {
        if (!Array.isArray(registry.tables[table])) {
          throw new Error("Registro SRC/EVD inválido: tabela " + table + " ausente ou incompatível");
        }
      }
      // Rows are intentionally not coerced or auto-classified here.
      // Incomplete identities, missing provenance, and pending review states
      // remain byte-for-byte data for the SRC/EVD reconciliation report.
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

    const icehComponentIds = new Set(["R1","R2","R3","R4","R5","F1","F2","F3","F4","F5","F6"]);
    const icehClassifications = new Set(["observado","derivado","estimativa","proxy"]);
    for (const candidate of data.icehCandidates || []) {
      if (!icehComponentIds.has(candidate.componentId)) {
        throw new Error("Componente inválido em candidato ICEH");
      }
      if (typeof candidate.eventId !== "string" || !candidate.eventId.trim() || !eventIds.has(candidate.eventId)) {
        throw new Error("Candidato ICEH vinculado a acontecimento inexistente");
      }
      if (typeof candidate.value !== "number" || !Number.isFinite(candidate.value)) {
        throw new Error("Valor inválido em candidato ICEH");
      }
      for (const field of ["country","period","unit","source","sourceUrl","method","classification","evidence","limitations"]) {
        if (typeof candidate[field] !== "string" || !candidate[field].trim()) {
          throw new Error("Campo obrigatório ausente em candidato ICEH: " + field);
        }
      }
      if (!icehClassifications.has(candidate.classification)) {
        throw new Error("Classificação inválida em candidato ICEH");
      }
      if (candidate.sourceUrl !== candidate.sourceUrl.trim()) {
        throw new Error("URL inválida em candidato ICEH");
      }
      let candidateUrl;
      try { candidateUrl = new URL(candidate.sourceUrl); }
      catch (_) { throw new Error("URL inválida em candidato ICEH"); }
      if ((candidateUrl.protocol !== "http:" && candidateUrl.protocol !== "https:") ||
          !candidateUrl.hostname || candidateUrl.username || candidateUrl.password) {
        throw new Error("URL inválida em candidato ICEH");
      }
      if (candidate.evidenceId !== undefined) {
        if (typeof candidate.evidenceId !== "string" || !candidate.evidenceId.trim() ||
            !(data.evidences || []).some(item => item.id === candidate.evidenceId)) {
          throw new Error("Vínculo documental por ID inválido em candidato ICEH");
        }
        const linkedEvidence = (data.evidences || []).find(item => item.id === candidate.evidenceId);
        if (typeof linkedEvidence.url !== "string" || linkedEvidence.url !== candidate.sourceUrl) {
          throw new Error("URL do candidato diverge da fonte documental vinculada");
        }
        if (linkedEvidence.eventId && linkedEvidence.eventId !== candidate.eventId) {
          throw new Error("Fonte documental vinculada a outro acontecimento");
        }
      }
      if (candidate.status !== "PENDENTE_RECONCILIACAO" || candidate.validated !== false || candidate.normalized !== false) {
        throw new Error("Candidato ICEH não pode ser promovido a dado validado ou normalizado");
      }
      if (candidate.normalizationReference !== undefined && typeof candidate.normalizationReference !== "string") {
        throw new Error("Referência de normalização inválida em candidato ICEH");
      }
      for (const field of [
        "ruleDefinition","universe","indicatorId","vintage","frequency","direction",
        "transformation","normalizationFormula","scale","limits","outlierPolicy",
        "missingDataPolicy","inputHash","calculationAuthor","technicalReviewer",
        "methodologicalReviewer","reproductionReference","testReference",
        "responsibleApprover","approvalDate","approvalVersion","approvalReference"
      ]) {
        if (candidate[field] !== undefined && typeof candidate[field] !== "string") {
          throw new Error("Metadado metodológico inválido em candidato ICEH: " + field);
        }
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
      icehCandidates: data.icehCandidates || []
    };
  }

  return { validateBackupData };
});
