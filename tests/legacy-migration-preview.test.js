"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const vm=require("node:vm");
const context={globalThis:{}};
for(const file of ["integrated-core.js","legacy-migration.js","legacy-migration-preview.js"]){
  vm.runInNewContext(fs.readFileSync(require("node:path").join(__dirname,"..",file),"utf8"),context);
}
const core=context.globalThis.ProjectIntegratedCore;
const migration=context.globalThis.ProjectLegacyMigration;
const preview=context.globalThis.LegacyMigrationPreview;
const emptyLegacy=()=>({events:[],evidences:[],causes:[],impacts:[],assessments:[],countryStudies:[]});

test("preview summarizes all six legacy collections without enabling commit",()=>{
  const legacy=emptyLegacy();
  legacy.events.push({id:"event-1",title:"Evento de teste"});
  legacy.evidences.push({id:"evidence-1",title:"Evidência legada"});
  const before=JSON.stringify(legacy);
  const plan=migration.planLegacyMigration(legacy,core);
  const summary=preview.summarizePlan(plan);
  assert.equal(summary.canCommit,false);
  assert.equal(summary.sourceUnchanged,true);
  assert.equal(summary.requiresExplicitApproval,true);
  assert.equal(summary.counts.events,1);
  assert.equal(summary.counts.evidences,1);
  assert.equal(summary.counts.eventsMapped,1);
  assert.equal(summary.blockers.length,1);
  assert.equal(JSON.stringify(legacy),before);
});

test("preview never converts unsupported legacy records into core evidence or relationships",()=>{
  const legacy=emptyLegacy();
  legacy.evidences.push({id:"e1",title:"Relatório",url:"https://example.test"});
  legacy.causes.push({id:"c1",mechanism:"Mecanismo"});
  legacy.impacts.push({id:"i1",description:"Impacto"});
  legacy.assessments.push({id:"a1",status:"Pendente"});
  legacy.countryStudies.push({id:"s1",country:"Brasil"});
  const plan=migration.planLegacyMigration(legacy,core);
  assert.equal(plan.candidateWorkspace.evidences.length,0);
  assert.equal(plan.candidateWorkspace.relationships.length,0);
  assert.equal(plan.canCommit,false);
  assert.deepEqual(Array.from(plan.blockers,x=>x.collection),["evidences","causes","impacts","assessments","countryStudies"]);
});

test("preview blocks malformed or missing collections without mutating source",()=>{
  const legacy=emptyLegacy();
  legacy.countryStudies=null;
  assert.throws(()=>migration.planLegacyMigration(legacy,core),/Coleção legada/);
  assert.equal(legacy.countryStudies,null);
});

test("duplicate event IDs are preserved in archive and excluded from candidate mapping",()=>{
  const legacy=emptyLegacy();
  legacy.events=[{id:"same",title:"Primeiro"},{id:"same",title:"Duplicado"}];
  const plan=migration.planLegacyMigration(legacy,core);
  assert.equal(plan.legacyArchive.events.length,2);
  assert.equal(plan.candidateWorkspace.events.length,1);
  assert.equal(plan.canCommit,false);
});
