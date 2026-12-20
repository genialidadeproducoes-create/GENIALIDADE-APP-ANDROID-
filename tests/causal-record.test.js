"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const {assess}=require("../causal-record.js");
const complete={
 agent:"Banco central",
 agentIdentificationStatus:"IDENTIFICADO",
 action:"Decisão documentada",
 mechanism:"Canal de crédito",
 sequence:"Sequência temporal documentada",
 affected:"Famílias e empresas",
 counterfactual:"Cenário alternativo explicitado",
 competingFactors:"Fatores concorrentes descritos",
 attributionMethod:"Método de atribuição descrito",
 evidence:"Relatório oficial",
 sourceUrl:"https://example.org/report",
 period:"2008–2009",
 limitations:"Limitações conhecidas"
};
test("registro com agente identificado fica completo para revisão, nunca validado automaticamente",()=>{
 const result=assess(complete);
 assert.equal(result.status,"COMPLETO_PARA_REVISAO");
 assert.equal(result.readyForReview,true);
 assert.equal(result.validated,false);
});
test("permite grupo ou instituição identificados sem inventar pessoa responsável",()=>{
 const result=assess({...complete,agent:"Famílias tomadoras e instituições financeiras",agentIdentificationStatus:"GRUPO_INSTITUICAO"});
 assert.equal(result.status,"COMPLETO_PARA_REVISAO");
 assert.equal(result.agentIdentificationStatus,"GRUPO_INSTITUICAO");
 assert.equal(result.validated,false);
});
test("permite fonte que não individualiza agente, com estado explícito e campo de agente vazio",()=>{
 const result=assess({...complete,agent:"",agentIdentificationStatus:"NAO_INDIVIDUALIZADO"});
 assert.equal(result.status,"COMPLETO_PARA_REVISAO");
 assert.equal(result.readyForReview,true);
 assert.equal(result.missing.includes("agent"),false);
});
test("agente identificado sem nome ou referência permanece pendente",()=>{
 const result=assess({...complete,agent:"",agentIdentificationStatus:"IDENTIFICADO"});
 assert.equal(result.status,"PENDENTE");
 assert.deepEqual(result.missing,["agent"]);
});
test("registro legado sem classificação de agente não recebe status inferido automaticamente",()=>{
 const result=assess({...complete,agentIdentificationStatus:undefined});
 assert.equal(result.status,"PENDENTE");
 assert.equal(result.agentIdentificationStatus,"NAO_CLASSIFICADO");
 assert.ok(result.missing.includes("agentIdentificationStatus"));
});
test("mantém pendente quando os campos causais estão ausentes",()=>{
 const result=assess({...complete,counterfactual:"",attributionMethod:""});
 assert.equal(result.status,"PENDENTE");
 assert.deepEqual(result.missing,["counterfactual","attributionMethod"]);
});
test("rejeita URL de fonte fora de HTTP(S)",()=>{
 const result=assess({...complete,sourceUrl:"javascript:alert(1)"});
 assert.equal(result.status,"PENDENTE");
 assert.ok(result.missing.includes("sourceUrl"));
});
