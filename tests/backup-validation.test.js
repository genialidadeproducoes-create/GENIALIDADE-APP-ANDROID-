"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { validateBackupData, auditEvidenceAgentConflicts } = require("../backup-validation.js");

const catalog = [
  { id: "catalog-event-1", countries: ["Brasil", "Japão"] }
];

function validData() {
  return {
    events: [{ id: "event-1", title: "Evento de teste" }],
    evidences: [{ id: "evidence-1", eventId: "event-1" }],
    causes: [{ id: "cause-1", eventId: "event-1" }],
    impacts: [{
      id: "impact-1",
      eventId: "event-1",
      category: "PERDA_DE_PRODUCAO",
      description: "Perda documentada",
      value: 10,
      unit: "R$",
      period: "2020",
      scope: "Nacional",
      source: "Instituição de teste",
      sourceUrl: "https://example.org/fonte",
      method: "Comparação documental",
      limitations: "Estimativa sujeita a revisão",
      overlapGroup: "grupo-teste"
    }],
    assessments: [{ id: "assessment-1", eventId: "event-1" }],
    countryStudies: [{
      id: "study-1",
      catalogId: "catalog-event-1",
      country: "Brasil"
    }]
  };
}

test("preserva o estado explícito de identificação do agente em backups", () => {
  const cause = {
    id: "cause-attribution-1",
    eventId: "event-1",
    agentIdentificationStatus: "NAO_IDENTIFICADO",
    agent: "",
    agentRole: "",
    agentIdentificationNote: "A evidência não individualiza o agente.",
    validated: false
  };
  const result = validateBackupData({
    events: [{ id: "event-1", title: "Evento de teste" }],
    causes: [cause]
  }, catalog);
  assert.equal(result.causes[0].agentIdentificationStatus, "NAO_IDENTIFICADO");
  assert.equal(result.causes[0].agentIdentificationNote, cause.agentIdentificationNote);
  assert.equal(result.causes[0].validated, false);
  assert.equal(result.causes[0].agent, "");
  assert.equal(result.causes[0].agentRole, "");
});


test("preserva grupo/instituição e estado não aplicável em backups sem converter estado em atribuição individual", () => {
  const causes = [
    {
      id: "cause-group-1",
      eventId: "event-1",
      agentIdentificationStatus: "GRUPO_INSTITUICAO",
      agent: "Banco central",
      agentRole: "Instituição responsável pela política monetária",
      validated: false
    },
    {
      id: "cause-na-1",
      eventId: "event-1",
      agentIdentificationStatus: "NAO_APLICAVEL",
      agent: "",
      agentRole: "",
      agentIdentificationNote: "Fenômeno físico sem agente humano ou institucional aplicável.",
      validated: false
    }
  ];
  const result = validateBackupData({
    events: [{ id: "event-1", title: "Evento de teste" }],
    causes
  }, catalog);
  assert.equal(result.causes[0].agentIdentificationStatus, "GRUPO_INSTITUICAO");
  assert.equal(result.causes[0].agent, "Banco central");
  assert.equal(result.causes[0].agentRole, "Instituição responsável pela política monetária");
  assert.equal(result.causes[0].validated, false);
  assert.equal(result.causes[1].agentIdentificationStatus, "NAO_APLICAVEL");
  assert.equal(result.causes[1].agentIdentificationNote, causes[1].agentIdentificationNote);
  assert.equal(result.causes[1].validated, false);
});

test("normaliza backup vazio sem transformar ausência em valor numérico", () => {
  const result = validateBackupData({}, catalog);
  for (const key of ["events", "sources", "evidences", "agents", "evidenceAgentLinks", "causes", "impacts", "assessments", "countryStudies", "icehCandidates"]) {
    assert.deepEqual(result[key], []);
  }
  assert.equal(Object.hasOwn(result, "icehScore"), false);
});

test("valida fonte SRC e vínculo explícito EVD→SRC sem promover EVD legado",()=>{
 const source={id:"src-1",title:"Série oficial",kind:"Série estatística",responsible:"Instituição",url:"https://example.org/serie",locator:"Série X, tabela 2"};
 const evidence={id:"ev-1",sourceId:"src-1",title:"Tabela 2",claim:"O indicador observado foi publicado nesta tabela.",locator:"Tabela 2, linha 4",dataClass:"observed"};
 const result=validateBackupData({sources:[source],evidences:[evidence]},catalog);
 assert.equal(result.sources[0].id,"src-1");
 assert.equal(result.evidences[0].sourceId,"src-1");
 const legacy=validateBackupData({evidences:[{id:"ev-legacy",title:"Documento antigo",url:"https://example.org/old"}]},catalog);
 assert.equal(legacy.evidences[0].sourceId,undefined);
});

test("rejeita SRC inválida, EVD sem SRC referenciada e EVD com metadados incompletos",()=>{
 const source={id:"src-1",title:"Série oficial",kind:"Série estatística",responsible:"Instituição",url:"https://example.org/serie",locator:"Série X"};
 const evidence={id:"ev-1",sourceId:"src-1",title:"Tabela",claim:"Afirmação delimitada",locator:"Tabela 2",dataClass:"observed"};
 assert.throws(()=>validateBackupData({sources:[{...source,url:"javascript:alert(1)"}]},catalog),/URL HTTP\(S\) inválida em fonte SRC/);
 assert.throws(()=>validateBackupData({sources:[source],evidences:[{...evidence,sourceId:"missing"}]},catalog),/Vínculo EVD→SRC inexistente/);
 assert.throws(()=>validateBackupData({sources:[source],evidences:[{...evidence,claim:" "}]},catalog),/Campo obrigatório ausente em evidência EVD/);
 assert.throws(()=>validateBackupData({sources:[source],evidences:[{...evidence,dataClass:"not-a-class"}]},catalog),/Classificação epistemológica inválida/);
});

test("candidato ICEH com SRC precisa corresponder simultaneamente ao SRC e ao EVD",()=>{
 const source={id:"src-1",title:"Série oficial",kind:"Série estatística",responsible:"Instituição",url:"https://example.org/serie",locator:"Série X"};
 const evidence={id:"ev-1",sourceId:"src-1",title:"Tabela",claim:"Afirmação delimitada",locator:"Tabela 2",dataClass:"observed"};
 const candidate={
  id:"iceh-1",eventId:"event-1",country:"Brasil",componentId:"R1",value:2,unit:"índice",period:"2022",
  source:"Instituição",sourceUrl:source.url,method:"Método",classification:"observado",evidence:"Tabela 2",
  limitations:"Limitação",evidenceId:evidence.id,sourceId:source.id,normalized:false,validation:"Pendente",
  status:"PENDENTE_RECONCILIACAO",validated:false
 };
 assert.equal(validateBackupData({events:[{id:"event-1"}],sources:[source],evidences:[evidence],icehCandidates:[candidate]},catalog).icehCandidates[0].sourceId,"src-1");
 assert.throws(()=>validateBackupData({
  events:[{id:"event-1"}],sources:[source],evidences:[evidence],
  icehCandidates:[{...candidate,sourceId:"src-inexistente"}]
 },catalog),/Vínculo SRC por ID inválido/);
 assert.throws(()=>validateBackupData({
  events:[{id:"event-1"}],sources:[{...source,url:"https://other.example.org/"}],evidences:[evidence],
  icehCandidates:[candidate]
 },catalog),/URL do candidato diverge da fonte SRC/);
});

test("preserva candidatos ICEH rastreáveis sem permitir promoção a dados validados", () => {
  const candidate = {
    id: "iceh-candidate-1", eventId: "event-1", country: "Brasil", componentId: "R1",
    value: 12.5, unit: "índice candidato", period: "2022", source: "Fonte oficial",
    sourceUrl: "https://example.org/iceh", method: "Extração documentada",
    classification: "observado", evidence: "Tabela 4, página 12", normalizationReference: "",
    limitations: "Regra de normalização ainda não reconciliada",
    normalized: false, validation: "Pendente", status: "PENDENTE_RECONCILIACAO", validated: false
  };
  const legacyResult = validateBackupData({events:[{id:"event-1"}],icehCandidates:[candidate]},catalog);
  assert.equal(legacyResult.icehCandidates[0].componentId,"R1");
  assert.equal(legacyResult.icehCandidates[0].validated,false);
  assert.equal(legacyResult.icehCandidates[0].normalized,false);
  assert.equal(legacyResult.icehCandidates[0].status,"PENDENTE_RECONCILIACAO");
  assert.equal(legacyResult.icehCandidates[0].evidenceId,undefined);
  assert.throws(()=>validateBackupData({
    events:[{id:"event-1"}],
    icehCandidates:[{...candidate,ruleDefinition:42}]
  },catalog),/Metadado metodológico inválido/);
  const linkedEvidence={id:"evidence-iceh-1",title:"Relatório ICEH",author:"Instituição",url:candidate.sourceUrl};
  const linkedResult=validateBackupData({
    events:[{id:"event-1"}],evidences:[linkedEvidence],
    icehCandidates:[{...candidate,evidenceId:linkedEvidence.id}]
  },catalog);
  assert.equal(linkedResult.icehCandidates[0].evidenceId,linkedEvidence.id);
  assert.throws(()=>validateBackupData({
    events:[{id:"event-1"}],evidences:[linkedEvidence],
    icehCandidates:[{...candidate,evidenceId:"evidence-inexistente"}]
  },catalog),/Vínculo documental por ID inválido/);
  assert.throws(()=>validateBackupData({
    events:[{id:"event-1"}],evidences:[{...linkedEvidence,url:"https://outro.example.org/"}],
    icehCandidates:[{...candidate,evidenceId:linkedEvidence.id}]
  },catalog),/URL do candidato diverge/);
  assert.throws(()=>validateBackupData({events:[{id:"event-1"}],icehCandidates:[{...candidate,validated:true}]},catalog),/não pode ser promovido/);
  for(const sourceUrl of [
    "javascript:alert(1)",
    "https://usuario:senha@example.org/iceh",
    " https://example.org/iceh",
    "ftp://example.org/iceh"
  ]){
    assert.throws(()=>validateBackupData({events:[{id:"event-1"}],icehCandidates:[{...candidate,sourceUrl}]},catalog),/URL inválida/);
  }
});
 
test("aceita backup íntegro com vínculos e ficha nacional válidos", () => {
  const result = validateBackupData(validData(), catalog);
  assert.equal(result.events[0].id, "event-1");
  assert.equal(result.evidences[0].eventId, "event-1");
  assert.equal(result.countryStudies[0].country, "Brasil");
});

test("completa coleções omitidas sem alterar o objeto original", () => {
  const input = { events: [{ id: "e1" }], extension: { preserved: true } };
  const before = structuredClone(input);
  const result = validateBackupData(input, catalog);
  assert.deepEqual(input, before);
  assert.deepEqual(result.evidences, []);
  assert.deepEqual(result.extension, { preserved: true });
});

test("rejeita estrutura principal nula, primitiva ou em array", () => {
  for (const input of [null, "backup", 7, []]) {
    assert.throws(() => validateBackupData(input, catalog), /Estrutura principal inválida/);
  }
});

test("rejeita coleção que não seja array", () => {
  assert.throws(() => validateBackupData({ events: {} }, catalog), /Lista inválida: events/);
});

test("rejeita registros sem objeto ou sem identificador válido", () => {
  const invalidRows = [null, [], {}, { id: "" }, { id: 4 }];
  for (const row of invalidRows) {
    assert.throws(
      () => validateBackupData({ events: [row] }, catalog),
      /Registro inválido em events/
    );
  }
});

test("rejeita identificadores duplicados dentro da mesma coleção", () => {
  assert.throws(
    () => validateBackupData({ events: [{ id: "same" }, { id: "same" }] }, catalog),
    /Identificador duplicado em events/
  );
});

test("rejeita referências a acontecimentos inexistentes em todas as coleções dependentes", () => {
  for (const collection of ["evidences", "causes", "impacts", "assessments"]) {
    assert.throws(
      () => validateBackupData({ [collection]: [{ id: "dependent-1", eventId: "missing" }] }, catalog),
      new RegExp("Registro vinculado a acontecimento inexistente: " + collection)
    );
  }
});


test("rejeita impacto com evento vazio, categoria desconhecida, valor inválido ou metadados ausentes", () => {
  const valid = validData().impacts[0];
  const cases = [
    [{ ...valid, eventId: "" }, /sem acontecimento identificado/],
    [{ ...valid, category: "CATEGORIA_INVENTADA" }, /Categoria inválida/],
    [{ ...valid, value: -1 }, /Valor inválido/],
    [{ ...valid, value: "10" }, /Valor inválido/],
    [{ ...valid, sourceUrl: "javascript:alert(1)" }, /URL inválida/],
    [{ ...valid, method: " " }, /Campo obrigatório ausente.*method/]
  ];
  for (const [impact, expected] of cases) {
    assert.throws(
      () => validateBackupData({ events: [{ id: "event-1" }], impacts: [impact] }, catalog),
      expected
    );
  }
});

test("rejeita ficha nacional sem vínculo de catálogo reconhecido", () => {
  assert.throws(
    () => validateBackupData({
      countryStudies: [{ id: "s1", catalogId: "missing", country: "Brasil" }]
    }, catalog),
    /acontecimento ausente do catálogo/
  );
});

test("rejeita país que não pertence ao acontecimento do catálogo", () => {
  assert.throws(
    () => validateBackupData({
      countryStudies: [{ id: "s1", catalogId: "catalog-event-1", country: "Canadá" }]
    }, catalog),
    /País da ficha nacional não pertence/
  );
});

test("rejeita ficha nacional duplicada para o mesmo acontecimento e país", () => {
  assert.throws(
    () => validateBackupData({
      countryStudies: [
        { id: "s1", catalogId: "catalog-event-1", country: "Brasil" },
        { id: "s2", catalogId: "catalog-event-1", country: "Brasil" }
      ]
    }, catalog),
    /Ficha nacional duplicada/
  );
});

test("aceita vínculos de evidência, causalidade e impacto diretamente a eventos do catálogo", () => {
  const data = validData();
  data.evidences[0].eventId = "catalog-event-1";
  data.causes[0].eventId = "catalog-event-1";
  data.impacts[0].eventId = "catalog-event-1";
  data.assessments[0].eventId = "catalog-event-1";
  const result = validateBackupData(data, catalog);
  for (const collection of ["evidences","causes","impacts","assessments"]) {
    assert.equal(result[collection][0].eventId, "catalog-event-1");
  }
});

test("valida relação associativa EVD-AGENTE com referência existente e sem inferir culpa", () => {
  const data = {
    events: [{ id: "event-1" }],
    evidences: [{ id: "ev-1", eventId: "event-1" }],
    agents: [{ id: "agent-1" }],
    evidenceAgentLinks: [{
      id: "link-1", eventId: "event-1", evidenceId: "ev-1", agentId: "agent-1",
      relationType: "papel institucional", role: "autoridade supervisora",
      period: "2008", locator: "Relatório, seção 3", status: "PAPEL_DOCUMENTADO",
      validated: false
    }]
  };
  const result = validateBackupData(data, catalog);
  assert.equal(result.evidenceAgentLinks.length, 1);
  assert.equal(result.agents[0].id, "agent-1");
  assert.equal(result.evidenceAgentLinks[0].validated, false);
});

test("rejeita referências EVD-AGENTE órfãs, status inválido, duplicidade e promoção causal", () => {
  const base = {
    events: [{ id: "event-1" }],
    evidences: [{ id: "ev-1", eventId: "event-1" }],
    agents: [{ id: "agent-1" }],
    evidenceAgentLinks: [{
      id: "link-1", eventId: "event-1", evidenceId: "ev-1", agentId: "agent-1",
      relationType: "papel institucional", role: "supervisão", period: "2008",
      locator: "Relatório, seção 3", status: "PAPEL_DOCUMENTADO"
    }]
  };
  assert.throws(() => validateBackupData({
    ...base, evidenceAgentLinks: [{ ...base.evidenceAgentLinks[0], evidenceId: "ev-missing" }]
  }, catalog), /evidência inexistente/);
  assert.throws(() => validateBackupData({
    ...base, evidenceAgentLinks: [{ ...base.evidenceAgentLinks[0], agentId: "agent-missing" }]
  }, catalog), /agente inexistente/);
  assert.throws(() => validateBackupData({
    ...base, evidenceAgentLinks: [{ ...base.evidenceAgentLinks[0], status: "CULPADO" }]
  }, catalog), /Status inválido/);
  assert.throws(() => validateBackupData({
    ...base, evidenceAgentLinks: [
      base.evidenceAgentLinks[0],
      { ...base.evidenceAgentLinks[0], id: "link-2" }
    ]
  }, catalog), /duplicado para evidência/);
  assert.throws(() => validateBackupData({
    ...base, evidenceAgentLinks: [{ ...base.evidenceAgentLinks[0], causalAttribution: true }]
  }, catalog), /não pode promover atribuição causal/);
});

test("permite reutilizar uma evidência com agentes distintos e papéis/períodos distintos", () => {
  const data = {
    evidences: [{ id: "ev-1" }],
    agents: [{ id: "agent-1" }, { id: "agent-2" }],
    evidenceAgentLinks: [
      { id: "link-1", evidenceId: "ev-1", agentId: "agent-1", relationType: "papel", role: "emissor", period: "2008", locator: "p. 1", status: "PAPEL_DOCUMENTADO" },
      { id: "link-2", evidenceId: "ev-1", agentId: "agent-2", relationType: "papel", role: "beneficiário", period: "2009", locator: "p. 2", status: "PAPEL_ALEGADO" }
    ]
  };
  assert.equal(validateBackupData(data, catalog).evidenceAgentLinks.length, 2);
});


test("rejeita coleção EVD-AGENTE nula ou não-array e normaliza somente a coleção ausente", () => {
  const legacy = validateBackupData({ evidences: [{ id: "legacy-ev" }] }, catalog);
  assert.deepEqual(legacy.evidenceAgentLinks, []);
  assert.deepEqual(legacy.agents, []);
  for (const invalid of [null, {}, "links"]) {
    assert.throws(
      () => validateBackupData({ evidenceAgentLinks: invalid }, catalog),
      /Lista inválida: evidenceAgentLinks/
    );
  }
});

test("rejeita IDs duplicados em agentes e evidências antes de resolver vínculos", () => {
  assert.throws(
    () => validateBackupData({ agents: [{ id: "agent-x" }, { id: "agent-x" }] }, catalog),
    /Identificador duplicado em agents/
  );
  assert.throws(
    () => validateBackupData({ evidences: [{ id: "ev-x" }, { id: "ev-x" }] }, catalog),
    /Identificador duplicado em evidences/
  );
});

test("rejeita eventId inexistente ou divergente em vínculo EVD-AGENTE", () => {
  const evidence = { id: "ev-event", eventId: "event-1" };
  const agent = { id: "agent-event" };
  const link = {
    id: "link-event", eventId: "event-1", evidenceId: evidence.id, agentId: agent.id,
    relationType: "papel institucional", role: "supervisão", period: "2008",
    locator: "Relatório, seção 3", status: "PAPEL_DOCUMENTADO"
  };
  assert.throws(() => validateBackupData({
    events: [{ id: "event-1" }], evidences: [evidence], agents: [agent],
    evidenceAgentLinks: [{ ...link, eventId: "event-missing" }]
  }, catalog), /acontecimento inexistente: evidenceAgentLinks/);
  assert.throws(() => validateBackupData({
    events: [{ id: "event-1" }, { id: "event-2" }],
    evidences: [evidence], agents: [agent],
    evidenceAgentLinks: [{ ...link, eventId: "event-2" }]
  }, catalog), /diverge do acontecimento da evidência/);
});

test("aceita status NAO_APLICAVEL sem converter o vínculo em causalidade", () => {
  const result = validateBackupData({
    evidences: [{ id: "ev-na" }],
    agents: [{ id: "agent-na" }],
    evidenceAgentLinks: [{
      id: "link-na", evidenceId: "ev-na", agentId: "agent-na",
      relationType: "classificação documental", role: "não aplicável",
      period: "não aplicável", locator: "Nota metodológica, seção 1",
      status: "NAO_APLICAVEL", validated: false,
      causalAttribution: false, legalResponsibility: false
    }]
  }, catalog);
  assert.equal(result.evidenceAgentLinks[0].status, "NAO_APLICAVEL");
  assert.equal(result.evidenceAgentLinks[0].causalAttribution, false);
  assert.equal(result.evidenceAgentLinks[0].legalResponsibility, false);
});

test("a chave natural do vínculo ignora caixa em tipo e papel, mas preserva períodos distintos", () => {
  const base = {
    evidenceId: "ev-key", agentId: "agent-key",
    relationType: "Papel Institucional", role: "Autoridade Supervisora",
    period: "2008", locator: "Relatório, seção 2", status: "PAPEL_DOCUMENTADO"
  };
  const data = {
    evidences: [{ id: "ev-key" }], agents: [{ id: "agent-key" }],
    evidenceAgentLinks: [
      { ...base, id: "link-key-1" },
      { ...base, id: "link-key-2", relationType: "papel institucional", role: "autoridade supervisora", period: "2009" }
    ]
  };
  assert.equal(validateBackupData(data, catalog).evidenceAgentLinks.length, 2);
  assert.throws(() => validateBackupData({
    ...data,
    evidenceAgentLinks: [
      data.evidenceAgentLinks[0],
      { ...data.evidenceAgentLinks[1], period: "2008" }
    ]
  }, catalog), /Vínculo EVD-AGENTE duplicado/);
});


test("detecta divergência entre agente legado e vínculo explícito sem alterar os registros", () => {
  const data = {
    evidences: [
      { id: "EVD-1", agentId: "AGT-LEGACY-1" },
      { id: "EVD-2", agentId: "AGT-2" }
    ],
    evidenceAgentLinks: [
      { id: "EVAG-1", evidenceId: "EVD-1", agentId: "AGT-EXPLICIT-1" },
      { id: "EVAG-2", evidenceId: "EVD-2", agentId: "AGT-2" }
    ]
  };
  const snapshot = JSON.stringify(data);
  const report = auditEvidenceAgentConflicts(data);

  assert.equal(report.passed, false);
  assert.equal(report.reviewRequired, true);
  assert.deepEqual(report.conflicts, [{
    code: "EVIDENCE_AGENT_LINK_MISMATCH",
    evidenceId: "EVD-1",
    directAgentId: "AGT-LEGACY-1",
    linkedAgentIds: ["AGT-EXPLICIT-1"],
    linkIds: ["EVAG-1"]
  }]);
  assert.equal(JSON.stringify(data), snapshot);
});

test("detecta as divergências legadas reais de EVD-2008-005 e EVD-2008-006 na fixture controlada", () => {
  const fixture = require("./fixtures/evag-2008-controlled-xlsx.json");
  const snapshot = JSON.stringify(fixture);
  const report = auditEvidenceAgentConflicts(fixture);

  assert.equal(report.passed, false);
  assert.equal(report.reviewRequired, true);
  assert.deepEqual(report.conflicts, [
    {
      code: "EVIDENCE_AGENT_LINK_MISMATCH",
      evidenceId: "EVD-2008-005",
      directAgentId: "AGT-2008-004",
      linkedAgentIds: ["AGT-2008-006"],
      linkIds: ["EVAG-2008-001"]
    },
    {
      code: "EVIDENCE_AGENT_LINK_MISMATCH",
      evidenceId: "EVD-2008-006",
      directAgentId: "AGT-2008-003",
      linkedAgentIds: ["AGT-2008-005"],
      linkIds: ["EVAG-2008-002"]
    }
  ]);
  // EVD-2008-007 intentionally keeps the scalar agent among its three explicit roles.
  assert.equal(report.conflicts.some(item => item.evidenceId === "EVD-2008-007"), false);
  assert.equal(JSON.stringify(fixture), snapshot);
});

test("não inventa conflito quando não há agente legado ou vínculo explícito", () => {
  const report = auditEvidenceAgentConflicts({
    evidences: [{ id: "EVD-1" }, { id: "EVD-2", agentId: "AGT-2" }],
    evidenceAgentLinks: [{ id: "EVAG-2", evidenceId: "EVD-2", agentId: "AGT-2" }]
  });
  assert.equal(report.passed, true);
  assert.equal(report.reviewRequired, false);
  assert.deepEqual(report.conflicts, []);
});


test("exige proveniência completa para status bruto e impede aprovar enum sem versão", () => {
  const fixture = require("./fixtures/evag-2008-controlled-xlsx.json");
  assert.equal(validateBackupData(fixture, []).evidenceAgentLinks.length, 5);

  const clone = () => structuredClone(fixture);
  const missingApproval = clone();
  delete missingApproval.evidenceAgentLinks[0].statusMappingApproved;
  assert.throws(() => validateBackupData(missingApproval, []), /aprovação do mapeamento EVAG/);

  const missingVersion = clone();
  missingVersion.evidenceAgentLinks[0].statusMappingApproved = true;
  missingVersion.evidenceAgentLinks[0].statusMappingVersion = null;
  assert.throws(() => validateBackupData(missingVersion, []), /exige versão identificada/);

  const staleVersion = clone();
  staleVersion.evidenceAgentLinks[0].statusMappingVersion = "crosswalk-v1";
  assert.throws(() => validateBackupData(staleVersion, []), /não aprovado deve manter/);

  const badRaw = clone();
  badRaw.evidenceAgentLinks[0].sourceStatusRaw = "   ";
  assert.throws(() => validateBackupData(badRaw, []), /sourceStatusRaw inválido/);

  const unregisteredCrosswalk = clone();
  unregisteredCrosswalk.evidenceAgentLinks[0].statusMappingApproved = true;
  unregisteredCrosswalk.evidenceAgentLinks[0].statusMappingVersion = "crosswalk-v1";
  assert.throws(() => validateBackupData(unregisteredCrosswalk, []), /Crosswalk EVAG não está registrada e aprovada/);

  const approvedWithoutRaw = clone();
  approvedWithoutRaw.evidenceAgentLinks[0].sourceStatusRaw = null;
  approvedWithoutRaw.evidenceAgentLinks[0].statusMappingApproved = true;
  approvedWithoutRaw.evidenceAgentLinks[0].statusMappingVersion = "crosswalk-v1";
  assert.throws(() => validateBackupData(approvedWithoutRaw, []), /exige rótulo literal de origem/);

  const metadataWithoutRaw = clone();
  delete metadataWithoutRaw.evidenceAgentLinks[0].sourceStatusRaw;
  assert.throws(() => validateBackupData(metadataWithoutRaw, []), /exigem sourceStatusRaw/);
});
