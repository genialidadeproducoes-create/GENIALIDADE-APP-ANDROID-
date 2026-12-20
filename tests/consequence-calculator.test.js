"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const {calculateChange}=require("../consequence-calculator.js");
const valid={baseline:100,observed:125,unit:"índice",baselinePeriod:"2007",observedPeriod:"2009",source:"Instituição oficial",sourceUrl:"https://example.org/data",method:"Comparação direta entre períodos equivalentes",limitations:"A variação não demonstra causalidade isoladamente."};
test("calcula variação absoluta e percentual somente com metadados rastreáveis",()=>{
 const result=calculateChange(valid);
 assert.equal(result.status,"CALCULADO");
 assert.equal(result.absoluteChange,25);
 assert.equal(result.percentChange,25);
 assert.equal(result.formula.percent,"(observed - baseline) / baseline * 100");
});
test("preserva variação negativa sem inverter o sinal",()=>{
 const result=calculateChange({...valid,baseline:100,observed:80});
 assert.equal(result.absoluteChange,-20);
 assert.equal(result.percentChange,-20);
});
test("não inventa comparação quando a linha de base ou metadados estão ausentes",()=>{
 const result=calculateChange({...valid,baseline:undefined,sourceUrl:""});
 assert.equal(result.status,"PENDENTE");
 assert.ok(result.missing.includes("baseline_numérica"));
 assert.ok(result.missing.includes("sourceUrl_http(s)"));
});
test("trata base zero como percentual não calculável, sem divisão por zero",()=>{
 const result=calculateChange({...valid,baseline:0,observed:12});
 assert.equal(result.status,"CALCULADO");
 assert.equal(result.absoluteChange,12);
 assert.equal(result.percentChange,null);
});
test("rejeita valores não finitos e protocolos de URL não permitidos",()=>{
 assert.equal(calculateChange({...valid,observed:NaN}).status,"PENDENTE");
 assert.equal(calculateChange({...valid,sourceUrl:"javascript:alert(1)"}).status,"PENDENTE");
});
