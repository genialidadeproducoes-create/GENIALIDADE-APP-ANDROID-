import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { webcrypto } from "node:crypto";
import adapter from "../import-adapter-v2.js";
import validator from "../interchange-preview-v2.js";
import ui from "../iceh-preview-ui.js";

const { TABLES, sha256Hex, canonical } = adapter;
const { preparePreviewFromText, MAX_EXTRACTION_BYTES, MAX_REPORT_BYTES, MAX_RECONCILIATION_BYTES, MAX_WORKBOOK_BYTES } = ui;
const FIELDS=["reconciliacao_id","evento_id","demonstrativo","categoria","valor","unidade","periodo","natureza_estoque_fluxo","inclui_sobreposicao","relacao_com_outra_linha","metodo","fonte_id","evidencia_id","status"];
const COLS="ABCDEFGHIJKLMN";

function fixtureExtraction(sourceHash) {
  const fieldProv=(values,sheet)=>Object.fromEntries(Object.keys(values).map((field,index)=>{
    const col=String.fromCharCode(65+index);
    return [field,{sheet,cell:col+"5",row:5,column:col,header_raw:field,data_type:"s",xml:{}}];
  }));
  const row=(recordId,values,sheet)=>({record_id:recordId,record_id_raw:recordId,record_id_normalized:recordId,values,provenance:fieldProv(values,sheet),unmapped_cells:[]});
  const tables={
    Acontecimentos:[row("EVT-1",{evento_id:"EVT-1"},"Acontecimentos")],
    Agentes:[row("AGT-1",{agente_id:"AGT-1",fonte_principal_id:"SRC-1"},"Agentes")],
    Fontes:[row("SRC-1",{fonte_id:"SRC-1"},"Fontes")],
    Evidencias:[row("EVD-1",{evidencia_id:"EVD-1",fonte_id:"SRC-1",evento_id:"EVT-1",agente_id:"AGT-1"},"Evidencias")],
    Indicadores:[row("IND-1",{indicador_id:"IND-1",fonte_id:"SRC-1",evento_id:"EVT-1",evidencia_id:"EVD-1"},"Indicadores")],
    Cadeia_Causal:[row("REL-1",{relacao_id:"REL-1",evento_id:"EVT-1",agente_id:"AGT-1",evidencia_ids:["EVD-1"]},"Cadeia_Causal")],
    Aplicacao_C1_C8_2008:[row("APP-1",{registro_id:"APP-1",evidencias_vinculadas:"EVD-001 a EVD-017",registros_vinculados:"REC-2008-001 a REC-2008-007"},"Aplicacao_C1_C8_2008")],
    ICEH_Triagem_2008:[row("TRI-1",{triagem_id:"TRI-1",evidencia_id:"EVD-1",indicador_id:"IND-1"},"ICEH_Triagem_2008")],
    Vinculos_Evidencia_Agentes:[row("EVAG-1",{vinculo_id:"EVAG-1",evidencia_id:"EVD-1",agente_id:"AGT-1"},"Vinculos_Evidencia_Agentes")]
  };
  return {
    schema:"genialidade.xlsx-extraction.v2",extractor_version:"1.3.0",
    structural_complete:true,complete:true,formula_cache_complete:true,formula_cache_issues:[],
    import_ready:false,expected_sheets:TABLES,present_sheets:TABLES,
    source:{filename:"controlled-copy.xlsx",sha256:sourceHash,size_bytes:12345},
    header_row:4,ooxml_provenance:{shared_strings:{items:[]}},tables,
    rejected_rows:Object.fromEntries(TABLES.map(n=>[n,[]])),
    record_counts:Object.fromEntries(TABLES.map(n=>[n,1])),
    rejected_row_counts:Object.fromEntries(TABLES.map(n=>[n,0])),issues:[]
  };
}
function sortKeys(v) {
  if(Array.isArray(v)) return v.map(sortKeys);
  if(v&&typeof v==="object") return Object.fromEntries(Object.keys(v).sort().map(k=>[k,sortKeys(v[k])]));
  return v;
}
function exactOutput(extraction) { return JSON.stringify(sortKeys(extraction),null,2)+"\n"; }
function reportFor(extraction,outputText) {
  const hash=sha256Hex(outputText);
  return {
    schema:"genialidade.xlsx-reproducibility-check.v1",
    source:{filename:extraction.source.filename,expected_sha256:extraction.source.sha256,sha256_before:extraction.source.sha256,sha256_after:extraction.source.sha256,unchanged:true},
    extractor_version:extraction.extractor_version,runs_identical:true,
    output_sha256:hash,repeat_output_sha256:hash,
    structural_complete:extraction.structural_complete,formula_cache_complete:extraction.formula_cache_complete,
    import_ready:extraction.import_ready,issues:structuredClone(extraction.issues),
    formula_cache_issues:structuredClone(extraction.formula_cache_issues),
    record_counts:structuredClone(extraction.record_counts),
    rejected_row_counts:structuredClone(extraction.rejected_row_counts),reproducible:true
  };
}
function buildSupplement(sourceHash,count=7) {
  const records=[];
  for(let i=1;i<=count;i++) {
    const id="REC-2008-"+String(i).padStart(3,"0");
    const values={
      reconciliacao_id:id,evento_id:"EVT-1",demonstrativo:"Fiscal",categoria:"Fixture "+i,
      valor:i,unidade:"US$ bilhões",periodo:"2008",natureza_estoque_fluxo:"registro sintético de teste",
      inclui_sobreposicao:"Não",relacao_com_outra_linha:"fixture",metodo:"fixture sintético; sem valor empírico",
      fonte_id:"SRC-1",evidencia_id:"EVD-1",status:"Fixture"
    };
    const sourceRow=4+i;
    const provenance=Object.fromEntries(FIELDS.map((field,index)=>{
      const col=COLS[index];
      return [field,{sheet:"Reconciliacao",cell:col+sourceRow,row:sourceRow,column:col,header_cell:col+"4",header_raw:field}];
    }));
    records.push({record_id:id,record_id_raw:id,values,source_row:sourceRow,provenance});
  }
  return {
    schema:"genialidade.iceh.reconciliation-supplement.v1",variant:"synthetic-fixture",
    generated_by:{role:"test fixture",method:"synthetic; not empirical",read_only:true},
    source:{filename:"controlled-copy.xlsx",sha256:sourceHash,sheet:"Reconciliacao",header_row:4,source_range:"A4:N251",row_selection:"REC-2008 test IDs only"},
    record_count:records.length,records,records_canonical_sha256:sha256Hex(canonical(records))
  };
}
async function preparedInputs() {
  const workbookBytes=new TextEncoder().encode("synthetic-iceh-workbook-binary");
  const digest=await webcrypto.subtle.digest("SHA-256",workbookBytes);
  const sourceHash=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,"0")).join("");
  const extraction=fixtureExtraction(sourceHash), outputText=exactOutput(extraction);
  const reportText=JSON.stringify(reportFor(extraction,outputText),null,2)+"\n";
  const reconciliationText=JSON.stringify(buildSupplement(sourceHash),null,2)+"\n";
  return {extraction,outputText,reportText,reconciliationText,workbookBytes};
}
async function runPreview(input,overrides={}) {
  return preparePreviewFromText(
    overrides.outputText??input.outputText,
    overrides.reportText??input.reportText,
    overrides.reconciliationText??input.reconciliationText,
    overrides.workbookBytes===undefined?input.workbookBytes:overrides.workbookBytes,
    overrides.adapter===undefined?adapter:overrides.adapter,
    overrides.validator===undefined?validator:overrides.validator,
    overrides.crypto===undefined?webcrypto:overrides.crypto
  );
}

test("verifies workbook, nine-table contract and separate Reconciliacao supplement",async()=>{
  const input=await preparedInputs(), result=await runPreview(input);
  assert.equal(result.workbookVerified,true);
  assert.equal(result.workbookSha256,input.extraction.source.sha256);
  assert.equal(result.contractValidation.valid,true,JSON.stringify(result.contractValidation.diagnostics));
  assert.equal(result.reconciliationAudit.valid,true,JSON.stringify(result.reconciliationAudit.issues));
  assert.equal(result.reconciliationAudit.recordCount,7);
  assert.equal(result.reconciliationAudit.c1C8RecLinks.expandedOccurrences,7);
  assert.equal(result.reconciliationAudit.c1C8RecLinks.resolvedOccurrences,7);
  assert.equal(result.reviewReady,true);
  assert.equal(Object.keys(result.plan.destination.tables).length,9);
  assert.equal(result.plan.gates.canPersist,false);
  assert.equal(result.plan.gates.canReleaseScores,false);
  assert.equal(result.canPersist,false);
  assert.equal(result.canReleaseScores,false);
});

test("rejects a workbook different from the one bound to the extraction",async()=>{
  const input=await preparedInputs();
  await assert.rejects(runPreview(input,{workbookBytes:new TextEncoder().encode("wrong workbook")}),/não corresponde ao workbook/);
});

test("rejects byte-level changes to the extractor JSON",async()=>{
  const input=await preparedInputs();
  const result=await runPreview(input,{outputText:input.outputText.replace("\n","\r\n")});
  assert.equal(result.reviewReady,false);
  assert.equal(result.plan.gates.upstreamReviewPassed,false);
  assert.ok(result.mappingDiagnostics.some(x=>x.code==="EXTRACTOR_OUTPUT_BYTES_NOT_VERIFIED"));
});

test("rejects a sidecar tied to a different workbook filename",async()=>{
  const input=await preparedInputs(), supplement=JSON.parse(input.reconciliationText);
  supplement.source.filename="different.xlsx";
  const result=await runPreview(input,{reconciliationText:JSON.stringify(supplement)});
  assert.equal(result.reconciliationAudit.valid,false);
  assert.ok(result.reconciliationAudit.issues.some(x=>x.code==="RECONCILIATION_SUPPLEMENT_SOURCE_MISMATCH"));
  assert.equal(result.reviewReady,false);
});

test("detects a broken direct evidence reference in the tenth-table sidecar",async()=>{
  const input=await preparedInputs(), supplement=JSON.parse(input.reconciliationText);
  supplement.records[0].values.evidencia_id="EVD-MISSING";
  supplement.records_canonical_sha256=sha256Hex(canonical(supplement.records));
  const result=await runPreview(input,{reconciliationText:JSON.stringify(supplement)});
  assert.equal(result.reconciliationAudit.valid,false);
  assert.ok(result.reconciliationAudit.issues.some(x=>x.code==="RECONCILIATION_SUPPLEMENT_DIRECT_REFERENCE_MISSING"));
});

test("detects duplicate REC IDs and missing C1-C8 REC references",async()=>{
  const input=await preparedInputs(), supplement=JSON.parse(input.reconciliationText);
  supplement.records[1].record_id=supplement.records[0].record_id;
  supplement.records[1].values.reconciliacao_id=supplement.records[0].record_id;
  supplement.records_canonical_sha256=sha256Hex(canonical(supplement.records));
  const result=await runPreview(input,{reconciliationText:JSON.stringify(supplement)});
  assert.ok(result.reconciliationAudit.issues.some(x=>x.code==="RECONCILIATION_SUPPLEMENT_DUPLICATE_IDS"));
  assert.ok(result.reconciliationAudit.issues.some(x=>x.code==="C1_C8_RECONCILIATION_REFERENCE_MISSING"));
});

test("detects altered source cell provenance",async()=>{
  const input=await preparedInputs(), supplement=JSON.parse(input.reconciliationText);
  supplement.records[0].provenance.valor.cell="Z999";
  supplement.records_canonical_sha256=sha256Hex(canonical(supplement.records));
  const result=await runPreview(input,{reconciliationText:JSON.stringify(supplement)});
  assert.ok(result.reconciliationAudit.issues.some(x=>x.code==="RECONCILIATION_SUPPLEMENT_FIELD_PROVENANCE_INVALID"));
});

test("rejects malformed JSON and missing runtime dependencies",async()=>{
  const input=await preparedInputs();
  await assert.rejects(runPreview(input,{outputText:"{"}),/JSON inválido/);
  await assert.rejects(runPreview(input,{outputText:"[]"}),/objeto JSON/);
  await assert.rejects(runPreview(input,{reconciliationText:"[]"}),/objeto JSON/);
  await assert.rejects(runPreview(input,{adapter:null}),/Adaptador/);
  await assert.rejects(runPreview(input,{validator:null}),/Validador/);
  await assert.rejects(runPreview(input,{workbookBytes:null}),/XLSX original/);
});

test("fails closed without Web Crypto",async()=>{
  const input=await preparedInputs();
  await assert.rejects(runPreview(input,{crypto:{}}),/Web Crypto indisponível/);
});

test("enforces byte limits for all four inputs",async()=>{
  const input=await preparedInputs();
  assert.ok(MAX_EXTRACTION_BYTES>MAX_REPORT_BYTES);
  assert.ok(MAX_WORKBOOK_BYTES>MAX_EXTRACTION_BYTES);
  assert.ok(MAX_RECONCILIATION_BYTES>0);
  await assert.rejects(runPreview(input,{outputText:" ".repeat(MAX_EXTRACTION_BYTES+1)}),/30 MiB/);
  await assert.rejects(runPreview(input,{reportText:" ".repeat(MAX_REPORT_BYTES+1)}),/2 MiB/);
  await assert.rejects(runPreview(input,{reconciliationText:" ".repeat(MAX_RECONCILIATION_BYTES+1)}),/2 MiB/);
  await assert.rejects(runPreview(input,{workbookBytes:new Uint8Array(MAX_WORKBOOK_BYTES+1)}),/100 MiB/);
});

test("preview UI has no persistent storage or network API calls",async()=>{
  const source=await readFile(new URL("../iceh-preview-ui.js",import.meta.url),"utf8");
  assert.doesNotMatch(source,/localStorage|sessionStorage|indexedDB|\bfetch\s*\(|XMLHttpRequest|sendBeacon/);
  assert.match(source,/extractionFile\.text\(\)/);
  assert.match(source,/reportFile\.text\(\)/);
  assert.match(source,/workbookFile\.arrayBuffer\(\)/);
  assert.match(source,/reconciliationFile\.text\(\)/);
  assert.match(source,/buildEnvelopeFromExtractor\(extraction,report,rawOutputText\)/);
  assert.match(source,/cryptoAPI\.subtle\.digest\("SHA-256",workbookView\)/);
  assert.match(source,/canPersist:false/);
  assert.match(source,/canReleaseScores:false/);
});

test("loads validators before UI and caches the preview modules",async()=>{
  const html=await readFile(new URL("../../index.html",import.meta.url),"utf8");
  const sw=await readFile(new URL("../../sw.js",import.meta.url),"utf8");
  const validatorAt=html.indexOf('src="./APP_ANDROID/interchange-preview-v2.js"');
  const adapterAt=html.indexOf('src="./APP_ANDROID/import-adapter-v2.js"');
  const uiAt=html.indexOf('src="./APP_ANDROID/iceh-preview-ui.js"');
  const appAt=html.indexOf('src="./app.js"');
  assert.ok(validatorAt>=0&&validatorAt<adapterAt&&adapterAt<uiAt&&uiAt<appAt);
  assert.match(html,/id="icehWorkbookFile"[^>]*type="file"/);
  assert.match(html,/id="icehReconciliationFile"[^>]*type="file"/);
  for(const asset of ["./APP_ANDROID/interchange-preview-v2.js","./APP_ANDROID/import-adapter-v2.js","./APP_ANDROID/iceh-preview-ui.js"])
    assert.ok(sw.includes('"'+asset+'"'));
});

test("uses textContent and clearly keeps the supplemental table outside the import contract",async()=>{
  const source=await readFile(new URL("../iceh-preview-ui.js",import.meta.url),"utf8");
  const html=await readFile(new URL("../../index.html",import.meta.url),"utf8");
  assert.match(source,/node\.textContent=String\(text\)/);
  assert.doesNotMatch(source,/innerHTML/);
  assert.match(source,/não possui assinatura digital/);
  assert.match(source,/não é adicionada ao destino de importação/);
  assert.ok(source.includes('document.createElement("thead")'));
  assert.match(html,/id="icehPreviewClear"/);
  assert.match(html,/id="icehPreviewStatus"[^>]*role="status"/);
});
