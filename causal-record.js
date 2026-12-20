"use strict";
(function(root){
 const REQUIRED=["agentIdentificationStatus","action","mechanism","sequence","affected","counterfactual","competingFactors","attributionMethod","evidence","sourceUrl","period","limitations"];
 const ATTRIBUTION_STATUSES=Object.freeze([
  "IDENTIFICADO",
  "GRUPO_INSTITUICAO",
  "MULTIPLOS_AGENTES",
  "NAO_IDENTIFICADO",
  "EM_APURACAO",
  "NAO_APLICAVEL"
 ]);
 const ENTITY_STATUSES=new Set(["IDENTIFICADO","GRUPO_INSTITUICAO"]);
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
  if(ENTITY_STATUSES.has(x.agentIdentificationStatus)){
   if(typeof x.agent!=="string"||!x.agent.trim())missing.push("agent");
   if(typeof x.agentRole!=="string"||!x.agentRole.trim())missing.push("agentRole");
  }else if(ATTRIBUTION_STATUSES.includes(x.agentIdentificationStatus)){
   if(typeof x.agentIdentificationNote!=="string"||!x.agentIdentificationNote.trim())missing.push("agentIdentificationNote");
   if(typeof x.agent==="string"&&x.agent.trim())missing.push("agent_conflita_com_estado_sem_entidade_identificada");
   if(typeof x.agentRole==="string"&&x.agentRole.trim())missing.push("agentRole_conflita_com_estado_sem_entidade_identificada");
  }
  const uniqueMissing=[...new Set(missing)];
  const readyForReview=uniqueMissing.length===0;
  const attributionReady=readyForReview&&x.agentIdentificationStatus==="IDENTIFICADO";
  const agentEntityReady=readyForReview&&x.agentIdentificationStatus==="GRUPO_INSTITUICAO";
  const pendingAgentAssociations=readyForReview&&x.agentIdentificationStatus==="MULTIPLOS_AGENTES";
  const noteByStatus={
   IDENTIFICADO:"Registro completo para revisão humana. A identificação individual ainda exige conferência da evidência; completude não valida causalidade ou responsabilidade.",
   GRUPO_INSTITUICAO:"Grupo ou instituição identificado pela fonte, sem presumir uma pessoa física. A relação causal e o papel institucional ainda exigem revisão documental.",
   MULTIPLOS_AGENTES:"Registro completo para revisão do mecanismo, mas os vínculos individuais entre evidências, agentes e papéis continuam pendentes. Não atribua a um único agente.",
   NAO_IDENTIFICADO:"Registro completo para revisão do mecanismo. As evidências disponíveis não individualizam o agente; mantenha a atribuição em aberto.",
   EM_APURACAO:"Registro completo para revisão do mecanismo. A identificação do agente continua em apuração.",
   NAO_APLICAVEL:"O registro foi marcado como não aplicável a agente humano ou institucional. A justificativa deve permanecer explícita e sujeita a revisão."
  };
  return {
   status:readyForReview?"COMPLETO_PARA_REVISAO":"PENDENTE",
   missing:uniqueMissing,
   readyForReview,
   attributionReady,
   agentEntityReady,
   pendingAgentAssociations,
   agentIdentificationStatus:ATTRIBUTION_STATUSES.includes(x.agentIdentificationStatus)?x.agentIdentificationStatus:null,
   validated:false,
   note:!readyForReview
    ?"Campos incompletos. Identifique explicitamente o estado do agente; não presuma autoria quando a fonte não individualizar quem atuou."
    :noteByStatus[x.agentIdentificationStatus]||""
  };
 }
 root.CausalRecordIntegrity={assess,requiredFields:REQUIRED.slice(),attributionStatuses:ATTRIBUTION_STATUSES.slice()};
 if(typeof module!=="undefined"&&module.exports)module.exports=root.CausalRecordIntegrity;
})(typeof window!=="undefined"?window:globalThis);
