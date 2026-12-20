"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const ICEH=require("../iceh-integrity.js");
test("preserva fórmula e pesos oficiais documentados como frações exatas",()=>{
 const spec=ICEH.getSpecification();
 assert.equal(spec.formula,"ICEH = 0,5R + 0,5F");
 assert.deepEqual(spec.components.map(x=>[x.id,x.parameter]),[
  ["R1","U1"],["R2","U2"],["R3","U3"],["R4","U4"],["R5","U5"],
  ["F1","U6"],["F2","U7"],["F3","U8"],["F4","U9"],["F5","U10"],["F6","U11"]
 ]);
 assert.ok(spec.components.slice(0,5).every(x=>x.numerator===1&&x.denominator===10));
 assert.ok(spec.components.slice(5).every(x=>x.numerator===1&&x.denominator===12));
 assert.equal(5/10+6/12,1);
 assert.equal(spec.individualWeightsStatus,"PESOS_OFICIAIS_DOCUMENTADOS");
});
test("mantém cálculo final bloqueado enquanto o cadastro-mestre original não for reconciliado",()=>{
 const spec=ICEH.getSpecification();
 const result=ICEH.evaluate({master:{version:"ICEH-MESTRE-1.0",authority:"responsavel-projeto"},components:{}});
 assert.equal(spec.masterRegistryStatus,"CADASTRO_MESTRE_ORIGINAL_NAO_RECONCILIADO");
 assert.equal(spec.calculationEnabled,false);
 assert.equal(result.status,"BLOQUEADO_CADASTRO_MESTRE");
 assert.equal(result.score,null);
 assert.equal(result.reason,"CADASTRO_MESTRE_ORIGINAL_INTEGRAL_NAO_RECUPERADO_E_VERIFICADO");
});
test("não aceita declaração sintética de autoridade nem hash ausente",()=>{
 const components={};
 for(const item of ICEH.getSpecification().components)components[item.id]={value:100,normalized:true,validation:"Validado",evidence:"EVD-"+item.id,normalizationReference:"REGRA-"+item.id};
 for(const master of [
  {version:"ICEH-MESTRE-1.0",authority:"responsavel-projeto"},
  {version:"ICEH-MESTRE-1.0",authority:"responsavel-projeto",sha256:""},
  {version:"ICEH-MESTRE-1.0",authority:"responsavel-projeto",sha256:"0".repeat(64)}
 ]){
  const result=ICEH.evaluate({master,components});
  assert.equal(result.status,"BLOQUEADO_CADASTRO_MESTRE");
  assert.equal(result.score,null);
 }
});
test("não converte componentes ausentes em zero e mantém o bloqueio de origem",()=>{
 const result=ICEH.evaluate({components:{R1:{value:0,normalized:true,validation:"Validado",evidence:"EVD-1",normalizationReference:"REGRA-R1"}}});
 assert.equal(result.status,"BLOQUEADO_CADASTRO_MESTRE");
 assert.equal(result.score,null);
 assert.equal(result.missingComponents.length,10);
});
test("bloqueia entradas inválidas e não produz score sem autoridade criptográfica",()=>{
 const components={};
 for(const item of ICEH.getSpecification().components)components[item.id]={value:50,normalized:true,validation:"Validado",evidence:"EVD-"+item.id,normalizationReference:"REGRA-"+item.id};
 components.F3={value:50,normalized:false,validation:"Pendente",evidence:"",normalizationReference:""};
 const result=ICEH.evaluate({master:{version:"ICEH-MESTRE-1.0",authority:"responsavel-projeto"},components});
 assert.equal(result.status,"BLOQUEADO_CADASTRO_MESTRE");
 assert.equal(result.score,null);
});
