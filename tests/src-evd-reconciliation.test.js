"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const Project=require("../project-integration.js");
const calculator=require("../consequence-calculator.js");
const impactIntegrity=require("../impact-cost-integrity.js");
const causalIntegrity=require("../causal-record.js");
const icehIntegrity=require("../iceh-integrity.js");
const services={calculator,impactIntegrity,causalIntegrity,icehIntegrity};

const sourceRef={sourceId:"bundle-iceh-1",recordId:"SRC-001"};
const evidenceRef={sourceId:"bundle-iceh-1",recordId:"EVD-001"};

function reviewFields(){
 return {
  reconciliation_status:"RECONCILED",
  reconciliation_reviewer:"Revisão independente de teste",
  reconciliation_date:"2026-12-31",
  reconciliation_reference:"REV-SRC-EVD-TEST-001"
 };
}
function sourceRecord(overrides={}){
 return {
  sourceId:sourceRef.sourceId,recordId:sourceRef.recordId,
  rawRecord:{
   fonte_id:sourceRef.recordId,title:"Relatório estatístico oficial",institution:"Instituição de teste",
   publication_year:"2022",source_type:"Relatório institucional",url:"https://example.org/source",...reviewFields(),
   ...(overrides.rawRecord||{})
  },
  provenance:{fields:{
   fonte_id:{sheet:"Fontes",cell:"A2"},title:{sheet:"Fontes",cell:"B2"},
   institution:{sheet:"Fontes",cell:"C2"},publication_year:{sheet:"Fontes",cell:"D2"},
   source_type:{sheet:"Fontes",cell:"E2"},url:{sheet:"Fontes",cell:"F2"}
  }},
  ...Object.fromEntries(Object.entries(overrides).filter(([key])=>key!=="rawRecord"))
 };
}
function evidenceRecord(overrides={}){
 return {
  sourceId:evidenceRef.sourceId,recordId:evidenceRef.recordId,
  rawRecord:{
   evidencia_id:evidenceRef.recordId,fonte_id:sourceRef.recordId,
   document_title:"Tabela 4 — série anual",document_type:"Tabela estatística",
   locator:{table:"Tabela 4",row:"8"},period:"2022",evento_id:"event-1",catalog_id:"catalog-1",...reviewFields(),
   ...(overrides.rawRecord||{})
  },
  provenance:{fields:{
   evidencia_id:{sheet:"Evidencias",cell:"A2"},fonte_id:{sheet:"Evidencias",cell:"B2"},
   document_title:{sheet:"Evidencias",cell:"C2"},document_type:{sheet:"Evidencias",cell:"D2"},
   locator:{sheet:"Evidencias",cell:"F2"},localizador:{sheet:"Evidencias",cell:"F2"},document_locator:{sheet:"Evidencias",cell:"F2"},evento_id:{sheet:"Evidencias",cell:"G2"},
   catalog_id:{sheet:"Evidencias",cell:"H2"}
  }},
  references:{sourceRef},
  ...Object.fromEntries(Object.entries(overrides).filter(([key])=>key!=="rawRecord"))
 };
}
function registry({sources,evidences}={}){
 return {tables:{
  Fontes:sources||[sourceRecord()],
  Evidencias:evidences||[evidenceRecord()]
 }};
}
function study(id,indicatorOverrides={}){
 return {
  id,catalogId:"catalog-1",country:"Brasil",periodLabel:"2022",
  indicatorData:[{
   indicatorId:"SERIE-F1",icehComponent:"F1",value:10,unit:"índice",period:"2022",
   evidenceRef:{...evidenceRef},method:"Método de cálculo documentado",
   limitations:"Cobertura documental parcial",...indicatorOverrides
  }]
 };
}
function context(){
 return {selected:true,eventId:"event-1",catalogId:"catalog-1",country:"Brasil",period:"2022"};
}

test("SRC/EVD: registros legados mistos permanecem sem classificação e bloqueiam extração",()=>{
 const oldStudy=study("FICHA-BR-2022",{evidenceId:"ev-legacy",evidenceRef:undefined});
 const oldEvidence=[{id:"ev-legacy",title:"Relatório",author:"Instituição",period:"2022",url:"https://example.org/legacy",kind:"Fonte primária"}];
 const audit=Project.auditSourceEvidenceReconciliation([oldStudy],oldEvidence,{tables:{Fontes:[],Evidencias:[]}});
 assert.equal(audit.status,"PENDENTE_RECONCILIACAO_SRC_EVD");
 assert.equal(audit.summary.eligibleIndicatorCount,0);
 assert.equal(audit.summary.blockedIndicatorCount,1);
 assert.equal(audit.summary.legacyUnclassifiedCount,1);
 assert.equal(audit.perFiche[0].fichaId,"FICHA-BR-2022");
 assert.equal(audit.perIndicator[0].issues[0].code,"LEGACY_EVIDENCE_ID_ONLY");
 assert.deepEqual(audit.perFiche[0].issueCodes,["LEGACY_EVIDENCE_ID_ONLY"]);
 assert.equal(audit.perFiche[0].pendingIndicators.length,1);
 assert.equal(audit.perFiche[0].pendingIndicators[0].indicatorId,"SERIE-F1");
 assert.deepEqual(audit.perFiche[0].pendingIndicators[0].issueCodes,["LEGACY_EVIDENCE_ID_ONLY"]);
 const extracted=Project.collectIcehComponents([oldStudy],oldEvidence,{components:[{id:"F1"}]},context(),{tables:{Fontes:[],Evidencias:[]}});
 assert.equal(extracted.matchedCount,0);
 assert.equal(extracted.missing[0],"F1");
});

test("SRC/EVD: fonte bibliográfica e evidência documental reconciliadas liberam somente o indicador vinculado",()=>{
 const audit=Project.auditSourceEvidenceReconciliation([study("FICHA-BR-2022")],[],registry());
 assert.equal(audit.status,"SRC_EVD_RECONCILIADO");
 assert.equal(audit.summary.eligibleIndicatorCount,1);
 assert.equal(audit.summary.blockedIndicatorCount,0);
 assert.equal(audit.perFiche[0].status,"RECONCILIADA");
 assert.equal(audit.perIndicator[0].extractable,true);
 const extracted=Project.collectIcehComponents([study("FICHA-BR-2022")],[],{components:[{id:"F1"}]},context(),registry());
 assert.equal(extracted.matchedCount,1);
 assert.equal(extracted.components.F1.evidenceRef.recordId,"EVD-001");
 assert.equal(extracted.components.F1.sourceRef.recordId,"SRC-001");
 assert.equal(extracted.components.F1.sourceUrl,"https://example.org/source");
});

test("SRC/EVD: uma mesma evidência referenciada em fichas diferentes é listada como compartilhada, sem fusão",()=>{
 const rows=[study("FICHA-BR-2022"),study("FICHA-CL-2022")];
 rows[1].country="Chile";
 const audit=Project.auditSourceEvidenceReconciliation(rows,[],registry());
 assert.equal(audit.summary.eligibleIndicatorCount,2);
 assert.equal(audit.sharedEvidenceReferences.length,1);
 assert.equal(audit.sharedEvidenceReferences[0].recordId,"EVD-001");
 assert.equal(audit.sharedEvidenceReferences[0].fichaCount,2);
 assert.deepEqual(audit.sharedEvidenceReferences[0].uses.map(use=>use.fichaId),["FICHA-BR-2022","FICHA-CL-2022"]);
 assert.equal(audit.perFiche.length,2);
});

test("SRC/EVD: referências compartilhadas distinguem fichas de populações diferentes com o mesmo ID",()=>{
 const rows=[
  {...study("FICHA-BR-2022"),origin:"FICHA_OPERACIONAL"},
  {...study("FICHA-BR-2022"),origin:"CATALOGO_ATUAL"}
 ];
 const audit=Project.auditSourceEvidenceReconciliation(rows,[],registry());
 assert.equal(audit.summary.duplicateFicheIdentityCount,0);
 assert.equal(audit.sharedEvidenceReferences.length,1);
 assert.equal(audit.sharedEvidenceReferences[0].fichaCount,2);
 assert.deepEqual(audit.sharedEvidenceReferences[0].fichas,[
  {origin:"FICHA_OPERACIONAL",fichaId:"FICHA-BR-2022"},
  {origin:"CATALOGO_ATUAL",fichaId:"FICHA-BR-2022"}
 ]);
 assert.equal(audit.sharedSourceReferences.length,1);
 assert.equal(audit.sharedSourceReferences[0].fichaCount,2);
});

test("SRC/EVD: IDs de ficha repetidos na mesma população são reportados como colisão",()=>{
 const rows=[study("FICHA-BR-2022"),study("FICHA-BR-2022")];
 const audit=Project.auditSourceEvidenceReconciliation(rows,[],registry());
 assert.equal(audit.summary.duplicateFicheIdentityCount,1);
 assert.equal(audit.duplicateFicheIdentities.length,1);
 assert.equal(audit.duplicateFicheIdentities[0].origin,"FICHA_OPERACIONAL");
 assert.equal(audit.duplicateFicheIdentities[0].fichaId,"FICHA-BR-2022");
 assert.equal(audit.duplicateFicheIdentities[0].occurrences.length,2);
 assert.equal(audit.status,"PENDENTE_RECONCILIACAO_SRC_EVD");
});

test("SRC/EVD: mesmo ID em populações distintas não é colisão de identidade",()=>{
 const rows=[
  {...study("FICHA-BR-2022"),origin:"FICHA_OPERACIONAL"},
  {...study("FICHA-BR-2022"),origin:"CATALOGO_ATUAL"}
 ];
 const audit=Project.auditSourceEvidenceReconciliation(rows,[],registry());
 assert.equal(audit.summary.duplicateFicheIdentityCount,0);
 assert.deepEqual(audit.duplicateFicheIdentities,[]);
});

test("SRC/EVD: IDs compostos documentais duplicados bloqueiam a referência ambígua",()=>{
 const duplicate=evidenceRecord();
 const audit=Project.auditSourceEvidenceReconciliation(
  [study("FICHA-BR-2022")],[],registry({evidences:[evidenceRecord(),duplicate]})
 );
 assert.equal(audit.status,"PENDENTE_RECONCILIACAO_SRC_EVD");
 assert.equal(audit.summary.duplicateEvidenceIdentityCount,1);
 assert.equal(audit.perIndicator[0].extractable,false);
 assert.equal(audit.perIndicator[0].issues[0].code,"DUPLICATE_EVIDENCE_REFERENCE");
});

test("SRC/EVD: DOI ou URL idêntico em registros-fonte diferentes é sinalizado, não fundido",()=>{
 const secondSource={
  sourceId:"bundle-iceh-2",recordId:"SRC-002",
  rawRecord:{...sourceRecord().rawRecord,fonte_id:"SRC-002"},
  provenance:{fields:{fonte_id:{sheet:"Fontes",cell:"A3"}}}
 };
 const secondEvidence={
  ...evidenceRecord(),sourceId:"bundle-iceh-2",recordId:"EVD-002",
  rawRecord:{...evidenceRecord().rawRecord,evidencia_id:"EVD-002",fonte_id:"SRC-002"},
  references:{sourceRef:{sourceId:"bundle-iceh-2",recordId:"SRC-002"}}
 };
 const secondFiche=study("FICHA-PT-2022",{evidenceRef:{sourceId:"bundle-iceh-2",recordId:"EVD-002"}});
 const audit=Project.auditSourceEvidenceReconciliation(
  [study("FICHA-BR-2022"),secondFiche],[],
  registry({sources:[sourceRecord(),secondSource],evidences:[evidenceRecord(),secondEvidence]})
 );
 assert.equal(audit.possibleDuplicateSources.length,1);
 assert.equal(audit.summary.possibleDuplicateSourceCount,1);
 assert.equal(audit.perIndicator.every(item=>!item.extractable),true);
 assert.ok(audit.perIndicator[0].issues.some(issue=>issue.code==="POSSIBLE_DUPLICATE_BIBLIOGRAPHIC_SOURCE"));
});

test("SRC/EVD: URL institucional compartilhada por publicações distintas não é duplicidade bibliográfica automática",()=>{
 const second=sourceRecord({
  sourceId:"bundle-iceh-2",recordId:"SRC-002",
  rawRecord:{fonte_id:"SRC-002",title:"Boletim estatístico anual",publication_year:"2023",
   url:"https://example.org/source"}
 });
 const first=sourceRecord({rawRecord:{title:"Relatório estatístico oficial",publication_year:"2022"}});
 const secondEvidence={
  ...evidenceRecord(),sourceId:"bundle-iceh-2",recordId:"EVD-002",
  rawRecord:{...evidenceRecord().rawRecord,evidencia_id:"EVD-002",fonte_id:"SRC-002"},
  references:{sourceRef:{sourceId:"bundle-iceh-2",recordId:"SRC-002"}}
 };
 const audit=Project.auditSourceEvidenceReconciliation(
  [study("FICHA-BR-2022"),study("FICHA-PT-2023",{evidenceRef:{sourceId:"bundle-iceh-2",recordId:"EVD-002"}})],[],
  registry({sources:[first,second],evidences:[evidenceRecord(),secondEvidence]})
 );
 assert.equal(audit.possibleDuplicateSources.length,0);
 assert.equal(audit.summary.possibleDuplicateSourceCount,0);
 assert.equal(audit.summary.duplicateSourceIdentityCount,0);
 assert.equal(audit.perIndicator.every(item=>item.extractable),true);
});

test("SRC/EVD: mesmo documento com localizadores diferentes vira candidato de revisão, sem fusão",()=>{
 const second={
  ...evidenceRecord(),sourceId:"bundle-iceh-2",recordId:"EVD-002",
  rawRecord:{...evidenceRecord().rawRecord,evidencia_id:"EVD-002",fonte_id:"SRC-001",
   locator:{table:"Tabela 4",row:"9"}},
  references:{sourceRef}
 };
 const audit=Project.auditSourceEvidenceReconciliation(
  [study("FICHA-BR-2022")],[],registry({evidences:[evidenceRecord(),second]})
 );
 assert.equal(audit.summary.sameDocumentDifferentLocatorCandidateCount,1);
 assert.equal(audit.sameDocumentDifferentLocatorCandidates.length,1);
 assert.deepEqual(audit.sameDocumentDifferentLocatorCandidates[0].records.map(row=>row.recordId),["EVD-001","EVD-002"]);
 assert.equal(audit.summary.duplicateEvidenceIdentityCount,0);
 assert.equal(audit.perIndicator[0].extractable,true);
});

test("SRC/EVD: localizadores equivalentes em pacotes distintos são sinalizados e aguardam revisão humana",()=>{
 const second={
  ...evidenceRecord(),sourceId:"bundle-iceh-2",recordId:"EVD-002",
  rawRecord:{...evidenceRecord().rawRecord,evidencia_id:"EVD-002",fonte_id:"SRC-001",
   locator:{row:"8",table:"tabela 4"}},
  references:{sourceRef}
 };
 const first=evidenceRecord({rawRecord:{
  ...evidenceRecord().rawRecord,locator:{table:"Tabela   4",row:" 8 "}
 }});
 const audit=Project.auditSourceEvidenceReconciliation(
  [study("FICHA-LOCALIZADOR-EQUIVALENTE")],[],registry({evidences:[first,second]})
 );
 assert.equal(audit.summary.possibleDuplicateEvidenceCount,1);
 assert.equal(audit.possibleDuplicateEvidences.length,1);
 assert.equal(audit.summary.sameDocumentDifferentLocatorCandidateCount,0);
 assert.equal(audit.sameDocumentDifferentLocatorCandidates.length,0);
 assert.equal(audit.perIndicator[0].extractable,false);
 assert.equal(audit.perIndicator[0].issues.some(issue=>issue.code==="POSSIBLE_DUPLICATE_DOCUMENTARY_EVIDENCE"),true);
 assert.equal(audit.perFiche[0].pendingIndicators.length,1);
 assert.equal(audit.perFiche[0].pendingIndicators[0].issueCodes.includes("POSSIBLE_DUPLICATE_DOCUMENTARY_EVIDENCE"),true);
 assert.equal(audit.summary.blockedIndicatorCount,1);
 assert.equal(audit.perFiche[0].status,"PENDENTE_RECONCILIACAO_SRC_EVD");
 assert.equal(audit.perFiche[0].blockedIndicatorCount,1);
 assert.equal(audit.perFiche[0].issueCodes.includes("POSSIBLE_DUPLICATE_DOCUMENTARY_EVIDENCE"),true);
 assert.equal(audit.perFiche[0].pendingIndicators[0].indicatorId,"SERIE-F1");
});

test("SRC/EVD: título igual em períodos distintos é candidato de edições diferentes, sem fusão",()=>{
 const second={
  ...evidenceRecord(),sourceId:"bundle-iceh-2",recordId:"EVD-002",
  rawRecord:{...evidenceRecord().rawRecord,evidencia_id:"EVD-002",fonte_id:"SRC-001",
   period:"2023",locator:{table:"Tabela 4",row:"8"}},
  references:{sourceRef}
 };
 const audit=Project.auditSourceEvidenceReconciliation(
  [study("FICHA-BR-2022")],[],registry({evidences:[evidenceRecord(),second]})
 );
 assert.equal(audit.summary.sameTitleDifferentPeriodCandidateCount,1);
 assert.equal(audit.sameTitleDifferentPeriodCandidates.length,1);
 assert.deepEqual(audit.sameTitleDifferentPeriodCandidates[0].records.map(row=>row.period),["2022","2023"]);
 assert.equal(audit.summary.duplicateEvidenceIdentityCount,0);
 assert.equal(audit.perIndicator[0].extractable,true);
});

test("SRC/EVD: localizadores documentais divergentes entre aliases bloqueiam a extração e identificam os campos",()=>{
 const conflicting=evidenceRecord({rawRecord:{
  locator:{table:"Tabela 4",row:"8"},localizador:{table:"Tabela 5",row:"8"}
 }});
 const audit=Project.auditSourceEvidenceReconciliation(
  [study("FICHA-BR-2022")],[],registry({evidences:[conflicting]})
 );
 const issue=audit.perIndicator[0].issues.find(item=>item.code==="DOCUMENT_LOCATOR_ALIAS_CONFLICT");
 assert.equal(audit.perIndicator[0].extractable,false);
 assert.deepEqual(issue.aliases,["locator","localizador"]);
});

test("SRC/EVD: normalização de localizador colapsa espaços internos em aliases e componentes",()=>{
 const equivalent=evidenceRecord({rawRecord:{
  locator:{table:"Tabela   4",row:" 8 "},
  localizador:{row:"8",table:"tabela 4"}
 }});
 const audit=Project.auditSourceEvidenceReconciliation(
  [study("FICHA-LOCALIZADOR-ESPACOS")],[],registry({evidences:[equivalent]})
 );
 assert.equal(audit.perIndicator[0].extractable,true);
 assert.equal(audit.perIndicator[0].issues.some(issue=>
  ["DOCUMENT_LOCATOR_ALIAS_CONFLICT","DOCUMENT_LOCATOR_COMPONENT_CONFLICT"].includes(issue.code)),false);
});

test("SRC/EVD: aliases de localizador equivalentes não criam conflito artificial",()=>{
 const equivalent=evidenceRecord({rawRecord:{
  locator:"  Página 12  ",localizador:"página 12"
 }});
 const audit=Project.auditSourceEvidenceReconciliation(
  [study("FICHA-BR-2022")],[],registry({evidences:[equivalent]})
 );
 assert.equal(audit.perIndicator[0].extractable,true);
 assert.equal(audit.perIndicator[0].issues.some(item=>item.code==="DOCUMENT_LOCATOR_ALIAS_CONFLICT"),false);
});

test("SRC/EVD: componentes de localizador contraditórios bloqueiam e identificam a dimensão",()=>{
 const conflicting=evidenceRecord({rawRecord:{locator:{page:"12",page_number:"13",table:"Tabela 4"}}});
 const audit=Project.auditSourceEvidenceReconciliation(
  [study("FICHA-LOCALIZADOR-CONFLITO")],[],registry({evidences:[conflicting]})
 );
 const issue=audit.perIndicator[0].issues.find(item=>item.code==="DOCUMENT_LOCATOR_COMPONENT_CONFLICT");
 assert.equal(audit.perIndicator[0].extractable,false);
 assert.deepEqual(issue.components,[["page","page_number"]]);
});

test("SRC/EVD: localizadores estruturados equivalentes ignoram chaves vazias e ordem de propriedades",()=>{
 const equivalent=evidenceRecord({rawRecord:{
  locator:{table:" Tabela 4 ",row:"8",page:null},
  localizador:{row:"8",table:"tabela 4"}
 }});
 const audit=Project.auditSourceEvidenceReconciliation(
  [study("FICHA-LOCALIZADOR-EQUIVALENTE")],[],registry({evidences:[equivalent]})
 );
 assert.equal(audit.perIndicator[0].extractable,true);
 assert.equal(audit.perIndicator[0].issues.some(item=>
  ["DOCUMENT_LOCATOR_ALIAS_CONFLICT","DOCUMENT_LOCATOR_COMPONENT_CONFLICT"].includes(item.code)),false);
});

test("SRC/EVD: localizador por célula é válido sem exigir página, tabela ou linha",()=>{
 const evidence=evidenceRecord({rawRecord:{locator:{cell:"B12"}}});
 const audit=Project.auditSourceEvidenceReconciliation(
  [study("FICHA-LOCALIZADOR-CELULA")],[],registry({evidences:[evidence]})
 );
 assert.equal(audit.perIndicator[0].extractable,true);
 assert.equal(audit.perIndicator[0].issues.some(issue=>issue.code==="DOCUMENT_LOCATOR_MISSING"),false);
});

test("SRC/EVD: aliases de célula contraditórios bloqueiam e identificam a dimensão",()=>{
 const evidence=evidenceRecord({rawRecord:{locator:{cell:"B12",celula:"C12"}}});
 const audit=Project.auditSourceEvidenceReconciliation(
  [study("FICHA-LOCALIZADOR-CELULA-CONFLITO")],[],registry({evidences:[evidence]})
 );
 const issue=audit.perIndicator[0].issues.find(item=>item.code==="DOCUMENT_LOCATOR_COMPONENT_CONFLICT");
 assert.equal(audit.perIndicator[0].extractable,false);
 assert.deepEqual(issue.components,[["cell","celula"]]);
});

test("SRC/EVD: alias vazio não oculta localizador alternativo preenchido",()=>{
 const evidence=evidenceRecord({rawRecord:{locator:"   ",localizador:{cell:"B12"},document_locator:null}});
 evidence.provenance.fields.localizador={sheet:"Evidencias",cell:"F2"};
 const audit=Project.auditSourceEvidenceReconciliation(
  [study("FICHA-LOCALIZADOR-ALIAS-VAZIO")],[],registry({evidences:[evidence]})
 );
 assert.equal(audit.perIndicator[0].extractable,true);
 assert.equal(audit.perIndicator[0].issues.some(issue=>
  ["DOCUMENT_LOCATOR_ALIAS_CONFLICT","DOCUMENT_LOCATOR_MISSING"].includes(issue.code)),false);
});

test("SRC/EVD: tipos e valores numéricos inválidos em coordenadas documentais bloqueiam extração",()=>{
 const invalidValues=[
  ["page",false],
  ["row",0],
  ["cell","0"],
  ["page_number",-1],
  ["table",[]],
  ["row",1.5]
 ];
 for(const [field,value] of invalidValues){
  const evidence=evidenceRecord({rawRecord:{locator:{[field]:value}}});
  const audit=Project.auditSourceEvidenceReconciliation(
   [study("FICHA-LOCALIZADOR-INVALIDO-"+field)],[],registry({evidences:[evidence]})
  );
  const issue=audit.perIndicator[0].issues.find(item=>item.code==="DOCUMENT_LOCATOR_COMPONENT_INVALID");
  assert.equal(audit.perIndicator[0].extractable,false,field);
  assert.ok(issue,field);
  assert.ok(issue.invalidComponents.some(item=>item.field===field),field);
 }
});

test("SRC/EVD: valores estruturados numéricos positivos permanecem aceitos",()=>{
 const evidence=evidenceRecord({rawRecord:{locator:{page:12,table:4,row:8,cell:"B8"}}});
 const audit=Project.auditSourceEvidenceReconciliation(
  [study("FICHA-LOCALIZADOR-NUMERICO-VALIDO")],[],registry({evidences:[evidence]})
 );
 assert.equal(audit.perIndicator[0].extractable,true);
 assert.equal(audit.perIndicator[0].issues.some(issue=>
  ["DOCUMENT_LOCATOR_COMPONENT_INVALID","DOCUMENT_LOCATOR_COMPONENT_CONFLICT"].includes(issue.code)),false);
});

test("SRC/EVD: classificação, revisão, proveniência e localizador incompletos mantêm o indicador bloqueado",()=>{
 const weakEvidence=evidenceRecord({rawRecord:{
  ...reviewFields(),evidencia_id:evidenceRef.recordId,document_title:"Documento",document_type:"Registro / evidência",
  locator:null,reconciliation_status:"PENDENTE"
 },provenance:{}});
 const audit=Project.auditSourceEvidenceReconciliation(
  [study("FICHA-BR-2022")],[],registry({evidences:[weakEvidence]})
 );
 const codes=audit.perIndicator[0].issues.map(issue=>issue.code);
 assert.equal(audit.perIndicator[0].extractable,false);
 assert.ok(codes.includes("EVIDENCE_NOT_RECONCILED"));
 assert.ok(codes.includes("EVIDENCE_PROVENANCE_MISSING"));
 assert.ok(codes.includes("DOCUMENT_TYPE_UNCLASSIFIED"));
 assert.ok(codes.includes("DOCUMENT_LOCATOR_MISSING"));
});

test("SRC/EVD: referência bibliográfica explícita malformada no indicador bloqueia a extração",()=>{
 const malformedRefs=[
  {recordId:"SRC-001"},
  {sourceId:"bundle-iceh-1"},
  {sourceId:"bundle-iceh-1",recordId:"SRC-001",extra:"não permitido"},
  "SRC-001"
 ];
 for(const sourceRef of malformedRefs){
  const audit=Project.auditSourceEvidenceReconciliation(
   [study("FICHA-BR-2022",{sourceRef})],[],registry()
  );
  assert.equal(audit.perIndicator[0].extractable,false,JSON.stringify(sourceRef));
  assert.ok(audit.perIndicator[0].issues.some(issue=>issue.code==="INDICATOR_SOURCE_REFERENCE_INVALID"),JSON.stringify(sourceRef));
 }
});

test("SRC/EVD: referência bibliográfica declarada no indicador deve coincidir com a fonte da evidência",()=>{
 const otherRef={sourceId:"bundle-iceh-other",recordId:"SRC-OTHER"};
 const audit=Project.auditSourceEvidenceReconciliation(
  [study("FICHA-BR-2022",{sourceRef:otherRef})],[],registry()
 );
 assert.equal(audit.perIndicator[0].extractable,false);
 assert.ok(audit.perIndicator[0].issues.some(issue=>issue.code==="INDICATOR_SOURCE_REFERENCE_MISMATCH"));
 assert.deepEqual(audit.perIndicator[0].declaredSourceRef,otherRef);
 assert.deepEqual(audit.perFiche[0].pendingIndicators[0].declaredSourceRef,otherRef);
 assert.deepEqual(audit.perFiche[0].pendingIndicators[0].sourceRef,sourceRef);
});

test("SRC/EVD: referência de fonte declarada inválida é preservada mesmo quando falta evidenceRef",()=>{
 const audit=Project.auditSourceEvidenceReconciliation(
  [study("FICHA-BR-2022",{evidenceRef:undefined,sourceRef:{sourceId:"bundle-iceh-1",recordId:"SRC-001",extra:"invalid"}})],
  [],registry()
 );
 assert.equal(audit.perIndicator[0].extractable,false);
 const codes=audit.perIndicator[0].issues.map(issue=>issue.code);
 assert.ok(codes.includes("EVIDENCE_REF_MISSING"));
 assert.ok(codes.includes("INDICATOR_SOURCE_REFERENCE_INVALID"));
 assert.deepEqual(audit.perIndicator[0].declaredSourceRef,
  {sourceId:"bundle-iceh-1",recordId:"SRC-001",extra:"invalid"});
});

test("SRC/EVD: candidatura manual sem referências reconciliadas não contorna o gate integrado",()=>{
 const calculator=require("../consequence-calculator.js");
 const impactIntegrity=require("../impact-cost-integrity.js");
 const causalIntegrity=require("../causal-record.js");
 const icehIntegrity=require("../iceh-integrity.js");
 const candidate={value:10,evidenceId:"ev-legacy",evidence:"ev-legacy",period:"2022",sourceUrl:"https://example.org/legacy",method:"Método",limitations:"Limite"};
 const result=Project.build({
  evidences:[{id:"ev-legacy",author:"Instituição",url:"https://example.org/legacy",period:"2022",kind:"Fonte primária"}],
  icehContext:context(),icehComponents:{F1:candidate}
 },{
  calculator,impactIntegrity,causalIntegrity,icehIntegrity
 });
 assert.equal(result.iceh.score,null);
 assert.equal(result.iceh.linkedEvidenceComponentCount,0);
 assert.ok(result.iceh.rejectedCandidates.some(item=>item.reason==="CANDIDATO_SRC_EVD_NAO_RECONCILIADO"));
});

test("SRC/EVD: referências compartilhadas não mascaram uma pendência em uma das fichas",()=>{
 const incomplete=study("FICHA-CL-2022");
 incomplete.country="Chile";
 incomplete.periodLabel="";
 incomplete.indicatorData[0].period="";
 const audit=Project.auditSourceEvidenceReconciliation(
  [study("FICHA-BR-2022"),incomplete],[],registry()
 );
 assert.equal(audit.summary.eligibleIndicatorCount,1);
 assert.equal(audit.summary.blockedIndicatorCount,1);
 assert.equal(audit.sharedEvidenceReferences.length,1);
 const brazil=audit.perFiche.find(f=>f.fichaId==="FICHA-BR-2022");
 const chile=audit.perFiche.find(f=>f.fichaId==="FICHA-CL-2022");
 assert.equal(brazil.status,"RECONCILIADA");
 assert.equal(brazil.pendingIndicators.length,0);
 assert.equal(chile.status,"PENDENTE_RECONCILIACAO_SRC_EVD");
 assert.equal(chile.blockedIndicatorCount,1);
 assert.equal(chile.pendingIndicators.length,1);
 assert.equal(chile.pendingIndicators[0].issueCodes.includes("INDICATOR_PERIOD_MISSING"),true);
 assert.equal(chile.issueCodes.includes("INDICATOR_PERIOD_MISSING"),true);
});



test("SRC/EVD: evidência tipada sem evento explícito aparece no inventário geral, sem atribuição automática",()=>{
 const eventUnclassified=evidenceRecord({rawRecord:{evento_id:""}});
 const audit=Project.auditSourceEvidenceReconciliation(
  [],[],registry({evidences:[eventUnclassified]})
 );
 assert.ok(audit.registryMetadataIssues.some(issue=>
  issue.recordId==="EVD-001"&&issue.code==="EVENT_REFERENCE_UNCLASSIFIED"
 ));
 assert.equal(audit.status,"PENDENTE_RECONCILIACAO_SRC_EVD");
});


test("SRC/EVD: evidência regional sem evento único pode permanecer assim após revisão rastreável",()=>{
 const regionalEvidence=evidenceRecord({rawRecord:{
  evento_id:"",
  event_scope_status:"REGIONAL_CONTEXT",
  event_scope_reason:"Tabela 1 da RBA apresenta fluxos para mercados emergentes e agregados regionais, sem decomposição dos três países do evento.",
  ...reviewFields()
 },provenance:{fields:{
  ...evidenceRecord().provenance.fields,
  event_scope_status:{sheet:"Evidencias",cell:"I2"},
  event_scope_reason:{sheet:"Evidencias",cell:"J2"}
 }}});
 const audit=Project.auditSourceEvidenceReconciliation(
  [],[],registry({evidences:[regionalEvidence]})
 );
 assert.equal(audit.registryMetadataIssues.some(issue=>issue.code==="EVENT_REFERENCE_UNCLASSIFIED"),false);
 assert.equal(audit.status,"SRC_EVD_RECONCILIADO");
});

test("SRC/EVD: escopo geral ou regional não substitui evento_id em extração específica",()=>{
 const fiche=study("FICHA-EVENTO-REGIONAL");
 fiche.eventId="event-1";
 const regionalEvidence=evidenceRecord({rawRecord:{
  evento_id:"",
  event_scope_status:"REGIONAL_CONTEXT",
  event_scope_reason:"Agregado regional sem decomposição por país.",
  ...reviewFields()
 }});
 const audit=Project.auditSourceEvidenceReconciliation(
  [fiche],[],registry({evidences:[regionalEvidence]})
 );
 assert.equal(audit.perIndicator[0].extractable,false);
 assert.ok(audit.perIndicator[0].issues.some(issue=>issue.code==="EVENTO_DA_EVIDENCIA_AUSENTE"));
});

test("SRC/EVD: fichas históricas do catálogo entram no relatório e não são promovidas por URL isolada",()=>{
 const result=Project.build({
  catalog:[{id:"EVENTO-TESTE",countryData:{
   Brasil:{period:"2022",indicators:[{name:"Indicador Brasil",value:1,source:"Instituição",url:"https://example.org/br"}]},
   Chile:{period:"2021",indicators:[{name:"Indicador Chile",value:2,source:"Instituição",url:"https://example.org/cl"}]}
  }}],
  srcEvdRegistry:{tables:{Fontes:[],Evidencias:[]}}
 },services);
 const report=result.sourceEvidenceReconciliation;
 assert.equal(report.summary.catalogFicheCount,2);
 assert.equal(report.summary.operationalFicheCount,0);
 assert.equal(report.summary.indicatorCount,2);
 assert.equal(report.summary.eligibleIndicatorCount,0);
 assert.ok(report.perFiche.some(fiche=>fiche.fichaId==="CATALOGO:EVENTO-TESTE:Brasil"&&fiche.origin==="CATALOGO_ATUAL"));
 assert.ok(report.perIndicator.every(item=>item.issues.some(issue=>issue.code==="EVIDENCE_REF_MISSING")));
});

test("SRC/EVD: IDs documentais legados compartilhados entre fichas são listados sem classificação ou fusão",()=>{
 const first=study("FICHA-BR-2022",{evidenceRef:undefined,evidenceId:"LEGACY-42",sourceUrl:"https://example.org/shared"});
 const second=study("FICHA-CL-2022",{evidenceRef:undefined,evidenceId:"LEGACY-42",sourceUrl:"https://example.org/shared"});
 second.country="Chile";
 const audit=Project.auditSourceEvidenceReconciliation(
  [first,second],[],{tables:{Fontes:[],Evidencias:[]}}
 );
 assert.equal(audit.summary.sharedLegacyEvidenceIdCount,1);
 assert.equal(audit.summary.sharedLegacySourceUrlCount,1);
 assert.equal(audit.sharedLegacyEvidenceReferences[0].recordId,"LEGACY-42");
 assert.equal(audit.sharedLegacyEvidenceReferences[0].fichaCount,2);
 assert.equal(audit.summary.eligibleIndicatorCount,0);
});

test("SRC/EVD: registros tipados sem revisão final aparecem no relatório mesmo sem ligação a indicador",()=>{
 const pendingSource=sourceRecord({rawRecord:{
  reconciliation_status:"PENDENTE",
  source_type:""
 }});
 pendingSource.provenance={};
 const audit=Project.auditSourceEvidenceReconciliation(
  [],[],registry({sources:[pendingSource],evidences:[]})
 );
 assert.equal(audit.summary.unclassifiedRegistryRecordCount,1);
 assert.ok(audit.registryStructureIssues.some(issue=>issue.code==="PROVENANCE_MISSING"));
 assert.ok(audit.registryStructureIssues.some(issue=>issue.code==="FIELD_PROVENANCE_MISSING"));
 assert.equal(audit.unclassifiedRegistryRecords[0].recordId,"SRC-001");
 assert.equal(audit.unclassifiedRegistryRecords[0].status,"PENDENTE");
 assert.ok(audit.registryStructureIssues.some(issue=>issue.code==="PROVENANCE_MISSING"));
 assert.equal(audit.status,"PENDENTE_RECONCILIACAO_SRC_EVD");
});


test("SRC/EVD: metadados bibliográficos e documentais ausentes são reportados mesmo sem vínculo com indicador",()=>{
 const incompleteSource={
  sourceId:"bundle-pending",recordId:"SRC-PENDING",
  rawRecord:{fonte_id:"SRC-PENDING",source_type:"Relatório institucional",reconciliation_status:"RECONCILED",
   reconciliation_reviewer:"Revisor",reconciliation_date:"2026-12-31",reconciliation_reference:"REV-1"},
  provenance:{fields:{fonte_id:{sheet:"Fontes",cell:"A2"}}}
 };
 const incompleteEvidence={
  sourceId:"bundle-pending",recordId:"EVD-PENDING",
  rawRecord:{evidencia_id:"EVD-PENDING",document_type:"Tabela estatística",
   reconciliation_status:"RECONCILED",reconciliation_reviewer:"Revisor",
   reconciliation_date:"2026-12-31",reconciliation_reference:"REV-2"},
  provenance:{fields:{evidencia_id:{sheet:"Evidencias",cell:"A2"}}},
  references:{sourceRef:{sourceId:"bundle-pending",recordId:"SRC-PENDING"}}
 };
 const audit=Project.auditSourceEvidenceReconciliation([],[],{
  tables:{Fontes:[incompleteSource],Evidencias:[incompleteEvidence]}
 });
 const issues=audit.registryMetadataIssues.map(item=>item.code);
 assert.ok(issues.includes("BIBLIOGRAPHIC_TITLE_MISSING"));
 assert.ok(issues.includes("BIBLIOGRAPHIC_AUTHOR_OR_INSTITUTION_MISSING"));
 assert.ok(issues.includes("BIBLIOGRAPHIC_PUBLICATION_PERIOD_MISSING"));
 assert.ok(issues.includes("BIBLIOGRAPHIC_URL_OR_DOI_MISSING"));
 assert.ok(issues.includes("DOCUMENT_TITLE_MISSING"));
 assert.ok(issues.includes("DOCUMENT_LOCATOR_MISSING"));
 assert.equal(audit.summary.registryMetadataIssueCount,7);
 assert.equal(audit.registryMetadataIssues.filter(item=>item.table==="Fontes"&&item.recordId==="SRC-PENDING").length,4);
 assert.equal(audit.registryMetadataIssues.filter(item=>item.table==="Evidencias"&&item.recordId==="EVD-PENDING").length,3);
 assert.ok(audit.registryMetadataIssues.every(item=>Number.isInteger(item.index)&&item.index===0));
 assert.deepEqual(audit.registryMetadataIssues.map(item=>item.table).sort(),["Evidencias","Evidencias","Evidencias","Fontes","Fontes","Fontes","Fontes"]);
 assert.equal(audit.status,"PENDENTE_RECONCILIACAO_SRC_EVD");
});

test("SRC/EVD: datas de revisão inválidas também bloqueiam registros órfãos no inventário geral",()=>{
 const invalidDates=["31/12/2026","2026-02-30","2026-13-01","2026-1-01","2026-12-31T00:00:00Z"];
 for(const invalidDate of invalidDates){
  const pending=sourceRecord({rawRecord:{reconciliation_date:invalidDate}});
  const audit=Project.auditSourceEvidenceReconciliation([],[],registry({sources:[pending],evidences:[]}));
  assert.ok(audit.registryMetadataIssues.some(issue=>
   issue.recordId==="SRC-001"&&issue.field==="reconciliation_date"&&issue.code==="REVIEW_DATE_INVALID"),invalidDate);
  assert.equal(audit.summary.unclassifiedRegistryRecordCount,1,invalidDate);
  assert.equal(audit.summary.eligibleIndicatorCount,0,invalidDate);
 }
});

test("SRC/EVD: ficha com acontecimento identificado exige evento_id explícito na evidência",()=>{
 const missingEventEvidence=evidenceRecord({rawRecord:{evento_id:""}});
 const fiche=study("FICHA-EVENTO");
 fiche.eventId="event-1";
 const audit=Project.auditSourceEvidenceReconciliation(
  [fiche],[],registry({evidences:[missingEventEvidence]})
 );
 assert.equal(audit.perIndicator[0].extractable,false);
 assert.ok(audit.perIndicator[0].issues.some(issue=>issue.code==="EVENTO_DA_EVIDENCIA_AUSENTE"));
});

test("SRC/EVD: ficha vinculada ao catálogo exige catalog_id explícito na evidência",()=>{
 const missingCatalogEvidence=evidenceRecord({rawRecord:{catalog_id:""}});
 const audit=Project.auditSourceEvidenceReconciliation(
  [study("FICHA-CATALOGO")],[],registry({evidences:[missingCatalogEvidence]})
 );
 assert.equal(audit.perIndicator[0].extractable,false);
 assert.ok(audit.perIndicator[0].issues.some(issue=>issue.code==="CATALOGO_DA_EVIDENCIA_AUSENTE"));
});


test("SRC/EVD: seleção por catalogId exige evento_id da evidência conforme o contexto selecionado",()=>{
 const fiche=study("FICHA-CONTEXTO");
 const missingEventEvidence=evidenceRecord({rawRecord:{evento_id:""}});
 const extracted=Project.collectIcehComponents(
  [fiche],[],{components:[{id:"F1"}]},context(),
  registry({evidences:[missingEventEvidence]})
 );
 assert.equal(extracted.matchedCount,0);
 assert.equal(extracted.missing[0],"F1");
 assert.ok(extracted.rejected.some(item=>item.fields.includes("EVENTO_DA_EVIDENCIA_AUSENTE")));
});

test("SRC/EVD: divergências entre ficha e documento continuam bloqueando a extração",()=>{
 const divergentEvidence=evidenceRecord({rawRecord:{evento_id:"event-other",catalog_id:"catalog-other"}});
 const fiche=study("FICHA-DIVERGENTE");
 fiche.eventId="event-1";
 const audit=Project.auditSourceEvidenceReconciliation(
  [fiche],[],registry({evidences:[divergentEvidence]})
 );
 const codes=audit.perIndicator[0].issues.map(issue=>issue.code);
 assert.equal(audit.perIndicator[0].extractable,false);
 assert.ok(codes.includes("EVIDENCE_EVENT_MISMATCH"));
 assert.ok(codes.includes("EVIDENCE_CATALOG_MISMATCH"));
});



test("SRC/EVD: fonte tipada deve coincidir com fonte_id bruto da evidência",()=>{
 const mismatched=evidenceRecord({rawRecord:{fonte_id:"SRC-OTHER"}});
 const audit=Project.auditSourceEvidenceReconciliation(
  [study("FICHA-BR-2022")],[],registry({evidences:[mismatched]})
 );
 const codes=audit.perIndicator[0].issues.map(issue=>issue.code);
 assert.equal(audit.perIndicator[0].extractable,false);
 assert.ok(codes.includes("EVIDENCE_SOURCE_REFERENCE_MISMATCH"));
 assert.ok(audit.registryStructureIssues.some(issue=>issue.code==="EVIDENCE_SOURCE_REFERENCE_MISMATCH"));
});

test("SRC/EVD: campo documental sem proveniência de célula bloqueia extração",()=>{
 const missingProvenance=evidenceRecord();
 delete missingProvenance.provenance.fields.document_title;
 const audit=Project.auditSourceEvidenceReconciliation(
  [study("FICHA-BR-2022")],[],registry({evidences:[missingProvenance]})
 );
 assert.equal(audit.perIndicator[0].extractable,false);
 assert.ok(audit.perIndicator[0].issues.some(issue=>
  issue.code==="EVIDENCE_FIELD_PROVENANCE_MISSING"&&issue.field==="document_title"
 ));
});

test("SRC/EVD: evidência órfã ou sem fonte tipada é reportada mesmo sem indicador vinculado",()=>{
 const orphan=evidenceRecord({references:{sourceRef:{sourceId:"bundle-iceh-1",recordId:"SRC-NOT-FOUND"}}});
 const audit=Project.auditSourceEvidenceReconciliation(
  [],[],registry({evidences:[orphan]})
 );
 assert.equal(audit.status,"PENDENTE_RECONCILIACAO_SRC_EVD");
 assert.ok(audit.registryStructureIssues.some(issue=>
  issue.code==="EVIDENCE_SOURCE_REFERENCE_UNRESOLVED"
 ));
});

test("SRC/EVD: data de revisão inválida não libera a extração",()=>{
 for(const invalidDate of ["31/12/2026","2026-02-30","2026-13-01","2026-1-01","2026-12-31T00:00:00Z"]){
  const audit=Project.auditSourceEvidenceReconciliation(
   [study("FICHA-BR-2022")],[],
   registry({evidences:[evidenceRecord({rawRecord:{...reviewFields(),reconciliation_date:invalidDate}})]})
  );
  assert.equal(audit.perIndicator[0].extractable,false,invalidDate);
  assert.ok(audit.perIndicator[0].issues.some(issue=>issue.code==="EVIDENCE_REVIEW_DATE_INVALID"),invalidDate);
 }
 const valid=Project.auditSourceEvidenceReconciliation(
  [study("FICHA-BR-2022")],[],registry()
 );
 assert.equal(valid.perIndicator[0].extractable,true);
});

test("SRC/EVD: títulos bibliográficos com espaços equivalentes geram a mesma candidata de duplicidade",()=>{
 const first=sourceRecord({rawRecord:{
  ...sourceRecord().rawRecord,
  title:"Relatório   anual    de desenvolvimento",
  url:"https://example.org/relatorio",
  publication_year:"2022"
 }});
 const second=sourceRecord({sourceId:"bundle-iceh-2",recordId:"SRC-002",rawRecord:{
  ...sourceRecord().rawRecord,
  fonte_id:"SRC-002",
  title:"Relatório anual de desenvolvimento",
  url:"https://example.org/relatorio",
  publication_year:"2022"
 }});
 const audit=Project.auditSourceEvidenceReconciliation(
  [],[],registry({sources:[first,second],evidences:[]})
 );
 assert.equal(audit.summary.possibleDuplicateSourceCount,1);
 assert.equal(audit.possibleDuplicateSources.length,1);
 assert.deepEqual(audit.possibleDuplicateSources[0].records.map(row=>row.recordId),["SRC-001","SRC-002"]);
 assert.equal(audit.summary.eligibleIndicatorCount,0);
});

test("SRC/EVD: fontes sem evidência e evidências sem indicador são inventariadas sem bloqueio automático",()=>{
 const unusedSource=sourceRecord({sourceId:"bundle-unused",recordId:"SRC-UNUSED",rawRecord:{
  ...sourceRecord().rawRecord,fonte_id:"SRC-UNUSED",title:"Publicação de referência ainda não utilizada",
  url:"https://example.org/unused"
 }});
 const unusedSourceRef={sourceId:"bundle-unused",recordId:"SRC-UNUSED"};
 const orphanSource=sourceRecord({sourceId:"bundle-orphan",recordId:"SRC-ORPHAN",rawRecord:{
  ...sourceRecord().rawRecord,fonte_id:"SRC-ORPHAN",title:"Referência bibliográfica sem evidência",
  url:"https://example.org/orphan"
 }});
 const unusedEvidence={
  ...evidenceRecord(),sourceId:"bundle-unused",recordId:"EVD-UNUSED",
  rawRecord:{...evidenceRecord().rawRecord,evidencia_id:"EVD-UNUSED",fonte_id:"SRC-UNUSED"},
  references:{sourceRef:unusedSourceRef}
 };
 const audit=Project.auditSourceEvidenceReconciliation(
  [study("FICHA-BR-2022")],[],registry({sources:[sourceRecord(),unusedSource,orphanSource],evidences:[evidenceRecord(),unusedEvidence]})
 );
 assert.equal(audit.unlinkedSourceRecords.length,1);
 assert.deepEqual(audit.unlinkedSourceRecords[0],{
  sourceId:"bundle-orphan",recordId:"SRC-ORPHAN",status:"CATALOG_SOURCE_NOT_USED",
  reason:"Fonte bibliográfica cadastrada sem evidência documental vinculada; requer classificação de uso, não fusão automática."
 });
 assert.equal(audit.unlinkedEvidenceRecords.length,1);
 assert.equal(audit.unlinkedEvidenceRecords[0].recordId,"EVD-UNUSED");
 assert.equal(audit.unlinkedEvidenceRecords[0].status,"DOCUMENT_EVIDENCE_NOT_USED");
 assert.equal(audit.summary.unlinkedSourceRecordCount,1);
 assert.equal(audit.summary.unlinkedEvidenceRecordCount,1);
 assert.equal(audit.perIndicator[0].extractable,true);
 assert.equal(audit.status,"SRC_EVD_RECONCILIADO");
});

test("SRC/EVD: recordIds iguais em pacotes distintos são inventariados sem colisão nem bloqueio",()=>{
 const sourceA=sourceRecord({rawRecord:{title:"Relatório anual A",publication_year:"2022",url:"https://example.org/a"}});
 const sourceB=sourceRecord({sourceId:"bundle-iceh-2",rawRecord:{
  fonte_id:"SRC-001",title:"Relatório anual B",publication_year:"2023",
  url:"https://example.org/b"
 }});
 const evidenceA=evidenceRecord();
 const evidenceB={
  ...evidenceRecord(),sourceId:"bundle-iceh-2",
  rawRecord:{...evidenceRecord().rawRecord,document_title:"Tabela anual B",
   locator:{table:"Tabela B",row:"9"}},
  references:{sourceRef:{sourceId:"bundle-iceh-2",recordId:"SRC-001"}}
 };
 const audit=Project.auditSourceEvidenceReconciliation(
  [study("FICHA-BR-2022")],[],registry({
   sources:[sourceA,sourceB],evidences:[evidenceA,evidenceB]
  })
 );
 assert.equal(audit.summary.duplicateSourceIdentityCount,0);
 assert.equal(audit.summary.duplicateEvidenceIdentityCount,0);
 assert.deepEqual(audit.sameSourceRecordIdAcrossPackages,[{
  recordId:"SRC-001",sourcePackages:[
   {sourceId:"bundle-iceh-1",occurrenceCount:1},
   {sourceId:"bundle-iceh-2",occurrenceCount:1}
  ]
 }]);
 assert.deepEqual(audit.sameEvidenceRecordIdAcrossPackages,[{
  recordId:"EVD-001",sourcePackages:[
   {sourceId:"bundle-iceh-1",occurrenceCount:1},
   {sourceId:"bundle-iceh-2",occurrenceCount:1}
  ]
 }]);
 assert.equal(audit.summary.sameSourceRecordIdAcrossPackagesCount,1);
 assert.equal(audit.summary.sameEvidenceRecordIdAcrossPackagesCount,1);
 assert.equal(audit.perIndicator[0].extractable,true);
});



test("SRC/EVD: identidade composta duplicada de fonte é explicitada por registro no inventário",()=>{
 const duplicate=sourceRecord();
 const audit=Project.auditSourceEvidenceReconciliation(
  [],[],registry({sources:[sourceRecord(),duplicate],evidences:[]})
 );
 const issues=audit.registryStructureIssues.filter(issue=>issue.code==="DUPLICATE_SOURCE_COMPOSITE_IDENTITY");
 assert.equal(issues.length,2);
 assert.deepEqual(issues.map(issue=>issue.sourceId),["bundle-iceh-1","bundle-iceh-1"]);
 assert.equal(audit.summary.duplicateSourceIdentityCount,1);
 assert.equal(audit.status,"PENDENTE_RECONCILIACAO_SRC_EVD");
});

test("SRC/EVD: identidade composta duplicada de evidência é explicitada por registro no inventário",()=>{
 const duplicate=evidenceRecord();
 const audit=Project.auditSourceEvidenceReconciliation(
  [],[],registry({sources:[],evidences:[evidenceRecord(),duplicate]})
 );
 const issues=audit.registryStructureIssues.filter(issue=>issue.code==="DUPLICATE_EVIDENCE_COMPOSITE_IDENTITY");
 assert.equal(issues.length,2);
 assert.deepEqual(issues.map(issue=>issue.sourceId),["bundle-iceh-1","bundle-iceh-1"]);
 assert.equal(audit.summary.duplicateEvidenceIdentityCount,1);
 assert.equal(audit.status,"PENDENTE_RECONCILIACAO_SRC_EVD");
});

test("SRC/EVD: localizadores de célula malformados não comprovam proveniência",()=>{
 const source=sourceRecord({provenance:{fields:{...sourceRecord().provenance.fields,title:{sheet:"Fontes",cell:"Tabela 2"}}}});
 const evidence=evidenceRecord({provenance:{fields:{...evidenceRecord().provenance.fields,document_title:{sheet:"Evidencias",cell:"Página 4"}}}});
 const audit=Project.auditSourceEvidenceReconciliation(
  [study("FICHA-CELL-REFERENCE")],[],registry({sources:[source],evidences:[evidence]})
 );
 assert.equal(audit.perIndicator[0].extractable,false);
 assert.ok(audit.perIndicator[0].issues.some(issue=>
  issue.code==="EVIDENCE_FIELD_PROVENANCE_INVALID_CELL_REFERENCE"&&issue.field==="document_title"));
 assert.ok(audit.perIndicator[0].issues.some(issue=>
  issue.code==="SOURCE_FIELD_PROVENANCE_INVALID_CELL_REFERENCE"&&issue.field==="title"));
 assert.ok(audit.registryStructureIssues.some(issue=>
  issue.table==="Fontes"&&issue.field==="title"&&issue.code==="FIELD_PROVENANCE_INVALID_CELL_REFERENCE"));
 assert.ok(audit.registryStructureIssues.some(issue=>
  issue.table==="Evidencias"&&issue.field==="document_title"&&issue.code==="FIELD_PROVENANCE_INVALID_CELL_REFERENCE"));
});

test("SRC/EVD: intervalos válidos de células preservam proveniência",()=>{
 const source=sourceRecord({provenance:{fields:{...sourceRecord().provenance.fields,title:{sheet:"Fontes",cell:"B2:C2"}}}});
 const evidence=evidenceRecord({provenance:{fields:{...evidenceRecord().provenance.fields,document_title:{sheet:"Evidencias",cell:"C2:C3"}}}});
 const audit=Project.auditSourceEvidenceReconciliation(
  [study("FICHA-CELL-RANGE")],[],registry({sources:[source],evidences:[evidence]})
 );
 assert.equal(audit.perIndicator[0].extractable,true);
 assert.ok(!audit.perIndicator[0].issues.some(issue=>issue.code.endsWith("INVALID_CELL_REFERENCE")));
});

test("SRC/EVD: cada alias preenchido exige proveniência própria na evidência",()=>{
 const evidence=evidenceRecord({rawRecord:{title:"Título alternativo sem proveniência"}});
 const audit=Project.auditSourceEvidenceReconciliation(
  [study("FICHA-PROVENIENCIA-ALIAS-EVIDENCIA")],[],registry({evidences:[evidence]})
 );
 assert.equal(audit.perIndicator[0].extractable,false);
 assert.ok(audit.perIndicator[0].issues.some(issue=>
  issue.code==="EVIDENCE_FIELD_PROVENANCE_MISSING"&&issue.field==="title"));
 assert.ok(audit.registryStructureIssues.some(issue=>
  issue.table==="Evidencias"&&issue.field==="title"&&issue.code==="FIELD_PROVENANCE_MISSING"));
});

test("SRC/EVD: cada alias preenchido exige proveniência própria na fonte bibliográfica",()=>{
 const source=sourceRecord({rawRecord:{titulo:"Título alternativo sem proveniência"}});
 const audit=Project.auditSourceEvidenceReconciliation(
  [study("FICHA-PROVENIENCIA-ALIAS-FONTE")],[],registry({sources:[source]})
 );
 assert.equal(audit.perIndicator[0].extractable,false);
 assert.ok(audit.perIndicator[0].issues.some(issue=>
  issue.code==="SOURCE_FIELD_PROVENANCE_MISSING"&&issue.field==="titulo"));
 assert.ok(audit.registryStructureIssues.some(issue=>
  issue.table==="Fontes"&&issue.field==="titulo"&&issue.code==="FIELD_PROVENANCE_MISSING"));
});

test("SRC/EVD: URL e DOI simultâneos exigem proveniência individual",()=>{
 const source=sourceRecord({rawRecord:{doi:"10.1234/exemplo"}});
 const audit=Project.auditSourceEvidenceReconciliation(
  [study("FICHA-PROVENIENCIA-URL-DOI")],[],registry({sources:[source]})
 );
 assert.equal(audit.perIndicator[0].extractable,false);
 assert.ok(audit.perIndicator[0].issues.some(issue=>
  issue.code==="SOURCE_FIELD_PROVENANCE_MISSING"&&issue.field==="doi"));
});

test("SRC/EVD: aliases de URL divergentes são inventariados mesmo sem indicador vinculado",()=>{
 const source=sourceRecord({rawRecord:{source_url:"https://example.org/orphan-other"}});
 source.provenance.fields.source_url={sheet:"Fontes",cell:"G2"};
 const audit=Project.auditSourceEvidenceReconciliation(
  [],[],registry({sources:[source],evidences:[]})
 );
 assert.ok(audit.registryMetadataIssues.some(issue=>
  issue.recordId==="SRC-001"&&issue.code==="BIBLIOGRAPHIC_URL_ALIAS_CONFLICT"));
 assert.equal(audit.summary.eligibleIndicatorCount,0);
 assert.equal(audit.status,"PENDENTE_RECONCILIACAO_SRC_EVD");
});

test("SRC/EVD: aliases de DOI divergentes são inventariados mesmo sem indicador vinculado",()=>{
 const source=sourceRecord({rawRecord:{doi:"10.1234/first",DOI:"10.5678/second"}});
 source.provenance.fields.doi={sheet:"Fontes",cell:"H2"};
 source.provenance.fields.DOI={sheet:"Fontes",cell:"I2"};
 const audit=Project.auditSourceEvidenceReconciliation(
  [],[],registry({sources:[source],evidences:[]})
 );
 assert.ok(audit.registryMetadataIssues.some(issue=>
  issue.recordId==="SRC-001"&&issue.code==="BIBLIOGRAPHIC_DOI_ALIAS_CONFLICT"));
 assert.equal(audit.summary.eligibleIndicatorCount,0);
 assert.equal(audit.status,"PENDENTE_RECONCILIACAO_SRC_EVD");
});

test("SRC/EVD: URLs bibliográficas divergentes entre aliases bloqueiam a extração",()=>{
 const source=sourceRecord({rawRecord:{source_url:"https://example.org/other"}});
 source.provenance.fields.source_url={sheet:"Fontes",cell:"G2"};
 const audit=Project.auditSourceEvidenceReconciliation(
  [study("FICHA-URL-ALIAS-CONFLITO")],[],registry({sources:[source]})
 );
 assert.equal(audit.perIndicator[0].extractable,false);
 assert.ok(audit.perIndicator[0].issues.some(issue=>
  issue.code==="BIBLIOGRAPHIC_URL_ALIAS_CONFLICT"&&
  issue.aliases.includes("url")&&issue.aliases.includes("source_url")));
});

test("SRC/EVD: DOI divergentes entre aliases bloqueiam a extração",()=>{
 const source=sourceRecord({rawRecord:{doi:"10.1234/primeiro",DOI:"10.5678/segundo"}});
 source.provenance.fields.doi={sheet:"Fontes",cell:"G2"};
 source.provenance.fields.DOI={sheet:"Fontes",cell:"H2"};
 const audit=Project.auditSourceEvidenceReconciliation(
  [study("FICHA-DOI-ALIAS-CONFLITO")],[],registry({sources:[source]})
 );
 assert.equal(audit.perIndicator[0].extractable,false);
 assert.ok(audit.perIndicator[0].issues.some(issue=>
  issue.code==="BIBLIOGRAPHIC_DOI_ALIAS_CONFLICT"&&
  issue.aliases.includes("doi")&&issue.aliases.includes("DOI")));
});

test("SRC/EVD: aliases bibliográficos equivalentes após normalização não criam conflito",()=>{
 const source=sourceRecord({rawRecord:{
  url:"https://example.org/source?utm_source=one#top",
  source_url:"https://example.org/source?utm_source=two#section",
  doi:"https://doi.org/10.1234/exemplo",
  DOI:"10.1234/EXEMPLO"
 }});
 source.provenance.fields.source_url={sheet:"Fontes",cell:"G2"};
 source.provenance.fields.doi={sheet:"Fontes",cell:"H2"};
 source.provenance.fields.DOI={sheet:"Fontes",cell:"I2"};
 const audit=Project.auditSourceEvidenceReconciliation(
  [study("FICHA-ALIAS-BIBLIOGRAFICO-EQUIVALENTE")],[],registry({sources:[source]})
 );
 assert.equal(audit.perIndicator[0].extractable,true);
 assert.equal(audit.perIndicator[0].issues.some(issue=>
  ["BIBLIOGRAPHIC_URL_ALIAS_CONFLICT","BIBLIOGRAPHIC_DOI_ALIAS_CONFLICT"].includes(issue.code)),false);
});

test("SRC/EVD: proveniência aponta para a aba correta do registro, não apenas para uma célula existente",()=>{
 const wrongEvidenceSheet=evidenceRecord();
 wrongEvidenceSheet.provenance.fields.document_title.sheet="Fontes";
 const evidenceAudit=Project.auditSourceEvidenceReconciliation(
  [study("FICHA-EVIDENCIA-ABA")],[],registry({evidences:[wrongEvidenceSheet]})
 );
 assert.equal(evidenceAudit.perIndicator[0].extractable,false);
 assert.ok(evidenceAudit.perIndicator[0].issues.some(issue=>
  issue.code==="EVIDENCE_FIELD_PROVENANCE_SHEET_MISMATCH"&&issue.field==="document_title"
 ));
 assert.ok(evidenceAudit.registryStructureIssues.some(issue=>
  issue.table==="Evidencias"&&issue.code==="FIELD_PROVENANCE_SHEET_MISMATCH"&&issue.field==="document_title"
 ));

 const wrongSourceSheet=sourceRecord();
 wrongSourceSheet.provenance.fields.title.sheet="Evidencias";
 const sourceAudit=Project.auditSourceEvidenceReconciliation(
  [study("FICHA-FONTE-ABA")],[],registry({sources:[wrongSourceSheet]})
 );
 assert.equal(sourceAudit.perIndicator[0].extractable,false);
 assert.ok(sourceAudit.perIndicator[0].issues.some(issue=>
  issue.code==="SOURCE_FIELD_PROVENANCE_SHEET_MISMATCH"&&issue.field==="title"
 ));
 assert.ok(sourceAudit.registryStructureIssues.some(issue=>
  issue.table==="Fontes"&&issue.code==="FIELD_PROVENANCE_SHEET_MISMATCH"&&issue.field==="title"
 ));
});
