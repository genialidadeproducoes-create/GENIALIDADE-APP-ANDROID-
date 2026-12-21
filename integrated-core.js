"use strict";
(function (root) {
  const COMPONENTS = Object.freeze([
    ...["R1","R2","R3","R4","R5"].map(id => ({ id, block: "R", withinBlockWeight: 0.1, overallWeight: 0.05 })),
    ...["F1","F2","F3","F4","F5","F6"].map(id => ({ id, block: "F", withinBlockWeight: 1/12, overallWeight: 1/24 }))
  ]);
  const COLLECTIONS = Object.freeze([
    "events","agents","sources","evidences","relationships","indicators",
    "consequenceCases","icehInputs","auditEvents","incidents"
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
    for (const agent of data.agents) {
      if (!nonBlank(agent.name) || !nonBlank(agent.kind) || !nonBlank(agent.role)) throw new Error("Agente sem nome, categoria ou papel documentado.");
    }
    for (const evidence of data.evidences) {
      if (!nonBlank(evidence.title) || !nonBlank(evidence.locator) || !nonBlank(evidence.claim)) throw new Error("Evidência exige título, afirmação delimitada e localizador.");
      requireRef("sources", evidence.sourceId, "de fonte da evidência");
      if (!["observed","derived","proxy_estimate","projection","hypothesis","pending","inconclusive"].includes(evidence.dataClass)) throw new Error("Classificação epistemológica da evidência ausente ou inválida.");
    }
    for (const relation of data.relationships) {
      if (!nonBlank(relation.fromType) || !nonBlank(relation.fromId) || !nonBlank(relation.toType) || !nonBlank(relation.toId) || !nonBlank(relation.role)) throw new Error("Vínculo sem origem, destino ou papel explícito.");
      const allowed = { event: "events", agent: "agents", source: "sources", evidence: "evidences", indicator: "indicators", consequenceCase: "consequenceCases", icehInput: "icehInputs" };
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
  function assessIceh(workspace, methodology) {
    const data = validateWorkspace(workspace);
    const blockers = [];
    if (!isObject(methodology) || methodology.approved !== true || !nonBlank(methodology.version)) blockers.push("Versão metodológica aprovada não identificada.");
    const byId = new Map();
    for (const row of data.icehInputs.filter(item => item.status !== "superseded")) {
      if (byId.has(row.componentId)) blockers.push("Componente duplicado: " + row.componentId);
      else byId.set(row.componentId, row);
    }
    for (const component of COMPONENTS) {
      const row = byId.get(component.id);
      if (!row) { blockers.push(component.id + ": entrada ausente."); continue; }
      if (row.status !== "validated") blockers.push(component.id + ": entrada não validada.");
      if (!finite(row.value)) blockers.push(component.id + ": valor ausente ou não numérico.");
      if (!nonBlank(row.sourceId) || !data.sources.some(x => x.id === row.sourceId)) blockers.push(component.id + ": fonte rastreável ausente.");
      if (!nonBlank(row.evidenceId) || !data.evidences.some(x => x.id === row.evidenceId)) blockers.push(component.id + ": evidência rastreável ausente.");
      if (!nonBlank(row.unit) || !nonBlank(row.period) || !nonBlank(row.method) || !nonBlank(row.normalizationVersion)) blockers.push(component.id + ": unidade, período, método ou normalização não documentados.");
      if (row.definitionApproved !== true) blockers.push(component.id + ": definição individual não aprovada.");
      if (!["observed","derived","proxy_estimate"].includes(row.dataClass)) blockers.push(component.id + ": classe de dado ausente ou não elegível para cálculo.");
    }
    if (blockers.length) return { status: "blocked", score: null, blockers, componentsExpected: 11, componentsPresent: byId.size };
    const r = COMPONENTS.filter(x => x.block === "R").reduce((sum, component) => sum + byId.get(component.id).value * component.withinBlockWeight, 0);
    const f = COMPONENTS.filter(x => x.block === "F").reduce((sum, component) => sum + byId.get(component.id).value * component.withinBlockWeight, 0);
    return { status: "calculated_in_controlled_run", score: 0.5 * r + 0.5 * f, R: r, F: f, blockers: [], componentsExpected: 11, componentsPresent: 11, methodologyVersion: methodology.version };
  }
  function panelSummary(workspace, methodology) {
    const data = validateWorkspace(workspace);
    const iceh = assessIceh(data, methodology);
    return {
      events: data.events.length, sources: data.sources.length, evidences: data.evidences.length,
      relationships: data.relationships.length, indicators: data.indicators.length,
      consequenceCases: data.consequenceCases.length, icehStatus: iceh.status,
      icehScore: iceh.status === "calculated_in_controlled_run" ? iceh.score : null,
      icehBlockers: iceh.blockers
    };
  }
  root.ProjectIntegratedCore = Object.freeze({ COMPONENTS, COLLECTIONS, emptyWorkspace, validateWorkspace, assessIceh, panelSummary });
})(typeof globalThis !== "undefined" ? globalThis : this);
