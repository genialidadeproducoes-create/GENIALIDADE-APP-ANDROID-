import test from "node:test";
import assert from "node:assert/strict";
import adapter from "../import-adapter-v2.js";
const {buildEnvelopeFromExtractor,buildLosslessImportPreview,compareSourceDestination,TABLES}=adapter;
import interchangeValidator from "../interchange-preview-v2.js";
const {validateInterchangePreviewV2}=interchangeValidator;

const ref = recordId => ({sourceId:"src-v14",recordId});
const row = (recordId,rawRecord,references={}) => ({
  sourceId:"src-v14",recordId,rawRecord,
  provenance:{id:{sheet:"Fixture",cell:"A5",row:5,column:"A",header_raw:"id",data_type:"s"}},
  ...(Object.keys(references).length ? {references} : {})
});
function fixture() {
  return {
    contract:"genialidade.iceh.interchange",
    contractVersion:"0.2.0-draft",
    mode:"preview-only",
    sources:[{sourceId:"src-v14",schema:"genialidade.xlsx-extraction.v1",extractorVersion:"1.3.0",
      filename:"controlled-copy.xlsx",sha256:"a".repeat(64),rawExtraction:{manifest:{}}}],
    tables:{
      Acontecimentos:[row("EVT-1",{evento_id:"EVT-1"})],
      Agentes:[row("AGT-1",{agente_id:"AGT-1",fonte_principal_id:"SRC-1"},{sourceRef:ref("SRC-1")})],
      Fontes:[row("SRC-1",{fonte_id:"SRC-1"})],
      Evidencias:[{...row("EVD-1",{evidencia_id:"EVD-1",fonte_id:"SRC-1",evento_id:"EVT-1",agente_id:"AGT-1"},
        {sourceRef:ref("SRC-1"),eventRef:ref("EVT-1")}),
        agentCandidates:[{sourceVersion:"v14.1",fieldName:"agente_id",rawValue:"AGT-1",provenance:{sheet:"Evidencias",cell:"D5"}}]}],
      Indicadores:[row("IND-1",{indicador_id:"IND-1",fonte_id:"SRC-1",evento_id:"EVT-1",evidencia_id:"EVD-1"},
        {sourceRef:ref("SRC-1"),eventRef:ref("EVT-1"),evidenceRef:ref("EVD-1")})],
      Cadeia_Causal:[row("REL-1",{relacao_id:"REL-1",evento_id:"EVT-1",agente_id:"AGT-1",evidencias_vinculadas:"EVD-1"},
        {eventRef:ref("EVT-1"),agentRef:ref("AGT-1"),evidenceRefs:[ref("EVD-1")]})],
      Aplicacao_C1_C8_2008:[row("APP-1",{registro_id:"APP-1",evidencias_vinculadas:"EVD-001 a EVD-017",
        registros_vinculados:"REC-001 a REC-007"})],
      ICEH_Triagem_2008:[row("TRI-1",{triagem_id:"TRI-1",evidencia_id:"EVD-1",indicador_id:"IND-1"},
        {evidenceRef:ref("EVD-1"),indicatorRef:ref("IND-1")})],
      Vinculos_Evidencia_Agentes:[row("EVAG-1",{vinculo_id:"EVAG-1",evidencia_id:"EVD-1",agente_id:"AGT-1"},
        {evidenceRef:ref("EVD-1"),agentRef:ref("AGT-1")})]
    }
  };
}


function extractorFixture() {
  const sourceHash="c".repeat(64);
  const fieldProv=(values,sheet)=>Object.fromEntries(Object.keys(values).map((field,index)=>[field,{
    sheet,cell:String.fromCharCode(65+index)+"5",row:5,column:String.fromCharCode(65+index),
    header_raw:field,data_type:"s",xml:{}
  }]));
  const extractedRow=(recordId,values,sheet)=>({
    record_id:recordId,record_id_raw:recordId,record_id_normalized:recordId,
    values,provenance:fieldProv(values,sheet),unmapped_cells:[]
  });
  const tables={
    Acontecimentos:[extractedRow("EVT-1",{evento_id:"EVT-1"},"Acontecimentos")],
    Agentes:[extractedRow("AGT-1",{agente_id:"AGT-1",fonte_principal_id:"SRC-1"},"Agentes")],
    Fontes:[extractedRow("SRC-1",{fonte_id:"SRC-1"},"Fontes")],
    Evidencias:[extractedRow("EVD-1",{evidencia_id:"EVD-1",fonte_id:"SRC-1",evento_id:"EVT-1",agente_id:"AGT-1"},"Evidencias")],
    Indicadores:[extractedRow("IND-1",{indicador_id:"IND-1",fonte_id:"SRC-1",evento_id:"EVT-1",evidencia_id:"EVD-1"},"Indicadores")],
    Cadeia_Causal:[extractedRow("REL-1",{relacao_id:"REL-1",evento_id:"EVT-1",agente_id:"AGT-1",evidencia_ids:["EVD-1"]},"Cadeia_Causal")],
    Aplicacao_C1_C8_2008:[extractedRow("APP-1",{registro_id:"APP-1",evidencias_vinculadas:"EVD-001 a EVD-017",registros_vinculados:"REC-001 a REC-007"},"Aplicacao_C1_C8_2008")],
    ICEH_Triagem_2008:[extractedRow("TRI-1",{triagem_id:"TRI-1",evidencia_id:"EVD-1",indicador_id:"IND-1"},"ICEH_Triagem_2008")],
    Vinculos_Evidencia_Agentes:[extractedRow("EVAG-1",{vinculo_id:"EVAG-1",evidencia_id:"EVD-1",agente_id:"AGT-1"},"Vinculos_Evidencia_Agentes")]
  };
  return {
    schema:"genialidade.xlsx-extraction.v2",extractor_version:"1.3.0",
    structural_complete:true,complete:true,formula_cache_complete:true,formula_cache_issues:[],
    import_ready:false,expected_sheets:TABLES,present_sheets:TABLES,
    source:{filename:"controlled-copy.xlsx",sha256:sourceHash,size_bytes:12345},
    header_row:4,ooxml_provenance:{shared_strings:{items:[]}},tables,
    rejected_rows:Object.fromEntries(TABLES.map(table=>[table,[]])),
    record_counts:Object.fromEntries(TABLES.map(table=>[table,1])),
    rejected_row_counts:Object.fromEntries(TABLES.map(table=>[table,0])),
    issues:[]
  };
}
function extractionReport(extraction) {
  const sha=extraction.source.sha256;
  return {
    schema:"genialidade.xlsx-reproducibility-check.v1",
    source:{filename:extraction.source.filename,expected_sha256:sha,sha256_before:sha,sha256_after:sha,unchanged:true},
    extractor_version:extraction.extractor_version,
    runs_identical:true,output_sha256:"d".repeat(64),repeat_output_sha256:"d".repeat(64),
    structural_complete:extraction.structural_complete,formula_cache_complete:extraction.formula_cache_complete,
    import_ready:extraction.import_ready,reproducible:true
  };
}

test("parses only explicit semicolon-delimited causal evidence IDs while keeping raw text",()=>{
  const extraction=extractorFixture();
  extraction.tables.Cadeia_Causal[0].values.evidencia_ids="EVD-1; EVD-2";
  const prepared=buildEnvelopeFromExtractor(extraction,extractionReport(extraction));
  assert.equal(prepared.mappingDiagnostics.length,0);
  const relation=prepared.envelope.tables.Cadeia_Causal[0];
  assert.equal(relation.rawRecord.evidencia_ids,"EVD-1; EVD-2");
  assert.deepEqual(relation.references.evidenceRefs,[
    {sourceId:prepared.sourceId,recordId:"EVD-1"},
    {sourceId:prepared.sourceId,recordId:"EVD-2"}
  ]);
});

test("does not parse evidence ranges, prose, empty tokens or duplicated IDs",()=>{
  const invalidValues=["EVD-1 a EVD-7","EVD-1; texto livre","EVD-1;;EVD-2","EVD-1; EVD-1"];
  for (const raw of invalidValues) {
    const extraction=extractorFixture();
    extraction.tables.Cadeia_Causal[0].values.evidencia_ids=raw;
    const prepared=buildEnvelopeFromExtractor(extraction,extractionReport(extraction));
    assert.equal(prepared.envelope.tables.Cadeia_Causal[0].rawRecord.evidencia_ids,raw);
    assert.ok(prepared.mappingDiagnostics.some(x=>x.code==="CAUSAL_EVIDENCE_IDS_UNSAFE_OR_AMBIGUOUS"));
    const plan=buildLosslessImportPreview(prepared.envelope);
    assert.equal(plan.gates.canPersist,false);
    assert.equal(plan.gates.readyForHumanReview,false);
  }
});

test("bridges v1 extractor payload with all nine real table shapes and keeps import blocked",()=>{
  const extraction=extractorFixture();
  extraction.schema="genialidade.xlsx-extraction.v1";
  extraction.complete=true;
  const evag=extraction.tables.Vinculos_Evidencia_Agentes[0];
  Object.assign(evag.values,{
    papel_no_fato:"Papel documentado no fato",
    fundamento_documental:"SRC-1 — fundamento documental do vínculo",
    limite_de_atribuicao:"O vínculo não é prova de culpa ou responsabilidade jurídica.",
    status:"Vínculo documental — escopo delimitado"
  });
  for (const [index,field] of ["papel_no_fato","fundamento_documental","limite_de_atribuicao","status"].entries()) {
    evag.provenance[field]={
      sheet:"Vinculos_Evidencia_Agentes",cell:["D5","E5","F5","G5"][index],
      row:5,column:["D","E","F","G"][index],header_raw:field,data_type:"s",xml:{}
    };
  }
  const prepared=buildEnvelopeFromExtractor(extraction,extractionReport(extraction));
  assert.equal(prepared.mappingDiagnostics.length,0);
  assert.equal(prepared.envelope.sources[0].schema,"genialidade.xlsx-extraction.v1");
  assert.deepEqual(Object.keys(prepared.envelope.tables).sort(),TABLES.slice().sort());
  const contract=validateInterchangePreviewV2(prepared.envelope);
  assert.equal(contract.valid,true);
  const plan=buildLosslessImportPreview(prepared.envelope);
  assert.equal(plan.reconciliation.passed,true);
  assert.deepEqual(
    Object.fromEntries(TABLES.map(table=>[table,plan.destination.tables[table].length])),
    Object.fromEntries(TABLES.map(table=>[table,1]))
  );
  const staged=plan.destination.tables.Vinculos_Evidencia_Agentes[0];
  for (const field of ["papel_no_fato","fundamento_documental","limite_de_atribuicao","status"]) {
    assert.equal(staged.rawRecord[field],evag.values[field]);
    assert.equal(staged.provenance.fields[field].sheet,"Vinculos_Evidencia_Agentes");
  }
  assert.equal(staged.references.evidenceRef.recordId,"EVD-1");
  assert.equal(staged.references.agentRef.recordId,"AGT-1");
  assert.equal(plan.gates.upstreamExtractorPassed,false);
  assert.equal(plan.gates.upstreamReviewPassed,true);
  assert.ok(plan.previewAdvisories.some(x=>x.code==="EXTRACTOR_IMPORT_GATE_NOT_APPROVED"));
  assert.equal(plan.gates.readyForHumanReview,true);
  assert.equal(plan.gates.canPersist,false);
  assert.equal(plan.gates.canReleaseScores,false);
});

test("bridges extractor v2 output into nine-table preview without coercion",()=>{
  const extraction=extractorFixture();
  const report=extractionReport(extraction);
  const prepared=buildEnvelopeFromExtractor(extraction,report);
  assert.equal(prepared.mappingDiagnostics.length,0);
  assert.equal(prepared.envelope.sources[0].sourceId,"xlsx-sha256:"+"c".repeat(64));
  assert.deepEqual(prepared.envelope.sources[0].rawExtraction.extraction,extraction);
  const contractValidation=validateInterchangePreviewV2(prepared.envelope);
  assert.equal(contractValidation.valid,true);
  const plan=buildLosslessImportPreview(prepared.envelope);
  assert.equal(plan.reconciliation.passed,true);
  assert.equal(plan.quarantine.length,0);
  assert.equal(plan.destination.tables.Acontecimentos.length,1);
  assert.deepEqual(plan.destination.tables.Cadeia_Causal[0].references.evidenceRefs,[{sourceId:prepared.sourceId,recordId:"EVD-1"}]);
  assert.equal(plan.destination.tables.Evidencias[0].agentCandidates[0].rawValue,"AGT-1");
  assert.equal(plan.destination.tables.Evidencias[0].agentCandidates[0].sourceVersion,extraction.source.filename);
  assert.equal("selectedAgentId" in plan.destination.tables.Evidencias[0],false);
  assert.equal(plan.destination.tables.Aplicacao_C1_C8_2008[0].rawRecord.evidencias_vinculadas,"EVD-001 a EVD-017");
  assert.equal(plan.gates.upstreamExtractorPassed,false);
  assert.ok(plan.upstreamIssues.some(x=>x.code==="EXTRACTOR_IMPORT_GATE_NOT_APPROVED"));
  assert.equal(plan.gates.upstreamReviewPassed,true);
  assert.equal(plan.gates.readyForHumanReview,true);
  assert.equal(plan.gates.integrationBlocked,true);
  assert.equal(plan.gates.canPersist,false);
  assert.equal(plan.gates.canReleaseScores,false);
});

test("allows human review of a lossless preview while formula cache and import remain blocked",()=>{
  const extraction=extractorFixture();
  extraction.formula_cache_complete=false;
  extraction.formula_cache_issues=[{sheet:"Calculadora_ICEH",cell:"G5",cache_state:"cache_element_absent"}];
  const report=extractionReport(extraction);
  const prepared=buildEnvelopeFromExtractor(extraction,report);
  const plan=buildLosslessImportPreview(prepared.envelope);
  assert.equal(plan.reconciliation.passed,true);
  assert.equal(plan.quarantine.length,0);
  assert.equal(plan.gates.upstreamExtractorPassed,false);
  assert.equal(plan.gates.upstreamReviewPassed,true);
  assert.ok(plan.previewAdvisories.some(x=>x.code==="EXTRACTOR_FORMULA_CACHE_NOT_APPROVED"));
  assert.ok(plan.previewAdvisories.some(x=>x.code==="EXTRACTOR_IMPORT_GATE_NOT_APPROVED"));
  assert.equal(plan.gates.readyForHumanReview,true);
  assert.equal(plan.gates.integrationBlocked,true);
  assert.equal(plan.gates.canCommit,false);
  assert.equal(plan.gates.canPersist,false);
  assert.equal(plan.gates.canReleaseScores,false);
});

test("blocks preview review when formula cache flag contradicts its issue manifest",()=>{
  const cases=[
    {complete:true,issues:[{sheet:"Calculadora_ICEH",cell:"G5",cache_state:"cache_element_absent"}]},
    {complete:false,issues:[]},
    {complete:false,issues:[null]}
  ];
  for(const item of cases){
    const extraction=extractorFixture();
    extraction.formula_cache_complete=item.complete;
    extraction.formula_cache_issues=item.issues;
    const prepared=buildEnvelopeFromExtractor(extraction,extractionReport(extraction));
    const plan=buildLosslessImportPreview(prepared.envelope);
    assert.ok(plan.upstreamIssues.some(x=>[
      "EXTRACTOR_FORMULA_CACHE_MANIFEST_MISMATCH",
      "EXTRACTOR_FORMULA_CACHE_ISSUE_ENTRIES_MALFORMED"
    ].includes(x.code)));
    assert.equal(plan.gates.upstreamReviewPassed,false);
    assert.equal(plan.gates.readyForHumanReview,false);
    assert.equal(plan.gates.integrationBlocked,true);
    assert.equal(plan.gates.canPersist,false);
    assert.equal(plan.gates.canReleaseScores,false);
  }
});

test("preserves extractor-rejected rows in auditable quarantine",()=>{
  const extraction=extractorFixture();
  extraction.rejected_rows.Agentes.push({
    source_row:9,values:{nome:"sem agente id"},provenance:{nome:{sheet:"Agentes",cell:"B9"}},
    unmapped_cells:[],rejection:"ROW_WITHOUT_ID"
  });
  extraction.rejected_row_counts.Agentes=1;
  extraction.formula_cache_complete=false;
  extraction.formula_cache_issues=[{sheet:"Painel",cell:"B2",cache_state:"cache_element_absent"}];
  extraction.issues=[{code:"ROW_WITHOUT_ID",sheet:"Agentes",row:9}];
  const prepared=buildEnvelopeFromExtractor(extraction,extractionReport(extraction));
  const plan=buildLosslessImportPreview(prepared.envelope);
  assert.equal(plan.reconciliation.passed,true);
  const rejected=plan.quarantine.find(q=>q.scope==="extractor-rejected-row");
  assert.equal(rejected.location.table,"Agentes");
  assert.equal(rejected.location.sourceRow,9);
  assert.equal(rejected.code,"ROW_WITHOUT_ID");
  assert.deepEqual(rejected.original,extraction.rejected_rows.Agentes[0]);
  const missing=plan.quarantine.filter(q=>q.scope!=="extractor-rejected-row");
  assert.equal(compareSourceDestination(plan.sourceSnapshot,plan.destination,missing).passed,false);
  const changed=structuredClone(plan.quarantine);
  changed.find(q=>q.scope==="extractor-rejected-row").original.values.nome="adulterado";
  assert.equal(compareSourceDestination(plan.sourceSnapshot,plan.destination,changed).passed,false);
  assert.ok(plan.upstreamIssues.some(x=>x.code==="EXTRACTOR_FORMULA_CACHE_NOT_APPROVED"));
});

test("blocks review when reproducibility report does not match extractor hash",()=>{
  const extraction=extractorFixture();
  const report=extractionReport(extraction);
  report.source.sha256_after="e".repeat(64);
  const prepared=buildEnvelopeFromExtractor(extraction,report);
  const plan=buildLosslessImportPreview(prepared.envelope);
  assert.equal(plan.reconciliation.passed,true);
  assert.equal(plan.gates.upstreamExtractorPassed,false);
  assert.ok(plan.upstreamIssues.some(x=>x.code==="REPRODUCIBILITY_REPORT_MISSING_OR_MISMATCHED"));
  assert.equal(plan.gates.readyForHumanReview,false);
});

test("quarantines unsupported typed mappings without converting raw values",()=>{
  const extraction=extractorFixture();
  extraction.tables.Agentes[0].values.fonte_principal_id=123;
  extraction.tables.Cadeia_Causal[0].values.evidencia_ids="EVD-1; texto livre";
  const prepared=buildEnvelopeFromExtractor(extraction,extractionReport(extraction));
  assert.ok(prepared.mappingDiagnostics.some(x=>x.code==="CAUSAL_EVIDENCE_IDS_UNSAFE_OR_AMBIGUOUS"));
  const plan=buildLosslessImportPreview(prepared.envelope);
  assert.ok(plan.quarantine.some(q=>q.location.table==="Agentes"&&q.location.recordId==="AGT-1"));
  assert.ok(plan.quarantine.some(q=>q.location.table==="Cadeia_Causal"&&q.location.recordId==="REL-1"));
  assert.equal(plan.destination.tables.Agentes.length,0);
  assert.equal(plan.destination.tables.Cadeia_Causal.length,0);
  assert.equal(plan.gates.readyForHumanReview,false);
});


test("retains malformed and unknown extractor tables in adapter quarantine",()=>{
  const extraction=extractorFixture();
  extraction.tables.Fontes="not-an-array";
  extraction.tables.Legacy=[{opaque:"preserve"}];
  const prepared=buildEnvelopeFromExtractor(extraction,extractionReport(extraction));
  const plan=buildLosslessImportPreview(prepared.envelope);
  assert.equal(plan.reconciliation.passed,true);
  assert.ok(plan.quarantine.some(q=>q.scope==="table"&&q.location.table==="Fontes"&&q.original==="not-an-array"));
  assert.ok(plan.quarantine.some(q=>q.scope==="table"&&q.location.table==="Legacy"&&q.original[0].opaque==="preserve"));
  assert.ok(plan.upstreamIssues.some(x=>x.code==="ADAPTER_MAPPING_REQUIRES_REVIEW"));
});

test("detects extractor record-count manifest mismatches",()=>{
  const extraction=extractorFixture();
  extraction.record_counts.Fontes=99;
  const prepared=buildEnvelopeFromExtractor(extraction,extractionReport(extraction));
  assert.ok(prepared.mappingDiagnostics.some(x=>x.code==="EXTRACTOR_RECORD_COUNTS_MISMATCH"));
  const plan=buildLosslessImportPreview(prepared.envelope);
  assert.equal(plan.reconciliation.passed,true);
  assert.ok(plan.upstreamIssues.some(x=>x.code==="ADAPTER_MAPPING_REQUIRES_REVIEW"));
  assert.equal(plan.gates.readyForHumanReview,false);
});

test("requires all nine record-count manifest keys including explicit zeros",()=>{
  for (const table of TABLES) {
    const extraction=extractorFixture();
    delete extraction.record_counts[table];
    const prepared=buildEnvelopeFromExtractor(extraction,extractionReport(extraction));
    assert.ok(prepared.mappingDiagnostics.some(x=>x.code==="EXTRACTOR_RECORD_COUNTS_KEY_MISSING"&&x.table===table));
  }
});

test("rejects invalid record-count manifest values",()=>{
  for (const value of [-1,1.5,"1",null]) {
    const extraction=extractorFixture();
    extraction.record_counts.Fontes=value;
    const prepared=buildEnvelopeFromExtractor(extraction,extractionReport(extraction));
    assert.ok(prepared.mappingDiagnostics.some(x=>x.code==="EXTRACTOR_RECORD_COUNTS_VALUE_INVALID"&&x.table==="Fontes"));
  }
});

test("requires all nine rejected-row count keys and rejected-row arrays",()=>{
  for (const table of TABLES) {
    const missingCount=extractorFixture();
    delete missingCount.rejected_row_counts[table];
    const countResult=buildEnvelopeFromExtractor(missingCount,extractionReport(missingCount));
    assert.ok(countResult.mappingDiagnostics.some(x=>x.code==="EXTRACTOR_REJECTED_COUNTS_KEY_MISSING"&&x.table===table));

    const missingRows=extractorFixture();
    delete missingRows.rejected_rows[table];
    const rowsResult=buildEnvelopeFromExtractor(missingRows,extractionReport(missingRows));
    assert.ok(rowsResult.mappingDiagnostics.some(x=>x.code==="EXTRACTOR_REJECTED_ROWS_KEY_MISSING"&&x.table===table));
    assert.ok(rowsResult.mappingDiagnostics.some(x=>x.code==="EXTRACTOR_REJECTED_COUNTS_MISMATCH"&&x.table===table));
  }
});

test("rejects invalid rejected-row counts and malformed rejected-row collections",()=>{
  for (const value of [-1,1.5,"0",null]) {
    const extraction=extractorFixture();
    extraction.rejected_row_counts.Agentes=value;
    const prepared=buildEnvelopeFromExtractor(extraction,extractionReport(extraction));
    assert.ok(prepared.mappingDiagnostics.some(x=>x.code==="EXTRACTOR_REJECTED_COUNTS_VALUE_INVALID"&&x.table==="Agentes"));
  }
  const malformed=extractorFixture();
  malformed.rejected_rows.Agentes="not-an-array";
  const prepared=buildEnvelopeFromExtractor(malformed,extractionReport(malformed));
  assert.ok(prepared.mappingDiagnostics.some(x=>x.code==="EXTRACTOR_REJECTED_ROWS_VALUE_INVALID"&&x.table==="Agentes"));
  assert.ok(prepared.mappingDiagnostics.some(x=>x.code==="EXTRACTOR_REJECTED_COUNTS_MISMATCH"&&x.table==="Agentes"));
});

test("rejects unrecognized extractor schemas and malformed workbook hashes",()=>{
  const extraction=extractorFixture();
  extraction.schema="genialidade.xlsx-extraction.v99";
  assert.throws(()=>buildEnvelopeFromExtractor(extraction),/Schema de extrator/);
  const malformed=extractorFixture();
  malformed.source.sha256="not-a-hash";
  assert.throws(()=>buildEnvelopeFromExtractor(malformed),/Metadados/);
});


test("preserves all EVAG role, basis, attribution-limit and status fields with cell provenance",()=>{
  const extraction=extractorFixture();
  const link=extraction.tables.Vinculos_Evidencia_Agentes[0];
  const fields={
    papel_no_fato:"Administrador do programa TARP",
    fundamento_documental:"SRC-2008-005 — CBO Final Report on the TARP",
    limite_de_atribuicao:"Autorização não equivale a desembolso nem a custo isolado.",
    status:"Vínculo documental — escopo delimitado"
  };
  const cells={papel_no_fato:"D5",fundamento_documental:"E5",limite_de_atribuicao:"F5",status:"G5"};
  Object.assign(link.values,fields);
  for (const [field,cell] of Object.entries(cells)) {
    link.provenance[field]={
      sheet:"Vinculos_Evidencia_Agentes",cell,row:5,column:cell[0],
      header_raw:field,data_type:"s",xml:{cache_state:"not-applicable"}
    };
  }
  const prepared=buildEnvelopeFromExtractor(extraction,extractionReport(extraction));
  const plan=buildLosslessImportPreview(prepared.envelope);
  const staged=plan.destination.tables.Vinculos_Evidencia_Agentes.find(x=>x.recordId==="EVAG-1");
  assert.ok(staged);
  for (const [field,value] of Object.entries(fields)) {
    assert.equal(staged.rawRecord[field],value);
    assert.equal(staged.provenance.fields[field].cell,cells[field]);
    assert.equal(staged.provenance.fields[field].sheet,"Vinculos_Evidencia_Agentes");
  }
  assert.equal(plan.reconciliation.passed,true);
  assert.equal(plan.gates.canPersist,false);
  assert.equal(plan.gates.canReleaseScores,false);
});

test("stages all nine tables without coercing source records",()=>{
  const input=fixture(), before=JSON.stringify(input);
  const plan=buildLosslessImportPreview(input);
  assert.deepEqual(Object.keys(plan.destination.tables).sort(),[...TABLES].sort());
  assert.equal(plan.reconciliation.passed,true);
  assert.equal(plan.quarantine.length,0);
  assert.equal(plan.gates.integrationBlocked,true);
  assert.equal(plan.gates.canPersist,false);
  assert.equal(plan.gates.canCommit,false);
  assert.equal(plan.gates.canReleaseScores,false);
  assert.equal(JSON.stringify(input),before);
  assert.equal(plan.destination.tables.Aplicacao_C1_C8_2008[0].rawRecord.evidencias_vinculadas,"EVD-001 a EVD-017");
});

test("preserves provenance, formula-like raw strings, empty values and arrays unchanged",()=>{
  const input=fixture();
  input.tables.Aplicacao_C1_C8_2008[0].rawRecord.expression="=SUM(A1:A5)";
  input.tables.Aplicacao_C1_C8_2008[0].rawRecord.blank="";
  input.tables.Aplicacao_C1_C8_2008[0].rawRecord.tags=["x","y"];
  const plan=buildLosslessImportPreview(input);
  assert.deepEqual(plan.destination.tables.Aplicacao_C1_C8_2008[0],input.tables.Aplicacao_C1_C8_2008[0]);
});

test("quarantines primary-key mismatch and cascades to dependent references",()=>{
  const input=fixture();
  input.tables.Fontes[0].rawRecord.fonte_id="SRC-DIVERGENTE";
  const plan=buildLosslessImportPreview(input);
  const qids=plan.quarantine.filter(q=>q.scope==="record").map(q=>q.location.recordId);
  assert.ok(qids.includes("SRC-1"));
  assert.ok(qids.includes("AGT-1"));
  assert.ok(qids.includes("EVD-1"));
  assert.equal(plan.gates.canPersist,false);
  assert.equal(plan.reconciliation.passed,true);
});

test("quarantines composite duplicate identities without selecting a copy",()=>{
  const input=fixture();
  input.tables.Fontes.push(structuredClone(input.tables.Fontes[0]));
  const plan=buildLosslessImportPreview(input);
  assert.equal(plan.destination.tables.Fontes.length,0);
  assert.equal(plan.quarantine.filter(q=>q.location.recordId==="SRC-1").length,2);
});

test("keeps equal record IDs from different sources distinct",()=>{
  const input=fixture();
  input.sources.push({...input.sources[0],sourceId:"src-v14-copy",filename:"copy.xlsx",sha256:"b".repeat(64)});
  input.tables.Acontecimentos.push(row("EVT-1",{evento_id:"EVT-1"}));
  input.tables.Acontecimentos[1].sourceId="src-v14-copy";
  const plan=buildLosslessImportPreview(input);
  assert.equal(plan.destination.tables.Acontecimentos.length,2);
  assert.equal(plan.reconciliation.passed,true);
});

test("quarantines an unknown source and does not impute its metadata",()=>{
  const input=fixture();
  input.tables.Acontecimentos[0].sourceId="missing";
  const plan=buildLosslessImportPreview(input);
  assert.ok(plan.quarantine.some(q=>q.code==="UNKNOWN_OR_QUARANTINED_SOURCE"));
  assert.equal(plan.destination.tables.Acontecimentos.length,0);
});

test("quarantines undeclared fields and unknown tables",()=>{
  const input=fixture();
  input.unexpected={"x":1};
  input.tables.UnknownTable=[{"opaque":"kept"}];
  const plan=buildLosslessImportPreview(input);
  assert.ok(plan.quarantine.some(q=>q.code==="UNDECLARED_ENVELOPE_FIELD"&&q.original.x===1));
  assert.ok(plan.quarantine.some(q=>q.scope==="table"&&q.location.table==="UnknownTable"));
  assert.equal(plan.gates.readyForHumanReview,false);
});

test("quarantines missing or malformed mandatory tables rather than dropping them",()=>{
  const input=fixture();
  delete input.tables.Indicadores;
  input.tables.Fontes="not-an-array";
  const plan=buildLosslessImportPreview(input);
  assert.ok(plan.quarantine.some(q=>q.code==="MISSING_OR_INVALID_TABLE"&&q.location.table==="Indicadores"));
  assert.ok(plan.quarantine.some(q=>q.code==="MISSING_OR_INVALID_TABLE"&&q.location.table==="Fontes"));
});

test("quarantines malformed source metadata and records that depend on it",()=>{
  const input=fixture();
  input.sources[0].sha256="bad";
  const plan=buildLosslessImportPreview(input);
  assert.ok(plan.quarantine.some(q=>q.scope==="source"));
  assert.equal(plan.destination.tables.Acontecimentos.length,0);
});

test("does not expand or interpret application range references",()=>{
  const input=fixture();
  const before=structuredClone(input.tables.Aplicacao_C1_C8_2008[0].rawRecord);
  const plan=buildLosslessImportPreview(input);
  assert.deepEqual(plan.destination.tables.Aplicacao_C1_C8_2008[0].rawRecord,before);
});

test("preserves independent evidence-agent link rows",()=>{
  const input=fixture();
  input.tables.Vinculos_Evidencia_Agentes.push(
    row("EVAG-2",{vinculo_id:"EVAG-2",evidencia_id:"EVD-1",agente_id:"AGT-1"},
      {evidenceRef:ref("EVD-1"),agentRef:ref("AGT-1")})
  );
  const plan=buildLosslessImportPreview(input);
  assert.equal(plan.destination.tables.Vinculos_Evidencia_Agentes.length,2);
  assert.deepEqual(plan.destination.tables.Vinculos_Evidencia_Agentes.map(x=>x.recordId),["EVAG-1","EVAG-2"]);
});

test("rejects typed reference fields that are semantically incompatible with each of the nine tables",()=>{
  const fields=["sourceRef","eventRef","evidenceRef","agentRef","indicatorRef","evidenceRefs"];
  const allowed={
    Acontecimentos:[],Agentes:["sourceRef"],Fontes:[],
    Evidencias:["sourceRef","eventRef"],
    Indicadores:["sourceRef","eventRef","evidenceRef"],
    Cadeia_Causal:["eventRef","agentRef","evidenceRefs"],
    Aplicacao_C1_C8_2008:[],
    ICEH_Triagem_2008:["evidenceRef","indicatorRef"],
    Vinculos_Evidencia_Agentes:["evidenceRef","agentRef"]
  };
  for (const table of TABLES) {
    for (const field of fields.filter(name=>!allowed[table].includes(name))) {
      const input=fixture();
      const record=input.tables[table][0];
      record.references=record.references || {};
      if (field==="evidenceRefs") record.references[field]=[ref("EVD-1")];
      else record.references[field]=ref("EVD-1");
      const plan=buildLosslessImportPreview(input);
      assert.ok(plan.quarantine.some(q=>q.location.table===table&&q.code==="REFERENCE_FIELD_NOT_ALLOWED_FOR_TABLE"),
        table+" must reject "+field);
    }
  }
});

test("requires legacy Evidencias agent candidates to match the exact raw field",()=>{
  const mutations=[
    r=>{r.agentCandidates=[];},
    r=>{r.agentCandidates[0].rawValue="AGT-OTHER";},
    r=>{r.agentCandidates[0].fieldName="evento_id";},
    r=>{delete r.rawRecord.agente_id;}
  ];
  for (const mutate of mutations) {
    const input=fixture();
    mutate(input.tables.Evidencias[0]);
    const plan=buildLosslessImportPreview(input);
    assert.ok(plan.quarantine.some(q=>q.location.table==="Evidencias"&&
      q.code==="AGENT_CANDIDATES_DO_NOT_MATCH_RAW_FIELD"));
    assert.equal(plan.destination.tables.Evidencias.length,0);
    assert.equal(plan.gates.readyForHumanReview,false);
    assert.equal(plan.gates.canPersist,false);
    assert.equal(plan.gates.canReleaseScores,false);
  }
});

test("quarantines direct Evidencias agent IDs that conflict with explicit agent links",()=>{
  const input=fixture();
  input.tables.Agentes.push(row("AGT-2",{agente_id:"AGT-2"}));
  const evidence=input.tables.Evidencias[0];
  evidence.rawRecord.agente_id="AGT-2";
  evidence.agentCandidates[0].rawValue="AGT-2";
  const plan=buildLosslessImportPreview(input);
  assert.ok(plan.quarantine.some(q=>q.scope==="record"&&q.location.table==="Evidencias"&&
    q.location.recordId==="EVD-1"&&q.code==="EVIDENCE_AGENT_LINK_MISMATCH"));
  assert.ok(plan.quarantine.some(q=>q.scope==="record"&&q.location.table==="Vinculos_Evidencia_Agentes"&&
    q.location.recordId==="EVAG-1"&&q.code==="ORPHAN_OR_QUARANTINED_REFERENCE"));
  assert.equal(plan.destination.tables.Evidencias.length,0);
  assert.equal(plan.destination.tables.Vinculos_Evidencia_Agentes.length,0);
  assert.equal(plan.gates.readyForHumanReview,false);
  assert.equal(plan.gates.canPersist,false);
  assert.equal(plan.gates.canReleaseScores,false);
});

test("quarantines the two v14.1 Evidence-Agent regressions recorded in v13.12 audit",()=>{
  const cases=[
    {evidence:"EVD-2008-005",wrong:"AGT-2008-004",linked:"AGT-2008-006",link:"EVAG-2008-001",cell:"D9"},
    {evidence:"EVD-2008-006",wrong:"AGT-2008-003",linked:"AGT-2008-005",link:"EVAG-2008-002",cell:"D10"}
  ];
  for (const item of cases) {
    const input=fixture();
    input.tables.Agentes.push(row(item.wrong,{agente_id:item.wrong}));
    input.tables.Agentes.push(row(item.linked,{agente_id:item.linked}));
    input.tables.Evidencias.push({
      ...row(item.evidence,{
        evidencia_id:item.evidence,fonte_id:"SRC-1",evento_id:"EVT-1",agente_id:item.wrong
      },{sourceRef:ref("SRC-1"),eventRef:ref("EVT-1")}),
      agentCandidates:[{
        sourceVersion:"v14.1",fieldName:"agente_id",rawValue:item.wrong,
        provenance:{sheet:"Evidencias",cell:item.cell}
      }]
    });
    input.tables.Vinculos_Evidencia_Agentes.push(row(item.link,{
      vinculo_id:item.link,evidencia_id:item.evidence,agente_id:item.linked
    },{evidenceRef:ref(item.evidence),agentRef:ref(item.linked)}));
    const plan=buildLosslessImportPreview(input);
    assert.ok(plan.quarantine.some(q=>q.scope==="record"&&q.location.table==="Evidencias"&&
      q.location.recordId===item.evidence&&q.code==="EVIDENCE_AGENT_LINK_MISMATCH"));
    assert.ok(plan.quarantine.some(q=>q.scope==="record"&&q.location.table==="Vinculos_Evidencia_Agentes"&&
      q.location.recordId===item.link&&q.code==="ORPHAN_OR_QUARANTINED_REFERENCE"));
    assert.equal(plan.gates.readyForHumanReview,false);
    assert.equal(plan.gates.canPersist,false);
    assert.equal(plan.gates.canReleaseScores,false);
  }
});

test("allows a blank primary agent when explicit evidence-agent links are present",()=>{
  const input=fixture();
  input.tables.Evidencias[0].rawRecord.agente_id=null;
  input.tables.Evidencias[0].agentCandidates[0].rawValue=null;
  const plan=buildLosslessImportPreview(input);
  assert.equal(plan.quarantine.some(q=>q.code==="EVIDENCE_AGENT_LINK_MISMATCH"),false);
  assert.equal(plan.destination.tables.Evidencias.length,1);
  assert.equal(plan.destination.tables.Vinculos_Evidencia_Agentes.length,1);
});

test("allows a primary agent that appears among multiple explicit evidence-agent links",()=>{
  const input=fixture();
  input.tables.Agentes.push(row("AGT-2",{agente_id:"AGT-2"}));
  input.tables.Vinculos_Evidencia_Agentes.push(row("EVAG-2",{
    vinculo_id:"EVAG-2",evidencia_id:"EVD-1",agente_id:"AGT-2"
  },{evidenceRef:ref("EVD-1"),agentRef:ref("AGT-2")}));
  const plan=buildLosslessImportPreview(input);
  assert.equal(plan.quarantine.some(q=>q.code==="EVIDENCE_AGENT_LINK_MISMATCH"),false);
  assert.equal(plan.destination.tables.Evidencias.length,1);
  assert.equal(plan.destination.tables.Vinculos_Evidencia_Agentes.length,2);
});

test("rejects agent candidates outside the Evidencias table",()=>{
  const input=fixture();
  input.tables.Acontecimentos[0].agentCandidates=[{
    sourceVersion:"v14.1",fieldName:"agente_id",rawValue:"AGT-1",provenance:{sheet:"Acontecimentos",cell:"B5"}
  }];
  const plan=buildLosslessImportPreview(input);
  assert.ok(plan.quarantine.some(q=>q.location.table==="Acontecimentos"&&
    q.code==="AGENT_CANDIDATES_NOT_ALLOWED_FOR_TABLE"));
  assert.equal(plan.gates.readyForHumanReview,false);
  assert.equal(plan.gates.canPersist,false);
});

test("requires both explicit endpoints for Evidence-Agent link rows",()=>{
  for (const mutate of [
    r=>{delete r.rawRecord.agente_id;},
    r=>{delete r.references.agentRef;},
    r=>{r.references.agentRef=ref("OTHER-AGENT");}
  ]) {
    const input=fixture();
    mutate(input.tables.Vinculos_Evidencia_Agentes[0]);
    const plan=buildLosslessImportPreview(input);
    assert.ok(plan.quarantine.some(q=>q.location.table==="Vinculos_Evidencia_Agentes"&&
      ["LINK_ENDPOINT_REQUIRED_OR_MISMATCHED","RAW_REFERENCE_MISMATCH"].includes(q.code)));
    assert.equal(plan.gates.canPersist,false);
  }
});

test("typed references resolve only against their declared target table",()=>{
  const input=fixture();
  input.tables.Agentes.push(row("EVD-X",{agente_id:"EVD-X"}));
  input.tables.Indicadores[0].rawRecord.evidencia_id="EVD-X";
  input.tables.Indicadores[0].references.evidenceRef.recordId="EVD-X";
  const plan=buildLosslessImportPreview(input);
  assert.ok(plan.quarantine.some(q=>q.location.table==="Indicadores"&&
    q.code==="ORPHAN_OR_QUARANTINED_REFERENCE"));
  assert.equal(plan.destination.tables.Indicadores.length,0);
  assert.equal(plan.gates.canPersist,false);
});

test("rejects typed references when the corresponding raw identifier is empty",()=>{
  const cases=[
    {table:"Evidencias",rawField:"evento_id",typedField:"eventRef"},
    {table:"Indicadores",rawField:"fonte_id",typedField:"sourceRef"},
    {table:"Indicadores",rawField:"evidencia_id",typedField:"evidenceRef"}
  ];
  for(const item of cases){
    const input=fixture();
    input.tables[item.table][0].rawRecord[item.rawField]="";
    const plan=buildLosslessImportPreview(input);
    assert.ok(plan.quarantine.some(q=>q.location.table===item.table&&
      q.location.recordId===input.tables[item.table][0].recordId&&
      q.code==="RAW_REFERENCE_MISMATCH"),item.table+"."+item.rawField);
    assert.equal(plan.gates.canPersist,false,item.table+"."+item.rawField);
  }
});

test("quarantines dangling typed references",()=>{
  const input=fixture();
  input.tables.Indicadores[0].rawRecord.evidencia_id="MISSING";
  input.tables.Indicadores[0].references.evidenceRef.recordId="MISSING";
  const plan=buildLosslessImportPreview(input);
  assert.ok(plan.quarantine.some(q=>q.location.recordId==="IND-1"&&q.code==="ORPHAN_OR_QUARANTINED_REFERENCE"));
});

test("fails when a malformed source row is removed from quarantine",()=>{
  const input=fixture();
  input.tables.Acontecimentos[0]=null;
  const plan=buildLosslessImportPreview(input);
  const missing=plan.quarantine.filter(q=>!(q.scope==="record"&&q.location.table==="Acontecimentos"));
  assert.equal(compareSourceDestination(plan.sourceSnapshot,plan.destination,missing).passed,false);
  const emptyReason=structuredClone(plan.quarantine);
  emptyReason.find(q=>q.scope==="record"&&q.location.table==="Acontecimentos").reason="";
  assert.equal(compareSourceDestination(plan.sourceSnapshot,plan.destination,emptyReason).passed,false);
});

test("reconciles malformed source rows when their exact values are preserved in quarantine",()=>{
  const input=fixture();
  input.tables.Acontecimentos[0]=null;
  const plan=buildLosslessImportPreview(input);
  assert.equal(plan.reconciliation.passed,true);
  const q=plan.quarantine.find(x=>x.scope==="record"&&x.location.table==="Acontecimentos");
  assert.equal(q.original,null);
  const altered=structuredClone(plan.quarantine);
  altered.find(x=>x.scope==="record"&&x.location.table==="Acontecimentos").original={lost:true};
  assert.equal(compareSourceDestination(plan.sourceSnapshot,plan.destination,altered).passed,false);
});

test("reconciles malformed source metadata only when the original is preserved",()=>{
  const input=fixture();
  input.sources[0]={sourceId:"src-v14",sha256:"invalid"};
  const plan=buildLosslessImportPreview(input);
  assert.equal(plan.reconciliation.passed,true);
  const altered=structuredClone(plan.quarantine);
  altered.find(x=>x.scope==="source").original.filename="invented.xlsx";
  assert.equal(compareSourceDestination(plan.sourceSnapshot,plan.destination,altered).passed,false);
});

test("reconciles null and unidentified source rows only when exactly quarantined",()=>{
  for (const malformedSource of [null,{sha256:"bad"}]) {
    const input=fixture();
    input.sources[0]=malformedSource;
    const plan=buildLosslessImportPreview(input);
    assert.equal(plan.reconciliation.passed,true);
    assert.equal(plan.destination.sources.length,0);
    const changed=structuredClone(plan.quarantine);
    changed.find(q=>q.scope==="source").original={altered:true};
    assert.equal(compareSourceDestination(plan.sourceSnapshot,plan.destination,changed).passed,false);
  }
});

test("requires source and destination row order to remain stable",()=>{
  const input=fixture();
  input.tables.Fontes.push(row("SRC-2",{fonte_id:"SRC-2"}));
  input.sources.push({...input.sources[0],sourceId:"src-v15",filename:"controlled-copy-v15.xlsx",sha256:"b".repeat(64)});
  const plan=buildLosslessImportPreview(input);
  const reordered=structuredClone(plan.destination);
  reordered.tables.Fontes.reverse();
  assert.equal(compareSourceDestination(plan.sourceSnapshot,reordered,plan.quarantine).passed,false);
  const sourceReordered=structuredClone(plan.destination);
  sourceReordered.sources.reverse();
  assert.equal(compareSourceDestination(plan.sourceSnapshot,sourceReordered,plan.quarantine).passed,false);
});

test("rejects malformed source collection in direct reconciliation calls",()=>{
  const plan=buildLosslessImportPreview(fixture());
  const malformed=structuredClone(plan.sourceSnapshot);
  malformed.sources={sourceId:"bad"};
  assert.equal(compareSourceDestination(malformed,plan.destination,plan.quarantine).passed,false);
});

test("rejects destination header, missing collection and extra collection changes",()=>{
  const plan=buildLosslessImportPreview(fixture());
  for (const mutate of [
    d=>{d.format="OTHER";},
    d=>{d.contractVersion="0.1.0-draft";},
    d=>{delete d.sources;},
    d=>{delete d.tables.Fontes;},
    d=>{d.tables.Unknown=[{raw:true}];}
  ]) {
    const changed=structuredClone(plan.destination);
    mutate(changed);
    assert.equal(compareSourceDestination(plan.sourceSnapshot,changed,plan.quarantine).passed,false);
  }
});

test("reconciliation requires structural quarantine and detects its tampering",()=>{
  const input=fixture();
  input.legacySheet={opaque:["preserve"]};
  input.tables.UnknownLegacy=[{raw:"keep"}];
  const plan=buildLosslessImportPreview(input);
  assert.equal(plan.reconciliation.passed,true);
  const withoutTableQuarantine=plan.quarantine.filter(q=>!(q.scope==="table"&&q.location.table==="UnknownLegacy"));
  assert.equal(compareSourceDestination(plan.sourceSnapshot,plan.destination,withoutTableQuarantine).passed,false);
  const altered=structuredClone(plan.quarantine);
  const item=altered.find(q=>q.scope==="table"&&q.location.table==="UnknownLegacy");
  item.original[0].raw="changed";
  assert.equal(compareSourceDestination(plan.sourceSnapshot,plan.destination,altered).passed,false);
});

test("detects destination mutation, missing row and extra row",()=>{
  const plan=buildLosslessImportPreview(fixture());
  const altered=structuredClone(plan.destination);
  altered.tables.Acontecimentos[0].rawRecord.evento_id="CHANGED";
  assert.equal(compareSourceDestination(plan.sourceSnapshot,altered,plan.quarantine).passed,false);
  const missing=structuredClone(plan.destination);
  missing.tables.Fontes=[];
  assert.equal(compareSourceDestination(plan.sourceSnapshot,missing,plan.quarantine).passed,false);
  const extra=structuredClone(plan.destination);
  extra.tables.Fontes.push(row("EXTRA",{fonte_id:"EXTRA"}));
  assert.equal(compareSourceDestination(plan.sourceSnapshot,extra,plan.quarantine).passed,false);
});

test("detects altered quarantine copy and duplicate quarantine entry",()=>{
  const input=fixture();
  input.tables.Fontes[0].rawRecord.fonte_id="BAD";
  const plan=buildLosslessImportPreview(input);
  const changed=structuredClone(plan.quarantine);
  changed[0].original.rawRecord.fonte_id="TAMPERED";
  assert.equal(compareSourceDestination(plan.sourceSnapshot,plan.destination,changed).passed,false);
  const duplicate=structuredClone(plan.quarantine);
  duplicate.push(structuredClone(duplicate[0]));
  assert.equal(compareSourceDestination(plan.sourceSnapshot,plan.destination,duplicate).passed,false);
});

test("detects source metadata changes and duplicate destination metadata",()=>{
  const input=fixture();
  const plan=buildLosslessImportPreview(input);
  const altered=structuredClone(plan.destination);
  altered.sources[0].filename="other.xlsx";
  assert.equal(compareSourceDestination(plan.sourceSnapshot,altered,plan.quarantine).passed,false);
  altered.sources=altered.sources.concat(structuredClone(altered.sources[0]));
  assert.equal(compareSourceDestination(plan.sourceSnapshot,altered,plan.quarantine).passed,false);
});

test("detects tampering with the original source snapshot",()=>{
  const plan=buildLosslessImportPreview(fixture());
  assert.equal(Object.isFrozen(plan.sourceSnapshot),true);
  assert.equal(Object.isFrozen(plan.sourceSnapshot.tables.Fontes[0]),true);
  assert.throws(()=>{plan.sourceSnapshot.tables.Fontes[0].recordId="tampered";});
  assert.equal(plan.sourceSnapshotCanonical,plan.sourceSnapshotCanonical);
});

test("rejects other contracts, versions and modes",()=>{
  const a=fixture();a.mode="import";assert.throws(()=>buildLosslessImportPreview(a),/preview-only/);
  const b=fixture();b.contractVersion="0.1.0-draft";assert.throws(()=>buildLosslessImportPreview(b),/preview-only/);
  const c=fixture();c.contract="other";assert.throws(()=>buildLosslessImportPreview(c),/preview-only/);
});

test("refuses non-JSON payloads without partial staging",()=>{
  const input=fixture();input.tables.Fontes[0].rawRecord.bad=1n;
  assert.throws(()=>buildLosslessImportPreview(input));
});

test("adapter exports a browser API and has no persistence/network/import side effect",async()=>{
  const fs = await import("node:fs/promises");
  const source = await fs.readFile(new URL("../import-adapter-v2.js",import.meta.url),"utf8");
  assert.match(source,/globalThis\.GenialidadeImportAdapterV2/);
  assert.doesNotMatch(source,/localStorage|indexedDB|fetch\(|XMLHttpRequest|navigator\.sendBeacon/);
  assert.equal(typeof buildLosslessImportPreview,"function");
});


test("fails closed when source extractor payload is missing or malformed",()=>{
  for (const rawExtraction of [{}, {manifest:{}}, {extraction:null}, {extraction:"invalid"}]) {
    const input=fixture();
    input.sources[0].rawExtraction=rawExtraction;
    const plan=buildLosslessImportPreview(input);
    assert.ok(plan.upstreamIssues.some(x=>x.code==="EXTRACTOR_PAYLOAD_MISSING_OR_MALFORMED"));
    assert.equal(plan.gates.readyForHumanReview,false);
    assert.equal(plan.gates.integrationBlocked,true);
    assert.equal(plan.gates.canPersist,false);
    assert.equal(plan.gates.canReleaseScores,false);
  }
});
