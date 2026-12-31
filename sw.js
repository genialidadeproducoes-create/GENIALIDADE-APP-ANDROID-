const CACHE="genialidade-app-shell-v53";
const FILES=["./","./index.html","./style.css","./app.js","./backup-validation.js","./backup-format.js","./storage-safety.js","./currency-reference.js","./dimension-status.js","./consequence-calculator.js","./causal-record.js","./impact-cost-integrity.js","./iceh-integrity.js","./event-reference.js","./diagnostics.js","./project-integration.js","./catalogo.js","./APP_ANDROID/interchange-preview-v2.js","./APP_ANDROID/import-adapter-v2.js","./APP_ANDROID/iceh-preview-ui.js","./data/module-architecture-registry.json","./data/development-dimensions.json","./schemas/module-architecture-registry.schema.json","./data/future-index-methodology-framework.json","./schemas/future-index-methodology-framework.schema.json","./manifest.webmanifest","./icon.svg","./icon-192.svg","./icon-512.webp"];
self.addEventListener("install",event=>event.waitUntil((async()=>{
 const cache=await caches.open(CACHE);
 await cache.addAll(FILES);
 await self.skipWaiting();
})()));
self.addEventListener("activate",event=>event.waitUntil((async()=>{
 const keys=await caches.keys();
 await Promise.all(keys.filter(key=>key!==CACHE).map(key=>caches.delete(key)));
 await self.clients.claim();
})()));
self.addEventListener("fetch",event=>{
 if(event.request.method!=="GET")return;
 const url=new URL(event.request.url);
 if(url.origin!==self.location.origin)return;
 const refreshFirst=event.request.mode==="navigate"||/\.(?:html|js|css|webmanifest)$/.test(url.pathname);
 event.respondWith((async()=>{
  const cache=await caches.open(CACHE);
  if(refreshFirst){
   try{
    const response=await fetch(event.request,{cache:"no-store"});
    if(response&&response.ok){
     await cache.put(event.request,response.clone());
     return response;
    }
    if(event.request.mode==="navigate"){
     const fallback=await cache.match("./index.html");
     if(fallback)return fallback;
    }
    return response;
   }catch(error){
    const fallback=await cache.match(event.request)||await cache.match("./index.html");
    if(fallback)return fallback;
    throw error;
   }
  }
  const cached=await cache.match(event.request);
  if(cached)return cached;
  const response=await fetch(event.request);
  if(response&&response.ok)await cache.put(event.request,response.clone());
  return response;
 })());
});
