import test from "node:test";
import assert from "node:assert/strict";
import {validateInterchangePreviewV2,TABLE_NAMES} from "../interchange-preview-v2.js";

const ref=(recordId)=>({sourceId:"src-v14",recordId});
const source=()=>({sourceId:"src-v14",schema:"genialidade.xlsx-extraction.v1",extractorVersion:"1.3.0",filename:"controlled-copy.xlsx",sha256:"a".repeat(64),rawExtraction:{tables:{}}});
const TABLE_BY_PRIMARY_KEY={
 evento_id:"Acontecimentos",agente_id:"Agentes",fonte_id:"Fontes",evidencia_id:"Evidencias",
 indicador_id:"Indicadores",relacao_id:"Cadeia_Causal",registro_id:"Aplicacao_C1_C8_2008",
 triagem_id:"ICEH_Triagem_2008",vinculo_id:"Vinculos_Evidencia_Agentes"
};
const row=(recordId,rawRecord,references={})=>{
 const primary=Object.keys(rawRecord).find(key=>TABLE_BY_PRIMARY_KEY[key]);
 const sheet=TABLE_BY_PRIMARY_KEY[primary]||"Fixture";
 const fields={};
 Object.keys(rawRecord).forEach((field,index)=>{
  const column=String.fromCharCode(65+index),value=rawRecord[field];
  fields[field]={sheet,cell:column+"5",row:5,column,data_type:value===null?"n":typeof value==="number"?"n":typeof value==="boolean"?"b":"s"};
 });
 return {sourceId:"src-v14",recordId,rawRecord,provenance:{fields},...(Object.keys(references).length?{references}:{})};
};
function fixture(){
 const tables={
  Acontecimentos:[row("EVT-1",{evento_id:"EVT-1"})],
  Agentes:[row("AGT-1",{agente_id:"AGT-1",fonte_principal_id:"SRC-1"},{sourceRef:ref("SRC-1")})],
  Fontes:[row("SRC-1",{fonte_id:"SRC-1"})],
  Evidencias:[{...row("EVD-1",{evidencia_id:"EVD-1",fonte_id:"SRC-1",evento_id:"EVT-1",agente_id:null},{sourceRef:ref("SRC-1"),eventRef:ref("EVT-1")}),agentCandidates:[{sourceVersion:"controlled-copy.xlsx",fieldName:"agente_id",rawValue:null,provenance:{sheet:"Evidencias",cell:"D5",row:5,column:"D",data_type:"n"}}]}],
  Indicadores:[row("IND-1",{indicador_id:"IND-1",fonte_id:"SRC-1",evento_id:"EVT-1",evidencia_id:"EVD-1"},{sourceRef:ref("SRC-1"),eventRef:ref("EVT-1"),evidenceRef:ref("EVD-1")})],
  Cadeia_Causal:[row("REL-1",{relacao_id:"REL-1",evento_id:"EVT-1",agente_id:null,evidencia_ids:"EVD-1"},{eventRef:ref("EVT-1"),evidenceRefs:[ref("EVD-1")]})],
  Aplicacao_C1_C8_2008:[row("APP-1",{registro_id:"APP-1",evidencias_vinculadas:"EVD-001 a EVD-017",registros_vinculados:"REC-001 a REC-007"})],
  ICEH_Triagem_2008:[row("TRI-1",{triagem_id:"TRI-1",evidencia_id:"EVD-1",indicador_id:"IND-1"},{evidenceRef:ref("EVD-1"),indicatorRef:ref("IND-1")})],
  Vinculos_Evidencia_Agentes:[row("EVAG-1",{vinculo_id:"EVAG-1",evidencia_id:"EVD-1",agente_id:"AGT-1"},{evidenceRef:ref("EVD-1"),agentRef:ref("AGT-1")})]
 };
 const columnName = number => {
  let value=number, name="";
  while(value>0){const remainder=(value-1)%26;name=String.fromCharCode(65+remainder)+name;value=Math.floor((value-1)/26);}
  return name;
 };
 for(const [table,records] of Object.entries(tables)){
  records.forEach((record,rowIndex)=>{
   const rowNumber=rowIndex+5;
   const fields={};
   Object.keys(record.rawRecord).forEach((field,columnIndex)=>{
    const column=columnName(columnIndex+1);
    const value=record.rawRecord[field];
    const data_type=value===null?"n":typeof value==="number"?"n":typeof value==="boolean"?"b":"s";
    fields[field]={sheet:table,cell:column+rowNumber,row:rowNumber,column,data_type};
   });
   record.provenance={fields};
   if(Array.isArray(record.agentCandidates)) record.agentCandidates=record.agentCandidates.map(candidate=>({...candidate,provenance:{...fields.agente_id}}));
  });
 }
 return {contract:"genialidade.iceh.interchange",contractVersion:"0.2.0-draft",mode:"preview-only",sources:[source()],tables};
}

test("requires all nine typed table collections",()=>{
 const input=fixture(); assert.deepEqual(Object.keys(input.tables).sort(),[...TABLE_NAMES].sort());
 const result=validateInterchangePreviewV2(input);
 assert.equal(result.valid,true); assert.equal(result.mode,"preview-only");
 assert.deepEqual(result.counts,Object.fromEntries(TABLE_NAMES.map(n=>[n,1])));
 assert.deepEqual(result.diagnostics,[]);
});
test("validates explicit foreign references across all relevant tables",()=>{
 const input=fixture(); input.tables.Cadeia_Causal[0].references.evidenceRefs[0].recordId="EVD-MISSING";
 const result=validateInterchangePreviewV2(input);
 assert.ok(result.diagnostics.some(d=>d.code==="ORPHAN_REFERENCE"&&d.table==="Cadeia_Causal"));
});
test("preserves ambiguous legacy agent field as candidates and never selects an agent",()=>{
 const input=fixture(); const before=structuredClone(input.tables.Evidencias[0].agentCandidates);
 const result=validateInterchangePreviewV2(input);
 assert.equal(result.valid,true);
 assert.deepEqual(input.tables.Evidencias[0].agentCandidates,before);
 assert.equal("selectedAgentId" in input.tables.Evidencias[0],false);
});
test("rejects a silently selected agent",()=>{
 const input=fixture(); input.tables.Evidencias[0].selectedAgentId="AGT-1";
 const result=validateInterchangePreviewV2(input);
 assert.ok(result.diagnostics.some(d=>d.code==="UNAPPROVED_AGENT_SELECTION"));
});
test("keeps application reference ranges as raw text without expansion",()=>{
 const input=fixture(); const raw=input.tables.Aplicacao_C1_C8_2008[0].rawRecord;
 const before=structuredClone(raw); const result=validateInterchangePreviewV2(input);
 assert.equal(result.valid,true); assert.deepEqual(raw,before);
 assert.equal(raw.evidencias_vinculadas,"EVD-001 a EVD-017");
});
test("detects primary key mismatch and duplicate table IDs",()=>{
 const input=fixture(); input.tables.Agentes[0].rawRecord.agente_id="AGT-OTHER";
 input.tables.Fontes.push(structuredClone(input.tables.Fontes[0]));
 const result=validateInterchangePreviewV2(input);
 assert.ok(result.diagnostics.some(d=>d.code==="PRIMARY_KEY_MISMATCH"));
 assert.ok(result.diagnostics.some(d=>d.code==="DUPLICATE_RECORD_REF"));
});
test("detects missing typed reference for a non-empty raw foreign key",()=>{
 const input=fixture(); delete input.tables.Indicadores[0].references.evidenceRef;
 const result=validateInterchangePreviewV2(input);
 assert.ok(result.diagnostics.some(d=>d.code==="MISSING_TYPED_REFERENCE"&&d.field==="evidencia_id"));
});
test("rejects source references not present in the envelope",()=>{
 const input=fixture(); input.tables.Evidencias[0].sourceId="missing-source";
 const result=validateInterchangePreviewV2(input);
 assert.ok(result.diagnostics.some(d=>d.code==="UNKNOWN_SOURCE"));
});
test("requires cell-level provenance for every raw field and validates the real sheet/cell coordinates",()=>{
 const missing=fixture();
 delete missing.tables.Indicadores[0].provenance.fields.evidencia_id;
 assert.ok(validateInterchangePreviewV2(missing).diagnostics.some(d=>d.code==="CELL_PROVENANCE_MISSING"&&d.field==="evidencia_id"));
 const wrongSheet=fixture();
 wrongSheet.tables.Fontes[0].provenance.fields.fonte_id.sheet="Evidencias";
 assert.ok(validateInterchangePreviewV2(wrongSheet).diagnostics.some(d=>d.code==="CELL_PROVENANCE_INVALID"&&d.table==="Fontes"));
 const wrongCell=fixture();
 wrongCell.tables.Acontecimentos[0].provenance.fields.evento_id.cell="B6";
 assert.ok(validateInterchangePreviewV2(wrongCell).diagnostics.some(d=>d.code==="CELL_PROVENANCE_INVALID"));
});

test("requires ambiguous agent candidates to retain a valid source cell and raw value",()=>{
 const input=fixture();
 const candidate=input.tables.Evidencias[0].agentCandidates[0];
 candidate.rawValue="AGT-WRONG";
 assert.ok(validateInterchangePreviewV2(input).diagnostics.some(d=>d.code==="AGENT_CANDIDATE_PROVENANCE_INVALID"));
 const mismatch=fixture();
 mismatch.tables.Evidencias[0].agentCandidates[0].provenance.cell="E5";
 mismatch.tables.Evidencias[0].agentCandidates[0].provenance.column="E";
 assert.ok(validateInterchangePreviewV2(mismatch).diagnostics.some(d=>d.code==="AGENT_CANDIDATE_SOURCE_CELL_MISMATCH"));
});

test("keeps divergent agent candidates from separate workbook sources as parallel records",()=>{
 const input=fixture();
 const otherSource={...source(),sourceId:"src-v13",filename:"workbook-v13.13.xlsx",sha256:"b".repeat(64)};
 input.sources.push(otherSource);
 const otherRow=row("EVD-1",{evidencia_id:"EVD-1",agente_id:"AGT-LEGACY"});
 otherRow.sourceId=otherSource.sourceId;
 otherRow.provenance={fields:{
  evidencia_id:{sheet:"Evidencias",cell:"A5",row:5,column:"A",data_type:"s"},
  agente_id:{sheet:"Evidencias",cell:"D5",row:5,column:"D",data_type:"s"}
 }};
 otherRow.agentCandidates=[{sourceVersion:otherSource.filename,fieldName:"agente_id",rawValue:"AGT-LEGACY",provenance:otherRow.provenance.fields.agente_id}];
 input.tables.Evidencias.push(otherRow);
 const result=validateInterchangePreviewV2(input);
 assert.equal(result.valid,true);
 assert.deepEqual(input.tables.Evidencias.map(x=>[x.sourceId,x.recordId,x.agentCandidates[0].rawValue]),[
  ["src-v14","EVD-1",null],["src-v13","EVD-1","AGT-LEGACY"]
 ]);
 assert.equal(input.tables.Evidencias.some(x=>"selectedAgentId" in x),false);
});

test("does not mutate the input envelope",()=>{
 const input=fixture(); const before=JSON.stringify(input);
 validateInterchangePreviewV2(input);
 assert.equal(JSON.stringify(input),before);
});
test("rejects import mode and unsupported contract versions",()=>{
 const mode=fixture(); mode.mode="import";
 assert.throws(()=>validateInterchangePreviewV2(mode),/preview/);
 const version=fixture(); version.contractVersion="0.1.0-draft";
 assert.throws(()=>validateInterchangePreviewV2(version),/Versão/);
});


test("preserves all five EVAG rows as independent many-to-many links",()=>{
 const input=fixture();
 input.tables.Agentes.push(
  row("AGT-2",{agente_id:"AGT-2",fonte_principal_id:"SRC-1"},{sourceRef:ref("SRC-1")}),
  row("AGT-3",{agente_id:"AGT-3",fonte_principal_id:"SRC-1"},{sourceRef:ref("SRC-1")})
 );
 input.tables.Evidencias.push(
  row("EVD-2",{evidencia_id:"EVD-2",fonte_id:"SRC-1",evento_id:"EVT-1"},{sourceRef:ref("SRC-1"),eventRef:ref("EVT-1")})
 );
 const links=[
  ["EVAG-1","EVD-1","AGT-1"],
  ["EVAG-2","EVD-1","AGT-2"],
  ["EVAG-3","EVD-1","AGT-3"],
  ["EVAG-4","EVD-2","AGT-1"],
  ["EVAG-5","EVD-2","AGT-2"]
 ];
 input.tables.Vinculos_Evidencia_Agentes=links.map(([id,evidenceId,agentId])=>
  row(id,{vinculo_id:id,evidencia_id:evidenceId,agente_id:agentId},
   {evidenceRef:ref(evidenceId),agentRef:ref(agentId)}));
 const before=structuredClone(input.tables.Vinculos_Evidencia_Agentes);
 const result=validateInterchangePreviewV2(input);
 assert.equal(result.valid,true);
 assert.equal(result.counts.Vinculos_Evidencia_Agentes,5);
 assert.deepEqual(input.tables.Vinculos_Evidencia_Agentes,before);
 assert.deepEqual(input.tables.Vinculos_Evidencia_Agentes.map(x=>x.recordId),links.map(x=>x[0]));
 assert.deepEqual(input.tables.Vinculos_Evidencia_Agentes.map(x=>[
  x.references.evidenceRef.recordId,x.references.agentRef.recordId
 ]),links.map(x=>[x[1],x[2]]));
});

test("rejects a present but non-object references value",()=>{
 const input=fixture();
 input.tables.Acontecimentos[0].references=null;
 const result=validateInterchangePreviewV2(input);
 assert.ok(result.diagnostics.some(d=>d.code==="MALFORMED_REFERENCES"&&d.table==="Acontecimentos"));
});
