"use strict";
(function(root){
 function findEvent(eventId,localEvents,catalogEvents){
  const local=(Array.isArray(localEvents)?localEvents:[]).filter(event=>event&&event.id===eventId);
  if(local.length>1)return null;
  if(local.length===1)return local[0];
  const catalog=(Array.isArray(catalogEvents)?catalogEvents:[]).filter(event=>event&&event.id===eventId);
  return catalog.length===1?catalog[0]:null;
 }
 function listEventOptions(localEvents,catalogEvents){
  const countById=records=>{
   const counts=new Map();
   (Array.isArray(records)?records:[]).forEach(event=>{
    if(event&&typeof event.id==="string"&&event.id.trim()){
     counts.set(event.id,(counts.get(event.id)||0)+1);
    }
   });
   return counts;
  };
  const local=Array.isArray(localEvents)?localEvents:[];
  const catalog=Array.isArray(catalogEvents)?catalogEvents:[];
  const localCounts=countById(local),catalogCounts=countById(catalog);
  const entries=new Map();
  catalog.forEach(event=>{
   if(!event||typeof event.id!=="string"||!event.id.trim()||
      catalogCounts.get(event.id)!==1||localCounts.has(event.id)||
      typeof event.title!=="string"||!event.title.trim())return;
   entries.set(event.id,{id:event.id,title:event.title,origin:"Catálogo histórico"});
  });
  local.forEach(event=>{
   if(!event||typeof event.id!=="string"||!event.id.trim()||
      localCounts.get(event.id)!==1)return;
   entries.set(event.id,{id:event.id,title:typeof event.title==="string"&&event.title.trim()?event.title:"Acontecimento sem título",origin:"Meus acontecimentos"});
  });
  return [...entries.values()];
 }
 root.EventReference={findEvent,listEventOptions};
 if(typeof module!=="undefined"&&module.exports)module.exports=root.EventReference;
})(typeof window!=="undefined"?window:globalThis);
