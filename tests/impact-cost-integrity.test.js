"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const {assess,analyzeOverlap}=require("../impact-cost-integrity.js");
const complete={eventId:"event-1",category:"DANO_FISICO_DIRETO",description:"Danos a edifícios",value:120,unit:"milhões de USD",period:"2023",scope:"Região e ativos avaliados",source:"Relatório técnico",sourceUrl:"https://example.org/report",method:"Avaliação de danos físicos",limitations:"Estimativa preliminar",overlapGroup:"evento-1|ativos|2023"};
test("registro completo fica disponível para revisão, nunca validado automaticamente",()=>{
 const result=assess(complete);
 assert.equal(result.status,"COMPLETO_PARA_REVISAO");
 assert.equal(result.validated,false);
});
test("valor ausente, negativo ou não finito permanece pendente",()=>{
 for(const value of [null,-1,Infinity,"120"]){
  const result=assess({...complete,value});
  assert.equal(result.status,"PENDENTE");
  assert.ok(result.missing.includes("value"));
 }
});
test("categoria desconhecida e URL insegura são rejeitadas",()=>{
 const result=assess({...complete,category:"CUSTO_TOTAL_INVENTADO",sourceUrl:"javascript:alert(1)"});
 assert.ok(result.missing.includes("category"));
 assert.ok(result.missing.includes("sourceUrl"));
});
test("grupos com possível sobreposição geram alerta, sem somar valores",()=>{
 const result=analyzeOverlap([{...complete,id:"a"},{...complete,id:"b",category:"RECONSTRUCAO",value:80}]);
 assert.equal(result.length,1);
 assert.deepEqual(result[0].records,["a","b"]);
 assert.match(result[0].warning,/antes de qualquer agregação/);
});
test("registros sem grupo explícito não são agrupados por suposição",()=>{
 assert.deepEqual(analyzeOverlap([{...complete,overlapGroup:""}]),[]);
});
