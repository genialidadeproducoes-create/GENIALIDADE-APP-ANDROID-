"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const core=require("../central-conversoes-core.js");

function value(input,from,to,places=12){
  return core.convertFactors(input,from,to,places).value;
}

test("comprimento: polegada, pé e jarda internacionais",()=>{
  assert.equal(value("1","0.0254","1",4),"0.0254");
  assert.equal(value("1","0.3048","1",4),"0.3048");
  assert.equal(value("1","0.9144","1",4),"0.9144");
});
test("comprimento: milha terrestre e milha náutica não se confundem",()=>{
  assert.equal(value("1","1609.344","1",3),"1609.344");
  assert.equal(value("1","1852","1",0),"1852");
});
test("área: are, hectare, acre internacional e quilômetro quadrado",()=>{
  assert.equal(value("1","100","1",0),"100");
  assert.equal(value("1","10000","1",0),"10000");
  assert.equal(value("1","4046.8564224","1",7),"4046.8564224");
  assert.equal(value("1","1000000","1",0),"1000000");
});
test("área: alqueires paulista e mineiro permanecem variantes distintas",()=>{
  assert.equal(value("1","24200","1",0),"24200");
  assert.equal(value("1","48400","1",0),"48400");
  assert.notEqual(value("1","24200","1",0),value("1","48400","1",0));
});
test("volume: litro, mililitro e metro cúbico",()=>{
  assert.equal(value("1","0.001","1",3),"0.001");
  assert.equal(value("1","0.000001","0.001",6),"0.001000");
  assert.equal(value("1","1","0.001",0),"1000");
});
test("capacidade: galão líquido americano usa fator completo, não tabela arredondada",()=>{
  assert.equal(value("1","0.003785411784","0.001",9),"3.785411784");
});
test("capacidade: galão imperial mantém definição própria",()=>{
  assert.equal(value("1","0.00454609","0.001",5),"4.54609");
});
test("capacidade: onças fluidas, xícara, pintas e quartos US e imperiais",()=>{
  assert.equal(value("1","0.0000295735295625","0.000001",10),"29.5735295625");
  assert.equal(value("1","0.0000284130625","0.000001",10),"28.4130625000");
  assert.equal(value("1","0.0002365882365","0.001",10),"0.2365882365");
  assert.equal(value("1","0.000473176473","0.001",10),"0.4731764730");
  assert.equal(value("1","0.000946352946","0.001",10),"0.9463529460");
  assert.equal(value("1","0.00056826125","0.001",10),"0.5682612500");
  assert.equal(value("1","0.0011365225","0.001",10),"1.1365225000");
});
test("volume cúbico: in³, ft³ e yd³ preservam fatores derivados",()=>{
  assert.equal(value("1","0.000016387064","0.001",9),"0.016387064");
  assert.equal(value("1","0.028316846592","0.001",9),"28.316846592");
  assert.equal(value("1","0.764554857984","0.001",9),"764.554857984");
});
test("fatores positivos: rejeita zero e sinal negativo também nas categorias auditadas",()=>{
  assert.throws(()=>core.convertFactors("1","0","1"));
  assert.throws(()=>core.convertFactors("1","1","-0.001"));
});
test("arredondamento de apresentação não substitui o fator exato cadastrado",()=>{
  const r=core.convertFactors("1","0.003785411784","0.001",6);
  assert.equal(r.value,"3.785412");
  assert.equal(r.exactBeforeRounding,"473176473/125000000");
  assert.equal(r.rounding,"half-away-from-zero");
});
