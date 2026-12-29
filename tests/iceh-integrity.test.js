"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const ICEH=require("../iceh-integrity.js");
const master=ICEH.getTrustedMasterReference();
function completeComponent(id){
 return {
  value:100,normalized:true,validation:"Validado",
  evidence:"EVD-"+id,evidenceId:"EVD-"+id,evidenceLocator:"Tabela 1, linha 2",
  normalizationReference:"REGRA-"+id,
  unit:"índice",period:"2022",source:"Fonte documental",
  sourceUrl:"https://example.org/"+id,method:"Método documentado",
  classification:"observado",limitations:"Limitação documentada",
  ruleDefinition:"Definição operacional aprovada para teste",
  universe:"Universo delimitado para teste",indicatorId:"SERIE-"+id,vintage:"vintage teste 2022",
  frequency:"anual",direction:"Direção documentada para teste",
  transformation:"Transformação documentada para teste",
  normalizationFormula:"N(x) conforme regra de teste",scale:"0 a 100",
  limits:"Limites definidos no cenário de teste",
  outlierPolicy:"Regra de extremos documentada",missingDataPolicy:"Regra de faltantes documentada",
  inputHash:"sha256:teste",calculationAuthor:"Autor de teste",
  technicalReviewer:"Revisor técnico de teste",methodologicalReviewer:"Revisor metodológico de teste",
  reproductionReference:"memoria/calculo/"+id,testReference:"teste-reproducao/"+id,
  responsibleApprover:"Aprovador de teste",approvalDate:"2026-12-20",
  approvalVersion:"1.0",approvalReference:"aprovacao/"+id
 };
}
function allComponents(){
 const components={};
 for(const item of ICEH.getSpecification().components)components[item.id]=completeComponent(item.id);
 return components;
}
test("preserva fórmula e pesos estruturais documentados como frações exatas",()=>{
 const spec=ICEH.getSpecification();
 assert.equal(spec.formula,"ICEH = 0,5R + 0,5F");
 assert.deepEqual(spec.components.map(x=>[x.id,x.parameter]),[
  ["R1","U1"],["R2","U2"],["R3","U3"],["R4","U4"],["R5","U5"],
  ["F1","U6"],["F2","U7"],["F3","U8"],["F4","U9"],["F5","U10"],["F6","U11"]
 ]);
 assert.ok(spec.components.slice(0,5).every(x=>x.numerator===1&&x.denominator===10));
 assert.ok(spec.components.slice(5).every(x=>x.numerator===1&&x.denominator===12));
 assert.equal(5/10+6/12,1);
 assert.equal(spec.individualWeightsStatus,"PESOS_ESTRUTURAIS_DOCUMENTADOS");
 assert.equal(spec.components[0].ruleStatus,"REGRA_INDIVIDUAL_PENDENTE_DECISAO_ANTERIOR_PRESERVADA");
 assert.equal(spec.components[2].ruleStatus,"REGRA_E_MEMORIA_INDIVIDUAL_PENDENTES_IBGE_CONCLUIDO");
 assert.equal(spec.components[3].ruleStatus,"EVIDENCIA_PARCIAL_AGREGACAO_E_SCORE_NAO_REPRODUZIDOS");
});
test("reconhece a Versão-Mestre ICEH 1.0 adotada e distingue autoridade de cálculo",()=>{
 const spec=ICEH.getSpecification();
 const result=ICEH.evaluate({master,components:{}});
 assert.equal(spec.masterRegistryStatus,"VERSAO_MESTRE_1_0_ADOTADA");
 assert.equal(spec.masterDocumentBlobSha1,master.documentBlobSha1);
 assert.equal(spec.specificationId,master.version);
 assert.deepEqual(spec.componentSpecifications,[]);
 assert.equal(spec.calculationEnabled,false);
 assert.equal(result.status,"PENDENTE_REGRAS_COMPONENTE");
 assert.equal(result.score,null);
 assert.equal(result.masterVersion,"ICEH-MESTRE-1.0");
 assert.equal(result.pendingRuleComponents.length,11);
});
test("rejeita versão, autoridade, hash de conteúdo ou URL documental diferentes",()=>{
 const invalidMasters=[
  {...master,version:"ICEH-MESTRE-0.9"},
  {...master,authority:"terceiro"},
  {...master,documentBlobSha1:"0".repeat(40)},
  {...master,sourceUrl:"https://example.org/forged-master"}
 ];
 for(const candidate of invalidMasters){
  const result=ICEH.evaluate({master:candidate,components:allComponents()});
  assert.equal(result.status,"BLOQUEADO_VERSAO_MESTRE_NAO_RECONHECIDA");
  assert.equal(result.score,null);
 }
});
test("não libera score mesmo com onze entradas preenchidas enquanto as regras individuais não forem reconciliadas",()=>{
 const result=ICEH.evaluate({master,components:allComponents()});
 assert.equal(result.status,"PENDENTE_REGRAS_COMPONENTE");
 assert.equal(result.score,null);
 assert.deepEqual(result.pendingRuleComponents,["R1","R2","R3","R4","R5","F1","F2","F3","F4","F5","F6"]);
});
test("bloqueia dados com campos essenciais de reconciliação metodológica ausentes",()=>{
 const components=allComponents();
 components.F4={...completeComponent("F4"),direction:"",normalizationFormula:"",approvalReference:""};
 const result=ICEH.evaluate({master,components});
 assert.equal(result.status,"PENDENTE_REGRAS_COMPONENTE");
 assert.equal(result.score,null);
 const invalid=result.invalidComponents.find(item=>item.component==="F4");
 assert.ok(invalid.problems.includes("DIRECAO_DA_METRICA_AUSENTE"));
 assert.ok(invalid.problems.includes("FORMULA_DE_NORMALIZACAO_AUSENTE"));
 assert.ok(invalid.problems.includes("APROVACAO_DOCUMENTAL_NAO_REFERENCIADA"));
});
test("não converte componentes ausentes em zero e mantém a pendência explícita",()=>{
 const result=ICEH.evaluate({master,components:{R1:completeComponent("R1")}});
 assert.equal(result.status,"PENDENTE_REGRAS_COMPONENTE");
 assert.equal(result.score,null);
 assert.equal(result.missingComponents.length,10);
});
test("registra entradas incompletas sem promovê-las a dados válidos",()=>{
 const components=allComponents();
 components.F3={...completeComponent("F3"),sourceUrl:"javascript:alert(1)",unit:"",classification:"hipótese"};
 const result=ICEH.evaluate({master,components});
 assert.equal(result.status,"PENDENTE_REGRAS_COMPONENTE");
 assert.equal(result.score,null);
 const invalid=result.invalidComponents.find(x=>x.component==="F3");
 assert.ok(invalid.problems.includes("URL_DA_FONTE_INVALIDA"));
 assert.ok(invalid.problems.includes("UNIDADE_AUSENTE"));
 assert.ok(invalid.problems.includes("CLASSIFICACAO_NAO_ADMITIDA"));
});

test("rejeita URLs de evidência com credenciais, espaços externos ou protocolo não HTTP",()=>{
 const invalidUrls=[
  "https://usuario:senha@example.org/documento",
  " https://example.org/documento",
  "https://example.org/documento ",
  "ftp://example.org/documento",
  "https://"
 ];
 for(const sourceUrl of invalidUrls){
  const components=allComponents();
  components.F3={...components.F3,sourceUrl};
  const result=ICEH.evaluate({master,components});
  assert.equal(result.score,null);
  const invalid=result.invalidComponents.find(item=>item.component==="F3");
  assert.ok(invalid, "F3 deve ser sinalizado para URL: "+sourceUrl);
  assert.ok(invalid.problems.includes("URL_DA_FONTE_INVALIDA"));
 }
 const validComponents=allComponents();
 validComponents.F3={...validComponents.F3,sourceUrl:"https://example.org/documento"};
 const validResult=ICEH.evaluate({master,components:validComponents});
 const validF3=validResult.invalidComponents.find(item=>item.component==="F3");
 assert.ok(!validF3||!validF3.problems.includes("URL_DA_FONTE_INVALIDA"));
});

test("separa cinco resultados preliminares e discrimina as pendências dos onze componentes sem alimentar o score",()=>{
 const spec=ICEH.getSpecification();
 assert.equal(spec.preliminaryResults.length,5);
 assert.equal(spec.pendingComponents.length,11);
 assert.ok(spec.preliminaryResults.every(item=>item.status==="PRELIMINAR_NAO_VALIDADO"));
 assert.ok(spec.preliminaryResults.every(item=>typeof item.displayValue==="string"));
 assert.deepEqual(spec.preliminaryResults.map(item=>item.parameter),["U4","U6","U7","U8","U11"]);
 assert.deepEqual(spec.pendingComponents.map(item=>item.parameter),["U1","U2","U3","U4","U5","U6","U7","U8","U9","U10","U11"]);
 assert.ok(spec.pendingComponents.every(item=>item.reason.length>30));
 assert.ok(spec.pendingComponents.every(item=>item.documentaryStatus));
 assert.ok(spec.pendingComponents.every(item=>item.nextAction.length>30));
 assert.ok(spec.pendingComponents.every(item=>item.authority==="DOC-ICEH-005"&&item.reconciliation==="DOC-ICEH-006"&&item.closurePlan==="DOC-ICEH-009"));
 assert.match(spec.pendingComponents.find(item=>item.parameter==="U1").reason,/descrição individual não foi reproduzida/i);
 assert.match(spec.pendingComponents.find(item=>item.parameter==="U1").nextAction,/não atribuir indicador por semelhança/i);
 assert.match(spec.pendingComponents.find(item=>item.parameter==="U3").reason,/não redefinir a métrica nem reabrir a etapa do IBGE/i);
 assert.match(spec.pendingComponents.find(item=>item.parameter==="U3").documentaryStatus,/IBGE_CONCLUIDO/);
 assert.match(spec.pendingComponents.find(item=>item.parameter==="U4").reason,/86,88\/100 é preliminar/i);
 assert.match(spec.pendingComponents.find(item=>item.parameter==="U6").reason,/−3,1% nominal/);
 assert.match(spec.pendingComponents.find(item=>item.parameter==="U7").reason,/64,3%/);
 assert.match(spec.pendingComponents.find(item=>item.parameter==="U8").reason,/23 moedas\/39 parceiros/);
 assert.match(spec.pendingComponents.find(item=>item.parameter==="U9").reason,/SRC-F-018\/SRC-F-003/);
 assert.match(spec.pendingComponents.find(item=>item.parameter==="U10").reason,/FSI 2017 possui 14 indicadores\/quatro subíndices/);
 assert.match(spec.pendingComponents.find(item=>item.parameter==="U11").reason,/13 séries de eurobonds/);
 assert.equal(spec.ibgeTable5Status,"CONCLUIDA_NAO_REPETIR");
 assert.equal(spec.reconciliationDocument,"DOC-ICEH-006");
 assert.equal(spec.closurePlanDocument,"DOC-ICEH-009");
 assert.equal(spec.componentRuleClosureStatus,"11_REGRAS_INDIVIDUAIS_PENDENTES_OU_PARCIAIS");
 assert.equal(spec.preliminarySource.id,"DOC-ICEH-003");
 assert.equal(spec.preliminarySource.blobSha1,"9d20cacf4bd557197baf282858b3f3d6fc4df4ca");
 assert.equal(spec.preliminarySource.commitSha,"c615bbe74ad83c1251cbaa7a7471bedcebc8a8f3");
 const result=ICEH.evaluate({master,components:allComponents()});
 assert.equal(result.status,"PENDENTE_REGRAS_COMPONENTE");
 assert.equal(result.score,null);
 assert.equal(result.pendingRuleComponents.length,11);
});

test("registra a cobertura bruta do caso 2008 sem convertê-la em score",()=>{
 const coverage=ICEH.getSpecification().historicalCoverage2008;
 assert.equal(coverage.status,"DADOS_BRUTOS_ESTRUTURALMENTE_INVENTARIADOS_NAO_SCORE");
 assert.equal(coverage.workbookVersions.length,2);
 assert.deepEqual(coverage.workbookVersions,["v13.13","v14.0"]);
 assert.equal(coverage.observationCount,238);
 assert.equal(coverage.indicatorCount,19);
 assert.equal(coverage.officialScoresCalculated,0);
 assert.deepEqual(coverage.components.map(x=>[x.id,x.observations]),[["F1",16],["F2",29],["F3",48],["F4",80],["F5",5],["F6",60]]);
 assert.ok(coverage.limitations.some(x=>x.includes("exportação direta")));
 assert.equal(coverage.source.commitSha,"59e22cc133b3fb86f56360b850a9576525f77de1");
 assert.equal(coverage.source.blobSha1,"bef79efb6eaef87aab1c3a818406f2bafe0a7a01");
 const result=ICEH.evaluate({master,components:allComponents()});
 assert.equal(result.status,"PENDENTE_REGRAS_COMPONENTE");
 assert.equal(result.score,null);
});
