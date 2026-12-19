"use strict";

(function(root){
 const STATUS={
  INDICADOR_LOCALIZADO:"INDICADOR_LOCALIZADO",
  NAO_APLICAVEL:"NAO_APLICAVEL",
  NAO_OBSERVADO:"NAO_OBSERVADO",
  NAO_LOCALIZADO:"NAO_LOCALIZADO",
  PENDENTE_CLASSIFICACAO:"PENDENTE_CLASSIFICACAO",
  PENDENTE_AVALIACAO:"PENDENTE_AVALIACAO"
 };
 const EXPLICIT=new Set([STATUS.NAO_APLICAVEL,STATUS.NAO_OBSERVADO,STATUS.NAO_LOCALIZADO,STATUS.PENDENTE_CLASSIFICACAO]);
 const LABELS={
  INDICADOR_LOCALIZADO:"Indicador localizado",
  NAO_APLICAVEL:"Não aplicável (justificado)",
  NAO_OBSERVADO:"Não observado (com evidência)",
  NAO_LOCALIZADO:"Não localizado (busca documentada)",
  PENDENTE_CLASSIFICACAO:"Pendente de classificação",
  PENDENTE_AVALIACAO:"Pendente de avaliação"
 };
 function validUrl(value){
  try{const u=new URL(String(value||""));return u.protocol==="https:"||u.protocol==="http:";}catch(_){return false;}
 }
 function validDate(value){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(String(value||"")))return false;
  const d=new Date(value+"T00:00:00Z");
  return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===value;
 }
 function validateAssessment(item){
  if(!item||typeof item!=="object"||!EXPLICIT.has(item.status))return {valid:false,reason:"STATUS_INVALIDO"};
  const required=["justification","source","sourceUrl","method","reviewedAt","scope","limitations"];
  const missing=required.filter(k=>!String(item[k]??"").trim());
  if(missing.length)return {valid:false,reason:"METADADOS_INCOMPLETOS",missing};
  if(!validUrl(item.sourceUrl))return {valid:false,reason:"URL_DA_EVIDENCIA_INVALIDA"};
  if(!validDate(item.reviewedAt))return {valid:false,reason:"DATA_DE_REVISAO_INVALIDA"};
  return {valid:true,status:item.status};
 }
 function classifyDimension(record,key,matcher,allMatchers){
  const indicators=Array.isArray(record?.indicators)?record.indicators:[];
  const matches=indicators.filter(item=>matcher&&typeof matcher.test==="function"?(matcher.lastIndex=0,matcher.test(String(item.name||""))):false);
  if(matches.length)return {status:STATUS.INDICADOR_LOCALIZADO,indicatorCount:matches.length,assessment:null};
  const assessment=record?.dimensionAssessments?.[key];
  if(assessment){
   const validation=validateAssessment(assessment);
   if(validation.valid)return {status:assessment.status,indicatorCount:0,assessment:validation};
   return {status:STATUS.PENDENTE_AVALIACAO,indicatorCount:0,assessment:validation};
  }
  const hasUnclassifiedIndicator=indicators.some(item=>{
   const name=String(item.name||"");
   const matchers=allMatchers&&typeof allMatchers==="object"?Object.values(allMatchers):[matcher];
   return !matchers.some(pattern=>pattern&&typeof pattern.test==="function"?(pattern.lastIndex=0,pattern.test(name)):false);
  });
  return {status:hasUnclassifiedIndicator?STATUS.PENDENTE_CLASSIFICACAO:STATUS.PENDENTE_AVALIACAO,indicatorCount:0,assessment:null};
 }
 root.DimensionStatus={STATUS,LABELS,validateAssessment,classifyDimension};
 if(typeof module!=="undefined"&&module.exports)module.exports=root.DimensionStatus;
})(typeof window!=="undefined"?window:globalThis);
