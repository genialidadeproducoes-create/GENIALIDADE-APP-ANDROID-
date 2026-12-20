"use strict";
(function(root){
 const REQUIRED=["agentIdentificationStatus","action","mechanism","sequence","affected","counterfactual","competingFactors","attributionMethod","evidence","sourceUrl","period","limitations"];
 const ATTRIBUTION_STATUSES=Object.freeze([
  "IDENTIFICADO",
  "MULTIPLOS_AGENTES",
  "NAO_IDENTIFICADO",
  "EM_APURACAO"
 ]);
 function validUrl(value){
  try{const u=new URL(String(value||""));return u.protocol==="https:"||u.protocol==="http:";}catch(_){return false;}
 }
 function assess(record){
  const x=record&&typeof record==="object"?record:{};
  const missing=REQUIRED.filter(key=>{
   if(key==="sourceUrl")return !validUrl(x.sourceUrl);
   if(key==="agentIdentificationStatus")return !ATTRIBUTION_STATUSES.includes(x.agentIdentificationStatus);
   return typeof x[key]!=="string"||!x[key].trim();
  });
  if(x.agentIdentificationStatus==="IDENTIFICADO"){
   if(typeof x.agent!=="string"||!x.agent.trim())missing.push("agent");
   if(typeof x.agentRole!=="string"||!x.agentRole.trim())missing.push("agentRole");
  }else if(ATTRIBUTION_STATUSES.includes(x.agentIdentificationStatus)){
   if(typeof x.agentIdentificationNote!=="string"||!x.agentIdentificationNote.trim())missing.push("agentIdentificationNote");
   if(typeof x.agent==="string"&&x.agent.trim())missing.push("agent_conflita_com_estado_nao_individualizado");
   if(typeof x.agentRole==="string"&&x.agentRole.trim())missing.push("agentRole_conflita_com_estado_nao_individualizado");
  }
  const uniqueMissing=[...new Set(missing)];
  const readyForReview=uniqueMissing.length===0;
  const attributionReady=readyForReview&&x.agentIdentificationStatus==="IDENTIFICADO";
  const pendingAgentAssociations=readyForReview&&x.agentIdentificationStatus==="MULTIPLOS_AGENTES";
  return {
   status:readyForReview?"COMPLETO_PARA_REVISAO":"PENDENTE",
   missing:uniqueMissing,
   readyForReview,
   attributionReady,
   pendingAgentAssociations,
   agentIdentificationStatus:ATTRIBUTION_STATUSES.includes(x.agentIdentificationStatus)?x.agentIdentificationStatus:null,
   validated:false,
   note:!readyForReview
    ?"Campos incompletos. Identifique explicitamente o estado do agente; não presuma autoria quando a fonte não individualizar quem atuou."
    :x.agentIdentificationStatus==="IDENTIFICADO"
     ?"Registro completo para revisão humana. A identificação do agente ainda exige conferência da evidência; completude não valida causalidade ou responsabilidade."
     :x.agentIdentificationStatus==="MULTIPLOS_AGENTES"
      ?"Registro completo para revisão do mecanismo, mas os vínculos individuais entre evidência, agentes e papéis continuam pendentes. Não atribua a um único agente."
      :x.agentIdentificationStatus==="NAO_IDENTIFICADO"
       ?"Registro completo para revisão do mecanismo. As evidências disponíveis não individualizam o agente; mantenha a atribuição em aberto."
       :"Registro completo para revisão do mecanismo. A identificação do agente continua em apuração."
  };
 }
 root.CausalRecordIntegrity={assess,requiredFields:REQUIRED.slice(),attributionStatuses:ATTRIBUTION_STATUSES.slice()};
 if(typeof module!=="undefined"&&module.exports)module.exports=root.CausalRecordIntegrity;
})(typeof window!=="undefined"?window:globalThis);
