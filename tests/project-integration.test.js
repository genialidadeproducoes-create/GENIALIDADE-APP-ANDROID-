"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const calculator=require("../consequence-calculator.js");
const impactIntegrity=require("../impact-cost-integrity.js");
const causalIntegrity=require("../causal-record.js");
const icehIntegrity=require("../iceh-integrity.js");
const {build,hasExplicitBaseline}=require("../project-integration.js");
const services={calculator,impactIntegrity,causalIntegrity,icehIntegrity};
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
 const result=build({causes:[{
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
 const extracted=require("../project-integration.js").collectIcehComponents(studies,evidences,spec);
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
  {icehComponent:"F2",value:2,unit:"u",period:"2022",evidenceId:"ev-2",method:"m",classification:"observado",limitations:"l"},
  {icehComponent:"F2",value:3,unit:"u",period:"2022",evidenceId:"ev-2",method:"m",classification:"observado",limitations:"l"}
 ]}];
 const extracted=require("../project-integration.js").collectIcehComponents(studies,[{id:"ev-2",author:"Fonte",url:"https://example.org/2",notes:"Limite"}],spec);
 assert.equal(extracted.matchedCount,0);
 assert.equal(extracted.missing.length,11);
 assert.equal(extracted.rejected.length,2);
});

test("ICEH não aceita URL solta no indicador como substituta da URL da evidência vinculada",()=>{
 const spec=icehIntegrity.getSpecification();
 const studies=[{indicatorData:[{
  icehComponent:"R2",value:5,unit:"índice",period:"2022",evidenceId:"ev-sem-url",
  url:"https://example.org/solta",method:"Método",classification:"observado",limitations:"Limite"
 }]}];
 const evidences=[{id:"ev-sem-url",author:"Fonte sem URL",notes:"Registro incompleto"}];
 const extracted=require("../project-integration.js").collectIcehComponents(studies,evidences,spec);
 assert.equal(extracted.matchedCount,0);
 assert.equal(extracted.missing.includes("R2"),true);
 assert.equal(extracted.rejected[0].reason,"EVIDENCIA_VINCULADA_OU_URL_AUSENTE");
});

test("ICEH rejeita IDs de evidência duplicados em vez de escolher um registro silenciosamente",()=>{
 const spec=icehIntegrity.getSpecification();
 const studies=[{indicatorData:[{
  icehComponent:"F3",value:7,unit:"índice",period:"2022",evidenceId:"ev-duplicada",
  method:"Método",classification:"observado",limitations:"Limite"
 }]}];
 const evidences=[
  {id:"ev-duplicada",author:"Fonte A",url:"https://example.org/a",notes:"Limite A"},
  {id:"ev-duplicada",author:"Fonte B",url:"https://example.org/b",notes:"Limite B"}
 ];
 const extracted=require("../project-integration.js").collectIcehComponents(studies,evidences,spec);
 assert.equal(extracted.matchedCount,0);
 assert.equal(extracted.missing.includes("F3"),true);
 assert.equal(extracted.rejected[0].reason,"ID_EVIDENCIA_AMBIGUO");
});

test("ICEH aceita o campo componentId apenas com identificador exato do catálogo",()=>{
 const spec=icehIntegrity.getSpecification();
 const studies=[{indicatorData:[
  {componentId:"R4",value:4,unit:"índice",period:"2022",evidenceId:"ev-r4",method:"Método",classification:"observado",limitations:"Limite"},
  {componentId:"R-4",value:9,unit:"índice",period:"2022",evidenceId:"ev-r4",method:"Método",limitations:"Limite"}
 ]}];
 const evidences=[{id:"ev-r4",author:"Fonte",url:"https://example.org/r4",notes:"Limite"}];
 const extracted=require("../project-integration.js").collectIcehComponents(studies,evidences,spec);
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
  const extracted=require("../project-integration.js").collectIcehComponents(
   studies,[{...evidence,author:"Fonte",notes:"Limitação"}],spec
  );
  assert.equal(extracted.matchedCount,0,evidence.id);
  assert.equal(extracted.rejected[0].reason,"URL_DA_EVIDENCIA_INVALIDA",evidence.id);
  }
});
test("ICEH aceita URL HTTP(S) absoluta e sem credenciais no próprio registro da evidência",()=>{
 const spec=icehIntegrity.getSpecification();
 const studies=[{indicatorData:[{
  icehComponent:"R5",value:1,unit:"índice",period:"2022",evidenceId:"ev-http",
  method:"Método",classification:"observado",limitations:"Limite"
 }]}];
 const extracted=require("../project-integration.js").collectIcehComponents(
  studies,[{id:"ev-http",author:"Fonte",url:"https://example.org/evidencia",notes:"Limitação"}],spec
 );
 assert.equal(extracted.matchedCount,1);
 assert.equal(extracted.components.R5.sourceUrl,"https://example.org/evidencia");
});


test("a integração ignora overrides paralelos e não confia em flags autodeclaradas de validação ou normalização",()=>{
 const study={id:"study-review-gate",periodLabel:"2022",indicatorData:[{
  icehComponent:"F1",value:10,normalized:true,validation:"Validado",
  evidenceId:"ev-review-gate",unit:"%",period:"2022",
  method:"Série oficial",classification:"observado",limitations:"Cobertura parcial"
 }]};
 const evidence={id:"ev-review-gate",author:"Instituição",url:"https://example.org/review-gate",notes:"Limitação da fonte"};
 let receivedComponents=null;
 const guardedIceh={
  ...icehIntegrity,
  evaluate(input){
   receivedComponents=input.components;
   return icehIntegrity.evaluate(input);
  }
 };
 const result=build({
  countryStudies:[study],evidences:[evidence],
  icehComponents:{
   F1:{value:999,normalized:true,validation:"Validado",evidence:"fake",
    normalizationReference:"fake",unit:"fake",period:"fake",source:"fake",
    sourceUrl:"https://attacker.example",method:"fake",classification:"observado",limitations:"fake"},
   R1:{value:888}
  }
 },{...services,icehIntegrity:guardedIceh});
 assert.deepEqual(Object.keys(receivedComponents),["F1"]);
 assert.equal(receivedComponents.F1.value,10);
 assert.equal(receivedComponents.F1.evidence,"ev-review-gate");
 assert.equal(receivedComponents.F1.validation,"Pendente");
 assert.equal(receivedComponents.F1.normalized,false);
 assert.equal(result.iceh.score,null);
 assert.equal(result.iceh.status,"PENDENTE_REGRAS_COMPONENTE");
});


test("ICEH rejeita valor não numérico, unidade vazia e classificação fora do vocabulário controlado",()=>{
 const spec=icehIntegrity.getSpecification();
 const indicators=[
  {icehComponent:"R1",value:"12",unit:"%",period:"2022",evidenceId:"ev-r1",method:"Série oficial",classification:"observado",limitations:"Cobertura parcial"},
  {icehComponent:"R2",value:12,unit:" ",period:"2022",evidenceId:"ev-r2",method:"Série oficial",classification:"observado",limitations:"Cobertura parcial"},
  {icehComponent:"R3",value:12,unit:"%",period:"2022",evidenceId:"ev-r3",method:"Série oficial",classification:"confirmado",limitations:"Cobertura parcial"}
 ];
 const evidences=indicators.map(item=>({id:item.evidenceId,author:"Instituição",url:"https://example.org/"+item.evidenceId,notes:"Limitação da fonte"}));
 const extracted=require("../project-integration.js").collectIcehComponents(
  [{periodLabel:"2022",indicatorData:indicators}],evidences,spec
 );
 assert.equal(extracted.matchedCount,0);
 assert.deepEqual(extracted.missing.slice(0,3),["R1","R2","R3"]);
 assert.deepEqual(extracted.rejected.map(item=>item.reason),[
  "VALOR_AUSENTE_OU_NAO_NUMERICO",
  "METADADOS_OBRIGATORIOS_INCOMPLETOS",
  "METADADOS_OBRIGATORIOS_INCOMPLETOS"
 ]);
});


test("ICEH rejeita ID de evidência com espaços externos e nome de fonte vazio",()=>{
 const spec=icehIntegrity.getSpecification();
 const studies=[{indicatorData:[
  {icehComponent:"R4",value:4,unit:"índice",period:"2022",evidenceId:" ev-r4 ",method:"Método",classification:"observado",limitations:"Limite"},
  {icehComponent:"F4",value:4,unit:"índice",period:"2022",evidenceId:"ev-f4",method:"Método",classification:"observado",limitations:"Limite"}
 ]}];
 const evidences=[
  {id:" ev-r4 ",author:"Fonte",url:"https://example.org/r4",notes:"Limite"},
  {id:"ev-f4",author:"   ",title:" ",url:"https://example.org/f4",notes:"Limite"}
 ];
 const extracted=require("../project-integration.js").collectIcehComponents(studies,evidences,spec);
 assert.equal(extracted.matchedCount,0);
 assert.equal(extracted.missing.includes("R4"),true);
 assert.equal(extracted.missing.includes("F4"),true);
 assert.deepEqual(extracted.rejected.map(item=>item.reason),[
  "EVIDENCIA_VINCULADA_OU_URL_AUSENTE",
  "METADADOS_OBRIGATORIOS_INCOMPLETOS"
 ]);
});
