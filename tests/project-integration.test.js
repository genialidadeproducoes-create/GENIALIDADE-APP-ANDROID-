"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const calculator=require("../consequence-calculator.js");
const impactIntegrity=require("../impact-cost-integrity.js");
const causalIntegrity=require("../causal-record.js");
const icehIntegrity=require("../iceh-integrity.js");
const {build,hasExplicitBaseline}=require("../project-integration.js");
const services={calculator,impactIntegrity,causalIntegrity,icehIntegrity};
function testSrcEvdRegistry(evidences){
 const sourceRows=[],evidenceRows=[],seenSources=new Set();
 const sourceId="test-bundle";
 for(const item of evidences){
  const id=typeof item?.id==="string"?item.id.trim():"";
  if(!id)continue;
  const sourceRef={sourceId,recordId:"SRC:"+id};
  const evidenceRef={sourceId,recordId:id};
  if(!seenSources.has(id)){
   seenSources.add(id);
   sourceRows.push({
    sourceId,recordId:sourceRef.recordId,
    rawRecord:{
     fonte_id:sourceRef.recordId,title:item.title||("Fonte bibliográfica "+id),
     institution:item.author||"Instituição de teste",publication_year:item.period||"2022",
     source_type:"Publicação institucional",url:item.url||"",
     reconciliation_status:"RECONCILED",reconciliation_reviewer:"Revisor sintético de teste",
     reconciliation_date:"2026-12-31",reconciliation_reference:"TEST-SRC-EVD"
    },
    provenance:{fields:{
     fonte_id:{sheet:"Fontes",cell:"A"+(sourceRows.length+1)},
     title:{sheet:"Fontes",cell:"B"+(sourceRows.length+1)},
     institution:{sheet:"Fontes",cell:"C"+(sourceRows.length+1)},
     publication_year:{sheet:"Fontes",cell:"D"+(sourceRows.length+1)},
     source_type:{sheet:"Fontes",cell:"E"+(sourceRows.length+1)},
     url:{sheet:"Fontes",cell:"F"+(sourceRows.length+1)}
    }}
   });
  }
  evidenceRows.push({
   sourceId,recordId:evidenceRef.recordId,
   rawRecord:{
    evidencia_id:evidenceRef.recordId,fonte_id:sourceRef.recordId,
    document_title:item.title||("Documento "+id),
    document_type:"Tabela estatística",locator:{record:id},period:item.period||"2022",
    evento_id:item.eventId||"event-1",catalog_id:item.catalogId||"catalog-1",
    notes:item.notes||"Limitação de teste",
    reconciliation_status:"RECONCILED",reconciliation_reviewer:"Revisor sintético de teste",
    reconciliation_date:"2026-12-31",reconciliation_reference:"TEST-SRC-EVD"
   },
   provenance:{fields:{
    evidencia_id:{sheet:"Evidencias",cell:"A"+(evidenceRows.length+1)},
    fonte_id:{sheet:"Evidencias",cell:"B"+(evidenceRows.length+1)},
    document_title:{sheet:"Evidencias",cell:"C"+(evidenceRows.length+1)},
    document_type:{sheet:"Evidencias",cell:"D"+(evidenceRows.length+1)},
    locator:{sheet:"Evidencias",cell:"E"+(evidenceRows.length+1)},
    evento_id:{sheet:"Evidencias",cell:"F"+(evidenceRows.length+1)},
    catalog_id:{sheet:"Evidencias",cell:"G"+(evidenceRows.length+1)}
   }},references:{sourceRef}
  });
 }
 return {tables:{Fontes:sourceRows,Evidencias:evidenceRows}};
}
function collectInTestContext(studies,evidences,specification){
 const context={selected:true,eventId:"event-test",catalogId:"catalog-test",country:"Brasil",period:"2022"};
 const contextualStudies=studies.map(study=>({
  eventId:context.eventId,catalogId:context.catalogId,country:context.country,periodLabel:context.period,...study,
  indicatorData:(study.indicatorData||[]).map(indicator=>({
   ...indicator,
   ...(typeof indicator.evidenceId==="string"&&indicator.evidenceId.trim()
    ?{evidenceRef:{sourceId:"test-bundle",recordId:indicator.evidenceId.trim()}}:{})
  }))
 }));
 const expectedByEvidence=new Map();
 for(const study of contextualStudies)for(const indicator of study.indicatorData||[]){
  const id=indicator.evidenceId||indicator.evidenceRef?.recordId;
  if(id)expectedByEvidence.set(id,{eventId:study.eventId||context.eventId,catalogId:study.catalogId||context.catalogId});
 }
 const registryEvidence=evidences.map(item=>({...item,...(expectedByEvidence.get(item.id)||{})}));
 return require("../project-integration.js").collectIcehComponents(
  contextualStudies,evidences,specification,context,testSrcEvdRegistry(registryEvidence)
 );
}
function completeImpact(id,group){
 return {id,eventId:"event-2008",category:"PERDA_DE_PRODUCAO",description:"Registro sintético de teste",value:10,unit:"unidade de teste",period:"2008",scope:"Escopo de teste",source:"Fonte de teste",sourceUrl:"https://example.org/"+id,method:"Método de teste",limitations:"Não representa dado histórico",overlapGroup:group};
}
test("não considera zero implícito, baseline ausente ou baseline vazio como linha de base explícita",()=>{
 assert.equal(hasExplicitBaseline({value:12}),false);
 assert.equal(hasExplicitBaseline({baselineValue:null}),false);
 assert.equal(hasExplicitBaseline({baselineValue:""}),false);
 assert.equal(hasExplicitBaseline({baselineValue:0,value:2}),true);
});
test("contabiliza somente comparações com linha de base e não inventa comparações para as demais",()=>{
 const result=build({catalog:[{id:"event-1",countryData:{
  Brasil:{indicators:[
   {name:"Série A",baselineValue:100,value:80,unit:"índice",baselinePeriod:"2007",period:"2008",source:"Fonte",url:"https://example.org/a",method:"Comparação direta",limitations:"Limitação"},
   {name:"Série B",value:50,unit:"índice"}
  ]},
  Chile:{indicators:[{name:"Série C",baselineValue:0,value:5,unit:"índice",baselinePeriod:"2007",period:"2008",source:"Fonte",url:"https://example.org/c",method:"Comparação direta",limitations:"Limitação"}]}
 }}]},services);
 assert.equal(result.status,"INTEGRACAO_COM_PENDENCIAS");
 assert.equal(result.calculator.catalogCountryCount,2);
 assert.equal(result.calculator.catalogIndicatorCount,3);
 assert.equal(result.calculator.explicitBaselineCount,2);
 assert.equal(result.calculator.calculatedCount,2);
 assert.equal(result.calculator.withoutBaselineCount,1);
 assert.equal(result.calculator.pendingCount,0);
});
test("comparações com baseline mas sem metadados permanecem pendentes",()=>{
 const result=build({catalog:[{countryData:{Brasil:{indicators:[{baselineValue:100,value:90,unit:"índice"}]}}}]},services);
 assert.equal(result.calculator.explicitBaselineCount,1);
 assert.equal(result.calculator.calculatedCount,0);
 assert.equal(result.calculator.pendingCount,1);
 assert.equal(result.calculator.status,"COMPARACOES_PARCIAIS");
});
test("custos sobrepostos são sinalizados, sem soma, e continuam sem validação automática",()=>{
 const result=build({impacts:[
  completeImpact("impact-1","event-2008|escopo|2008"),
  {...completeImpact("impact-2","event-2008|escopo|2008"),category:"RECONSTRUCAO"}
 ]},services);
 assert.equal(result.impacts.recordCount,2);
 assert.equal(result.impacts.completeForReviewCount,2);
 assert.equal(result.impacts.possibleOverlapGroupCount,1);
 assert.equal(result.impacts.validated,false);
 assert.equal(Object.hasOwn(result.impacts,"total"),false);
});
test("causalidade distingue completude para revisão de validação causal",()=>{
 const result=build({events:[{id:"event-2008"}],causes:[{
  eventId:"event-2008",
  agentIdentificationStatus:"NAO_IDENTIFICADO",
  agentIdentificationNote:"A fonte não individualiza o agente.",
  action:"Ação documentada",
  mechanism:"Mecanismo descrito",
  sequence:"Sequência registrada",
  affected:"Setores afetados",
  counterfactual:"Contrafactual a revisar",
  competingFactors:"Fatores concorrentes",
  attributionMethod:"Método de atribuição",
  evidence:"Evidência registrada",
  sourceUrl:"https://example.org/causal",
  period:"2008",
  limitations:"Limitação documental"
 }]},services);
 assert.equal(result.causality.completeForReviewCount,1);
 assert.equal(result.causality.pendingCount,0);
 assert.equal(result.causality.validated,false);
 assert.equal(result.causality.status,"COMPLETO_PARA_REVISAO");
});
test("ICEH permanece bloqueado mesmo com os onze componentes preenchidos e o Painel preserva contagens de origem",()=>{
 const components=Object.fromEntries(icehIntegrity.getSpecification().components.map(item=>[item.id,{
  value:100,normalized:true,validation:"Validado",evidence:"EVD-"+item.id,
  normalizationReference:"REGRA-"+item.id,unit:"índice",period:"2022",
  source:"Fonte de teste",sourceUrl:"https://example.org/"+item.id,
  method:"Método de teste",classification:"observado",limitations:"Limitação de teste"
 }]));
 const result=build({
  events:[{id:"e1"},{id:"e2"}],
  evidences:[{id:"v1"}],
  countryStudies:[{indicatorData:[{name:"A"},{name:"B"}]}],
  master:icehIntegrity.getTrustedMasterReference(),
  icehComponents:components
 },services);
 assert.equal(result.iceh.status,"PENDENTE_REGRAS_COMPONENTE");
 assert.equal(result.iceh.score,null);
 assert.equal(result.iceh.pendingRuleComponents.length,11);
 assert.deepEqual(result.panel,{eventCount:2,evidenceCount:1,countryStudyCount:1,countryStudyIndicatorCount:2});
});
test("a integração falha de forma explícita quando uma dependência crítica está ausente",()=>{
 const result=build({}, {calculator,impactIntegrity,causalIntegrity});
 assert.equal(result.status,"BLOQUEADO_SERVICOS_AUSENTES");
 assert.deepEqual(result.missingServices,["ICEH_INTEGRITY"]);
 assert.equal(result.score,null);
});
test("entradas ausentes ou malformadas produzem contagens seguras, nunca exceção",()=>{
 const result=build({catalog:null,events:"x",impacts:null,causes:[],evidences:5,countryStudies:[{}]},services);
 assert.equal(result.calculator.catalogIndicatorCount,0);
 assert.equal(result.panel.eventCount,0);
 assert.equal(result.panel.evidenceCount,0);
 assert.equal(result.panel.countryStudyCount,1);
 assert.equal(result.panel.countryStudyIndicatorCount,0);
});

test("a violação do bloqueio ICEH é exposta como falha e nunca propaga score",()=>{
 const unsafeIceh={...icehIntegrity,
  evaluate(){return {status:"CALCULADO",score:75,pendingRuleComponents:[],missingComponents:[],invalidComponents:[]};}
 };
 const result=build({master:icehIntegrity.getTrustedMasterReference()},{
  ...services,icehIntegrity:unsafeIceh
 });
 assert.equal(result.iceh.status,"BLOQUEIO_ICEH_NAO_PRESERVADO");
 assert.equal(result.iceh.gatePreserved,false);
 assert.equal(result.iceh.score,null);
});

test("score ICEH calculado com referência-mestre não confiável é bloqueado pela integração",()=>{
 const untrustedMaster={version:"ICEH-MESTRE-1.0",authority:"outro-registro",documentBlobSha1:"hash-divergente",sourceUrl:"https://example.org/other-master"};
 const untrustedIceh={
  ...icehIntegrity,
  getSpecification(){return {...icehIntegrity.getSpecification(),calculationEnabled:true};},
  isTrustedMaster(){return false;},
  evaluate(){return {status:"CALCULADO",score:75,pendingRuleComponents:[],missingComponents:[],invalidComponents:[]};}
 };
 const result=build({master:untrustedMaster},{...services,icehIntegrity:untrustedIceh});
 assert.equal(result.iceh.status,"BLOQUEIO_ICEH_NAO_PRESERVADO");
 assert.equal(result.iceh.score,null);
 assert.equal(result.iceh.gatePreserved,false);
 assert.equal(result.iceh.masterTrusted,false);
 assert.equal(result.iceh.specificationMatchesMaster,false);
});
test("score ICEH calculado com especificação-mestre divergente é bloqueado",()=>{
 const inconsistentSpec={
  ...icehIntegrity,
  getSpecification(){return {...icehIntegrity.getSpecification(),calculationEnabled:true,masterDocumentBlobSha1:"hash-divergente"};},
  evaluate(){return {status:"CALCULADO",score:65.5,pendingRuleComponents:[],missingComponents:[],invalidComponents:[]};}
 };
 const result=build({master:icehIntegrity.getTrustedMasterReference()},{...services,icehIntegrity:inconsistentSpec});
 assert.equal(result.iceh.status,"BLOQUEIO_ICEH_NAO_PRESERVADO");
 assert.equal(result.iceh.score,null);
 assert.equal(result.iceh.gatePreserved,false);
 assert.equal(result.iceh.masterTrusted,true);
 assert.equal(result.iceh.specificationMatchesMaster,false);
});
test("regra reconciliada com dados ausentes mantém o ICEH bloqueado sem score",()=>{
 const pendingDataIceh={...icehIntegrity,
  evaluate(){return {status:"PENDENTE_DADOS",score:null,pendingRuleComponents:[],missingComponents:["R1","R2","R3","R4","R5","F1","F2","F3","F4","F5","F6"],invalidComponents:[]};}
 };
 const result=build({}, {...services,icehIntegrity:pendingDataIceh});
 assert.equal(result.iceh.status,"PENDENTE_DADOS");
 assert.equal(result.iceh.gatePreserved,true);
 assert.equal(result.iceh.score,null);
 assert.equal(result.iceh.missingComponents.length,11);
});
test("score ICEH só atravessa a integração quando o motor declara cálculo válido e nenhuma pendência",()=>{
 const calculatedIceh={...icehIntegrity,
  getSpecification(){return {...icehIntegrity.getSpecification(),calculationEnabled:true};},
  evaluate(){return {status:"CALCULADO",score:65.5,pendingRuleComponents:[],missingComponents:[],invalidComponents:[]};}
 };
 const result=build({}, {...services,icehIntegrity:calculatedIceh});
 assert.equal(result.iceh.status,"CALCULADO");
 assert.equal(result.iceh.gatePreserved,true);
 assert.equal(result.iceh.score,65.5);
});

test("ICEH aceita somente componente explicitamente marcado e evidência vinculada por ID",()=>{
 const spec=icehIntegrity.getSpecification();
 const studies=[{id:"study-1",periodLabel:"2022",indicatorData:[
  {name:"Crédito privado",icehComponent:"F1",value:10,unit:"%",period:"2022",evidenceId:"ev-1",method:"Série oficial",classification:"observado",limitations:"Cobertura parcial"},
  {name:"Nome parecido com crédito",value:20,unit:"%",period:"2022"}
 ]}];
 const evidences=[{id:"ev-1",author:"Instituição",url:"https://example.org/source",notes:"Limitação da fonte"}];
 const extracted=collectInTestContext(studies,evidences,spec);
 assert.equal(extracted.matchedCount,1);
 assert.equal(extracted.components.F1.evidence,"ev-1");
 assert.equal(extracted.components.F1.source,"Instituição");
 assert.equal(extracted.components.F1.validation,"Pendente");
 assert.equal(extracted.missing.length,10);
});
test("ICEH rejeita evidência ausente e múltiplas candidaturas para o mesmo componente",()=>{
 const spec=icehIntegrity.getSpecification();
 const studies=[{indicatorData:[
  {icehComponent:"R1",value:1,unit:"u",period:"2022",evidenceId:"missing",method:"m",limitations:"l"},
  {icehComponent:"F2",value:2,unit:"u",period:"2022",evidenceId:"ev-2",method:"m",limitations:"l"},
  {icehComponent:"F2",value:3,unit:"u",period:"2022",evidenceId:"ev-2",method:"m",limitations:"l"}
 ]}];
 const extracted=collectInTestContext(studies,[{id:"ev-2",author:"Fonte",url:"https://example.org/2",notes:"Limite"}],spec);
 assert.equal(extracted.matchedCount,0);
 assert.equal(extracted.missing.length,11);
 assert.equal(extracted.rejected.length,2);
});

test("ICEH não aceita URL solta no indicador como substituta da URL da evidência vinculada",()=>{
 const spec=icehIntegrity.getSpecification();
 const studies=[{indicatorData:[{
  icehComponent:"R2",value:5,unit:"índice",period:"2022",evidenceId:"ev-sem-url",
  url:"https://example.org/solta",method:"Método",limitations:"Limite"
 }]}];
 const evidences=[{id:"ev-sem-url",author:"Fonte sem URL",notes:"Registro incompleto"}];
 const extracted=collectInTestContext(studies,evidences,spec);
 assert.equal(extracted.matchedCount,0);
 assert.equal(extracted.missing.includes("R2"),true);
 assert.equal(extracted.rejected[0].reason,"SRC_EVD_RECONCILIATION_BLOCKED");
 assert.ok(extracted.rejected[0].fields.includes("BIBLIOGRAPHIC_URL_OR_DOI_MISSING"));
});

test("ICEH rejeita IDs de evidência duplicados em vez de escolher um registro silenciosamente",()=>{
 const spec=icehIntegrity.getSpecification();
 const studies=[{indicatorData:[{
  icehComponent:"F3",value:7,unit:"índice",period:"2022",evidenceId:"ev-duplicada",
  method:"Método",limitations:"Limite"
 }]}];
 const evidences=[
  {id:"ev-duplicada",author:"Fonte A",url:"https://example.org/a",notes:"Limite A"},
  {id:"ev-duplicada",author:"Fonte B",url:"https://example.org/b",notes:"Limite B"}
 ];
 const extracted=collectInTestContext(studies,evidences,spec);
 assert.equal(extracted.matchedCount,0);
 assert.equal(extracted.missing.includes("F3"),true);
 assert.equal(extracted.rejected[0].reason,"ID_EVIDENCIA_AMBIGUO");
});

test("ICEH aceita o campo componentId apenas com identificador exato do catálogo",()=>{
 const spec=icehIntegrity.getSpecification();
 const studies=[{indicatorData:[
  {componentId:"R4",value:4,unit:"índice",period:"2022",evidenceId:"ev-r4",method:"Método",limitations:"Limite"},
  {componentId:"R-4",value:9,unit:"índice",period:"2022",evidenceId:"ev-r4",method:"Método",limitations:"Limite"}
 ]}];
 const evidences=[{id:"ev-r4",author:"Fonte",url:"https://example.org/r4",notes:"Limite"}];
 const extracted=collectInTestContext(studies,evidences,spec);
 assert.equal(extracted.matchedCount,1);
 assert.equal(extracted.components.R4.evidence,"ev-r4");
 assert.equal(extracted.missing.includes("R4"),false);
});

test("ICEH rejeita URLs de evidência com esquemas inseguros, credenciais ou formato inválido",()=>{
 const spec=icehIntegrity.getSpecification();
 const cases=[
  {id:"ev-js",url:"javascript:alert(1)"},
  {id:"ev-data",url:"data:text/html,teste"},
  {id:"ev-bad",url:"https://"},
  {id:"ev-cred",url:"https://usuario:senha@example.org/fonte"}
 ];
 for(const evidence of cases){
  const studies=[{indicatorData:[{
   icehComponent:"R5",value:1,unit:"índice",period:"2022",evidenceId:evidence.id,
   method:"Método",limitations:"Limite"
  }]}];
  const extracted=collectInTestContext(
   studies,[{...evidence,author:"Fonte",notes:"Limitação"}],spec
  );
  assert.equal(extracted.matchedCount,0,evidence.id);
  assert.equal(extracted.rejected[0].reason,"SRC_EVD_RECONCILIATION_BLOCKED",evidence.id);
  assert.ok(extracted.rejected[0].fields.includes("BIBLIOGRAPHIC_URL_OR_DOI_MISSING"),evidence.id);
  }
});
test("ICEH bloqueia fontes com URL exata compartilhada mesmo quando título e ano divergem",()=>{
 const spec=icehIntegrity.getSpecification();
 const studies=[{indicatorData:[{
  icehComponent:"F1",value:10,unit:"%",period:"2022",evidenceId:"ev-url-a",
  method:"Método documentado",limitations:"Limite"
 }]}];
 const evidences=[
  {id:"ev-url-a",title:"Relatório estatístico A",author:"Instituição A",period:"2022",
   url:"https://example.org/shared-report?utm_source=origem-a",notes:"Limite A"},
  {id:"ev-url-b",title:"Boletim estatístico B",author:"Instituição B",period:"2023",
   url:"https://example.org/shared-report",notes:"Limite B"}
 ];
 const extracted=collectInTestContext(studies,evidences,spec);
 assert.equal(extracted.matchedCount,0);
 assert.equal(extracted.missing.includes("F1"),true);
 const rejected=extracted.rejected.find(item=>item.component==="F1");
 assert.ok(rejected);
 assert.equal(rejected.reason,"SRC_EVD_RECONCILIATION_BLOCKED");
 assert.ok(rejected.fields.includes("POSSIBLE_DUPLICATE_BIBLIOGRAPHIC_SOURCE"));
});

test("ICEH aceita URL HTTP(S) absoluta e sem credenciais no próprio registro da evidência",()=>{
 const spec=icehIntegrity.getSpecification();
 const studies=[{indicatorData:[{
  icehComponent:"R5",value:1,unit:"índice",period:"2022",evidenceId:"ev-http",
  method:"Método",limitations:"Limite"
 }]}];
 const extracted=collectInTestContext(
  studies,[{id:"ev-http",author:"Fonte",url:"https://example.org/evidencia",notes:"Limitação"}],spec
 );
 assert.equal(extracted.matchedCount,1);
 assert.equal(extracted.components.R5.sourceUrl,"https://example.org/evidencia");
});

test("a ponte ICEH isola acontecimento, país e período do contexto selecionado",()=>{
 const studies=[
  {catalogId:"catalog-1",country:"Brasil",periodLabel:"2022",indicatorData:[
   {icehComponent:"F1",value:10,unit:"%",period:"2022",evidenceId:"ev-br",evidenceRef:{sourceId:"test-bundle",recordId:"ev-br"},method:"Série oficial",classification:"observado",limitations:"Cobertura parcial"}
  ]},
  {catalogId:"catalog-2",country:"Chile",periodLabel:"2022",indicatorData:[
   {icehComponent:"F1",value:20,unit:"%",period:"2022",evidenceId:"ev-cl",evidenceRef:{sourceId:"test-bundle",recordId:"ev-cl"},method:"Série oficial",classification:"observado",limitations:"Cobertura parcial"}
  ]},
  {catalogId:"catalog-1",country:"Brasil",periodLabel:"2021",indicatorData:[
   {icehComponent:"F1",value:30,unit:"%",period:"2021",evidenceId:"ev-br",evidenceRef:{sourceId:"test-bundle",recordId:"ev-br"},method:"Série oficial",classification:"observado",limitations:"Cobertura parcial"}
  ]}
 ];
 const evidences=[
  {id:"ev-br",author:"Fonte Brasil",url:"https://example.org/br",notes:"Limite Brasil"},
  {id:"ev-cl",author:"Fonte Chile",url:"https://example.org/cl",notes:"Limite Chile"}
 ];
 const context={selected:true,eventId:"event-1",catalogId:"catalog-1",country:"Brasil",period:"2022"};
 const extracted=require("../project-integration.js").collectIcehComponents(studies,evidences,icehIntegrity.getSpecification(),context,testSrcEvdRegistry(evidences));
 assert.equal(extracted.matchedCount,1);
 assert.equal(extracted.components.F1.value,10);
 assert.equal(extracted.rejected.length,0);
 assert.equal(extracted.missing.length,10);
});

test("a ausência de contexto selecionado impede a promoção de fichas históricas de outros períodos",()=>{
 const extracted=require("../project-integration.js").collectIcehComponents(
  [{catalogId:"catalog-1",country:"Brasil",periodLabel:"2022",indicatorData:[
   {icehComponent:"R1",value:99,unit:"%",period:"2022",evidenceId:"ev-1",method:"Método",classification:"observado",limitations:"Limite"}
  ]}],
  [{id:"ev-1",author:"Fonte",url:"https://example.org/ev-1",notes:"Limite"}],
  icehIntegrity.getSpecification(),
  {selected:false}
 );
 assert.equal(extracted.matchedCount,0);
 assert.equal(extracted.missing.length,11);
});

test("a ponte preserva o ID e os metadados metodológicos explícitos da evidência histórica",()=>{
 const indicator={
  icehComponent:"F2",value:1,normalized:false,validation:"Pendente",evidenceId:"ev-meta",
  evidenceLocator:"Tabela 4, linha 8",normalizationReference:"REGRA-F2",unit:"índice",period:"2022",
  method:"Método documentado",classification:"observado",limitations:"Limitação",
  ruleDefinition:"Definição registrada",universe:"Universo delimitado",indicatorId:"SERIE-F2",
  vintage:"vintage 2022",frequency:"anual",direction:"crescente",
  transformation:"transformação documentada",normalizationFormula:"fórmula documentada",
  scale:"0 a 100",limits:"limites documentados",outlierPolicy:"regra de extremos",
  missingDataPolicy:"regra de faltantes",inputHash:"sha256:entrada",
  calculationAuthor:"Autor",technicalReviewer:"Revisor técnico",methodologicalReviewer:"Revisor metodológico",
  reproductionReference:"memoria/F2",testReference:"teste/F2",responsibleApprover:"Aprovador",
  approvalDate:"2026-12-21",approvalVersion:"1.0",approvalReference:"aprovacao/F2"
 };
 indicator.evidenceRef={sourceId:"test-bundle",recordId:"ev-meta"};
 const legacyEvidence=[{id:"ev-meta",author:"Instituição",url:"https://example.org/evidence",notes:"Limitação"}];
 const extracted=require("../project-integration.js").collectIcehComponents(
  [{catalogId:"catalog-1",country:"Brasil",periodLabel:"2022",indicatorData:[indicator]}],
  legacyEvidence,
  icehIntegrity.getSpecification(),
  {selected:true,eventId:"event-1",catalogId:"catalog-1",country:"Brasil",period:"2022"},
  testSrcEvdRegistry(legacyEvidence)
 );
 const row=extracted.components.F2;
 assert.equal(row.evidenceId,"ev-meta");
 assert.equal(row.evidence,"ev-meta");
 assert.equal(row.evidenceLocator,"Tabela 4, linha 8");
 assert.equal(row.direction,"crescente");
 assert.equal(row.approvalReference,"aprovacao/F2");
 assert.equal(row.validation,"Pendente");
 assert.equal(row.normalized,false);
});

test("a contagem do Painel inclui candidatos selecionados só quando o ID aponta para uma evidência única",()=>{
 const candidate={value:1,evidence:"ev-candidate",evidenceId:"ev-candidate",normalized:false,validation:"Pendente"};
 const unique=build({
  evidences:[{id:"ev-candidate",title:"Evidência cadastrada"}],
  icehContext:{selected:false},
  icehComponents:{R1:candidate}
 },services);
 assert.equal(unique.iceh.linkedEvidenceComponentCount,0);
 assert.equal(unique.iceh.score,null);
 const duplicate=build({
  evidences:[{id:"ev-candidate",title:"Evidência A"},{id:"ev-candidate",title:"Evidência B"}],
  icehContext:{selected:false},
  icehComponents:{R1:candidate}
 },services);
 assert.equal(duplicate.iceh.linkedEvidenceComponentCount,0);
 assert.equal(duplicate.iceh.score,null);
});

test("candidatura manual e ficha histórica divergentes não são mescladas silenciosamente",()=>{
 const data={
  catalog:[],countryStudies:[{catalogId:"catalog-1",country:"Brasil",periodLabel:"2022",indicatorData:[
   {icehComponent:"F1",value:10,unit:"%",period:"2022",evidenceId:"ev-1",evidenceRef:{sourceId:"test-bundle",recordId:"ev-1"},method:"Método histórico",classification:"observado",limitations:"Limite"}
  ]}],
  evidences:[{id:"ev-1",author:"Fonte",url:"https://example.org/ev-1",notes:"Limite"}],
  srcEvdRegistry:testSrcEvdRegistry([{id:"ev-1",author:"Fonte",url:"https://example.org/ev-1",notes:"Limite"}]),
  icehContext:{selected:true,eventId:"event-1",catalogId:"catalog-1",country:"Brasil",period:"2022"},
  icehComponents:{F1:{value:11,evidence:"ev-1",evidenceId:"ev-1",evidenceRef:{sourceId:"test-bundle",recordId:"ev-1"},unit:"%",period:"2022",sourceUrl:"https://example.org/ev-1",method:"Método manual",normalizationReference:"REGRA-F1",normalized:false,validation:"Pendente"}}
 };
 const result=build(data,services);
 assert.equal(result.iceh.score,null);
 assert.ok(result.iceh.missingComponents.includes("F1"));
 const conflict=result.iceh.rejectedCandidates.find(item=>item.component==="F1");
 assert.ok(conflict);
 assert.equal(conflict.reason,"CANDIDATO_E_FICHA_HISTORICA_DIVERGENTES");
 assert.ok(conflict.fields.includes("value"));
 assert.ok(conflict.fields.includes("method"));
 assert.equal(result.iceh.linkedEvidenceComponentCount,0);
});

test("candidatura manual consistente complementa metadados sem esconder evidência histórica",()=>{
 const data={
  countryStudies:[{catalogId:"catalog-1",country:"Brasil",periodLabel:"2022",indicatorData:[
   {icehComponent:"F1",value:10,unit:"%",period:"2022",evidenceId:"ev-1",evidenceRef:{sourceId:"test-bundle",recordId:"ev-1"},method:"Método documentado",classification:"observado",limitations:"Limite"}
  ]}],
  evidences:[{id:"ev-1",author:"Fonte",url:"https://example.org/ev-1",notes:"Limite"}],
  srcEvdRegistry:testSrcEvdRegistry([{id:"ev-1",author:"Fonte",url:"https://example.org/ev-1",notes:"Limite"}]),
  icehContext:{selected:true,eventId:"event-1",catalogId:"catalog-1",country:"Brasil",period:"2022"},
  icehComponents:{F1:{value:10,evidence:"ev-1",evidenceId:"ev-1",evidenceRef:{sourceId:"test-bundle",recordId:"ev-1"},unit:"%",period:"2022",sourceUrl:"https://example.org/ev-1",method:"Método documentado",normalizationReference:"REGRA-F1",normalized:false,validation:"Pendente"}}
 };
 const result=build(data,services);
 assert.equal(result.iceh.score,null);
 assert.equal(result.iceh.rejectedCandidates.length,0);
 assert.equal(result.iceh.linkedEvidenceComponentCount,1);
});



test("a ausência de contexto ICEH falha fechada e não promove ficha histórica",()=>{
 const studies=[{catalogId:"catalog-1",country:"Brasil",periodLabel:"2022",indicatorData:[
  {icehComponent:"F1",value:99,unit:"%",period:"2022",evidenceId:"ev-no-context",method:"Método",limitations:"Limite"}
 ]}];
 const evidences=[{id:"ev-no-context",author:"Fonte",url:"https://example.org/no-context",notes:"Limite"}];
 const direct=require("../project-integration.js").collectIcehComponents(
  studies,evidences,icehIntegrity.getSpecification()
 );
 assert.equal(direct.matchedCount,0);
 assert.equal(direct.missing.length,11);
 const integrated=build({countryStudies:studies,evidences},services);
 assert.equal(integrated.iceh.score,null);
 assert.equal(integrated.iceh.linkedEvidenceComponentCount,0);
 assert.ok(integrated.iceh.missingComponents.includes("F1"));
});

test("a ficha com eventId divergente não entra só por compartilhar catalogId",()=>{
 const studies=[{
  eventId:"event-2",catalogId:"catalog-1",country:"Brasil",periodLabel:"2022",
  indicatorData:[{icehComponent:"F1",value:99,unit:"%",period:"2022",evidenceId:"ev-other",method:"Método",limitations:"Limite"}]
 }];
 const evidences=[{id:"ev-other",author:"Fonte",url:"https://example.org/ev-other",notes:"Limite"}];
 const context={selected:true,eventId:"event-1",catalogId:"catalog-1",country:"Brasil",period:"2022"};
 const extracted=require("../project-integration.js").collectIcehComponents(
  studies,evidences,icehIntegrity.getSpecification(),context
 );
 assert.equal(extracted.matchedCount,0);
 assert.equal(extracted.missing.includes("F1"),true);
});

test("ficha legada sem eventId e sem reconciliação SRC/EVD não é promovida pelo catalogId",()=>{
 const studies=[{
  catalogId:"catalog-1",country:"Brasil",periodLabel:"2022",
  indicatorData:[{icehComponent:"F1",value:10,unit:"%",period:"2022",evidenceId:"ev-legacy",method:"Método",limitations:"Limite"}]
 }];
 const evidences=[{id:"ev-legacy",author:"Fonte",url:"https://example.org/ev-legacy",notes:"Limite"}];
 const context={selected:true,eventId:"event-1",catalogId:"catalog-1",country:"Brasil",period:"2022"};
 const extracted=require("../project-integration.js").collectIcehComponents(
  studies,evidences,icehIntegrity.getSpecification(),context
 );
 assert.equal(extracted.matchedCount,0);
 assert.equal(extracted.missing.includes("F1"),true);
});


test("eventId explicitamente vazio ou nulo não ativa fallback por catalogId",()=>{
 const context={selected:true,eventId:"event-1",catalogId:"catalog-1",country:"Brasil",period:"2022"};
 for(const explicitEventId of ["",null,undefined]){
  const studies=[{
   eventId:explicitEventId,catalogId:"catalog-1",country:"Brasil",periodLabel:"2022",
   indicatorData:[{icehComponent:"F1",value:99,unit:"%",period:"2022",evidenceId:"ev-invalid",method:"Método",limitations:"Limite"}]
  }];
  const evidences=[{id:"ev-invalid",author:"Fonte",url:"https://example.org/ev-invalid",notes:"Limite"}];
  const extracted=require("../project-integration.js").collectIcehComponents(
   studies,evidences,icehIntegrity.getSpecification(),context
  );
  assert.equal(extracted.matchedCount,0);
  assert.equal(extracted.missing.includes("F1"),true);
 }
});


test("auditoria de evidências: confirma vínculos únicos entre ficha nacional, candidatura e registro documental",()=>{
 const audit=require("../project-integration.js").auditEvidenceReferences(
  [{eventId:"event-1",catalogId:"catalog-1",indicatorData:[
   {icehComponent:"F1",evidenceId:"ev-1"}
  ]}],
  [{id:"ev-1",eventId:"event-1",catalogId:"catalog-1"},{id:"ev-unused"}],
  [{eventId:"event-1",evidenceId:"ev-1"}]
 );
 assert.equal(audit.status,"REFERENCIAS_EVIDENCIA_CONSISTENTES");
 assert.equal(audit.checkedReferenceCount,2);
 assert.equal(audit.duplicateEvidenceIds.length,0);
 assert.equal(audit.unreferencedEvidenceCount,1);
 assert.equal(audit.issues.length,0);
});

test("auditoria de evidências: referências ausentes e inexistentes ficam pendentes sem apagar registros",()=>{
 const audit=require("../project-integration.js").auditEvidenceReferences(
  [{indicatorData:[{icehComponent:"R1"}]}],
  [{id:"ev-available"}],
  [{evidenceId:"ev-missing"}]
 );
 assert.equal(audit.status,"PENDENTE_REFERENCIAS_EVIDENCIA");
 assert.deepEqual(audit.issues.map(item=>item.reason),[
  "EVIDENCE_ID_AUSENTE","EVIDENCIA_INEXISTENTE"
 ]);
 assert.equal(audit.evidenceCount,1);
 assert.equal(audit.unreferencedEvidenceCount,1);
});

test("auditoria de evidências: IDs documentais duplicados não são escolhidos automaticamente",()=>{
 const audit=require("../project-integration.js").auditEvidenceReferences(
  [{indicatorData:[{icehComponent:"F2",evidenceId:"ev-duplicate"}]}],
  [{id:"ev-duplicate"},{id:"ev-duplicate"}],
  []
 );
 assert.equal(audit.status,"PENDENTE_REFERENCIAS_EVIDENCIA");
 assert.deepEqual(audit.duplicateEvidenceIds,["ev-duplicate"]);
 assert.equal(audit.issues[0].reason,"EVIDENCIA_AMBIGUA");
});

test("auditoria de evidências: divergência de acontecimento entre registro e fonte é sinalizada",()=>{
 const audit=require("../project-integration.js").auditEvidenceReferences(
  [],
  [{id:"ev-1",eventId:"event-source"}],
  [{evidenceId:"ev-1",eventId:"event-record"}]
 );
 assert.equal(audit.status,"PENDENTE_REFERENCIAS_EVIDENCIA");
 assert.equal(audit.issues[0].reason,"EVENTO_DA_EVIDENCIA_DIVERGENTE");
});


test("auditoria documental: metadados completos e URL HTTP(S) válida são contabilizados",()=>{
 const audit=require("../project-integration.js").auditEvidenceMetadata([
  {id:"ev-complete",title:"Relatório oficial",author:"Instituição",period:"2022",url:"https://example.org/report",notes:"Tabela 2",kind:"Fonte primária"}
 ]);
 assert.equal(audit.status,"METADADOS_DOCUMENTAIS_COMPLETOS");
 assert.equal(audit.recordCount,1);
 assert.equal(audit.completeCount,1);
 assert.equal(audit.incompleteCount,0);
 assert.equal(audit.validUrlCount,1);
 assert.equal(audit.issues.length,0);
});

test("auditoria documental: campos ausentes e URL inválida permanecem pendentes",()=>{
 const audit=require("../project-integration.js").auditEvidenceMetadata([
  {id:"ev-incomplete",title:"Documento",kind:"Fonte primária",author:"Instituição",period:"",url:"javascript:alert(1)",notes:""}
 ]);
 assert.equal(audit.status,"PENDENTE_METADADOS_DOCUMENTAIS");
 assert.equal(audit.completeCount,0);
 assert.equal(audit.incompleteCount,1);
 assert.equal(audit.validUrlCount,0);
 assert.deepEqual(audit.issues[0].missingFields,["period","url"]);
});

test("auditoria documental: tipo genérico não é confundido com fonte classificada",()=>{
 const audit=require("../project-integration.js").auditEvidenceMetadata([
  {id:"ev-generic",title:"Documento",author:"Instituição",period:"2022",url:"https://example.org/doc",notes:"Observação",kind:"Registro / evidência"}
 ]);
 assert.equal(audit.status,"PENDENTE_METADADOS_DOCUMENTAIS");
 assert.equal(audit.completeCount,1);
 assert.equal(audit.incompleteCount,0);
 assert.equal(audit.issues[0].reason,"TIPO_DOCUMENTAL_GENERICO_PENDENTE");
});

test("auditoria documental: coleção vazia não inventa documentos nem pendências",()=>{
 const audit=require("../project-integration.js").auditEvidenceMetadata([]);
 assert.equal(audit.status,"METADADOS_DOCUMENTAIS_COMPLETOS");
 assert.equal(audit.recordCount,0);
 assert.equal(audit.completeCount,0);
 assert.equal(audit.issues.length,0);
});


test("auditoria documental: respeita os quatro campos da ficha de qualidade existente",()=>{
 const audit=require("../project-integration.js").auditEvidenceMetadata([
  {id:"ev-legacy",kind:"Fonte secundária",author:"Instituição",period:"2020",url:"https://example.org/source"}
 ]);
 assert.equal(audit.status,"METADADOS_DOCUMENTAIS_COMPLETOS");
 assert.equal(audit.completeCount,1);
 assert.equal(audit.issues.length,0);
});


test("build integrado expõe auditoria documental sem promover evidência a score ICEH",()=>{
 const result=build({
  evidences:[{
   id:"ev-panel",kind:"Fonte primária",author:"Instituição",period:"2021",
   url:"https://example.org/panel",title:"Relatório",notes:"Tabela"
  }],
  icehContext:{selected:false}
 },services);
 assert.equal(result.evidenceMetadata.status,"METADADOS_DOCUMENTAIS_COMPLETOS");
 assert.equal(result.evidenceMetadata.completeCount,1);
 assert.equal(result.evidenceMetadata.pendingCount,0);
 assert.equal(result.iceh.score,null);
});


test("auditoria de evidências: registros sem ID próprio são pendências, sem gerar identificadores",()=>{
 const evidences=[
  {id:"ev-valid",author:"Instituição",url:"https://example.org/valid"},
  {author:"Documento legado",url:"https://example.org/legacy"},
  {id:"   ",author:"Documento sem ID",url:"https://example.org/no-id"}
 ];
 const audit=require("../project-integration.js").auditEvidenceReferences([],evidences,[]);
 assert.equal(audit.status,"PENDENTE_REFERENCIAS_EVIDENCIA");
 assert.deepEqual(audit.invalidEvidenceIds,[1,2]);
 assert.equal(audit.invalidEvidenceIdCount,2);
 assert.deepEqual(audit.issues.map(item=>item.reason),[
  "ID_EVIDENCIA_AUSENTE","ID_EVIDENCIA_AUSENTE"
 ]);
 assert.equal(evidences[1].id,undefined);
 assert.equal(evidences[2].id,"   ");
});


test("ICEH rejeita ID de evidência vazio ou ausente antes de formar componente",()=>{
 const spec=icehIntegrity.getSpecification();
 const studies=[{indicatorData:[
  {icehComponent:"R3",value:10,unit:"índice",period:"2022",evidenceId:"   ",method:"Método",limitations:"Limite"},
  {icehComponent:"F4",value:20,unit:"%",period:"2022",method:"Método",limitations:"Limite"}
 ]}];
 const evidences=[
  {id:"   ",author:"Fonte sem ID",url:"https://example.org/blank",notes:"Limite"},
  {id:"ev-valid",author:"Fonte válida",url:"https://example.org/valid",notes:"Limite"}
 ];
 const extracted=collectInTestContext(studies,evidences,spec);
 assert.equal(extracted.matchedCount,0);
 assert.equal(extracted.missing.includes("R3"),true);
 assert.equal(extracted.missing.includes("F4"),true);
 assert.deepEqual(extracted.rejected.map(item=>item.reason),[
  "ID_EVIDENCIA_AUSENTE","ID_EVIDENCIA_AUSENTE"
 ]);
});


test("build integrado audita referências de icehComponents além das candidaturas e fichas",()=>{
 const result=build({
  evidences:[{id:"ev-present"}],
  icehComponents:{
   R1:{evidenceId:"ev-missing"},
   R2:{value:10}
  },
  icehContext:{selected:false}
 },services);
 assert.equal(result.evidenceReferences.status,"PENDENTE_REFERENCIAS_EVIDENCIA");
 assert.deepEqual(result.evidenceReferences.issues.map(item=>item.reason),[
  "EVIDENCIA_INEXISTENTE","EVIDENCE_ID_AUSENTE"
 ]);
 assert.equal(result.iceh.score,null);
});

test("auditoria integrada bloqueia registro causal sem evento identificável",()=>{
 const result=build({
  events:[{id:"event-2008"}],
  causes:[{action:"Ação sem vínculo explícito",mechanism:"Mecanismo",evidence:"Registro",sourceUrl:"https://example.org/cause",period:"2008",limitations:"Vínculo pendente"}]
 },services);
 assert.equal(result.eventReferences.status,"PENDENTE_REFERENCIAS_EVENTO");
 assert.ok(result.eventReferences.issues.some(issue=>issue.kind==="CAUSALIDADE"&&issue.reason==="EVENT_ID_AUSENTE"));
 assert.equal(result.causality.validated,false);
 assert.equal(result.iceh.score,null);
});
