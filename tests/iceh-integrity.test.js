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
test("cadastro-mestre permanece pendente enquanto o artefato completo não tiver hash autorizado",()=>{
 const spec=ICEH.getSpecification();
 const result=ICEH.evaluate({master:{validated:true,version:"cadastro-mestre-aprovado"},components:{}});
 assert.equal(spec.masterRegistryStatus,"PENDENTE_RECUPERACAO_E_VERIFICACAO");
 assert.equal(spec.calculationEnabled,false);
 assert.equal(result.status,"BLOQUEADO_CADASTRO_MESTRE");
 assert.equal(result.score,null);
 assert.equal(result.missingComponents.length,11);
});
test("não converte componentes ausentes em zero nem aceita aprovação sintética",()=>{
 const result=ICEH.evaluate({master:{validated:true,version:"cadastro-mestre-aprovado",documentSha256:"a".repeat(64)},components:{R1:{value:0,normalized:true,validation:"Validado",evidence:"EVD-1",normalizationReference:"REGRA-R1"}}});
 assert.equal(result.status,"BLOQUEADO_CADASTRO_MESTRE");
 assert.equal(result.score,null);
 assert.equal(result.missingComponents.length,10);
});
test("bloqueia entradas inválidas sem liberar cálculo por metadados fornecidos pelo chamador",()=>{
 const components={};
 for(const item of ICEH.getSpecification().components)components[item.id]={value:50,normalized:true,validation:"Validado",evidence:"EVD-"+item.id,normalizationReference:"REGRA-"+item.id};
 components.F3={value:50,normalized:false,validation:"Pendente",evidence:"",normalizationReference:""};
 const result=ICEH.evaluate({master:{validated:true,version:"cadastro-mestre-aprovado",documentSha256:"b".repeat(64)},components});
 assert.equal(result.status,"BLOQUEADO_CADASTRO_MESTRE");
 assert.equal(result.score,null);
});
test("mantém score indisponível mesmo com os 11 componentes preenchidos enquanto o hash oficial não estiver cadastrado",()=>{
 const components={};
 for(const item of ICEH.getSpecification().components)components[item.id]={value:100,normalized:true,validation:"Validado",evidence:"EVD-"+item.id,normalizationReference:"REGRA-"+item.id};
 const result=ICEH.evaluate({master:{validated:true,version:"qualquer-versao",documentSha256:"c".repeat(64)},components});
 assert.equal(result.status,"BLOQUEADO_CADASTRO_MESTRE");
 assert.equal(result.score,null);
});
