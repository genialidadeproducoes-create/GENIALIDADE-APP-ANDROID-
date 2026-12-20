"use strict";
(function attachAppDiagnostics(root,factory){
 const api=factory(root);
 if(typeof module==="object"&&module.exports)module.exports=api;
 else root.AppDiagnostics=api;
})(typeof globalThis!=="undefined"?globalThis:this,function createAppDiagnostics(root){
 const STORAGE_KEY="genialidade_diagnostics_v1";
 const MAX_EVENTS=100;
 const SAFE_COMPONENTS=new Set(["application","storage","catalog","calculator","causal","iceh","panel","offline","unknown"]);
 const SAFE_CODES=new Set(["RUNTIME_ERROR","APP_INITIALIZATION_FAILED","UNHANDLED_REJECTION","RESOURCE_LOAD_FAILED","SELF_CHECK_FAILED","UNCLASSIFIED_ERROR"]);
 let transientEvents=[],lastSelfCheck=null,sequence=0;
 function resolveStorage(source){if(typeof source==="function")return source();if(source!==undefined)return source;try{return root.localStorage||null;}catch(_){return null;}}
 function safeToken(value,fallback,max=48){const token=String(value||"").trim().replace(/[^a-zA-Z0-9_-]/g,"_").slice(0,max);return token||fallback;}
 function makeId(){sequence+=1;return "diag-"+Date.now().toString(36)+"-"+sequence.toString(36);}
 function normalizeStoredEvent(value){
  if(!value||typeof value!=="object"||typeof value.id!=="string"||typeof value.detectedAt!=="string")return null;
  return {id:safeToken(value.id,"diag-unknown",80),detectedAt:value.detectedAt.slice(0,32),severity:value.severity==="WARNING"?"WARNING":value.severity==="INFO"?"INFO":"ERROR",code:SAFE_CODES.has(value.code)?value.code:"UNCLASSIFIED_ERROR",component:SAFE_COMPONENTS.has(value.component)?value.component:"unknown",errorName:safeToken(value.errorName,"UnknownError",48),status:value.status==="ACKNOWLEDGED"?"ACKNOWLEDGED":"OPEN",detailsCount:Number.isInteger(value.detailsCount)&&value.detailsCount>=0?Math.min(value.detailsCount,1000):0};
 }
 function readJournal(source){
  let storage;
  try{storage=resolveStorage(source);}catch(_){return {events:[],status:"UNAVAILABLE",storage:null};}
  if(!storage||typeof storage.getItem!=="function")return {events:[],status:"UNAVAILABLE",storage:null};
  let raw;
  try{raw=storage.getItem(STORAGE_KEY);}catch(_){return {events:[],status:"UNAVAILABLE",storage};}
  if(raw===null)return {events:[],status:"AVAILABLE",storage};
  let parsed;
  try{parsed=JSON.parse(raw);}catch(_){return {events:[],status:"CORRUPT",storage};}
  if(!Array.isArray(parsed))return {events:[],status:"CORRUPT",storage};
  const events=parsed.map(normalizeStoredEvent);
  if(events.some(item=>item===null))return {events:[],status:"CORRUPT",storage};
  return {events:events.slice(-MAX_EVENTS),status:"AVAILABLE",storage};
 }
 function appendIncident(input,source){
  const item=input&&typeof input==="object"?input:{};
  const event={id:makeId(),detectedAt:new Date().toISOString(),severity:item.severity==="WARNING"?"WARNING":"ERROR",code:SAFE_CODES.has(item.code)?item.code:"UNCLASSIFIED_ERROR",component:SAFE_COMPONENTS.has(item.component)?item.component:"unknown",errorName:safeToken(item.errorName,"UnknownError",48),status:"OPEN",detailsCount:Number.isInteger(item.detailsCount)&&item.detailsCount>=0?Math.min(item.detailsCount,1000):0};
  const journal=readJournal(source),baseEvents=transientEvents.length?transientEvents:journal.events,events=[...baseEvents,event].slice(-MAX_EVENTS);
  if(journal.status==="AVAILABLE"&&journal.storage){
   try{journal.storage.setItem(STORAGE_KEY,JSON.stringify(events));transientEvents=[];return {event,persisted:true,storageStatus:"LOCAL_DEVICE_ONLY"};}
   catch(_){transientEvents=events;return {event,persisted:false,storageStatus:"MEMORY_ONLY"};}
  }
  transientEvents=events;
  return {event,persisted:false,storageStatus:journal.status==="CORRUPT"?"CORRUPT_PRESERVED":"MEMORY_ONLY"};
 }
 function recordRuntimeFailure(error,kind,source){
  const label=String(kind||"").toLowerCase(),code=label.includes("inicializa")?"APP_INITIALIZATION_FAILED":label.includes("assíncrona")?"UNHANDLED_REJECTION":label.includes("carregamento")?"RESOURCE_LOAD_FAILED":"RUNTIME_ERROR";
  const component=label.includes("armazen")?"storage":label.includes("catálogo")?"catalog":label.includes("calcul")?"calculator":label.includes("causal")?"causal":label.includes("iceh")?"iceh":label.includes("painel")?"panel":"application";
  const errorName=error&&typeof error.name==="string"?error.name:"RuntimeError";
  return appendIncident({code,component,errorName},source);
 }
 function recordSelfCheckFailure(result,source){const checks=Array.isArray(result?.checks)?result.checks:[],failed=checks.filter(item=>item&&item.ok===false);return appendIncident({code:"SELF_CHECK_FAILED",component:"application",errorName:"SelfCheckFailure",detailsCount:failed.length},source);}
 function getSnapshot(source){
  const journal=readJournal(source);
  const baseEvents=transientEvents.length?transientEvents:journal.events;
  const events=baseEvents.slice(-MAX_EVENTS);
  const storageStatus=journal.status==="CORRUPT"?"CORRUPT_PRESERVED":journal.status!=="AVAILABLE"||transientEvents.length?"MEMORY_ONLY":"LOCAL_DEVICE_ONLY";
  return {events:events.slice(-20).reverse(),storageStatus,selfCheck:lastSelfCheck?{status:lastSelfCheck.status,checkedAt:lastSelfCheck.checkedAt,failedCount:lastSelfCheck.failedCount}:null,maxEvents:MAX_EVENTS,independentMonitor:false,immutableLog:false};
 }
 function runReadOnlyChecks(environment){
  const env=environment&&typeof environment==="object"?environment:{},w=env.root||root,d=env.document||(w&&w.document)||null,checks=[];
  const moduleChecks=[
   ["STORAGE_SAFETY",()=>typeof w.StorageSafety?.readValidatedData==="function"&&typeof w.StorageSafety?.writeSnapshot==="function"],
   ["CONSEQUENCE_CALCULATOR",()=>{
    if(typeof w.ConsequenceCalculator?.calculateChange!=="function")return false;
    const result=w.ConsequenceCalculator.calculateChange({
     baseline:2,observed:3,unit:"unidade_sintetica",
     baselinePeriod:"periodo_base_sintetico",observedPeriod:"periodo_observado_sintetico",
     source:"Autoteste local",sourceUrl:"https://example.invalid/diagnostico",
     method:"Contrato sintético de leitura",limitations:"Valores sintéticos; não são dados empíricos."
    });
    return result?.status==="CALCULADO"&&result.absoluteChange===1&&result.percentChange===50;
   }],
   ["CAUSAL_RECORD_INTEGRITY",()=>typeof w.CausalRecordIntegrity?.assess==="function"],
   ["IMPACT_COST_INTEGRITY",()=>typeof w.ImpactCostIntegrity?.assess==="function"&&typeof w.ImpactCostIntegrity?.analyzeOverlap==="function"],
   ["ICEH_INTEGRITY",()=>{
    if(typeof w.ICEHIntegrity?.evaluate!=="function"||typeof w.ICEHIntegrity?.getTrustedMasterReference!=="function"||typeof w.ICEHIntegrity?.getSpecification!=="function")return false;
    if(typeof w.ICEHIntegrity.isTrustedMaster!=="function")return false;
    const spec=w.ICEHIntegrity.getSpecification();
    const master=w.ICEHIntegrity.getTrustedMasterReference();
    const result=w.ICEHIntegrity.evaluate({master,components:{}});
    if(w.ICEHIntegrity.isTrustedMaster(master)!==true)return false;
    const componentIds=Array.isArray(spec?.components)?spec.components.map(item=>item?.id):[];
    const pendingIds=Array.isArray(result?.pendingRuleComponents)?result.pendingRuleComponents:[];
    const missingIds=Array.isArray(result?.missingComponents)?result.missingComponents:[];
    const expectedIds=["R1","R2","R3","R4","R5","F1","F2","F3","F4","F5","F6"];
    const rulesBlocked=result?.status==="PENDENTE_REGRAS_COMPONENTE"&&pendingIds.length===expectedIds.length&&expectedIds.every(id=>pendingIds.includes(id));
    const dataBlocked=result?.status==="PENDENTE_DADOS"&&missingIds.length===expectedIds.length&&expectedIds.every(id=>missingIds.includes(id));
    return spec?.formula==="ICEH = 0,5R + 0,5F"&&
     spec?.masterRegistryStatus==="VERSAO_MESTRE_1_0_ADOTADA"&&
     master?.version==="ICEH-MESTRE-1.0"&&
     master?.documentBlobSha1===spec?.masterDocumentBlobSha1&&
     master?.sourceUrl===spec?.masterDocumentUrl&&
     componentIds.length===expectedIds.length&&expectedIds.every(id=>componentIds.includes(id))&&
     (rulesBlocked||dataBlocked)&&result.score===null;
   }],
   ["PROJECT_INTEGRATION",()=>{
    if(typeof w.ProjectIntegration?.build!=="function")return false;
    const result=w.ProjectIntegration.build({},{
     calculator:w.ConsequenceCalculator,
     impactIntegrity:w.ImpactCostIntegrity,
     causalIntegrity:w.CausalRecordIntegrity,
     icehIntegrity:w.ICEHIntegrity
    });
    const blockedStatuses=["PENDENTE_REGRAS_COMPONENTE","PENDENTE_DADOS","BLOQUEADO_VALIDACAO","BLOQUEADO_VERSAO_MESTRE_NAO_RECONHECIDA"];
    return result?.status==="INTEGRACAO_COM_PENDENCIAS"&&
     blockedStatuses.includes(result?.iceh?.status)&&
     result?.iceh?.score===null&&result?.iceh?.gatePreserved===true&&
     result?.iceh?.masterTrusted===true&&result?.iceh?.specificationMatchesMaster===true&&
     result?.causality?.validated===false&&
     result?.impacts?.validated===false;
   }],
   ["DIMENSION_STATUS",()=>typeof w.DimensionStatus?.classifyDimension==="function"],
   ["EVENT_REFERENCE",()=>typeof w.EventReference?.findEvent==="function"&&typeof w.EventReference?.listEventOptions==="function"],
   ["EVENT_CATALOG",()=>Array.isArray(w.EVENT_CATALOG)&&w.EVENT_CATALOG.length>0]
  ];
  for(const [code,check] of moduleChecks){let ok=false;try{ok=Boolean(check());}catch(_){ok=false;}checks.push({code,ok});}
  for(const id of ["appStatus","calcEvent","calcCountry","calcResults","dashboardSummary","projectClosure","icehIntegrity","projectIntegration","diagnosticsStatus","diagnosticsLog"]){let ok=false;try{ok=Boolean(d&&typeof d.getElementById==="function"&&d.getElementById(id));}catch(_){ok=false;}checks.push({code:"DOM_"+id.replace(/[^a-zA-Z0-9]/g,"_").toUpperCase(),ok});}
  const failedCount=checks.filter(item=>!item.ok).length;lastSelfCheck={status:failedCount===0?"HEALTHY":"DEGRADED",checkedAt:new Date().toISOString(),failedCount};
  return {status:lastSelfCheck.status,checkedAt:lastSelfCheck.checkedAt,failedCount,checks};
 }
 return Object.freeze({STORAGE_KEY,MAX_EVENTS,appendIncident,recordRuntimeFailure,recordSelfCheckFailure,getSnapshot,runReadOnlyChecks});
});
