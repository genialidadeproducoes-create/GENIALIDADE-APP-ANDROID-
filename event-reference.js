"use strict";
(function(root){
 function findEvent(eventId,localEvents,catalogEvents){
  const local=(Array.isArray(localEvents)?localEvents:[]).find(event=>event&&event.id===eventId);
  if(local)return local;
  return (Array.isArray(catalogEvents)?catalogEvents:[]).find(event=>event&&event.id===eventId)||null;
 }
 function listEventOptions(localEvents,catalogEvents){
  const entries=new Map();
  (Array.isArray(catalogEvents)?catalogEvents:[]).forEach(event=>{
   if(event&&typeof event.id==="string"&&event.id&&typeof event.title==="string"&&event.title.trim()){
    entries.set(event.id,{id:event.id,title:event.title,origin:"Catálogo histórico"});
   }
  });
  (Array.isArray(localEvents)?localEvents:[]).forEach(event=>{
   if(event&&typeof event.id==="string"&&event.id){
    entries.set(event.id,{id:event.id,title:event.title||"Acontecimento sem título",origin:"Meus acontecimentos"});
   }
  });
  return [...entries.values()];
 }
 root.EventReference={findEvent,listEventOptions};
 if(typeof module!=="undefined"&&module.exports)module.exports=root.EventReference;
})(typeof window!=="undefined"?window:globalThis);
