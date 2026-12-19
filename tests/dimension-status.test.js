"use strict";

const test=require("node:test");
const assert=require("node:assert/strict");
const {classifyDimension,validateAssessment,STATUS}=require("../dimension-status.js");

const valid=(status)=>({status,justification:"Avaliação documental registrada.",source:"Relatório metodológico",sourceUrl:"https://example.org/evidence",method:"Busca documental em fontes oficiais",reviewedAt:"2026-12-18",scope:"País e período delimitados",limitations:"Cobertura documental limitada."});

test("distingue indicador localizado, pendência de classificação e pendência de avaliação",()=>{
 const matcher=/PIB|produto/i;
 assert.equal(classifyDimension({indicators:[{name:"PIB real"}]},"macroeconomia",matcher).status,STATUS.INDICADOR_LOCALIZADO);
 const all={macroeconomia:/PIB|produto/i,emprego_renda:/emprego|salário/i};
 assert.equal(classifyDimension({indicators:[{name:"Indicador sem categoria reconhecida"}]},"macroeconomia",matcher,all).status,STATUS.PENDENTE_CLASSIFICACAO);
 assert.equal(classifyDimension({indicators:[{name:"Taxa de emprego"}]},"macroeconomia",matcher,all).status,STATUS.PENDENTE_AVALIACAO);
 assert.equal(classifyDimension({indicators:[]},"macroeconomia",matcher,all).status,STATUS.PENDENTE_AVALIACAO);
});

test("aceita os quatro estados explícitos somente com trilha documental completa",()=>{
 for(const status of [STATUS.NAO_APLICAVEL,STATUS.NAO_OBSERVADO,STATUS.NAO_LOCALIZADO,STATUS.PENDENTE_CLASSIFICACAO]){
  const record={indicators:[],dimensionAssessments:{macroeconomia:valid(status)}};
  assert.equal(classifyDimension(record,"macroeconomia",/PIB/).status,status);
 }
});

test("não transforma avaliação incompleta em ausência confirmada",()=>{
 const record={indicators:[],dimensionAssessments:{macroeconomia:{status:STATUS.NAO_OBSERVADO,justification:"Sem dados"}}};
 const result=classifyDimension(record,"macroeconomia",/PIB/);
 assert.equal(result.status,STATUS.PENDENTE_AVALIACAO);
 assert.equal(result.assessment.reason,"METADADOS_INCOMPLETOS");
});

test("rejeita URL ou data de revisão inválida",()=>{
 assert.equal(validateAssessment({...valid(STATUS.NAO_LOCALIZADO),sourceUrl:"javascript:alert(1)"}).valid,false);
 assert.equal(validateAssessment({...valid(STATUS.NAO_LOCALIZADO),reviewedAt:"2026-02-30"}).valid,false);
});

test("indicador localizado prevalece sobre uma marcação manual de ausência",()=>{
 const record={indicators:[{name:"PIB real"}],dimensionAssessments:{macroeconomia:valid(STATUS.NAO_OBSERVADO)}};
 assert.equal(classifyDimension(record,"macroeconomia",/PIB/).status,STATUS.INDICADOR_LOCALIZADO);
});
