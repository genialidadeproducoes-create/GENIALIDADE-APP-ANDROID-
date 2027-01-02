"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");

const MATRIX_PATH=path.join(__dirname,"../docs/governanca/matriz-candidata-catalogo-src-evd-2026-12-31.csv");

function parseCsv(text){
 const rows=[];
 let row=[],cell="",quoted=false;
 for(let i=0;i<text.length;i++){
  const ch=text[i];
  if(quoted){
   if(ch==='"'&&text[i+1]==='"'){cell+='"';i++;}
   else if(ch==='"')quoted=false;
   else cell+=ch;
  }else if(ch==='"')quoted=true;
  else if(ch===","){row.push(cell);cell="";}
  else if(ch==="\n"){row.push(cell);rows.push(row);row=[];cell="";}
  else if(ch!=="\r")cell+=ch;
 }
 if(quoted)throw new Error("CSV terminou dentro de um campo entre aspas.");
 if(cell.length||row.length){row.push(cell);rows.push(row);}
 return rows;
}

function loadMatrix(){
 const raw=fs.readFileSync(MATRIX_PATH,"utf8");
 const [header,...rows]=parseCsv(raw.trimEnd()+"\n");
 const index=Object.fromEntries(header.map((name,i)=>[name,i]));
 return {header,rows,index};
}

test("matriz SRC/EVD mantém 27 colunas e 514 linhas de curadoria",()=>{
 const {header,rows}=loadMatrix();
 assert.equal(header.length,27);
 assert.equal(new Set(header).size,27);
 assert.equal(rows.length,514);
 assert.ok(rows.every(row=>row.length===header.length));
});

test("matriz SRC/EVD mantém 500 indicadores e 14 fichas sem série",()=>{
 const {rows,index}=loadMatrix();
 const indicators=rows.filter(row=>row[index.row_type]==="INDICADOR");
 const noSeries=rows.filter(row=>row[index.row_type]==="FICHA_SEM_INDICADOR");
 assert.equal(indicators.length,500);
 assert.equal(noSeries.length,14);
 assert.equal(new Set(noSeries.map(row=>row[index.ficha_key])).size,14);
});

test("chaves derivadas de ficha e posição do indicador são únicas",()=>{
 const {rows,index}=loadMatrix();
 const keys=rows.filter(row=>row[index.row_type]==="INDICADOR")
  .map(row=>row[index.ficha_key]+"|"+row[index.indicator_position]);
 assert.equal(new Set(keys).size,500);
 assert.ok(rows.every(row=>row[index.ficha_key]&&row[index.event_id]&&row[index.country]));
});

test("nenhum SRC/EVD candidato é atribuído automaticamente e toda extração fica bloqueada",()=>{
 const {rows,index}=loadMatrix();
 const indicators=rows.filter(row=>row[index.row_type]==="INDICADOR");
 for(const row of indicators){
  for(const field of ["indicator_name","classification","value","unit","period","method","legacy_source_label","legacy_source_url","limitations"])
   assert.notEqual(row[index[field]],"",field+" vazio em "+row[index.ficha_key]);
  assert.equal(row[index.candidate_source_ids],"");
  assert.equal(row[index.candidate_evidence_ids],"");
  assert.equal(row[index.review_status],"PENDENTE_REVISAO_DOCUMENTAL");
  assert.equal(row[index.extraction_gate],"BLOCKED_UNTIL_DOCUMENTARY_REVIEW");
 }
});

test("fichas sem indicador permanecem pendentes de série e bloqueadas",()=>{
 const {rows,index}=loadMatrix();
 const noSeries=rows.filter(row=>row[index.row_type]==="FICHA_SEM_INDICADOR");
 for(const row of noSeries){
  assert.equal(row[index.indicator_name],"");
  assert.equal(row[index.review_status],"PENDENTE_SERIES_INDICADORES");
  assert.equal(row[index.extraction_gate],"BLOCKED_NO_INDICATOR_SERIES");
 }
});

test("baseline histórico de 90 pares permanece separado das 106 fichas do catálogo atual",()=>{
 const baselinePath=path.join(__dirname,"fixtures/catalog-ficha-baseline-90.json");
 const baseline=JSON.parse(fs.readFileSync(baselinePath,"utf8"));
 const {rows,index}=loadMatrix();
 const currentKeys=new Set(rows.map(row=>row[index.ficha_key]));
 const currentWithIndicators=new Set(rows.filter(row=>row[index.row_type]==="INDICADOR").map(row=>row[index.ficha_key]));
 const currentWithoutSeries=new Set(rows.filter(row=>row[index.row_type]==="FICHA_SEM_INDICADOR").map(row=>row[index.ficha_key]));
 const baselineKeys=baseline.pairs.map(pair=>pair.event_id+"|"+pair.entity_name);
 assert.equal(baseline.ficha_count,90);
 assert.equal(baselineKeys.length,90);
 assert.equal(new Set(baselineKeys).size,90);
 assert.equal(currentKeys.size,106);
 assert.equal(currentWithIndicators.size,92);
 assert.equal(currentWithoutSeries.size,14);
 assert.ok([...currentKeys].every(key=>key.startsWith("CATALOGO_ATUAL|")));
 assert.equal([...currentKeys].some(key=>baselineKeys.includes(key)),false,
  "chaves CATALOGO_ATUAL não devem ser comparadas como se fossem IDs do baseline histórico");
});
