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

  const COLLECTIONS = ["events", "sources", "evidences", "agents", "evidenceAgentLinks", "causes", "impacts", "assessments", "countryStudies", "icehCandidates"];
  const CANONICAL_DATA_CLASSES = new Set(["observed", "derived", "proxy_estimate", "projection", "hypothesis", "pending", "inconclusive"]);
  function isHttpUrl(value) {
    if (typeof value !== "string" || !value.trim() || value !== value.trim()) return false;
    try {
      const url = new URL(value);
      return (url.protocol === "http:" || url.protocol === "https:") &&
        Boolean(url.hostname) && !url.username && !url.password;
    } catch (_) {
      return false;
    }
  }
  const EVENT_LINKED_COLLECTIONS = ["evidences", "evidenceAgentLinks", "causes", "impacts", "assessments", "icehCandidates"];

  // Empty by design: no source-status crosswalk has been approved for this project yet.
  // A future entry must be versioned and map each exact literal source label to one app status.
  const APPROVED_EVAG_STATUS_CROSSWALKS = new Map();

  function emptyData() {
    return {
      events: [],
      sources: [],
      evidences: [],
      agents: [],
      evidenceAgentLinks: [],
      causes: [],
      impacts: [],
      assessments: [],
      countryStudies: [],
      icehCandidates: []
    };
  }

  // Detect conflicts between legacy primary agent fields and explicit EVD-Agent associations.
  // This diagnostic is read-only: it reports conflicts and never chooses or rewrites an agent.
  function auditEvidenceAgentConflicts(data) {
    const evidences = data && Array.isArray(data.evidences) ? data.evidences : [];
    const links = data && Array.isArray(data.evidenceAgentLinks) ? data.evidenceAgentLinks : [];
    const linksByEvidence = new Map();

    for (const link of links) {
      if (!link || typeof link.evidenceId !== "string" || !link.evidenceId.trim() ||
          typeof link.agentId !== "string" || !link.agentId.trim()) {
        continue;
      }
      if (!linksByEvidence.has(link.evidenceId)) {
        linksByEvidence.set(link.evidenceId, []);
      }
      linksByEvidence.get(link.evidenceId).push(link);
    }

    const conflicts = [];
    for (const evidence of evidences) {
      if (!evidence || typeof evidence.id !== "string" || !evidence.id.trim()) continue;
      const directAgentId = typeof evidence.agentId === "string" && evidence.agentId.trim()
        ? evidence.agentId
        : (typeof evidence.agente_id === "string" && evidence.agente_id.trim()
          ? evidence.agente_id : null);
      if (!directAgentId) continue;

      const relatedLinks = linksByEvidence.get(evidence.id) || [];
      if (relatedLinks.length === 0) continue;
      const linkedAgentIds = [...new Set(relatedLinks.map(link => link.agentId))];
      if (!linkedAgentIds.includes(directAgentId)) {
        conflicts.push({
          code: "EVIDENCE_AGENT_LINK_MISMATCH",
          evidenceId: evidence.id,
          directAgentId,
          linkedAgentIds,
          linkIds: relatedLinks.map(link => link.id).filter(id => typeof id === "string")
        });
      }
    }

    return {
      passed: conflicts.length === 0,
      reviewRequired: conflicts.length > 0,
      conflicts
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

    const sourceById = new Map((data.sources || []).map(source => [source.id, source]));
    for (const source of data.sources || []) {
      for (const field of ["title", "kind", "responsible", "locator"]) {
        if (typeof source[field] !== "string" || !source[field].trim()) {
          throw new Error("Campo obrigatório ausente em fonte SRC: " + field);
        }
      }
      if (!isHttpUrl(source.url)) {
        throw new Error("URL HTTP(S) inválida em fonte SRC");
      }
    }

    // EVD sem sourceId é legado: importar/exportar sem promoção silenciosa.
    for (const evidence of data.evidences || []) {
      if (evidence.sourceId === undefined) continue;
      if (typeof evidence.sourceId !== "string" || !evidence.sourceId.trim() ||
          !sourceById.has(evidence.sourceId)) {
        throw new Error("Vínculo EVD→SRC inexistente ou inválido");
      }
      for (const field of ["title", "claim", "locator"]) {
        if (typeof evidence[field] !== "string" || !evidence[field].trim()) {
          throw new Error("Campo obrigatório ausente em evidência EVD: " + field);
        }
      }
      if (!CANONICAL_DATA_CLASSES.has(evidence.dataClass)) {
        throw new Error("Classificação epistemológica inválida em evidência EVD");
      }
    }

    // Explicit EVD-agent association. This records a documented role, not causal or legal attribution.
    const evidenceById = new Map((data.evidences || []).map(row => [row.id, row]));
    const agentById = new Map((data.agents || []).map(row => [row.id, row]));
    const associationKeys = new Set();
    const allowedAssociationStatuses = new Set([
      "PAPEL_DOCUMENTADO", "PAPEL_ALEGADO", "PENDENTE_REVISAO", "CONTESTADO", "NAO_APLICAVEL"
    ]);
    for (const link of data.evidenceAgentLinks || []) {
      if (typeof link.evidenceId !== "string" || !link.evidenceId.trim() || !evidenceById.has(link.evidenceId)) {
        throw new Error("Vínculo EVD-AGENTE aponta para evidência inexistente");
      }
      if (typeof link.agentId !== "string" || !link.agentId.trim() || !agentById.has(link.agentId)) {
        throw new Error("Vínculo EVD-AGENTE aponta para agente inexistente");
      }
      for (const field of ["relationType", "role", "period", "locator"]) {
        if (typeof link[field] !== "string" || !link[field].trim()) {
          throw new Error("Campo obrigatório ausente em vínculo EVD-AGENTE: " + field);
        }
      }
      if (!allowedAssociationStatuses.has(link.status)) {
        throw new Error("Status inválido em vínculo EVD-AGENTE");
      }
      const hasRawSourceStatus = Object.prototype.hasOwnProperty.call(link, "sourceStatusRaw");
      const hasMappingMetadata =
        Object.prototype.hasOwnProperty.call(link, "statusMappingApproved") ||
        Object.prototype.hasOwnProperty.call(link, "statusMappingVersion");
      if (hasRawSourceStatus) {
        if (link.sourceStatusRaw !== null &&
            (typeof link.sourceStatusRaw !== "string" || !link.sourceStatusRaw.trim())) {
          throw new Error("Rótulo literal sourceStatusRaw inválido em vínculo EVD-AGENTE");
        }
        if (typeof link.statusMappingApproved !== "boolean") {
          throw new Error("Estado de aprovação do mapeamento EVAG ausente ou inválido");
        }
        if (link.statusMappingApproved === true) {
          if (typeof link.sourceStatusRaw !== "string" || !link.sourceStatusRaw.trim()) {
            throw new Error("Mapeamento EVAG aprovado exige rótulo literal de origem");
          }
          if (typeof link.statusMappingVersion !== "string" || !link.statusMappingVersion.trim()) {
            throw new Error("Mapeamento EVAG aprovado exige versão identificada");
          }
          const approvedCrosswalk = APPROVED_EVAG_STATUS_CROSSWALKS.get(link.statusMappingVersion);
          if (!approvedCrosswalk || approvedCrosswalk.get(link.sourceStatusRaw) !== link.status) {
            throw new Error("Crosswalk EVAG não está registrada e aprovada para o rótulo literal e código interno informados");
          }
        } else if (link.statusMappingVersion !== null) {
          throw new Error("Mapeamento EVAG não aprovado deve manter statusMappingVersion nula");
        }
      } else if (hasMappingMetadata) {
        throw new Error("Metadados de mapeamento EVAG exigem sourceStatusRaw");
      }
      if (link.validated === true || link.causalAttribution === true || link.legalResponsibility === true) {
        throw new Error("Vínculo EVD-AGENTE não pode promover atribuição causal ou responsabilidade jurídica");
      }
      const evidence = evidenceById.get(link.evidenceId);
      if (link.eventId && evidence.eventId && link.eventId !== evidence.eventId) {
        throw new Error("Vínculo EVD-AGENTE diverge do acontecimento da evidência");
      }
      const naturalKey = [link.evidenceId, link.agentId, link.relationType.trim().toLocaleLowerCase("pt-BR"),
        link.role.trim().toLocaleLowerCase("pt-BR"), link.period.trim()].join("::");
      if (associationKeys.has(naturalKey)) {
        throw new Error("Vínculo EVD-AGENTE duplicado para evidência, agente, papel e período");
      }
      associationKeys.add(naturalKey);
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
        if (linkedEvidence.eventId && linkedEvidence.eventId !== candidate.eventId) {
          throw new Error("Evidência vinculada a outro acontecimento");
        }
        if (candidate.sourceId !== undefined) {
          if (typeof candidate.sourceId !== "string" || !candidate.sourceId.trim() ||
              !sourceById.has(candidate.sourceId)) {
            throw new Error("Vínculo SRC por ID inválido em candidato ICEH");
          }
          if (linkedEvidence.sourceId !== candidate.sourceId) {
            throw new Error("Vínculo EVD→SRC diverge da fonte do candidato ICEH");
          }
          if (sourceById.get(candidate.sourceId).url !== candidate.sourceUrl) {
            throw new Error("URL do candidato diverge da fonte SRC vinculada");
          }
        } else if (typeof linkedEvidence.url !== "string" || linkedEvidence.url !== candidate.sourceUrl) {
          throw new Error("URL do candidato diverge da fonte documental vinculada");
        }
      } else if (candidate.sourceId !== undefined) {
        throw new Error("Candidato ICEH com SRC exige evidência EVD vinculada");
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
      sources: data.sources || [],
      evidences: data.evidences || [],
      agents: data.agents || [],
      evidenceAgentLinks: data.evidenceAgentLinks || [],
      causes: data.causes || [],
      impacts: data.impacts || [],
      assessments: data.assessments || [],
      countryStudies: data.countryStudies || [],
      icehCandidates: data.icehCandidates || []
    };
  }

  return { validateBackupData, auditEvidenceAgentConflicts };
});
