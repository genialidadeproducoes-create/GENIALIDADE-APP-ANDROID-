"use strict";

const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");

const root=path.resolve(__dirname,"..");
const html=fs.readFileSync(path.join(root,"index.html"),"utf8");
const app=fs.readFileSync(path.join(root,"app.js"),"utf8");
const manifest=JSON.parse(fs.readFileSync(path.join(root,"manifest.webmanifest"),"utf8"));
const worker=fs.readFileSync(path.join(root,"sw.js"),"utf8");
const pkg=JSON.parse(fs.readFileSync(path.join(root,"package.json"),"utf8"));

test("manifest segue o padrão de instalação do PRATA e mantém a identidade ICEH",()=>{
 assert.equal(manifest.id,"./");
 assert.equal(manifest.name,"GENIALIDADE ICEH");
 assert.equal(manifest.short_name,"GENIALIDADE ICEH");
 assert.equal(manifest.start_url,"./");
 assert.equal(manifest.scope,"./");
 assert.equal(manifest.display,"standalone");
 assert.ok(manifest.icons.some(icon=>icon.src==="./icon-192.svg"&&icon.sizes==="192x192"&&icon.type==="image/svg+xml"));
 assert.ok(manifest.icons.some(icon=>icon.src==="./icon-512.webp"&&icon.sizes==="512x512"&&icon.type==="image/webp"));
 assert.ok(!manifest.icons.some(icon=>icon.src==="./icon.svg"));
});

test("botão inicia oculto e só aparece quando o navegador oferece beforeinstallprompt",()=>{
 assert.match(html,/<button id="installBtn"[^>]*hidden>Instalar app<\/button>/);
 assert.match(app,/window\.addEventListener\("beforeinstallprompt",event=>\{/);
 assert.match(app,/event\.preventDefault\(\)/);
 assert.match(app,/document\.querySelector\("#installBtn"\)\.hidden=false/);
});

test("clique chama o prompt nativo e aguarda userChoice como no PRATA",()=>{
 assert.match(app,/document\.querySelector\("#installBtn"\)\.addEventListener\("click",async\(\)=>\{/);
 assert.match(app,/deferredPrompt\.prompt\(\)/);
 assert.match(app,/await deferredPrompt\.userChoice/);
 assert.match(app,/deferredPrompt=null/);
});

test("service worker é registrado no evento load e o cache preserva isolamento ICEH",()=>{
 assert.match(app,/window\.addEventListener\("load",\(\)=>navigator\.serviceWorker\.register\("\.\/sw\.js"\)\.catch\(\(\)=>\{\}\)\)/);
 assert.match(worker,/genialidade-app-shell-v54/);
 assert.match(worker,/key\.startsWith\(CACHE_PREFIX\)/);
 assert.doesNotMatch(worker,/pwa-install\.js/);
 assert.doesNotMatch(worker,/keys\.filter\(key=>key!==CACHE\)/);
});

test("build web não depende mais de módulo de instalação separado",()=>{
 assert.doesNotMatch(pkg.scripts["build:web"],/pwa-install\.js/);
});
