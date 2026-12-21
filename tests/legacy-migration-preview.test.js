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

test("backup archive is an exact, independent snapshot of all six legacy collections",()=>{
  const legacy=emptyLegacy();
  legacy.events.push({id:"event-archive",title:"Evento original",details:{years:[2008,2009]}});
  legacy.evidences.push({id:"evidence-archive",payload:{source:"official",pages:[1,2]}});
  legacy.causes.push({id:"cause-archive",roles:["institution","group"]});
  legacy.impacts.push({id:"impact-archive",values:[12,15]});
  legacy.assessments.push({id:"assessment-archive",checks:{approved:false}});
  legacy.countryStudies.push({id:"study-archive",period:{start:2008,end:2009}});
  const before=JSON.stringify(legacy);
  const plan=migration.planLegacyMigration(legacy,core);
  assert.equal(plan.archiveIntegrity.verified,true);
  assert.equal(plan.archiveIntegrity.method,"JSON structural comparison");
  assert.deepEqual(Array.from(Object.values(plan.archiveIntegrity.collections)),[true,true,true,true,true,true]);
  assert.equal(JSON.stringify(plan.legacyArchive),before);
  assert.equal(plan.sourceUnchanged,true);
  assert.equal(plan.canCommit,false);
  assert.equal(Object.isFrozen(plan.legacyArchive),true);
  assert.equal(Object.isFrozen(plan.legacyArchive.events),true);
  assert.equal(Object.isFrozen(plan.legacyArchive.events[0]),true);
  assert.equal(Object.isFrozen(plan.legacyArchive.events[0].details),true);
  assert.equal(Object.isFrozen(plan.legacyArchive.events[0].details.years),true);
  assert.throws(()=>plan.legacyArchive.events[0].details.years.push(2010),/read only|extensible|frozen/i);
  legacy.events[0].details.years.push(2010);
  assert.deepEqual(Array.from(plan.legacyArchive.events[0].details.years),[2008,2009]);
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


function createPreviewDom() {
  const makeNode = tag => ({
    tag,
    children: [],
    className: "",
    text: "",
    appendChild(child) { this.children.push(child); return child; },
    replaceChildren(...children) { this.children = children; },
    set textContent(value) { this.text = String(value); },
    get textContent() { return this.text; }
  });
  const button = {
    handler: null,
    addEventListener(type, handler) {
      assert.equal(type, "click");
      this.handler = handler;
    },
    click() {
      assert.equal(typeof this.handler, "function");
      this.handler();
    }
  };
  const output = makeNode("div");
  context.document = {
    createElement: makeNode,
    querySelector(selector) {
      if (selector === "#migrationPreviewBtn") return button;
      if (selector === "#migrationPreviewResults") return output;
      return null;
    }
  };
  const flatten = node => [node.textContent, ...node.children.map(flatten)].join(" ");
  return { button, output, flatten };
}

test("UI blocks the preview when local storage has a validation issue", () => {
  const dom = createPreviewDom();
  let plannerCalls = 0;
  preview.init({
    getState: () => ({ db: emptyLegacy(), loadIssue: "estrutura inválida" }),
    core,
    migration: {
      planLegacyMigration() {
        plannerCalls += 1;
        throw new Error("O planejador não deveria ser chamado.");
      }
    }
  });

  dom.button.click();

  assert.equal(plannerCalls, 0);
  assert.match(dom.flatten(dom.output), /Prévia bloqueada/);
  assert.match(dom.flatten(dom.output), /cópia bruta/);
});

test("UI runs a read-only preview and displays the blocked-commit state", () => {
  const legacy = emptyLegacy();
  legacy.events.push({ id: "event-ui", title: "Evento de interface" });
  legacy.evidences.push({ id: "evidence-ui", title: "Evidência legada pendente" });
  const before = JSON.stringify(legacy);
  const dom = createPreviewDom();

  preview.init({
    getState: () => ({ db: legacy, loadIssue: null }),
    core,
    migration
  });

  dom.button.click();

  const report = dom.flatten(dom.output);
  assert.match(report, /Estado da prévia: review_required/);
  assert.match(report, /events: 1/);
  assert.match(report, /canCommit = false/);
  assert.match(report, /Nenhum dado foi gravado/);
  assert.match(report, /Arquivo de migração verificado e protegido contra alterações acidentais/);
  assert.match(report, /events: correspondência confirmada/);
  assert.equal(JSON.stringify(legacy), before);
});
