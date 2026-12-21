"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),Diagnostics=require("../diagnostics.js");
function fakeStorage(initial=null,options={}){return {value:initial,writes:0,getItem(){if(options.failRead)throw new Error("read blocked");return this.value;},setItem(_key,value){this.writes++;if(options.failWrite)throw new Error("write blocked");this.value=String(value);}};}
function cleanEnvironment(){
 const root={StorageSafety:{readValidatedData(){},writeSnapshot(){}},
  ConsequenceCalculator:{calculateChange(){return {status:"CALCULADO",absoluteChange:1,percentChange:50};}},CausalRecordIntegrity:{assess(){}},ImpactCostIntegrity:{assess(){},analyzeOverlap(){}},ICEHIntegrity:{
   getSpecification(){return {formula:"ICEH = 0,5R + 0,5F",masterRegistryStatus:"VERSAO_MESTRE_1_0_ADOTADA",masterDocumentBlobSha1:"master-hash",masterDocumentUrl:"https://example.org/master",components:["R1","R2","R3","R4","R5","F1","F2","F3","F4","F5","F6"].map(id=>({id}))};},
   getTrustedMasterReference(){return {version:"ICEH-MESTRE-1.0",authority:"responsavel-projeto",documentBlobSha1:"master-hash",sourceUrl:"https://example.org/master"};},
   isTrustedMaster(master){return Boolean(master&&master.version==="ICEH-MESTRE-1.0"&&master.authority==="responsavel-projeto"&&master.documentBlobSha1==="master-hash"&&master.sourceUrl==="https://example.org/master");},
   evaluate(){return {status:"PENDENTE_REGRAS_COMPONENTE",score:null,pendingRuleComponents:["R1","R2","R3","R4","R5","F1","F2","F3","F4","F5","F6"]};}
  },ProjectIntegration:{build(_input,services){return {status:"INTEGRACAO_COM_PENDENCIAS",iceh:(()=>{const master=services.icehIntegrity.getTrustedMasterReference();const result=services.icehIntegrity.evaluate({master,components:{}});return {...result,gatePreserved:result.score===null&&["PENDENTE_REGRAS_COMPONENTE","PENDENTE_DADOS"].includes(result.status),masterTrusted:services.icehIntegrity.isTrustedMaster(master)===true,specificationMatchesMaster:true};})(),causality:{validated:false},impacts:{validated:false}};}},DimensionStatus:{classifyDimension(){}},EventReference:{findEvent(){},listEventOptions(){}},EVENT_CATALOG:[{id:"event-1"}]};
 const ids=new Set(["appStatus","calcEvent","calcCountry","calcResults","dashboardSummary","projectClosure","icehIntegrity","projectIntegration","diagnosticsStatus","diagnosticsLog"]);
 return {root,document:{getElementById(id){return ids.has(id)?{}:null;}}};
}
test("registra falha com metadados mínimos sem persistir mensagem, stack ou segredo",()=>{const storage=fakeStorage(),error=new Error("token=segredo-pessoal");error.stack="stack com conteúdo privado";const result=Diagnostics.recordRuntimeFailure(error,"execução",storage);assert.equal(result.persisted,true);const stored=JSON.parse(storage.value);assert.equal(stored.length,1);assert.equal(stored[0].code,"RUNTIME_ERROR");assert.equal(stored[0].errorName,"Error");assert.equal(stored[0].status,"OPEN");assert.doesNotMatch(storage.value,/segredo-pessoal|token=|conteúdo privado|stack/i);});
test("usa estado de memória e não declara persistência quando o armazenamento falha",()=>{const storage=fakeStorage(null,{failWrite:true}),result=Diagnostics.appendIncident({code:"RUNTIME_ERROR",component:"panel",errorName:"TypeError"},storage);assert.equal(result.persisted,false);assert.equal(result.storageStatus,"MEMORY_ONLY");assert.equal(Diagnostics.getSnapshot(storage).events.length>=1,true);});
test("não duplica incidentes em memória ao recuperar a persistência",()=>{
 const before=Diagnostics.getSnapshot().events;
 const beforeIds=new Set(before.map(item=>item.id));
 const blocked=fakeStorage(null,{failWrite:true});
 const first=Diagnostics.appendIncident({code:"RUNTIME_ERROR",component:"panel",errorName:"TypeError"},blocked);
 assert.equal(first.persisted,false);
 const memorySnapshot=Diagnostics.getSnapshot(blocked);
 assert.equal(memorySnapshot.events.length,before.length+1);
 const recovered=fakeStorage();
 const second=Diagnostics.appendIncident({code:"SELF_CHECK_FAILED",component:"application",errorName:"SelfCheckFailure"},recovered);
 assert.equal(second.persisted,true);
 const saved=JSON.parse(recovered.value);
 assert.equal(saved.length,before.length+2);
 assert.equal(new Set(saved.map(item=>item.id)).size,saved.length);
 assert.ok(saved.some(item=>item.id===first.event.id));
 assert.ok(saved.some(item=>item.id===second.event.id));
 assert.equal(saved.filter(item=>item.id===first.event.id).length,1);
 assert.equal(saved.filter(item=>beforeIds.has(item.id)).length,before.length);
 assert.equal(Diagnostics.getSnapshot(recovered).events.length,Math.min(saved.length,20));
});
test("preserva armazenamento corrompido sem sobrescrevê-lo automaticamente",()=>{const raw="{log corrompido",storage=fakeStorage(raw),result=Diagnostics.appendIncident({code:"RUNTIME_ERROR",component:"panel",errorName:"TypeError"},storage);assert.equal(result.persisted,false);assert.equal(result.storageStatus,"CORRUPT_PRESERVED");assert.equal(storage.value,raw);assert.equal(storage.writes,0);});
test("limita o histórico local sem exceder o tamanho declarado",()=>{const storage=fakeStorage();for(let index=0;index<Diagnostics.MAX_EVENTS+5;index++)Diagnostics.appendIncident({code:"RUNTIME_ERROR",component:"application",errorName:"Error"},storage);assert.equal(JSON.parse(storage.value).length,Diagnostics.MAX_EVENTS);assert.equal(Diagnostics.getSnapshot(storage).events.length,20);});
test("executa verificações somente de leitura e reconhece a camada integrada",()=>{const env=cleanEnvironment(),result=Diagnostics.runReadOnlyChecks(env);assert.equal(result.status,"HEALTHY");assert.equal(result.failedCount,0);assert.ok(result.checks.every(item=>item.ok));assert.equal(Diagnostics.getSnapshot().selfCheck.status,"HEALTHY");});
test("classifica ausência de dependência como degradada, sem corrigir o componente",()=>{const env=cleanEnvironment();delete env.root.ICEHIntegrity;const result=Diagnostics.runReadOnlyChecks(env);assert.equal(result.status,"DEGRADED");assert.ok(result.checks.some(item=>item.code==="ICEH_INTEGRITY"&&!item.ok));assert.equal(env.root.ICEHIntegrity,undefined);});
test("o autodiagnóstico exige a camada de integração dos módulos e mantém o ICEH sem score",()=>{
 const env=cleanEnvironment(),result=Diagnostics.runReadOnlyChecks(env);
 assert.equal(result.status,"HEALTHY");
 assert.ok(result.checks.some(item=>item.code==="PROJECT_INTEGRATION"&&item.ok));
});
test("o autodiagnóstico identifica a ausência da integração sem tentar reconstruí-la",()=>{
 const env=cleanEnvironment();delete env.root.ProjectIntegration;
 const result=Diagnostics.runReadOnlyChecks(env);
 assert.equal(result.status,"DEGRADED");
 assert.ok(result.checks.some(item=>item.code==="PROJECT_INTEGRATION"&&!item.ok));
 assert.equal(env.root.ProjectIntegration,undefined);
});
test("o autodiagnóstico rejeita uma integração que publique score ICEH apesar das regras pendentes",()=>{
 const env=cleanEnvironment();
 env.root.ProjectIntegration.build=()=>({status:"INTEGRACAO_COM_PENDENCIAS",iceh:{status:"CALCULADO",score:10,pendingRuleComponents:[]},causality:{validated:false},impacts:{validated:false}});
 const result=Diagnostics.runReadOnlyChecks(env);
 assert.equal(result.status,"DEGRADED");
 assert.ok(result.checks.some(item=>item.code==="PROJECT_INTEGRATION"&&!item.ok));
});

test("o autoteste verifica o contrato sintético da Calculadora sem usar dados reais",()=>{
 const env=cleanEnvironment(),result=Diagnostics.runReadOnlyChecks(env);
 assert.ok(result.checks.some(item=>item.code==="CONSEQUENCE_CALCULATOR"&&item.ok));
});
test("o autoteste exige que o ICEH preserve o bloqueio metodológico enquanto regras estiverem pendentes",()=>{
 const env=cleanEnvironment();
 env.root.ICEHIntegrity.evaluate=()=>({status:"CALCULADO",score:0});
 const result=Diagnostics.runReadOnlyChecks(env);
 assert.equal(result.status,"DEGRADED");
 assert.ok(result.checks.some(item=>item.code==="ICEH_INTEGRITY"&&!item.ok));
});
test("o snapshot declara explicitamente que log local não é imutável nem monitor independente",()=>{const snapshot=Diagnostics.getSnapshot();assert.equal(snapshot.independentMonitor,false);assert.equal(snapshot.immutableLog,false);assert.ok(["LOCAL_DEVICE_ONLY","MEMORY_ONLY","CORRUPT_PRESERVED"].includes(snapshot.storageStatus));});

test("o autoteste ICEH rejeita referência-mestre com hash divergente",()=>{
 const env=cleanEnvironment();
 env.root.ICEHIntegrity.getTrustedMasterReference=()=>({version:"ICEH-MESTRE-1.0",documentBlobSha1:"hash-incorreto",sourceUrl:"https://example.org/master"});
 const result=Diagnostics.runReadOnlyChecks(env);
 assert.equal(result.status,"DEGRADED");
 assert.ok(result.checks.some(item=>item.code==="ICEH_INTEGRITY"&&!item.ok));
});
test("o autoteste ICEH exige que os onze componentes permaneçam explicitamente pendentes",()=>{
 const env=cleanEnvironment();
 env.root.ICEHIntegrity.evaluate=()=>({status:"PENDENTE_REGRAS_COMPONENTE",score:null,pendingRuleComponents:["R1"]});
 const result=Diagnostics.runReadOnlyChecks(env);
 assert.equal(result.status,"DEGRADED");
 assert.ok(result.checks.some(item=>item.code==="ICEH_INTEGRITY"&&!item.ok));
});
