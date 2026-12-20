"use strict";
(function(root){
 const CATEGORIES=Object.freeze([
  "DANO_FISICO_DIRETO",
  "PERDA_DE_PRODUCAO",
  "DESPESA_DE_RESPOSTA",
  "CUSTO_FISCAL",
  "RECONSTRUCAO",
  "TRANSFERENCIA_DE_CUSTO",
  "OUTRO"
 ]);
 const REQUIRED=["eventId","category","description","value","unit","period","scope","source","sourceUrl","method","limitations","overlapGroup"];
 function validUrl(value){try{const url=new URL(String(value||""));return url.protocol==="https:"||url.protocol==="http:";}catch(_){return false;}}
 function assess(record){
  const x=record&&typeof record==="object"?record:{};
  const missing=REQUIRED.filter(key=>{
   if(key==="value")return typeof x.value!=="number"||!Number.isFinite(x.value)||x.value<0;
   if(key==="sourceUrl")return !validUrl(x.sourceUrl);
   if(key==="category")return !CATEGORIES.includes(x.category);
   return typeof x[key]!=="string"||!x[key].trim();
  });
  return {status:missing.length?"PENDENTE":"COMPLETO_PARA_REVISAO",missing,validated:false,
   note:"Registro completo não comprova valor, causalidade ou ausência de sobreposição. Revisão documental obrigatória."};
 }
 function analyzeOverlap(records){
  const groups=new Map();
  for(const record of Array.isArray(records)?records:[]){
   if(!record||typeof record!=="object"||!String(record.overlapGroup||"").trim())continue;
   const key=String(record.overlapGroup).trim();
   if(!groups.has(key))groups.set(key,[]);
   groups.get(key).push(record.id||record.description||"registro sem identificador");
  }
  return [...groups.entries()].filter(([,items])=>items.length>1).map(([overlapGroup,records])=>({
   overlapGroup,records,warning:"Possível sobreposição: revisar escopo, período e relação entre os valores antes de qualquer agregação."
  }));
 }
 root.ImpactCostIntegrity={assess,analyzeOverlap,categories:CATEGORIES.slice(),requiredFields:REQUIRED.slice()};
 if(typeof module!=="undefined"&&module.exports)module.exports=root.ImpactCostIntegrity;
})(typeof window!=="undefined"?window:globalThis);
