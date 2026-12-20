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
 let memoryEvents=[];
 let lastSelfCheck=null;
 let sequence=0;
 function resolveStorage(source){
  if(typeof source==="function")return source();
  if(source!==undefined)return source;
  try{return root.localStorage||null;}catch(_){return null;}
 }
 function safeToken(value,fallback,max=48){
  const token=String(value||"").trim().replace(/[^a-zA-Z0-9_-]/g,"_").slice(0,max);
  return token||fallback;
 }
 function makeId(){sequence+=1;return "diag-"+Date.now().toString(36)+"-"+sequence.toString(36);}
 function normalizeStoredEvent(value){
  if(!value||typeof value!=="object"||typeof value.id!=="string"||typeof value.detectedAt!=="string")return null;
  return {
   id:safeToken(value.id,"diag-unknown",80),detectedAt:value.detectedAt.slice(0,32),
   severity:value.severity==="WARNING"?"WARNING":value.severity==="INFO"?"INFO":"ERROR",
   code:SAFE_CODES.has(value.code)?value.code:"UNCLASSIFIED_ERROR",
   component:SAFE_COMPONENTS.has(value.component)?value.component:"unknown",
   errorName:safeToken(value.errorName,"UnknownError",48),
   status:value.status==="ACKNOWLEDGED"?"ACKNOWLEDGED":"OPEN",
   detailsCount:Number.isInteger(value.detailsCount)&&value.detailsCount>=0?Math.min(value.detailsCount,1000):0
  };
 }
 function readJournal(source){
  let storage;
  try{storage=resolveStorage(source);}catch(_){return {events:memoryEvents.slice(),status:"UNAVAILABLE",storage:null};}
  if(!storage||typeof storage.getItem!=="function")return {events:memoryEvents.slice(),status:"UNAVAILABLE",storage:null};
  try{
   const raw=storage.getItem(STORAGE_KEY);
   if(raw===null)return {events:[],status:"AVAILABLE",storage};
   const parsed=JSON.parse(raw);
   if(!Array.isArray(parsed))return {events:memoryEvents.slice(),status:"CORRUPT",storage};
   const events=parsed.map(normalizeStoredEvent);
   if(events.some(item=>item===null))return {events:memoryEvents.slice(),status:"CORRUPT",storage};
   return {events:events.slice(-MAX_EVENTS),status:"AVAILABLE",storage};
  }catch(_){return {events:memoryEvents.slice(),status:"UNAVAILABLE",storage};}
 }
 function appendIncident(input,source){
  const item=input&&typeof input==="object"?input:{};
  const event={
   id:makeId(),detectedAt:new Date().toISOString(),
   severity:item.severity==="WARNING"?"WARNING":"ERROR",
   code:SAFE_CODES.has(item.code)?item.code:"UNCLASSIFIED_ERROR",
   component:SAFE_COMPONENTS.has(item.component)?item.component:"unknown",
   errorName:safeToken(item.errorName,"UnknownError",48),
   status:"OPEN",
   detailsCount:Number.isInteger(item.detailsCount)&&item.detailsCount>=0?Math.min(item.detailsCount,1000):0
  };
  const journal=readJournal(source);
  const events=[...journal.events,event].slice(-MAX_EVENTS);
  if(journal.status==="AVAILABLE"&&journal.storage){
   try{
    journal.storage.setItem(STORAGE_KEY,JSON.stringify(events));
    memoryEvents=events;
    return {event,persisted:true,storageStatus:"LOCAL_DEVICE_ONLY"};
   }catch(_){memoryEvents=events;return {event,persisted:false,storageStatus:"MEMORY_ONLY"};}
  }
  memoryEvents=events;
  return {event,persisted:false,storageStatus:journal.status==="CORRUPT"?"CORRUPT_PRESERVED":"MEMORY_ONLY"};
 }
 function recordRuntimeFailure(error,kind,source){
  const label=String(kind||"").toLowerCase();
  const code=label.includes("inicializa")?"APP_INITIALIZATION_FAILED":label.includes("assíncrona")?"UNHANDLED_REJECTION":label.includes("carregamento")?"RESOURCE_LOAD_FAILED":"RUNTIME_ERROR";
  const component=label.includes("armazen")?"storage":label.includes("catálogo")?"catalog":label.includes("calcul")?"calculator":label.includes("causal")?"causal":label.includes("iceh")?"iceh":label.includes("painel")?"panel":"application";
  const errorName=error&&typeof error.name==="string"?error.name:"RuntimeError";
  return appendIncident({code,component,errorName},source);
 }
 function recordSelfCheckFailure(result,source){
  const checks=Array.isArray(result?.checks)?result.checks:[];
  const failed=checks.filter(item=>item&&item.ok===false);
  return appendIncident({code:"SELF_CHECK_FAILED",component:"application",errorName:"SelfCheckFailure",detailsCount:failed.length},source);
 }
 function getSnapshot(source){
  const journal=readJournal(source);
  const events=journal.status==="AVAILABLE"?journal.events:memoryEvents;
  return {
   events:events.slice(-20).reverse(),
   storageStatus:journal.status==="AVAILABLE"?"LOCAL_DEVICE_ONLY":journal.status==="CORRUPT"?"CORRUPT_PRESERVED":"MEMORY_ONLY",
   selfCheck:lastSelfCheck?{status:lastSelfCheck.status,checkedAt:lastSelfCheck.checkedAt,failedCount:lastSelfCheck.failedCount}:null,
   maxEvents:MAX_EVENTS,independentMonitor:false,immutableLog:false
  };
 }
 function runReadOnlyChecks(environment){
  const env=environment&&typeof environment==="object"?environment:{};
  const w=env.root||root,d=env.document||(w&&w.document)||null,checks=[];
  const moduleChecks=[
   ["STORAGE_SAFETY",()=>typeof w.StorageSafety?.readValidatedData==="function"&&typeof w.StorageSafety?.writeSnapshot==="function"],
   ["CONSEQUENCE_CALCULATOR",()=>typeof w.ConsequenceCalculator?.calculateChange==="function"],
   ["CAUSAL_RECORD_INTEGRITY",()=>typeof w.CausalRecordIntegrity?.assess==="function"],
   ["IMPACT_COST_INTEGRITY",()=>typeof w.ImpactCostIntegrity?.assess==="function"&&typeof w.ImpactCostIntegrity?.analyzeOverlap==="function"],
   ["ICEH_INTEGRITY",()=>typeof w.ICEHIntegrity?.evaluate==="function"&&typeof w.ICEHIntegrity?.getTrustedMasterReference==="function"],
   ["DIMENSION_STATUS",()=>typeof w.DimensionStatus?.classifyDimension==="function"],
   ["EVENT_REFERENCE",()=>typeof w.EventReference?.findEvent==="function"&&typeof w.EventReference?.listEventOptions==="function"],
   ["EVENT_CATALOG",()=>Array.isArray(w.EVENT_CATALOG)&&w.EVENT_CATALOG.length>0]
  ];
  for(const [code,check] of moduleChecks){let ok=false;try{ok=Boolean(check());}catch(_){ok=false;}checks.push({code,ok});}
  for(const id of ["appStatus","dashboardSummary","projectClosure","icehIntegrity","diagnosticsStatus","diagnosticsLog"]){
   let ok=false;try{ok=Boolean(d&&typeof d.getElementById==="function"&&d.getElementById(id));}catch(_){ok=false;}
   checks.push({code:"DOM_"+id.replace(/[^a-zA-Z0-9]/g,"_").toUpperCase(),ok});
  }
  const failedCount=checks.filter(item=>!item.ok).length;
  lastSelfCheck={status:failedCount===0?"HEALTHY":"DEGRADED",checkedAt:new Date().toISOString(),failedCount};
  return {status:lastSelfCheck.status,checkedAt:lastSelfCheck.checkedAt,failedCount,checks};
 }
 return Object.freeze({STORAGE_KEY,MAX_EVENTS,appendIncident,recordRuntimeFailure,recordSelfCheckFailure,getSnapshot,runReadOnlyChecks});
});
