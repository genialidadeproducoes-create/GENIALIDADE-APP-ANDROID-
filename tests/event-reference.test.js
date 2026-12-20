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
 assert.deepEqual(options[0],{id:"crise-2008",title:"Evento local",origin:"Meus acontecimentos"});
 assert.equal(catalog[0].title,"Crise financeira de 2008");
});
