"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const {findEvent,listEventOptions}=require("../event-reference.js");
const catalog=[
 {id:"crise-2008",title:"Crise financeira de 2008",period:"2007–2009"},
 {id:"crise-1929",title:"Grande Depressão — Crise de 1929",period:"1929–década de 1930"}
];
const local=[{id:"evento-local-1",title:"Evento criado pelo usuário",start:"2020-01-01"}];
test("resolve acontecimentos históricos diretamente do catálogo",()=>{
 assert.equal(findEvent("crise-2008",local,catalog).title,"Crise financeira de 2008");
});
test("preserva a prioridade dos registros locais quando o identificador coincide",()=>{
 const override={id:"crise-2008",title:"Registro local revisado"};
 assert.equal(findEvent("crise-2008",[override],catalog),override);
});
test("mantém acontecimentos criados pelo usuário disponíveis",()=>{
 assert.equal(findEvent("evento-local-1",local,catalog).title,"Evento criado pelo usuário");
});
test("retorna null para identificadores inexistentes sem inventar evento",()=>{
 assert.equal(findEvent("inexistente",local,catalog),null);
});
test("monta opções históricas e locais sem duplicar identificadores",()=>{
 const options=listEventOptions(local,catalog);
 assert.deepEqual(options.map(x=>x.id),["crise-2008","crise-1929","evento-local-1"]);
 assert.equal(options[0].origin,"Catálogo histórico");
 assert.equal(options[2].origin,"Meus acontecimentos");
});
test("registro local substitui opção de catálogo com o mesmo ID e não altera as fontes",()=>{
 const localOverride={id:"crise-2008",title:"Evento local"};
 const options=listEventOptions([localOverride],catalog);
 assert.equal(options.length,2);
 assert.deepEqual(options.find(item=>item.id==="crise-2008"),{id:"crise-2008",title:"Evento local",origin:"Meus acontecimentos"});
 assert.equal(catalog[0].title,"Crise financeira de 2008");
});


test("ambiguous catalog IDs are excluded from selectable event options",()=>{
 const duplicated=[...catalog,{id:"crise-2008",title:"Outro registro com o mesmo ID"}];
 const options=listEventOptions([],duplicated);
 assert.deepEqual(options.map(item=>item.id),["crise-1929"]);
});

test("duplicate local IDs are excluded instead of silently selecting one record",()=>{
 const duplicated=[
  {id:"evento-duplicado",title:"Registro A"},
  {id:"evento-duplicado",title:"Registro B"}
 ];
 assert.equal(listEventOptions(duplicated,catalog).some(item=>item.id==="evento-duplicado"),false);
});

test("one unique local record keeps priority over duplicate catalog IDs",()=>{
 const localOverride={id:"crise-2008",title:"Revisão local única"};
 const duplicatedCatalog=[...catalog,{id:"crise-2008",title:"Outro registro do catálogo"}];
 const options=listEventOptions([localOverride],duplicatedCatalog);
 assert.deepEqual(options.find(item=>item.id==="crise-2008"),{
  id:"crise-2008",title:"Revisão local única",origin:"Meus acontecimentos"
 });
});

test("findEvent rejeita IDs duplicados no catálogo em vez de escolher o primeiro",()=>{
 const duplicated=[...catalog,{id:"crise-2008",title:"Registro conflitante"}];
 assert.equal(findEvent("crise-2008",[],duplicated),null);
});

test("findEvent rejeita IDs duplicados nos registros locais em vez de escolher o primeiro",()=>{
 const duplicated=[
  {id:"evento-duplicado",title:"Registro A"},
  {id:"evento-duplicado",title:"Registro B"}
 ];
 assert.equal(findEvent("evento-duplicado",duplicated,catalog),null);
});

test("findEvent mantém a prioridade local única mesmo quando o catálogo tem IDs duplicados",()=>{
 const localOverride={id:"crise-2008",title:"Registro local único"};
 const duplicated=[...catalog,{id:"crise-2008",title:"Registro do catálogo conflitante"}];
 assert.equal(findEvent("crise-2008",[localOverride],duplicated),localOverride);
});
