"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),DAY=86400;
const units={ms:.001,s:1,min:60,h:3600,day:DAY,week:7*DAY,meanMonth:30.436875*DAY,meanYear:365.2425*DAY};
const convert=(value,from,to)=>value*units[from]/units[to];
test("unidades fixas de tempo mantêm fatores convencionais",()=>{assert.equal(convert(1000,"ms","s"),1);assert.equal(convert(60,"min","h"),1);assert.equal(convert(1,"day","h"),24);assert.equal(convert(1,"week","day"),7)});
test("mês médio gregoriano não é mês civil",()=>{assert.equal(365.2425/12,30.436875);assert.notEqual(convert(1,"meanMonth","day"),28);assert.notEqual(convert(1,"meanMonth","day"),31)});
test("ano médio e doze meses médios usam convenção declarada",()=>{assert.equal(convert(1,"meanYear","day"),365.2425);assert.equal(convert(12,"meanMonth","day"),365.2425)});
test("milissegundo é um milésimo de segundo",()=>assert.equal(convert(1,"ms","s"),.001));