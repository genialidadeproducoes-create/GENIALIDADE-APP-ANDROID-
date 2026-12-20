"use strict";
(function(root){
 const REQUIRED=["eventId","action","mechanism","sequence","affected","counterfactual","competingFactors","attributionMethod","evidence","sourceUrl","period","limitations"];
 function validUrl(value){try{const u=new URL(String(value||""));return u.protocol==="https:"||u.protocol==="http:";}catch(_){return false;}}
 function assess(record){
  const x=record&&typeof record==="object"?record:{};
  const missing=REQUIRED.filter(key=>key==="sourceUrl"?!validUrl(x[key]):typeof x[key]!=="string"||!x[key].trim());
  return {
   status:missing.length?"PENDENTE":"COMPLETO_PARA_REVISAO",
   missing,
   readyForReview:missing.length===0,
   validated:false,
   note:"Completude dos campos não comprova autenticidade da fonte nem causalidade. A validação exige revisão humana e evidência independente."
  };
 }
 root.CausalRecordIntegrity={assess,requiredFields:REQUIRED.slice()};
 if(typeof module!=="undefined"&&module.exports)module.exports=root.CausalRecordIntegrity;
})(typeof window!=="undefined"?window:globalThis);
