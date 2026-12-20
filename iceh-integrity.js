"use strict";
(function(root){
 const COMPONENTS=[
  {id:"R1",parameter:"U1",block:"R",numerator:1,denominator:10,label:"10%"},
  {id:"R2",parameter:"U2",block:"R",numerator:1,denominator:10,label:"10%"},
  {id:"R3",parameter:"U3",block:"R",numerator:1,denominator:10,label:"10%"},
  {id:"R4",parameter:"U4",block:"R",numerator:1,denominator:10,label:"10%"},
  {id:"R5",parameter:"U5",block:"R",numerator:1,denominator:10,label:"10%"},
  {id:"F1",parameter:"U6",block:"F",numerator:1,denominator:12,label:"1/12"},
  {id:"F2",parameter:"U7",block:"F",numerator:1,denominator:12,label:"1/12"},
  {id:"F3",parameter:"U8",block:"F",numerator:1,denominator:12,label:"1/12"},
  {id:"F4",parameter:"U9",block:"F",numerator:1,denominator:12,label:"1/12"},
  {id:"F5",parameter:"U10",block:"F",numerator:1,denominator:12,label:"1/12"},
  {id:"F6",parameter:"U11",block:"F",numerator:1,denominator:12,label:"1/12"}
 ];
 const FORMULA="ICEH = 0,5R + 0,5F";
 // No trusted master digest is registered. Keep final calculation disabled until
 // the complete approved master is recovered, reconciled and independently verified.
 const TRUSTED_MASTER_SHA256=Object.freeze([]);
 const TRUSTED_MASTER_VERSION=null;
 function getSpecification(){
  return {
   formula:FORMULA,
   components:COMPONENTS.map(x=>({...x})),
   blockWeights:{R:"1/2",F:"1/2"},
   totalWeight:"1",
   individualWeightsStatus:"PESOS_OFICIAIS_DOCUMENTADOS",
   masterRegistryStatus:"CADASTRO_MESTRE_ORIGINAL_NAO_RECONCILIADO",
   calculationEnabled:false
  };
 }
 function isTrustedMaster(master){
  return Boolean(TRUSTED_MASTER_SHA256.length===1&&TRUSTED_MASTER_VERSION&&
   master&&master.version===TRUSTED_MASTER_VERSION&&
   master.sha256===TRUSTED_MASTER_SHA256[0]&&
   master.authority==="responsavel-projeto");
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
   if(problems.length)invalid.push({component:spec.id,problems});
  }
  if(!isTrustedMaster(master)){
   return {status:"BLOQUEADO_CADASTRO_MESTRE",formula:FORMULA,score:null,missingComponents:missing,invalidComponents:invalid,masterVersion:null,reason:"CADASTRO_MESTRE_ORIGINAL_INTEGRAL_NAO_RECUPERADO_E_VERIFICADO"};
  }
  if(missing.length)return {status:"PENDENTE_DADOS",formula:FORMULA,score:null,missingComponents:missing,invalidComponents:invalid,masterVersion:master.version||null};
  if(invalid.length)return {status:"BLOQUEADO_VALIDACAO",formula:FORMULA,score:null,missingComponents:[],invalidComponents:invalid,masterVersion:master.version||null};
  const rawScore=COMPONENTS.reduce((sum,spec)=>sum+entries[spec.id].value*spec.numerator/spec.denominator,0);
  const score=Math.round(rawScore*1e10)/1e10;
  return {status:"CALCULADO",formula:FORMULA,score,missingComponents:[],invalidComponents:[],masterVersion:master.version||null};
 }
 root.ICEHIntegrity={getSpecification,evaluate};
 if(typeof module!=="undefined"&&module.exports)module.exports=root.ICEHIntegrity;
})(typeof window!=="undefined"?window:globalThis);
