"use strict";
(function(root){
 const COMPONENTS=[
  {id:"R1",parameter:"U1",block:"R",numerator:1,denominator:10,label:"10%",ruleStatus:"CORRESPONDENCIA_APROVADA_DESCRITOR_E_NORMALIZACAO_PENDENTES"},
  {id:"R2",parameter:"U2",block:"R",numerator:1,denominator:10,label:"10%",ruleStatus:"DEFINICAO_INDIVIDUAL_NAO_TRANSCRITA"},
  {id:"R3",parameter:"U3",block:"R",numerator:1,denominator:10,label:"10%",ruleStatus:"CORRESPONDENCIA_APROVADA_DESCRITOR_E_NORMALIZACAO_PENDENTES"},
  {id:"R4",parameter:"U4",block:"R",numerator:1,denominator:10,label:"10%",ruleStatus:"DESCRITOR_RECUPERADO_REGRAS_PENDENTES"},
  {id:"R5",parameter:"U5",block:"R",numerator:1,denominator:10,label:"10%",ruleStatus:"CORRESPONDENCIA_APROVADA_DESCRITOR_E_NORMALIZACAO_PENDENTES"},
  {id:"F1",parameter:"U6",block:"F",numerator:1,denominator:12,label:"1/12",ruleStatus:"DESCRITOR_RECUPERADO_REGRAS_PENDENTES"},
  {id:"F2",parameter:"U7",block:"F",numerator:1,denominator:12,label:"1/12",ruleStatus:"DESCRITOR_RECUPERADO_REGRAS_PENDENTES"},
  {id:"F3",parameter:"U8",block:"F",numerator:1,denominator:12,label:"1/12",ruleStatus:"DESCRITOR_RECUPERADO_REGRAS_PENDENTES"},
  {id:"F4",parameter:"U9",block:"F",numerator:1,denominator:12,label:"1/12",ruleStatus:"DESCRITOR_RECUPERADO_REGRAS_PENDENTES"},
  {id:"F5",parameter:"U10",block:"F",numerator:1,denominator:12,label:"1/12",ruleStatus:"DESCRITOR_RECUPERADO_REGRAS_PENDENTES"},
  {id:"F6",parameter:"U11",block:"F",numerator:1,denominator:12,label:"1/12",ruleStatus:"DESCRITOR_RECUPERADO_REGRAS_PENDENTES"}
 ];
 const FORMULA="ICEH = 0,5R + 0,5F";
 const MASTER=Object.freeze({
  version:"ICEH-MESTRE-1.0",
  authority:"responsavel-projeto",
  documentBlobSha1:"76b9aa0d150b81166726f8e31340f6a9c1428248",
  sourceUrl:"https://github.com/genialidadeproducoes-create/GENIALIDADE-PROJETO-INTEGRADO/blob/main/ICEH/VERSAO_MESTRE_1_0_BASE_CONSOLIDADA.md"
 });
 // A component is admitted to calculation only after its definition, unit,
 // direction, limits, scale, normalization and provenance are reconciled
 // against the adopted master and covered by reproducible tests.
 // No component currently satisfies that complete rule set.
 const RECONCILED_COMPONENT_RULES=Object.freeze([]);
 function getSpecification(){
  return {
   formula:FORMULA,
   components:COMPONENTS.map(x=>({...x})),
   blockWeights:{R:"1/2",F:"1/2"},
   totalWeight:"1",
   individualWeightsStatus:"PESOS_ESTRUTURAIS_DOCUMENTADOS",
   masterRegistryStatus:"VERSAO_MESTRE_1_0_ADOTADA",
   masterDocumentBlobSha1:MASTER.documentBlobSha1,
   masterDocumentUrl:MASTER.sourceUrl,
   calculationEnabled:RECONCILED_COMPONENT_RULES.length===COMPONENTS.length,
   calculationGate:"RECONCILIACAO_DAS_REGRAS_INDIVIDUAIS_DOS_COMPONENTES"
  };
 }
 function getTrustedMasterReference(){
  return {version:MASTER.version,authority:MASTER.authority,documentBlobSha1:MASTER.documentBlobSha1,sourceUrl:MASTER.sourceUrl};
 }
 function isTrustedMaster(master){
  return Boolean(master&&master.version===MASTER.version&&master.authority===MASTER.authority&&
   master.documentBlobSha1===MASTER.documentBlobSha1&&master.sourceUrl===MASTER.sourceUrl);
 }
 function validHttpUrl(value){
  try{const url=new URL(String(value||""));return url.protocol==="https:"||url.protocol==="http:";}catch(_){return false;}
 }
 function evaluate(input){
  const data=input&&typeof input==="object"?input:{};
  const master=data.master&&typeof data.master==="object"?data.master:{};
  const entries=data.components&&typeof data.components==="object"?data.components:{};
  const missing=[],invalid=[];
  for(const spec of COMPONENTS){
   const item=entries[spec.id];
   if(!item||typeof item!=="object"||item.value===null||item.value===undefined||item.value===""){
    missing.push(spec.id);continue;
   }
   const problems=[];
   if(typeof item.value!=="number"||!Number.isFinite(item.value))problems.push("VALOR_NAO_NUMERICO");
   if(item.normalized!==true)problems.push("NORMALIZACAO_NAO_CONFIRMADA");
   if(item.validation!=="Validado")problems.push("VALIDACAO_PENDENTE");
   if(!String(item.evidence||"").trim())problems.push("EVIDENCIA_AUSENTE");
   if(!String(item.normalizationReference||"").trim())problems.push("REGRA_MESTRE_NAO_REFERENCIADA");
   if(!String(item.unit||"").trim())problems.push("UNIDADE_AUSENTE");
   if(!String(item.period||"").trim())problems.push("PERIODO_AUSENTE");
   if(!String(item.source||"").trim())problems.push("FONTE_AUSENTE");
   if(!validHttpUrl(item.sourceUrl))problems.push("URL_DA_FONTE_INVALIDA");
   if(!String(item.method||"").trim())problems.push("METODO_AUSENTE");
   if(!String(item.limitations||"").trim())problems.push("LIMITACOES_AUSENTES");
   if(!["observado","derivado","estimativa","proxy"].includes(item.classification))problems.push("CLASSIFICACAO_NAO_ADMITIDA");
   if(problems.length)invalid.push({component:spec.id,problems});
  }
  if(!isTrustedMaster(master)){
   return {
    status:"BLOQUEADO_VERSAO_MESTRE_NAO_RECONHECIDA",formula:FORMULA,score:null,
    missingComponents:missing,invalidComponents:invalid,masterVersion:null,
    reason:"REFERENCIA_DA_VERSAO_MESTRE_1_0_NAO_CORRESPONDE_AO_DOCUMENTO_ADOTADO"
   };
  }
  const reconciled=new Set(RECONCILED_COMPONENT_RULES);
  const pendingRules=COMPONENTS.filter(spec=>!reconciled.has(spec.id)).map(spec=>spec.id);
  if(pendingRules.length){
   return {
    status:"PENDENTE_REGRAS_COMPONENTE",formula:FORMULA,score:null,
    missingComponents:missing,invalidComponents:invalid,pendingRuleComponents:pendingRules,
    masterVersion:MASTER.version,
    reason:"DEFINICAO_UNIDADE_DIRECAO_LIMITES_ESCALA_E_NORMALIZACAO_AINDA_NAO_RECONCILIADOS_PARA_TODOS_OS_COMPONENTES"
   };
  }
  if(missing.length)return {status:"PENDENTE_DADOS",formula:FORMULA,score:null,missingComponents:missing,invalidComponents:invalid,masterVersion:MASTER.version};
  if(invalid.length)return {status:"BLOQUEADO_VALIDACAO",formula:FORMULA,score:null,missingComponents:[],invalidComponents:invalid,masterVersion:MASTER.version};
  const rawScore=COMPONENTS.reduce((sum,spec)=>sum+entries[spec.id].value*spec.numerator/spec.denominator,0);
  const score=Math.round(rawScore*1e10)/1e10;
  return {status:"CALCULADO",formula:FORMULA,score,missingComponents:[],invalidComponents:[],pendingRuleComponents:[],masterVersion:MASTER.version};
 }
 root.ICEHIntegrity={getSpecification,getTrustedMasterReference,isTrustedMaster,evaluate};
 if(typeof module!=="undefined"&&module.exports)module.exports=root.ICEHIntegrity;
})(typeof window!=="undefined"?window:globalThis);
