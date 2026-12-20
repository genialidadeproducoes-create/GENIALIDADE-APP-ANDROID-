"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const {assess}=require("../causal-record.js");
const complete={
 agentIdentificationStatus:"IDENTIFICADO",
 agent:"Banco central",
 agentRole:"Autoridade monetária documentada",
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
test("registra completude sem declarar causalidade validada",()=>{
 const result=assess(complete);
 assert.equal(result.status,"COMPLETO_PARA_REVISAO");
 assert.equal(result.readyForReview,true);
 assert.equal(result.attributionReady,true);
 assert.equal(result.validated,false);
});
test("permite revisar mecanismo quando o agente não foi identificado, sem inventar autoria",()=>{
 const result=assess({
  ...complete,
  agentIdentificationStatus:"NAO_IDENTIFICADO",
  agent:"",
  agentRole:"",
  agentIdentificationNote:"A fonte descreve o mecanismo institucional, mas não individualiza o agente decisor."
 });
 assert.equal(result.status,"COMPLETO_PARA_REVISAO");
 assert.equal(result.readyForReview,true);
 assert.equal(result.attributionReady,false);
 assert.equal(result.pendingAgentAssociations,false);
 assert.deepEqual(result.missing,[]);
 assert.match(result.note,/não individualizam o agente/i);
});
test("mantém pendente a identificação de múltiplos agentes até registrar a observação de papéis e vínculos",()=>{
 const result=assess({
  ...complete,
  agentIdentificationStatus:"MULTIPLOS_AGENTES",
  agent:"",
  agentRole:"",
  agentIdentificationNote:"Há instituições públicas, financeiras e beneficiárias; os papéis e vínculos individuais precisam ser discriminados."
 });
 assert.equal(result.status,"COMPLETO_PARA_REVISAO");
 assert.equal(result.attributionReady,false);
 assert.equal(result.pendingAgentAssociations,true);
});
test("exige agente e papel quando a identificação individual é declarada",()=>{
 const result=assess({...complete,agent:"",agentRole:""});
 assert.equal(result.status,"PENDENTE");
 assert.ok(result.missing.includes("agent"));
 assert.ok(result.missing.includes("agentRole"));
});
test("não aceita nome ou papel de agente junto de estado explicitamente não individualizado",()=>{
 const result=assess({
  ...complete,
  agentIdentificationStatus:"NAO_IDENTIFICADO",
  agent:"Instituição não comprovada",
  agentRole:"Papel presumido",
  agentIdentificationNote:"A fonte não permite individualizar o agente."
 });
 assert.equal(result.status,"PENDENTE");
 assert.ok(result.missing.includes("agent_conflita_com_estado_nao_individualizado"));
 assert.ok(result.missing.includes("agentRole_conflita_com_estado_nao_individualizado"));
});
test("exige estado explícito e nota quando o agente está em apuração",()=>{
 const missingState=assess({...complete,agentIdentificationStatus:"",agent:"",agentRole:""});
 assert.ok(missingState.missing.includes("agentIdentificationStatus"));
 const missingNote=assess({...complete,agentIdentificationStatus:"EM_APURACAO",agent:"",agentRole:"",agentIdentificationNote:""});
 assert.ok(missingNote.missing.includes("agentIdentificationNote"));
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
