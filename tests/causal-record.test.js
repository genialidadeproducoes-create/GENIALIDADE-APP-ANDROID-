"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const {assess}=require("../causal-record.js");
const complete={eventId:"event-1",agent:"Banco central",action:"Decisão documentada",mechanism:"Canal de crédito",sequence:"Sequência temporal documentada",affected:"Famílias e empresas",counterfactual:"Cenário alternativo explicitado",competingFactors:"Fatores concorrentes descritos",attributionMethod:"Método de atribuição descrito",evidence:"Relatório oficial",sourceUrl:"https://example.org/report",period:"2008–2009",limitations:"Limitações conhecidas"};
test("registra completude sem declarar causalidade validada",()=>{
 const result=assess(complete);
 assert.equal(result.status,"COMPLETO_PARA_REVISAO");
 assert.equal(result.readyForReview,true);
 assert.equal(result.validated,false);
});
test("mantém pendente quando campos causais estão ausentes",()=>{
 const result=assess({...complete,counterfactual:"",attributionMethod:""});
 assert.equal(result.status,"PENDENTE");
 assert.deepEqual(result.missing,["counterfactual","attributionMethod"]);
});
test("rejeita URL de fonte fora de HTTP(S)",()=>{
 const result=assess({...complete,sourceUrl:"javascript:alert(1)"});
 assert.equal(result.status,"PENDENTE");
 assert.ok(result.missing.includes("sourceUrl"));
});

test("não força agente singular quando as evidências não o identificam",()=>{
 const result=assess({...complete,agent:""});
 assert.equal(result.status,"COMPLETO_PARA_REVISAO");
 assert.equal(result.validated,false);
 assert.ok(!result.missing.includes("agent"));
});

test("exige vínculo com um acontecimento identificado",()=>{
 const result=assess({...complete,eventId:""});
 assert.equal(result.status,"PENDENTE");
 assert.ok(result.missing.includes("eventId"));
});
