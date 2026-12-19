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
 // Intentionally empty until the complete approved master register is recovered,
 // independently checked and its SHA-256 digest is recorded here by maintainers.
 const TRUSTED_MASTER_SHA256=Object.freeze([]);
 function getSpecification(){
  return {
   formula:FORMULA,
   components:COMPONENTS.map(x=>({...x})),
   blockWeights:{R:"1/2",F:"1/2"},
   totalWeight:"1",
   individualWeightsStatus:"PESOS_OFICIAIS_DOCUMENTADOS",
   masterRegistryStatus:TRUSTED_MASTER_SHA256.length?"CADASTRO_MESTRE_REGISTRADO":"PENDENTE_RECUPERACAO_E_VERIFICACAO",
   calculationEnabled:TRUSTED_MASTER_SHA256.length>0
  };
 }
 function isTrustedMaster(master){
  const digest=String(master&&master.documentSha256||"").toLowerCase();
  return /^[a-f0-9]{64}$/.test(digest)&&TRUSTED_MASTER_SHA256.includes(digest);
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
   return {status:"BLOQUEADO_CADASTRO_MESTRE",formula:FORMULA,score:null,missingComponents:missing,invalidComponents:invalid,masterVersion:null,reason:"CADASTRO_MESTRE_COMPLETO_NAO_RECUPERADO_OU_HASH_NAO_AUTORIZADO"};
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
