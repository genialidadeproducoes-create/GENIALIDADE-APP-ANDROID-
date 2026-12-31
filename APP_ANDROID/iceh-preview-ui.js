"use strict";

/*
 * GENIALIDADE ICEH — integrated read-only audit window.
 * This screen is accessed from the Mais tab of the single official app.
 * Parses selected files in memory. Never writes to storage, imports records,
 * scores, sends network requests, or changes the active app database.
 */
const MAX_EXTRACTION_BYTES = 30 * 1024 * 1024;
const MAX_REPORT_BYTES = 2 * 1024 * 1024;
const MAX_RECONCILIATION_BYTES = 2 * 1024 * 1024;
const MAX_WORKBOOK_BYTES = 100 * 1024 * 1024;
const own = (value,key) => Object.prototype.hasOwnProperty.call(value,key);
const isPlainObject = value => value !== null && typeof value === "object" &&
  !Array.isArray(value) && (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null);

const RECONCILIATION_FIELDS = [
  "reconciliacao_id","evento_id","demonstrativo","categoria","valor","unidade",
  "periodo","natureza_estoque_fluxo","inclui_sobreposicao","relacao_com_outra_linha",
  "metodo","fonte_id","evidencia_id","status"
];

function parseObject(text,label) {
  if (typeof text !== "string") throw new TypeError(label + ": conteúdo textual obrigatório.");
  let value;
  try { value = JSON.parse(text); }
  catch (_) { throw new Error(label + ": JSON inválido."); }
  if (!isPlainObject(value)) throw new Error(label + ": o conteúdo precisa ser um objeto JSON.");
  return value;
}

function expandReferenceToken(token) {
  const value=String(token || "").trim();
  const match=value.match(/^(.+-)(\d+)\s+a\s+(.+-)(\d+)$/);
  if (!match) return value ? [value] : [];
  const prefix=match[1], secondPrefix=match[3];
  if (prefix!==secondPrefix) return [value];
  const start=Number(match[2]), end=Number(match[4]);
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) ||
      Math.abs(end-start)>10000) return [value];
  const width=Math.max(match[2].length,match[4].length);
  const step=start<=end?1:-1;
  const expanded=[];
  for(let n=start;step>0?n<=end:n>=end;n+=step)
    expanded.push(prefix+String(n).padStart(width,"0"));
  return expanded;
}

function validateReconciliationSupplement(text,workbookSha256,workbookFilename,extraction,adapterAPI) {
  const bytes=new TextEncoder().encode(text).length;
  if(bytes>MAX_RECONCILIATION_BYTES)
    throw new Error("O complemento Reconciliacao excede o limite de 2 MiB.");
  const supplement=parseObject(text,"Complemento da aba Reconciliacao");
  const issues=[];
  if(supplement.schema!=="genialidade.iceh.reconciliation-supplement.v1")
    issues.push({code:"RECONCILIATION_SUPPLEMENT_SCHEMA_MISMATCH"});
  if(!isPlainObject(supplement.source) ||
     supplement.source.sha256!==workbookSha256 ||
     supplement.source.filename!==workbookFilename ||
     supplement.source.sheet!=="Reconciliacao" ||
     supplement.source.header_row!==4)
    issues.push({code:"RECONCILIATION_SUPPLEMENT_SOURCE_MISMATCH"});
  if(!Array.isArray(supplement.records) ||
     supplement.record_count!==supplement.records.length)
    issues.push({code:"RECONCILIATION_SUPPLEMENT_RECORD_COUNT_MISMATCH"});

  const records=Array.isArray(supplement.records)?supplement.records:[];
  if(!adapterAPI || typeof adapterAPI.canonical!=="function" ||
     typeof adapterAPI.sha256Hex!=="function")
    throw new Error("Funções de integridade do adaptador ICEH indisponíveis.");
  const recordsHash=adapterAPI.sha256Hex(adapterAPI.canonical(records));
  if(recordsHash!==supplement.records_canonical_sha256)
    issues.push({code:"RECONCILIATION_SUPPLEMENT_PAYLOAD_DIGEST_MISMATCH"});

  const ids=[];
  const seen=new Set();
  const duplicates=new Set();
  const colLetters="ABCDEFGHIJKLMN";
  for(const record of records) {
    if(!isPlainObject(record) || !isPlainObject(record.values) ||
       !isPlainObject(record.provenance)) {
      issues.push({code:"RECONCILIATION_SUPPLEMENT_RECORD_MALFORMED"});
      continue;
    }
    const id=record.record_id;
    if(typeof id!=="string" || !/^REC-2008-\d{3}$/.test(id) ||
       id!==record.values.reconciliacao_id) {
      issues.push({code:"RECONCILIATION_SUPPLEMENT_RECORD_ID_MISMATCH"});
    } else {
      ids.push(id);
      if(seen.has(id)) duplicates.add(id);
      seen.add(id);
    }
    if(!Number.isInteger(record.source_row) || record.source_row<5) {
      issues.push({code:"RECONCILIATION_SUPPLEMENT_ROW_PROVENANCE_INVALID"});
    }
    for(let i=0;i<RECONCILIATION_FIELDS.length;i++) {
      const field=RECONCILIATION_FIELDS[i];
      const item=record.provenance[field];
      const col=colLetters[i];
      if(!own(record.values,field) || !isPlainObject(item) ||
         item.sheet!=="Reconciliacao" ||
         item.row!==record.source_row ||
         item.column!==col ||
         item.cell!==col+record.source_row ||
         item.header_cell!==col+"4" ||
         item.header_raw!==field) {
        issues.push({code:"RECONCILIATION_SUPPLEMENT_FIELD_PROVENANCE_INVALID",recordId:id||null,field});
      }
    }
  }
  if(duplicates.size) issues.push({code:"RECONCILIATION_SUPPLEMENT_DUPLICATE_IDS",ids:Array.from(duplicates).sort()});

  const extractionTables=isPlainObject(extraction?.tables)?extraction.tables:{};
  const targetDefinitions=[
    ["evento_id","Acontecimentos","evento_id"],
    ["fonte_id","Fontes","fonte_id"],
    ["evidencia_id","Evidencias","evidencia_id"]
  ];
  const targetSets={};
  for(const [,tableName,idField] of targetDefinitions) {
    targetSets[tableName]=new Set((Array.isArray(extractionTables[tableName])?extractionTables[tableName]:[])
      .map(row=>row?.values?.[idField]).filter(value=>typeof value==="string" && value.length));
  }
  const directReferenceChecks={};
  for(const [field,tableName] of targetDefinitions) {
    const refs=records.map(row=>row?.values?.[field]).filter(value=>typeof value==="string" && value.length);
    const missing=Array.from(new Set(refs.filter(value=>!targetSets[tableName].has(value)))).sort();
    directReferenceChecks[field]={checked:refs.length,unique:new Set(refs).size,missing};
    if(missing.length) issues.push({code:"RECONCILIATION_SUPPLEMENT_DIRECT_REFERENCE_MISSING",field,missing});
  }

  const recMentions=[];
  const applicationRows=Array.isArray(extractionTables.Aplicacao_C1_C8_2008)
    ? extractionTables.Aplicacao_C1_C8_2008 : [];
  for(const row of applicationRows) {
    const raw=row?.values?.registros_vinculados;
    for(const token of String(raw||"").split(";")) {
      const expanded=expandReferenceToken(token);
      for(const id of expanded) if(id.startsWith("REC-2008-")) recMentions.push(id);
    }
  }
  const missingRecIds=Array.from(new Set(recMentions.filter(id=>!seen.has(id)))).sort();
  if(missingRecIds.length)
    issues.push({code:"C1_C8_RECONCILIATION_REFERENCE_MISSING",ids:missingRecIds});
  const rawHash=adapterAPI.sha256Hex(text);
  return Object.freeze({
    valid:issues.length===0,
    schema:supplement.schema,
    sourceSheet:supplement.source?.sheet||null,
    sourceWorkbookSha256:supplement.source?.sha256||null,
    recordCount:records.length,
    uniqueRecordIds:seen.size,
    firstRecordId:ids.length?ids.slice().sort()[0]:null,
    lastRecordId:ids.length?ids.slice().sort().at(-1):null,
    directReferenceChecks,
    c1C8RecLinks:{
      expandedOccurrences:recMentions.length,
      uniqueIds:new Set(recMentions).size,
      resolvedOccurrences:recMentions.length-missingRecIds.reduce((count,id)=>count+recMentions.filter(x=>x===id).length,0),
      missingIds:missingRecIds
    },
    rawBytes:bytes,
    rawSha256:rawHash,
    recordsCanonicalSha256:recordsHash,
    issues
  });
}

async function preparePreviewFromText(rawOutputText,reportText,reconciliationText,workbookBytes,adapterAPI,validatorAPI,cryptoProvider) {
  if(typeof rawOutputText!=="string" || typeof reportText!=="string" || typeof reconciliationText!=="string")
    throw new TypeError("Selecione o JSON do extrator, o relatório e o complemento Reconciliacao.");
  const rawBytes=new TextEncoder().encode(rawOutputText).length;
  const reportBytes=new TextEncoder().encode(reportText).length;
  if(rawBytes>MAX_EXTRACTION_BYTES) throw new Error("O JSON do extrator excede o limite de 30 MiB.");
  if(reportBytes>MAX_REPORT_BYTES) throw new Error("O relatório excede o limite de 2 MiB.");
  if(!(workbookBytes instanceof ArrayBuffer) && !ArrayBuffer.isView(workbookBytes))
    throw new TypeError("Selecione o arquivo XLSX original para conferir seu SHA-256.");
  const workbookView=workbookBytes instanceof ArrayBuffer
    ? new Uint8Array(workbookBytes)
    : new Uint8Array(workbookBytes.buffer,workbookBytes.byteOffset,workbookBytes.byteLength);
  if(workbookView.byteLength>MAX_WORKBOOK_BYTES)
    throw new Error("O workbook XLSX excede o limite de 100 MiB.");
  const extraction=parseObject(rawOutputText,"JSON do extrator");
  const report=parseObject(reportText,"Relatório de reprodutibilidade");
  if(!isPlainObject(extraction.source) || typeof extraction.source.sha256!=="string" ||
     !/^[a-fA-F0-9]{64}$/.test(extraction.source.sha256))
    throw new Error("O JSON do extrator não contém um SHA-256 válido para o workbook original.");
  if(!adapterAPI || typeof adapterAPI.buildEnvelopeFromExtractor!=="function" ||
     typeof adapterAPI.buildLosslessImportPreview!=="function")
    throw new Error("Adaptador de preview ICEH indisponível.");
  if(!validatorAPI || typeof validatorAPI.validateInterchangePreviewV2!=="function")
    throw new Error("Validador do contrato ICEH indisponível.");
  const cryptoAPI=cryptoProvider||(typeof globalThis!=="undefined"?globalThis.crypto:null);
  if(!cryptoAPI || !cryptoAPI.subtle || typeof cryptoAPI.subtle.digest!=="function")
    throw new Error("Web Crypto indisponível. Abra o PWA em contexto seguro HTTPS para verificar o XLSX original.");

  const digestBuffer=await cryptoAPI.subtle.digest("SHA-256",workbookView);
  const workbookSha256=Array.from(new Uint8Array(digestBuffer),byte=>byte.toString(16).padStart(2,"0")).join("");
  if(workbookSha256!==extraction.source.sha256.toLowerCase())
    throw new Error("O SHA-256 do XLSX selecionado não corresponde ao workbook declarado no JSON do extrator.");

  const reconciliationAudit=validateReconciliationSupplement(
    reconciliationText,workbookSha256,extraction.source.filename,extraction,adapterAPI
  );
  // Pass exact File.text() bytes to the adapter; never reserialize the parsed object.
  const built=adapterAPI.buildEnvelopeFromExtractor(extraction,report,rawOutputText);
  // Bind the upstream reproducibility report to the exact JSON bytes selected by the reviewer.
  // Semantically equivalent JSON with changed whitespace or line endings is still a different artifact.
  const observedOutputHash=adapterAPI.sha256Hex(rawOutputText);
  if(report.output_sha256!==observedOutputHash || report.repeat_output_sha256!==observedOutputHash) {
    const diagnostic={code:"EXTRACTOR_OUTPUT_BYTES_NOT_VERIFIED",
      detail:{observed_sha256:observedOutputHash,reported_sha256:report.output_sha256??null,
        repeat_sha256:report.repeat_output_sha256??null}};
    built.mappingDiagnostics.push(diagnostic);
    const bridgeDiagnostics=built.envelope.sources?.[0]?.rawExtraction?.adapterBridge?.mappingDiagnostics;
    if(Array.isArray(bridgeDiagnostics)) bridgeDiagnostics.push(diagnostic);
  }
  const contractValidation=validatorAPI.validateInterchangePreviewV2(built.envelope);
  const plan=adapterAPI.buildLosslessImportPreview(built.envelope);
  const reviewReady=contractValidation.valid===true &&
    plan.gates.readyForHumanReview===true &&
    plan.gates.preservationPassed===true &&
    plan.gates.quarantineEmpty===true &&
    reconciliationAudit.valid===true;
  return Object.freeze({
    sourceId:built.sourceId,
    mappingDiagnostics:built.mappingDiagnostics,
    contractValidation,
    plan,
    reconciliationAudit,
    reviewReady,
    rawOutputBytes:rawBytes,
    reportBytes,
    workbookBytes:workbookView.byteLength,
    workbookSha256,
    workbookVerified:true,
    readOnly:true,
    canPersist:false,
    canReleaseScores:false
  });
}

function addText(parent,tag,text,className) {
  const node=document.createElement(tag);
  if(className) node.className=className;
  node.textContent=String(text);
  parent.appendChild(node);
  return node;
}
function addMetric(parent,label,value) {
  const item=document.createElement("article");
  item.className="iceh-metric";
  addText(item,"small",label);
  addText(item,"strong",value);
  parent.appendChild(item);
}
function addIssueList(parent,title,items,describe) {
  const section=document.createElement("section");
  section.className="iceh-issue-group";
  addText(section,"h3",title);
  if(!items.length) addText(section,"p","Nenhum apontamento nesta categoria.","iceh-empty");
  else {
    const list=document.createElement("ul");
    for(const item of items.slice(0,25)) {
      const li=document.createElement("li");
      li.textContent=describe(item);
      list.appendChild(li);
    }
    section.appendChild(list);
    if(items.length>25) addText(section,"p",String(items.length-25)+" apontamento(s) adicional(is) não exibido(s).","iceh-muted");
  }
  parent.appendChild(section);
}
function formatIssue(item) {
  if(typeof item==="string") return item;
  if(!item || typeof item!=="object") return String(item);
  const code=item.code||"ISSUE";
  const context=[];
  for(const key of ["table","sourceId","recordId","field","rowIndex","detail","ids","missing"]) {
    if(own(item,key) && item[key]!==null && item[key]!==undefined) {
      const value=typeof item[key]==="string"?item[key]:JSON.stringify(item[key]);
      context.push(key+"="+value);
    }
  }
  return context.length?code+" — "+context.join(" · "):code;
}

function renderPreviewResult(root,result) {
  root.replaceChildren();
  const state=document.createElement("div");
  state.className=result.reviewReady?"iceh-review-state":"iceh-review-state blocked";
  addText(state,"strong",result.reviewReady
    ?"Prévia íntegra — disponível para revisão humana"
    :"Prévia bloqueada para revisão humana");
  addText(state,"p",result.reviewReady
    ?"Contrato válido, reconciliação das nove tabelas e complemento Reconciliacao conferidos. Isto não autoriza importação, cálculo ou publicação."
    :"Há divergências ou bloqueios. Não use esta prévia como base aprovada.");
  root.appendChild(state);

  const metrics=document.createElement("div");
  metrics.className="iceh-preview-metrics";
  const plan=result.plan, rec=result.reconciliationAudit;
  addMetric(metrics,"XLSX ORIGINAL",result.workbookVerified?"Hash confirmado":"Bloqueado");
  addMetric(metrics,"FONTES",plan.sourceSnapshot.sources.length);
  addMetric(metrics,"REGISTROS DE ORIGEM",plan.reconciliation.sourceRecordCount);
  addMetric(metrics,"REGISTROS REC-2008",rec.recordCount);
  addMetric(metrics,"VÍNCULOS REC C1–C8",rec.c1C8RecLinks.resolvedOccurrences+"/"+rec.c1C8RecLinks.expandedOccurrences);
  addMetric(metrics,"QUARENTENA",plan.quarantine.length);
  addMetric(metrics,"DIVERGÊNCIAS",plan.reconciliation.differences.length);
  addMetric(metrics,"DIAGNÓSTICOS DO CONTRATO",result.contractValidation.diagnostics.length);
  addMetric(metrics,"GATES DE REVISÃO",result.reviewReady?"Aprovado":"Bloqueado");
  root.appendChild(metrics);

  const sourceProof=document.createElement("p");
  sourceProof.className="iceh-muted";
  const outputHash=plan.sourceSnapshot.sources[0]?.rawExtraction?.adapterBridge?.outputIntegrity?.rawOutputSha256||"ausente";
  sourceProof.textContent="SHA-256 XLSX: "+result.workbookSha256+
    " · SHA-256 JSON extrator: "+outputHash+
    " · SHA-256 complemento: "+rec.rawSha256+
    " · XLSX: "+result.workbookBytes+" bytes · JSON: "+result.rawOutputBytes+
    " bytes · complemento: "+rec.rawBytes+" bytes.";
  root.appendChild(sourceProof);

  const tableSection=document.createElement("section");
  tableSection.className="iceh-issue-group";
  addText(tableSection,"h3","Registros por tabela (somente prévia — 9 tabelas)");
  const table=document.createElement("table");
  table.className="iceh-count-table";
  const thead=document.createElement("thead"), head=document.createElement("tr");
  addText(head,"th","Tabela"); addText(head,"th","Na prévia");
  thead.appendChild(head); table.appendChild(thead);
  const tbody=document.createElement("tbody");
  for(const name of plan.destination.tables?Object.keys(plan.destination.tables):[]) {
    const row=document.createElement("tr");
    addText(row,"td",name);
    addText(row,"td",Array.isArray(plan.destination.tables[name])?plan.destination.tables[name].length:0);
    tbody.appendChild(row);
  }
  table.appendChild(tbody); tableSection.appendChild(table); root.appendChild(tableSection);

  const supplementSection=document.createElement("section");
  supplementSection.className="iceh-issue-group";
  addText(supplementSection,"h3","Complemento de auditoria — aba Reconciliacao (não importável nesta versão)");
  addText(supplementSection,"p","Registros: "+rec.recordCount+" · IDs únicos: "+rec.uniqueRecordIds+
    " · referências C1–C8: "+rec.c1C8RecLinks.resolvedOccurrences+"/"+rec.c1C8RecLinks.expandedOccurrences+
    " · IDs REC ausentes: "+rec.c1C8RecLinks.missingIds.length+
    " · estado: "+(rec.valid?"conferido":"com pendências")+".");
  addText(supplementSection,"p","Esta décima tabela suplementar permanece fora do contrato de intercâmbio de nove tabelas. É validada e exibida separadamente; não é adicionada ao destino de importação.");
  root.appendChild(supplementSection);

  addIssueList(root,"Diagnósticos do contrato",result.contractValidation.diagnostics,formatIssue);
  addIssueList(root,"Problemas estruturais",plan.structuralIssues,formatIssue);
  addIssueList(root,"Bloqueios da extração",plan.previewBlockingIssues||plan.upstreamIssues,formatIssue);
  addIssueList(root,"Quarentena",plan.quarantine,formatIssue);
  addIssueList(root,"Divergências de reconciliação",plan.reconciliation.differences,formatIssue);
  addIssueList(root,"Pendências do complemento Reconciliacao",rec.issues,formatIssue);
  addIssueList(root,"Diagnósticos de mapeamento",result.mappingDiagnostics,formatIssue);
  addIssueList(root,"Avisos de cálculo/integração",plan.previewAdvisories,formatIssue);

  const lock=document.createElement("div");
  lock.className="iceh-lock-notice";
  addText(lock,"strong","Controles de segurança mantidos");
  addText(lock,"p","canPersist = false · canReleaseScores = false · importação desativada. O complemento Reconciliacao é somente evidência auxiliar e não é gravado. O relatório não possui assinatura digital: os hashes não autenticam o executor nem substituem revisão independente.");
  root.appendChild(lock);
}

function attachPreviewUI() {
  if(typeof document==="undefined") return;
  const form=document.getElementById("icehPreviewForm");
  const clearButton=document.getElementById("icehPreviewClear");
  const resultRoot=document.getElementById("icehPreviewResult");
  const status=document.getElementById("icehPreviewStatus");
  if(!form||!clearButton||!resultRoot||!status) return;
  const extractionInput=document.getElementById("icehExtractionFile");
  const reportInput=document.getElementById("icehReportFile");
  const workbookInput=document.getElementById("icehWorkbookFile");
  const reconciliationInput=document.getElementById("icehReconciliationFile");
  const submitButton=form.querySelector('button[type="submit"]');
  let generation=0;

  clearButton.addEventListener("click",()=>{
    generation++;
    form.reset();
    resultRoot.replaceChildren();
    status.textContent="Prévia limpa. Nenhum arquivo foi importado ou armazenado.";
    submitButton.disabled=false;
  });
  form.addEventListener("submit",async event=>{
    event.preventDefault();
    const current=++generation;
    const extractionFile=extractionInput.files&&extractionInput.files[0];
    const reportFile=reportInput.files&&reportInput.files[0];
    const workbookFile=workbookInput.files&&workbookInput.files[0];
    const reconciliationFile=reconciliationInput.files&&reconciliationInput.files[0];
    resultRoot.replaceChildren();
    if(!extractionFile||!reportFile||!workbookFile||!reconciliationFile) {
      status.textContent="Selecione o XLSX original e os três JSONs (extração, relatório e complemento Reconciliacao).";
      return;
    }
    if(extractionFile.size>MAX_EXTRACTION_BYTES||reportFile.size>MAX_REPORT_BYTES||
       workbookFile.size>MAX_WORKBOOK_BYTES||reconciliationFile.size>MAX_RECONCILIATION_BYTES) {
      status.textContent="Arquivo acima do limite: XLSX 100 MiB; JSON de extração 30 MiB; relatório e complemento 2 MiB cada.";
      return;
    }
    submitButton.disabled=true;
    status.textContent="Lendo os quatro arquivos na memória e verificando hashes e vínculos...";
    try {
      const [rawOutputText,reportText,workbookBytes,reconciliationText]=await Promise.all([
        extractionFile.text(),reportFile.text(),workbookFile.arrayBuffer(),reconciliationFile.text()
      ]);
      if(current!==generation) return;
      const adapter=typeof globalThis!=="undefined"?globalThis.GenialidadeImportAdapterV2:null;
      const validator=typeof globalThis!=="undefined"?globalThis.GenialidadeInterchangePreviewV2:null;
      const result=await preparePreviewFromText(
        rawOutputText,reportText,reconciliationText,workbookBytes,adapter,validator
      );
      if(current!==generation) return;
      renderPreviewResult(resultRoot,result);
      status.textContent=result.reviewReady
        ?"Prévia validada para revisão humana; persistência e pontuação continuam bloqueadas."
        :"Prévia analisada com bloqueios. Corrija a origem ou os metadados e gere uma nova prévia.";
    } catch(error) {
      if(current!==generation) return;
      resultRoot.replaceChildren();
      status.textContent="Prévia não gerada: "+(error&&error.message?error.message:"erro de validação.");
    } finally {
      if(current===generation) submitButton.disabled=false;
    }
  });
}

const API=Object.freeze({
  MAX_EXTRACTION_BYTES,MAX_REPORT_BYTES,MAX_RECONCILIATION_BYTES,MAX_WORKBOOK_BYTES,
  validateReconciliationSupplement,preparePreviewFromText,renderPreviewResult,attachPreviewUI
});
if(typeof module!=="undefined"&&module.exports) module.exports=API;
if(typeof globalThis!=="undefined") globalThis.GenialidadeIcehPreviewUI=API;
if(typeof document!=="undefined") {
  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",attachPreviewUI,{once:true});
  else attachPreviewUI();
}
