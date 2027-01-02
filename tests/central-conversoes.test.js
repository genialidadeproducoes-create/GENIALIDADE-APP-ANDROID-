"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const core=require("../central-conversoes-core.js");
test("converte horas e minutos sem erro de ponto flutuante",()=>assert.equal(core.convertFactors("1","3600","60",9).value,"60.000000000"));
test("converte metro para centímetro exatamente",()=>assert.equal(core.convertFactors("1","1","0.01",0).value,"100"));
test("preserva fração exata antes do arredondamento",()=>assert.equal(core.convertFactors("1","1","0.3048",6).value,"3.280840"));
test("arredonda metade para longe de zero",()=>{assert.equal(core.roundDecimal(core.parseDecimal("1.25"),1),"1.3");assert.equal(core.roundDecimal(core.parseDecimal("-1.25"),1),"-1.3")});
test("aceita decimal com vírgula",()=>assert.equal(core.convertFactors("0,001","1","0.001",0).value,"1"));
test("rejeita entrada inválida e precisão excessiva",()=>{assert.throws(()=>core.parseDecimal("abc"));assert.throws(()=>core.roundDecimal(core.parseDecimal("1"),19))});
test("calcula fevereiro em anos bissextos gregorianos",()=>{assert.equal(core.calendarMonthLength(2024,2),29);assert.equal(core.calendarMonthLength(2025,2),28);assert.equal(core.calendarMonthLength(2000,2),29);assert.equal(core.calendarMonthLength(1900,2),28)});
test("calcula intervalo civil como [início,fim)",()=>assert.equal(core.calendarIntervalDays("2025-01-01","2025-02-01"),31));
test("rejeita datas civis inválidas",()=>assert.throws(()=>core.calendarIntervalDays("2025-02-30","2025-03-01")));

test("converte temperatura com frações exatas",()=>{assert.equal(core.convertTemperature("32","F","C",2).value,"0.00");assert.equal(core.convertTemperature("0","C","F",2).value,"32.00");assert.equal(core.convertTemperature("0","C","K",2).value,"273.15")});
test("rejeita temperatura abaixo do zero absoluto",()=>{assert.throws(()=>core.convertTemperature("-273.16","C","K"));assert.throws(()=>core.convertTemperature("-459.68","F","C"));assert.throws(()=>core.convertTemperature("-0.01","K","C"))});
test("rejeita escalas de temperatura desconhecidas",()=>assert.throws(()=>core.convertTemperature("10","R","C")));
test("calcula intervalos de datas em anos bissextos",()=>assert.equal(core.calendarIntervalDays("2024-02-28","2024-03-01"),2));
test("preserva sinal e arredondamento de conversão racional",()=>assert.equal(core.convertFactors("-1","1","3",3).value,"-0.333"));
test("rejeita fatores de unidade nulos ou negativos",()=>{assert.throws(()=>core.convertFactors("1","0","1"));assert.throws(()=>core.convertFactors("1","1","-2"))});
test("rejeita ano zero e aceita intervalo invertido como duração negativa",()=>{assert.throws(()=>core.calendarIntervalDays("0000-01-01","0000-02-01"));assert.equal(core.calendarIntervalDays("2025-02-01","2025-01-01"),-31)});
test("mês médio gregoriano segue a convenção declarada",()=>assert.equal(core.convertFactors("1","2629746","86400",6).value,"30.436875"));
test("conversões de pressão preservam equivalência padrão",()=>assert.equal(core.convertFactors("1","101325","1000",3).value,"101.325"));

test("converte km/h para m/s usando razão racional exata",()=>assert.equal(core.convertRatios("36","5","18","1","1",6).value,"10.000000"));
test("converte nós para km/h sem fator decimal periódico",()=>assert.equal(core.convertRatios("1","463","900","5","18",6).value,"1.852000"));
test("converte libra avoirdupois para quilogramas",()=>assert.equal(core.convertRatios("1","0.45359237","1","1","1",8).value,"0.45359237"));
test("converte kWh para joules",()=>assert.equal(core.convertRatios("1","3600000","1","1","1",0).value,"3600000"));
test("converte horsepower mecânico para watts",()=>assert.equal(core.convertRatios("1","745.69987158227022","1","1","1",5).value,"745.69987"));
test("rejeita razões de unidades nulas ou negativas",()=>{assert.throws(()=>core.convertRatios("1","0","1","1","1"));assert.throws(()=>core.convertRatios("1","1","-1","1","1"))});

test("converte pressão manométrica em absoluta usando ambiente informado",()=>assert.equal(core.convertPressure("0","1","1","gauge","absolute","101325",0).value,"101325"));
test("converte pressão absoluta em manométrica",()=>assert.equal(core.convertPressure("101325","1","1","absolute","gauge","101325",0).value,"0"));
test("mantém pressão diferencial em unidades diferentes",()=>assert.equal(core.convertPressure("1","1000","1","differential","differential","101325",0).value,"1000"));
test("bloqueia conversão diferencial sem pressão-base",()=>assert.throws(()=>core.convertPressure("1","1","1","differential","absolute","101325")));
test("bloqueia pressão ambiente nula ou negativa",()=>{assert.throws(()=>core.convertPressure("1","1","1","gauge","absolute","0"));assert.throws(()=>core.convertPressure("1","1","1","gauge","absolute","-1"))});

test("alqueires regionais permanecem fatores distintos",()=>{assert.equal(core.convertFactors("1","24200","1",0).value,"24200");assert.equal(core.convertFactors("1","48400","1",0).value,"48400")});
test("um microssegundo equivale a um milionésimo de segundo",()=>assert.equal(core.convertFactors("1","0.000001","1",6).value,"0.000001"));
test("um quilograma-força usa gravidade padrão convencional",()=>assert.equal(core.convertRatios("1","9.80665","1","1","1",5).value,"9.80665"));
test("pressão diferencial não depende de pressão ambiente",()=>{const r=core.convertPressure("2","1000","1","differential","differential","",3);assert.equal(r.value,"2000.000");assert.equal(r.ambientPa,null)});

test("rejeita pressão absoluta negativa",()=>{assert.throws(()=>core.convertPressure("-1","1","1","absolute","absolute","101325"));assert.throws(()=>core.convertPressure("-101326","1","1","gauge","absolute","101325"))});
test("converte densidade g/cm³ para kg/m³",()=>assert.equal(core.convertRatios("1","1000","1","1","1",0).value,"1000"));
test("converte vazão L/min para m³/s",()=>assert.equal(core.convertRatios("60","1","60000","1","1",6).value,"0.001000"));
test("converte viscosidade dinâmica cP para Pa·s",()=>assert.equal(core.convertRatios("1","1","1000","1","1",6).value,"0.001000"));
test("converte viscosidade cinemática cSt para m²/s",()=>assert.equal(core.convertRatios("1","0.000001","1","1","1",9).value,"0.000001000"));
test("ano médio gregoriano segue a convenção de 365,2425 dias",()=>assert.equal(core.convertFactors("1","31556952","86400",4).value,"365.2425"));
test("um microssegundo equivale a 0,000001 segundo e um dia convencional a 86400 segundos",()=>{assert.equal(core.convertFactors("1","0.000001","1",6).value,"0.000001");assert.equal(core.convertFactors("1","86400","1",0).value,"86400")});
test("distingue galão americano e imperial",()=>{assert.equal(core.convertFactors("1","0.003785411784","0.001",9).value,"3.785411784");assert.equal(core.convertFactors("1","0.00454609","0.001",5).value,"4.54609")});
test("converte onças fluidas americanas e imperiais sem confundi-las",()=>{assert.equal(core.convertFactors("1","0.0000295735295625","0.000001",9).value,"29.573529563");assert.equal(core.convertFactors("1","0.0000284130625","0.000001",9).value,"28.413062500")});
test("converte pé cúbico para litros",()=>assert.equal(core.convertFactors("1","0.028316846592","0.001",9).value,"28.316846592"));

test("converte Ah para coulomb com fator exato",()=>assert.equal(core.convertFactors("1","3600","1",0).value,"3600"));
test("converte miliampere-hora para coulomb",()=>assert.equal(core.convertFactors("1","3.6","1",1).value,"3.6"));
test("converte microfarad para farad",()=>assert.equal(core.convertFactors("1","0.000001","1",6).value,"0.000001"));
test("converte MHz para Hz",()=>assert.equal(core.convertFactors("1","1000000","1",0).value,"1000000"));
test("converte mT para T",()=>assert.equal(core.convertFactors("1","0.001","1",3).value,"0.001"));
test("calcula potência CC por V vezes I",()=>assert.equal(core.calculateDCPower("12","2",3).value,"24.000"));
test("calcula potência aparente e ativa CA com fator de potência informado",()=>{const r=core.calculateACPower("230","2","0.9",2);assert.equal(r.apparentVA,"460.00");assert.equal(r.activeW,"414.00");assert.equal(r.reactivePower,"not-calculated")});
test("rejeita fator de potência fora de 0 a 1",()=>{assert.throws(()=>core.calculateACPower("230","2","1.01"));assert.throws(()=>core.calculateACPower("230","2","-0.1"))});
test("rejeita valores RMS negativos",()=>assert.throws(()=>core.calculateACPower("-230","2","0.9")));
test("calcula período para 50 Hz",()=>assert.equal(core.calculateFrequencyPeriod("50",6).value,"0.020000"));
test("rejeita frequência nula ou negativa no cálculo do período",()=>{assert.throws(()=>core.calculateFrequencyPeriod("0"));assert.throws(()=>core.calculateFrequencyPeriod("-50"))});


test("massa: libra e onça avoirdupois usam a libra internacional",()=>{
  assert.equal(core.convertFactors("1","0.45359237","1",8).value,"0.45359237");
  assert.equal(core.convertFactors("1","0.028349523125","1",12).value,"0.028349523125");
});
test("força: kgf e lbf seguem gravidade padrão declarada",()=>{
  assert.equal(core.convertFactors("1","9.80665","1",5).value,"9.80665");
  assert.equal(core.convertFactors("1","4.4482216152605","1",13).value,"4.4482216152605");
});
test("PSI: cadeia exata de libra-força por polegada quadrada revela truncamento do fator cadastrado",()=>{
  const derived=core.convertFactors("1","4.4482216152605","0.00064516",15);
  const catalog=core.convertFactors("1","6894.757293168","1",15);
  assert.equal(derived.value,"6894.757293168361337");
  assert.equal(catalog.value,"6894.757293168000000");
  assert.notEqual(derived.value,catalog.value);
});
test("mmHg convencional e Torr não são tratados como fatores idênticos",()=>{
  const mmHg=core.convertFactors("1","133.322387415","1",9).value;
  const torr=core.convertRatios("1","101325","760","1","1",9).value;
  assert.equal(mmHg,"133.322387415");
  assert.equal(torr,"133.322368421");
  assert.notEqual(mmHg,torr);
});


test("potência: horsepower mecânico usa a cadeia internacional de 550 ft·lbf/s",()=>{
  const r=core.convertFactors("1","745.69987158227022","1",14);
  assert.equal(r.value,"745.69987158227022");
});
test("densidade: fator cadastrado lb/ft³ é identificado como truncado frente à cadeia internacional",()=>{
  const derived=core.convertRatios("1","0.45359237","1","0.028316846592","1",14);
  const catalog=core.convertFactors("1","16.01846337396","1",14);
  assert.equal(derived.value,"16.01846337396014");
  assert.equal(catalog.value,"16.01846337396000");
  assert.notEqual(derived.value,catalog.value);
});
test("vazão: 60 L/min equivalem a 0,001 m³/s",()=>{
  assert.equal(core.convertRatios("60","1","60000","1","1",9).value,"0.001000000");
});
test("viscosidade: cP e mPa·s têm o mesmo fator para Pa·s",()=>{
  assert.equal(core.convertFactors("1","0.001","1",6).value,"0.001000");
  assert.equal(core.convertFactors("1","0.001","1",6).value,"0.001000");
});
test("energia: caloria IT e termoquímica permanecem distintas",()=>{
  assert.equal(core.convertFactors("1","4.1868","1",4).value,"4.1868");
  assert.equal(core.convertFactors("1","4.184","1",3).value,"4.184");
});


test("torque: libra-força pé usa pé e libra-força internacionais",()=>{
  assert.equal(core.convertFactors("1","1.3558179483314004","1",16).value,"1.3558179483314004");
});
test("torque: libra-força polegada é um doze avos de libra-força pé",()=>{
  const foot=core.convertFactors("1","1.3558179483314004","1",16).value;
  const inch=core.convertFactors("1","0.1129848290276167","1",16).value;
  assert.equal(core.convertFactors("12",inch,foot,12).value,"1.000000000000");
});

test("ângulo: 180 graus preserva π radianos simbolicamente",()=>{
 const r=core.convertPiUnits("180","1","180",1,"1","1",0,12);
 assert.equal(r.symbolicExact,"π");
 assert.equal(r.value,"3.141592653590");
 assert.equal(r.classification,"decimal-approximation-from-symbolic-pi");
});
test("ângulo: uma revolução equivale simbolicamente a 2π radianos",()=>{
 const r=core.convertPiUnits("1","2","1",1,"1","1",0,9);
 assert.equal(r.symbolicExact,"2 × π");
 assert.equal(r.value,"6.283185307");
});
test("velocidade angular: rpm para rad/s preserva π/30",()=>{
 const r=core.convertPiUnits("60","1","30",1,"1","1",0,9);
 assert.equal(r.symbolicExact,"2 × π");
 assert.equal(r.value,"6.283185307");
});
test("frequência cíclica em Hz para frequência angular preserva 2π",()=>{
 const r=core.convertPiUnits("50","2","1",1,"1","1",0,9);
 assert.equal(r.symbolicExact,"100 × π");
 assert.equal(r.value,"314.159265359");
});
test("conversão angular racional entre graus e graus não introduz π",()=>{
 const r=core.convertPiUnits("90","1","1",0,"1","1",0,2);
 assert.equal(r.symbolicExact,"90");
 assert.equal(r.value,"90.00");
 assert.equal(r.classification,"exact-rational");
});
test("conversão angular rejeita razões e expoentes inválidos",()=>{
 assert.throws(()=>core.convertPiUnits("1","0","1",1,"1","1",0));
 assert.throws(()=>core.convertPiUnits("1","1","1",2,"1","1",0));
});

test("conversor angular tipado: 180 graus para radianos retorna π",()=>{
 const r=core.convertAngularUnit("180","angle","deg","rad",12);
 assert.equal(r.symbolicExact,"π"); assert.equal(r.value,"3.141592653590");
});
test("conversor angular tipado: 60 rpm para rad/s retorna 2π",()=>{
 const r=core.convertAngularUnit("60","angularVelocity","rpm","rad_s",9);
 assert.equal(r.symbolicExact,"2 × π"); assert.equal(r.value,"6.283185307");
});
test("conversor angular tipado: 90 graus por segundo para rad/s retorna π/2",()=>{
 const r=core.convertAngularUnit("90","angularVelocity","deg_s","rad_s",9);
 assert.equal(r.symbolicExact,"1/2 × π"); assert.equal(r.value,"1.570796327");
});
test("conversor angular tipado: 1 Hz corresponde a 2π rad/s de frequência angular",()=>{
 const r=core.convertAngularUnit("1","angularFrequency","Hz","rad_s",9);
 assert.equal(r.symbolicExact,"2 × π"); assert.equal(r.value,"6.283185307");
});
test("conversor angular tipado: aceleração em graus/s² para rad/s²",()=>{
 const r=core.convertAngularUnit("180","angularAcceleration","deg_s2","rad_s2",9);
 assert.equal(r.symbolicExact,"π"); assert.equal(r.value,"3.141592654");
});
test("conversor angular tipado bloqueia Hz como velocidade de rotação",()=>{
 assert.throws(()=>core.convertAngularUnit("60","angularVelocity","Hz","rad_s"));
});

test("converte 180 graus em π radianos e identifica aproximação decimal",()=>{const r=core.convertAngularUnit("180","angle","deg","rad",9);assert.equal(r.symbolicExact,"π");assert.equal(r.value,"3.141592654");assert.equal(r.classification,"decimal-approximation-from-symbolic-pi")});
test("converte uma revolução em 2π radianos",()=>assert.equal(core.convertAngularUnit("1","angle","rev","rad",9).symbolicExact,"2 × π"));
test("converte rpm em velocidade angular",()=>{const r=core.convertAngularUnit("60","angularVelocity","rpm","rad_s",9);assert.equal(r.symbolicExact,"2 × π");assert.equal(r.value,"6.283185307")});
test("converte Hz em frequência angular",()=>{const r=core.convertAngularUnit("50","angularFrequency","Hz","rad_s",9);assert.equal(r.symbolicExact,"100 × π");assert.equal(r.value,"314.159265359")});
test("rejeita mistura de unidades de grandezas angulares diferentes",()=>assert.throws(()=>core.convertAngularUnit("1","angle","deg","rpm",9)));
test("calcula deslocamento angular com aceleração constante",()=>{const r=core.calculateAngularDisplacement("0","2","3",6);assert.equal(r.value,"9.000000");assert.equal(r.formula,"θ = ω₀t + ½αt²")});
test("calcula trabalho rotacional com torque e deslocamento",()=>assert.equal(core.calculateRotationalWork("2","3",3).value,"6.000"));
test("calcula potência rotacional com torque e velocidade angular",()=>assert.equal(core.calculateRotationalPower("2","5",3).value,"10.000"));

test("cálculo de deslocamento angular rejeita qualquer entrada ausente",()=>{
 assert.throws(()=>core.calculateAngularDisplacement("","2","3",6));
 assert.throws(()=>core.calculateAngularDisplacement("0","","3",6));
 assert.throws(()=>core.calculateAngularDisplacement("0","2","",6));
});
test("trabalho rotacional rejeita torque ou deslocamento ausente",()=>{
 assert.throws(()=>core.calculateRotationalWork("","3",6));
 assert.throws(()=>core.calculateRotationalWork("2","",6));
});
test("potência rotacional rejeita torque ou velocidade angular ausente",()=>{
 assert.throws(()=>core.calculateRotationalPower("","3",6));
 assert.throws(()=>core.calculateRotationalPower("2","",6));
});
test("potência rotacional preserva o sinal do torque e da rotação",()=>{
 assert.equal(core.calculateRotationalPower("-2","5",3).value,"-10.000");
 assert.equal(core.calculateRotationalPower("-2","-5",3).value,"10.000");
});
test("trabalho rotacional com torque nulo resulta exatamente em zero",()=>{
 const r=core.calculateRotationalWork("0","3.141592653589793",6);
 assert.equal(r.value,"0.000000");
 assert.equal(r.exactBeforeRounding,"0/1");
});
