"use strict";
(function (root) {
  const COMPONENTS = Object.freeze([
    ...["R1","R2","R3","R4","R5"].map(id => ({ id, block: "R", withinBlockWeight: 0.2, overallWeight: 0.1 })),
    ...["F1","F2","F3","F4","F5","F6"].map(id => ({ id, block: "F", withinBlockWeight: 1/6, overallWeight: 1/12 }))
  ]);
  const COLLECTIONS = Object.freeze([
    "events","agents","sources","evidences","relationships","indicators",
    "consequenceCases","consequenceItems","icehInputs","auditEvents","incidents"
  ]);
  const LIMIT = 100000;
  const isObject = value => value !== null && typeof value === "object" && !Array.isArray(value);
  const nonBlank = value => typeof value === "string" && value.trim().length > 0;
  const finite = value => typeof value === "number" && Number.isFinite(value);
  const emptyWorkspace = () => Object.fromEntries(COLLECTIONS.map(name => [name, []]));
  function validateWorkspace(input) {
    if (!isObject(input)) throw new Error("Workspace inválido.");
    const data = {};
    for (const name of COLLECTIONS) {
      const rows = input[name] === undefined ? [] : input[name];
      if (!Array.isArray(rows) || rows.length > LIMIT) throw new Error("Coleção inválida: " + name);
      data[name] = rows;
    }
    const ids = new Map();
    for (const name of COLLECTIONS) {
      const local = new Set();
      for (const row of data[name]) {
        if (!isObject(row) || !nonBlank(row.id) || local.has(row.id)) throw new Error("ID ausente ou duplicado em " + name);
        local.add(row.id);
      }
      ids.set(name, local);
    }
    const requireRef = (collection, id, label) => {
      if (!nonBlank(id) || !ids.get(collection).has(id)) throw new Error("Referência " + label + " inexistente.");
    };
    for (const source of data.sources) {
      if (!nonBlank(source.title) || !nonBlank(source.kind)) throw new Error("Fonte sem título ou tipo.");
    }
    for (const evidence of data.evidences) {
      if (!nonBlank(evidence.title) || !nonBlank(evidence.locator) || !nonBlank(evidence.claim)) throw new Error("Evidência exige título, afirmação delimitada e localizador.");
      requireRef("sources", evidence.sourceId, "de fonte da evidência");
      if (!nonBlank(evidence.dataClass)) throw new Error("Classificação epistemológica da evidência ausente.");
    }
    for (const relation of data.relationships) {
      if (!nonBlank(relation.fromType) || !nonBlank(relation.fromId) || !nonBlank(relation.toType) || !nonBlank(relation.toId) || !nonBlank(relation.role)) throw new Error("Vínculo sem origem, destino ou papel explícito.");
      const allowed = { event: "events", agent: "agents", source: "sources", evidence: "evidences", indicator: "indicators" };
      const from = allowed[relation.fromType], to = allowed[relation.toType];
      if (!from || !to) throw new Error("Tipo de entidade não reconhecido no vínculo.");
      requireRef(from, relation.fromId, "de origem");
      requireRef(to, relation.toId, "de destino");
      if (!nonBlank(relation.evidenceId)) throw new Error("Vínculo sem evidência de suporte.");
      requireRef("evidences", relation.evidenceId, "de suporte do vínculo");
    }
    for (const indicator of data.indicators) {
      if (!nonBlank(indicator.name) || !nonBlank(indicator.unit) || !nonBlank(indicator.period) || !nonBlank(indicator.method)) throw new Error("Indicador sem nome, unidade, período ou método.");
      requireRef("sources", indicator.sourceId, "do indicador");
      requireRef("evidences", indicator.evidenceId, "do indicador");
      if (!["observed","derived","proxy_estimate","projection","hypothesis","pending","inconclusive"].includes(indicator.dataClass)) throw new Error("Classe de dado do indicador inválida.");
      if (indicator.value !== null && indicator.value !== undefined && !finite(indicator.value)) throw new Error("Valor de indicador deve ser numérico ou ausente.");
    }
    for (const item of data.consequenceCases) {
      requireRef("events", item.eventId, "do caso de consequências");
      if (!["human","natural","mixed"].includes(item.origin)) throw new Error("Origem do acontecimento deve ser humana, natural ou mista.");
      if (!nonBlank(item.period) || !nonBlank(item.impactType)) throw new Error("Caso de consequências sem período ou tipo de impacto.");
    }
    const consequenceCategories = ["realized_loss","foregone_activity","prevention_cost","response_cost","reconstruction_cost","transfer","concentrated_gain","human_impact"];
    const attributionStates = ["observed_association","estimated_contribution","undetermined","not_assessed"];
    for (const item of data.consequenceItems) {
      requireRef("events", item.eventId, "do lançamento de consequências");
      if (item.caseId && !ids.get("consequenceCases").has(item.caseId)) throw new Error("Caso de consequências do lançamento inexistente.");
      if (!consequenceCategories.includes(item.category)) throw new Error("Categoria de consequência inválida.");
      if (!nonBlank(item.period) || !nonBlank(item.unit) || !nonBlank(item.method)) throw new Error("Lançamento sem período, unidade ou método.");
      if (!nonBlank(item.sourceId) || !nonBlank(item.evidenceId)) throw new Error("Lançamento sem fonte ou evidência.");
      requireRef("sources", item.sourceId, "de fonte do lançamento de consequências");
      requireRef("evidences", item.evidenceId, "de evidência do lançamento de consequências");
      if (item.value !== null && item.value !== undefined && (!finite(item.value) || item.value < 0)) throw new Error("Valor de consequência deve ser não negativo ou ausente.");
      if (item.category !== "human_impact" && !nonBlank(item.currency)) throw new Error("Consequência econômica exige moeda explícita.");
      if (item.category === "foregone_activity" && !nonBlank(item.counterfactual)) throw new Error("Perda de oportunidade exige cenário contrafactual explícito.");
      if (["transfer","concentrated_gain"].includes(item.category) && (!nonBlank(item.bearer) || !nonBlank(item.beneficiary))) throw new Error("Transferências e ganhos concentrados exigem identificação de quem suporta e quem recebe.");
      if (!attributionStates.includes(item.attributionStatus)) throw new Error("Estado de atribuição causal inválido.");
      if (!nonBlank(item.overlapGroup)) throw new Error("Lançamento exige grupo de controle de dupla contagem.");
    }
    for (const item of data.icehInputs) {
      if (!COMPONENTS.some(component => component.id === item.componentId)) throw new Error("Componente ICEH desconhecido.");
      if (item.value !== null && item.value !== undefined && !finite(item.value)) throw new Error("Entrada ICEH deve ser numérica ou ausente.");
      if (item.evidenceId) requireRef("evidences", item.evidenceId, "do componente ICEH");
      if (item.sourceId) requireRef("sources", item.sourceId, "do componente ICEH");
    }
    for (const incident of data.incidents) {
      if (!nonBlank(incident.title) || !nonBlank(incident.status) || !nonBlank(incident.detectedAt)) throw new Error("Incidente sem título, estado ou data de detecção.");
    }
    return data;
  }
  function assessIceh(workspace, methodology, executionContext) {
    const data = validateWorkspace(workspace);
    const blockers = [];
    if (!isObject(methodology) || methodology.approved !== true || !nonBlank(methodology.version)) blockers.push("Versão metodológica aprovada não identificada.");

    const mode = isObject(executionContext) ? executionContext.mode : null;
    if (!["synthetic_test", "empirical_candidate"].includes(mode)) {
      blockers.push("Tipo de execução explícito ausente ou inválido.");
    } else if (mode === "synthetic_test" && !nonBlank(executionContext.fixtureId)) {
      blockers.push("Fixture sintética sem identificador de teste.");
    } else if (mode === "empirical_candidate") {
      if (!nonBlank(executionContext.caseId)) blockers.push("Caso empírico não identificado.");
      if (!nonBlank(executionContext.runId)) blockers.push("Execução empírica sem identificador.");
      blockers.push("Pontuação empírica bloqueada até que G1–G6 dos onze componentes estejam aprovados e versionados.");
    }

    const byId = new Map();
    for (const row of data.icehInputs) {
      if (byId.has(row.componentId)) blockers.push("Componente duplicado: " + row.componentId);
      else byId.set(row.componentId, row);
    }
    const evidenceById = new Map(data.evidences.map(item => [item.id, item]));
    const specificationById = new Map();
    const specifications = isObject(methodology) && Array.isArray(methodology.componentSpecifications)
      ? methodology.componentSpecifications : [];
    for (const specification of specifications) {
      if (!isObject(specification) || !nonBlank(specification.componentId)) {
        blockers.push("Especificação ICEH sem identificador de componente.");
        continue;
      }
      if (!COMPONENTS.some(component => component.id === specification.componentId)) {
        blockers.push("Especificação ICEH para componente desconhecido: " + specification.componentId);
        continue;
      }
      if (specificationById.has(specification.componentId)) blockers.push("Especificação ICEH duplicada: " + specification.componentId);
      else specificationById.set(specification.componentId, specification);
    }
    if (!nonBlank(methodology && methodology.specificationId)) blockers.push("Identificador da especificação-mestre ICEH ausente.");
    for (const component of COMPONENTS) {
      const row = byId.get(component.id);
      const specification = specificationById.get(component.id);
      if (!row) { blockers.push(component.id + ": entrada ausente."); continue; }
      if (!specification) blockers.push(component.id + ": especificação individual ausente.");
      else {
        const requiredSpecificationFields = ["version","definition","unit","frequency","universe","direction","limits","scale","transformation","normalization","limitations","sourceId","evidenceId","approvedBy","approvedAt"];
        for (const field of requiredSpecificationFields) {
          if (!nonBlank(specification[field])) blockers.push(component.id + ": especificação sem " + field + ".");
        }
        if (specification.status !== "approved") blockers.push(component.id + ": especificação individual não aprovada.");
        if (nonBlank(specification.sourceId) && !data.sources.some(x => x.id === specification.sourceId)) blockers.push(component.id + ": fonte da especificação inexistente.");
        const specificationEvidence = nonBlank(specification.evidenceId) ? evidenceById.get(specification.evidenceId) : null;
        if (nonBlank(specification.evidenceId) && !specificationEvidence) blockers.push(component.id + ": evidência da especificação inexistente.");
        if (specificationEvidence && specification.sourceId !== specificationEvidence.sourceId) blockers.push(component.id + ": fonte da especificação diverge da fonte da evidência.");
        if (row.specificationVersion !== specification.version) blockers.push(component.id + ": versão da especificação não corresponde à entrada.");
        if (row.unit !== specification.unit) blockers.push(component.id + ": unidade da entrada diverge da especificação.");
        if (row.normalizationVersion !== specification.normalization) blockers.push(component.id + ": normalização da entrada diverge da especificação.");
      }
      if (row.status !== "validated") blockers.push(component.id + ": entrada não validada.");
      if (!finite(row.value)) blockers.push(component.id + ": valor ausente ou não numérico.");
      if (!nonBlank(row.sourceId) || !data.sources.some(x => x.id === row.sourceId)) blockers.push(component.id + ": fonte rastreável ausente.");
      if (!nonBlank(row.evidenceId) || !evidenceById.has(row.evidenceId)) blockers.push(component.id + ": evidência rastreável ausente.");
      const inputEvidence = nonBlank(row.evidenceId) ? evidenceById.get(row.evidenceId) : null;
      if (inputEvidence && row.sourceId !== inputEvidence.sourceId) blockers.push(component.id + ": fonte da entrada diverge da fonte da evidência.");
      if (!nonBlank(row.unit) || !nonBlank(row.period) || !nonBlank(row.method) || !nonBlank(row.normalizationVersion)) blockers.push(component.id + ": unidade, período, método ou normalização não documentados.");
      if (row.valueBasis !== "normalized") blockers.push(component.id + ": valor não identificado como normalizado.");
      if (row.definitionApproved !== true) blockers.push(component.id + ": definição individual não aprovada.");
      if (!["observed","derived"].includes(row.dataClass)) blockers.push(component.id + ": classe de dado ausente ou não elegível para cálculo; proxy_estimate não é aceito.");
    }
    if (blockers.length) {
      return {
        status: "blocked", score: null, blockers,
        componentsExpected: 11, componentsPresent: byId.size,
        canPersist: false, canPublish: false
      };
    }

    // Synthetic fixtures may validate specification and provenance gates,
    // but they never return numeric results or persistable contributions.
    // Empirical calculation remains blocked until G1–G6 are approved.
    return {
      status: "test_only", score: null, blockers: [],
      componentsExpected: 11, componentsPresent: 11,
      methodologyVersion: methodology.version,
      specificationId: methodology.specificationId,
      executionMode: mode,
      fixtureId: executionContext.fixtureId,
      canPersist: false, canPublish: false
    };
  }
  function buildIcehMasterResultsTable(workspace, methodology, executionContext) {
    const data = validateWorkspace(workspace);
    const assessment = assessIceh(data, methodology, executionContext);
    const byId = new Map();
    for (const row of data.icehInputs) {
      if (!byId.has(row.componentId)) byId.set(row.componentId, row);
    }
    const sources = new Map(data.sources.map(item => [item.id, item]));
    const evidences = new Map(data.evidences.map(item => [item.id, item]));
    const preliminaryByComponent = new Map((methodology && Array.isArray(methodology.preliminaryResults) ? methodology.preliminaryResults : []).map(item => [item.component, item]));
    const preliminarySource = methodology && methodology.preliminarySource ? methodology.preliminarySource : null;
    const rows = COMPONENTS.map(component => {
      const input = byId.get(component.id) || null;
      const componentBlockers = assessment.blockers.filter(message => message.startsWith(component.id + ":"));
      const hasValue = !!input && finite(input.value);
      const includedInScore = assessment.status === "calculated_empirical_final";
      return {
        componentId: component.id,
        block: component.block,
        withinBlockWeight: component.withinBlockWeight,
        overallWeight: component.overallWeight,
        resultValue: hasValue ? input.value : null,
        preliminaryResult: preliminaryByComponent.has(component.id) ? preliminaryByComponent.get(component.id).displayValue : null,
        preliminaryStatus: preliminaryByComponent.has(component.id) ? preliminaryByComponent.get(component.id).status : null,
        preliminaryDescription: preliminaryByComponent.has(component.id) ? preliminaryByComponent.get(component.id).description : null,
        preliminaryLimitations: preliminaryByComponent.has(component.id) ? preliminaryByComponent.get(component.id).limitations : null,
        preliminarySourceId: preliminaryByComponent.has(component.id) && preliminarySource ? preliminarySource.id : null,
        preliminarySourceTitle: preliminaryByComponent.has(component.id) && preliminarySource ? preliminarySource.title : null,
        preliminarySourceUrl: preliminaryByComponent.has(component.id) && preliminarySource ? preliminarySource.url : null,
        valueBasis: input && input.valueBasis || null,
        unit: input && input.unit || null,
        period: input && input.period || null,
        method: input && input.method || null,
        dataClass: input && input.dataClass || null,
        inputStatus: input && input.status || "missing",
        sourceId: input && input.sourceId || null,
        sourceTitle: input && sources.get(input.sourceId) ? sources.get(input.sourceId).title : null,
        sourceUrl: input && input.sourceUrl || (input && sources.get(input.sourceId) && sources.get(input.sourceId).url) || null,
        evidenceId: input && input.evidenceId || null,
        evidenceReferenceId: input && (input.originalEvidenceId || input.evidenceReferenceId) || null,
        evidenceTitle: input && evidences.get(input.evidenceId) ? evidences.get(input.evidenceId).title : null,
        evidenceLocator: input && (input.evidenceLocator || (evidences.get(input.evidenceId) && evidences.get(input.evidenceId).locator)) || null,
        specificationVersion: input && input.specificationVersion || null,
        normalizationVersion: input && input.normalizationVersion || null,
        includedInScore,
        weightedContribution: includedInScore && hasValue ? input.value * component.overallWeight : null,
        status: !input ? "missing" : !hasValue ? "value_missing" : componentBlockers.length || !includedInScore ? "present_blocked" : "included",
        blockers: componentBlockers
      };
    });
    return {
      schemaVersion: "1.0.0",
      tableId: "ICEH-MASTER-RESULTS",
      generatedFrom: "workspace.icehInputs + assessIceh",
      formula: "ICEH = 0.5R + 0.5F",
      blockWeights: { R: 0.5, F: 0.5 },
      componentCountExpected: COMPONENTS.length,
      componentCountPresent: byId.size,
      calculationStatus: assessment.status,
      aggregate: {
        R: assessment.status === "calculated_empirical_final" ? assessment.R : null,
        F: assessment.status === "calculated_empirical_final" ? assessment.F : null,
        ICEH: assessment.status === "calculated_empirical_final" ? assessment.score : null
      },
      blockers: assessment.blockers,
      preliminaryContext: methodology && methodology.preliminaryContext ? methodology.preliminaryContext : null,
      candidateContext: methodology && methodology.candidateContext ? methodology.candidateContext : null,
      rows
    };
  }

  function icehMasterResultsToCsv(table) {
    if (!table || table.tableId !== "ICEH-MASTER-RESULTS" || !Array.isArray(table.rows) || table.rows.length !== COMPONENTS.length) {
      throw new Error("Tabela-Mestre ICEH inválida ou incompleta para exportação.");
    }
    const cell = value => {
      if (value === null || value === undefined) return '""';
      const isNumber = typeof value === "number" && Number.isFinite(value);
      const raw = typeof value === "object" ? JSON.stringify(value) : String(value);
      // CSV quoting does not stop spreadsheet formula execution. Preserve
      // genuine numeric cells (including negatives); neutralize text prefixes
      // even when preceded by whitespace or control characters.
      let firstMeaningful = 0;
      while (!isNumber && firstMeaningful < raw.length) {
        const code = raw.charCodeAt(firstMeaningful);
        if (code > 0x20 && code !== 0x7f) break;
        firstMeaningful += 1;
      }
      const dangerous = !isNumber && firstMeaningful < raw.length && ["=", "+", "-", "@"].includes(raw.charAt(firstMeaningful));
      const safe = dangerous ? "'" + raw : raw;
      return '"' + safe.replace(/"/g, '""') + '"';
    };
    const records = [
      ["Tipo", "Tabela-Mestre de Resultados ICEH"],
      ["Versão do esquema", table.schemaVersion],
      ["Gerado em UTC", new Date().toISOString()],
      ["Fórmula", table.formula],
      ["Peso bloco R", table.blockWeights.R],
      ["Peso bloco F", table.blockWeights.F],
      ["Estado do cálculo", table.calculationStatus],
      ["Componentes com entrada candidata", table.componentCountPresent],
      ["Componentes esperados", table.componentCountExpected],
      ["Contexto dos candidatos", table.candidateContext],
      ["Contexto dos preliminares históricos", table.preliminaryContext],
      ["Agregado R", table.aggregate.R],
      ["Agregado F", table.aggregate.F],
      ["Agregado ICEH", table.aggregate.ICEH],
      [],
      ["Componente","Bloco","Peso no total","Peso dentro do bloco","Valor candidato","Base do valor","Unidade","Período","Método","Classe do dado","Estado da entrada","Fonte ID","Fonte","URL da fonte","Evidência ID","Evidência original ID","Evidência","Localizador","Versão da especificação","Versão da normalização","Estado da linha","Contribuição ponderada","Preliminar histórico","Estado do preliminar","Descrição do preliminar","Limitações do preliminar","Fonte do preliminar ID","Fonte do preliminar","URL da fonte do preliminar"],
      ...table.rows.map(row => [
        row.componentId,row.block,row.overallWeight,row.withinBlockWeight,row.resultValue,row.valueBasis,row.unit,row.period,row.method,row.dataClass,row.inputStatus,
        row.sourceId,row.sourceTitle,row.sourceUrl,row.evidenceId,row.evidenceReferenceId,row.evidenceTitle,row.evidenceLocator,row.specificationVersion,row.normalizationVersion,row.status,row.weightedContribution,
        row.preliminaryResult,row.preliminaryStatus,row.preliminaryDescription,row.preliminaryLimitations,row.preliminarySourceId,row.preliminarySourceTitle,row.preliminarySourceUrl
      ]),
      [],
      ["Bloqueios"],
      ...((table.blockers || []).map(item => [item]))
    ];
    return "\uFEFF" + records.map(row => row.map(cell).join(";")).join("\r\n") + "\r\n";
  }

  function consequenceLedgerSummary(workspace, eventId) {
    const data = validateWorkspace(workspace);
    if (!nonBlank(eventId) || !data.events.some(event => event.id === eventId)) throw new Error("Evento do livro de consequências inexistente.");
    const rows = data.consequenceItems.filter(item => item.eventId === eventId);
    const categories = ["realized_loss","foregone_activity","prevention_cost","response_cost","reconstruction_cost","transfer","concentrated_gain","human_impact"];
    const overlapGroups = new Map();
    for (const row of rows) overlapGroups.set(row.overlapGroup, (overlapGroups.get(row.overlapGroup) || 0) + 1);
    const possibleDoubleCounts = [...overlapGroups].filter(([, count]) => count > 1).map(([group]) => group);
    return {
      eventId, entries: rows.length,
      byCategory: Object.fromEntries(categories.map(category => [category, rows.filter(row => row.category === category).length])),
      missingValues: rows.filter(row => row.value === null || row.value === undefined).length,
      attributionUndetermined: rows.filter(row => row.attributionStatus === "undetermined" || row.attributionStatus === "not_assessed").length,
      possibleDoubleCountGroups: possibleDoubleCounts,
      monetaryNetTotal: null,
      status: possibleDoubleCounts.length || rows.some(row => row.value === null || row.value === undefined) ? "review_required" : "classified_not_nettable"
    };
  }
  function panelSummary(workspace, methodology, executionContext) {
    const data = validateWorkspace(workspace);
    const iceh = assessIceh(data, methodology, executionContext);
    return {
      events: data.events.length, sources: data.sources.length, evidences: data.evidences.length,
      relationships: data.relationships.length, indicators: data.indicators.length,
      consequenceCases: data.consequenceCases.length, consequenceItems: data.consequenceItems.length, icehStatus: iceh.status,
      icehScore: null,
      icehBlockers: iceh.blockers,
      icehCanPersist: false, icehCanPublish: false
    };
  }
  root.ProjectIntegratedCore = Object.freeze({ COMPONENTS, COLLECTIONS, emptyWorkspace, validateWorkspace, assessIceh, buildIcehMasterResultsTable, icehMasterResultsToCsv, consequenceLedgerSummary, panelSummary });
})(typeof globalThis !== "undefined" ? globalThis : this);
