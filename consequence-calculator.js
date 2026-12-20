"use strict";
(function(root){
 function nonEmpty(value){return typeof value==="string"&&value.trim().length>0;}
 function validHttpUrl(value){
  try{const url=new URL(String(value||""));return url.protocol==="https:"||url.protocol==="http:";}catch(_){return false;}
 }
 function calculateChange(input){
  const x=input&&typeof input==="object"?input:{};
  const required=["unit","baselinePeriod","observedPeriod","source","method","limitations"];
  const missing=required.filter(key=>!nonEmpty(x[key]));
  if(!Number.isFinite(x.baseline))missing.push("baseline_numérica");
  if(!Number.isFinite(x.observed))missing.push("observed_numérica");
  if(!validHttpUrl(x.sourceUrl))missing.push("sourceUrl_http(s)");
  if(missing.length)return {status:"PENDENTE",reason:"Metadados ou valores insuficientes: "+missing.join(", "),missing};
  const absoluteChange=x.observed-x.baseline;
  const percentChange=x.baseline===0?null:(absoluteChange/x.baseline)*100;
  return {
   status:"CALCULADO",
   baseline:x.baseline,
   observed:x.observed,
   absoluteChange,
   percentChange,
   unit:x.unit,
   baselinePeriod:x.baselinePeriod,
   observedPeriod:x.observedPeriod,
   source:x.source,
   sourceUrl:x.sourceUrl,
   method:x.method,
   limitations:x.limitations,
   formula:{absolute:"observed - baseline",percent:"(observed - baseline) / baseline * 100"}
  };
 }
 root.ConsequenceCalculator={calculateChange};
 if(typeof module!=="undefined"&&module.exports)module.exports=root.ConsequenceCalculator;
})(typeof window!=="undefined"?window:globalThis);
