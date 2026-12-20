"use strict";
(function(root){
 const AGENT_STATUSES=Object.freeze([
  "IDENTIFICADO",
  "GRUPO_INSTITUICAO",
  "NAO_INDIVIDUALIZADO",
  "EM_INVESTIGACAO",
  "NAO_APLICAVEL"
 ]);
 const REQUIRED=["agentIdentificationStatus","action","mechanism","sequence","affected","counterfactual","competingFactors","attributionMethod","evidence","sourceUrl","period","limitations"];
 const AGENT_REQUIRING_DETAIL=new Set(["IDENTIFICADO","GRUPO_INSTITUICAO"]);
 function nonEmpty(value){return typeof value==="string"&&value.trim().length>0;}
 function validUrl(value){try{const u=new URL(String(value||""));return u.protocol==="https:"||u.protocol==="http:";}catch(_){return false;}}
 function assess(record){
  const x=record&&typeof record==="object"?record:{};
  const missing=REQUIRED.filter(key=>key==="sourceUrl"?!validUrl(x[key]):key==="agentIdentificationStatus"?!AGENT_STATUSES.includes(x[key]):!nonEmpty(x[key]));
  if(AGENT_REQUIRING_DETAIL.has(x.agentIdentificationStatus)&&!nonEmpty(x.agent))missing.push("agent");
  return {
   status:missing.length?"PENDENTE":"COMPLETO_PARA_REVISAO",
   missing,
   readyForReview:missing.length===0,
   validated:false,
   agentIdentificationStatus:AGENT_STATUSES.includes(x.agentIdentificationStatus)?x.agentIdentificationStatus:"NAO_CLASSIFICADO",
   note:"A identificação do agente deve refletir a fonte. Agente não individualizado é um estado válido quando declarado; completude dos campos não comprova autenticidade da fonte nem causalidade ou responsabilidade. A validação exige revisão humana documentada e evidência independente."
  };
 }
 root.CausalRecordIntegrity={assess,requiredFields:REQUIRED.slice(),agentStatuses:AGENT_STATUSES.slice()};
 if(typeof module!=="undefined"&&module.exports)module.exports=root.CausalRecordIntegrity;
})(typeof window!=="undefined"?window:globalThis);
