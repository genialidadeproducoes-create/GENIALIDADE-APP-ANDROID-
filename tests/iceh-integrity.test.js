"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const ICEH=require("../iceh-integrity.js");
test("preserva fórmula, pesos oficiais e mapeamento U1–U11",()=>{
 const spec=ICEH.getSpecification();
 assert.equal(spec.formula,"ICEH = 0,5R + 0,5F");
 assert.deepEqual(spec.components.map(x=>[x.id,x.parameter]),[
  ["R1","U1"],["R2","U2"],["R3","U3"],["R4","U4"],["R5","U5"],
  ["F1","U6"],["F2","U7"],["F3","U8"],["F4","U9"],["F5","U10"],["F6","U11"]
 ]);
 assert.ok(spec.components.slice(0,5).every(x=>x.numerator===1&&x.denominator===10));
 assert.ok(spec.components.slice(5).every(x=>x.numerator===1&&x.denominator===12));
 assert.equal(5/10+6/12,1);
});
test("bloqueia cálculo enquanto o cadastro-mestre não estiver validado",()=>{
 const result=ICEH.evaluate({master:{validated:false},components:{}});
 assert.equal(result.status,"BLOQUEADO_CADASTRO_MESTRE");
 assert.equal(result.score,null);
 assert.equal(result.missingComponents.length,11);
});
test("não converte componentes ausentes em zero nem calcula com entradas parciais",()=>{
 const result=ICEH.evaluate({master:{validated:true,version:"cadastro-mestre-aprovado"},components:{R1:{value:0,normalized:true,validation:"Validado",evidence:"EVD-1",normalizationReference:"REGRA-R1"}}});
 assert.equal(result.status,"PENDENTE_DADOS");
 assert.equal(result.score,null);
 assert.deepEqual(result.missingComponents.length,10);
});
test("bloqueia valor sem confirmação de normalização, validação e evidência",()=>{
 const components={};
 for(const item of ICEH.getSpecification().components)components[item.id]={value:50,normalized:true,validation:"Validado",evidence:"EVD-"+item.id,normalizationReference:"REGRA-"+item.id};
 components.F3={value:50,normalized:false,validation:"Pendente",evidence:"",normalizationReference:""};
 const result=ICEH.evaluate({master:{validated:true,version:"cadastro-mestre-aprovado"},components});
 assert.equal(result.status,"BLOQUEADO_VALIDACAO");
 assert.equal(result.score,null);
 assert.equal(result.invalidComponents[0].component,"F3");
});
test("calcula somente com os 11 componentes normalizados e validados",()=>{
 const components={};
 for(const item of ICEH.getSpecification().components)components[item.id]={value:100,normalized:true,validation:"Validado",evidence:"EVD-"+item.id,normalizationReference:"REGRA-"+item.id};
 const result=ICEH.evaluate({master:{validated:true,version:"cadastro-mestre-aprovado"},components});
 assert.equal(result.status,"CALCULADO");
 assert.equal(result.score,100);
});
