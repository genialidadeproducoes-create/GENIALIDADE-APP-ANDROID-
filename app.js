const KEY="genialidade-projeto-integrado-v1";
const empty=()=>({events:[],evidences:[],causes:[],impacts:[],assessments:[]});
let db=load();
function load(){try{return JSON.parse(localStorage.getItem(KEY))||empty()}catch{return empty()}}
function save(){localStorage.setItem(KEY,JSON.stringify(db));render()}
function id(){return crypto.randomUUID?crypto.randomUUID():String(Date.now())+Math.random().toString(16).slice(2)}
function esc(s=""){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function formData(form){return Object.fromEntries(new FormData(form).entries())}
function options(){return '<option value="">Selecione</option>'+db.events.map(e=>'<option value="'+esc(e.id)+'">'+esc(e.title)+'</option>').join("")}
function render(){document.querySelector("#nEventos").textContent=db.events.length;document.querySelector("#nEvidencias").textContent=db.evidences.length;document.querySelector("#nFontes").textContent=db.evidences.filter(x=>x.kind!=="Registro / evidência").length;document.querySelector("#nCausas").textContent=db.causes.length;document.querySelector("#nPendentes").textContent=[...db.events,...db.causes].filter(x=>/pendente|hipótese|investigação|parcial/i.test(x.status||"")).length;
["eventSelect","causeEvent","impactEvent","assessmentEvent"].forEach(id=>{const el=document.getElementById(id),old=el.value;el.innerHTML=options();el.value=old});
document.querySelector("#eventList").innerHTML=db.events.slice().reverse().map(e=>card(e.title,[e.start,e.end,e.places,e.description].filter(Boolean).join(" · "),e.status,"event",e.id)).join("");
document.querySelector("#evidenceList").innerHTML=db.evidences.slice().reverse().map(e=>card(e.title,[e.kind,e.author,e.period,e.url,e.notes].filter(Boolean).join(" · "),db.events.find(x=>x.id===e.eventId)?.title||"Sem evento vinculado","evidence",e.id)).join("");
document.querySelector("#impactList").innerHTML=(db.impacts||[]).slice().reverse().map(x=>{const ev=db.events.find(e=>e.id===x.eventId);return card((ev?.title||"Evento")+" — "+x.indicator,[x.before+" → "+x.after+" "+x.unit,"Diferença: "+x.difference+" "+x.unit,"Variação: "+(x.percent===null?"não calculável":x.percent+"%"),x.period,x.source].filter(Boolean).join(" · "),"Teste registrado","impact",x.id)}).join("");
document.querySelector("#assessmentList").innerHTML=(db.assessments||[]).slice().reverse().map(x=>{const ev=db.events.find(e=>e.id===x.eventId);const amount=x.amount===null||x.amount===undefined||x.amount===""?"Montante não informado":"Montante: "+x.amount+" "+(x.unit||"");let duration="Duração não calculada";if(x.startDate&&x.endDate){const days=Math.round((new Date(x.endDate+"T00:00:00")-new Date(x.startDate+"T00:00:00"))/86400000);duration=days>=0?"Período decorrido: "+days+" dias":"Datas inválidas";}else if(x.startDate&&!x.endDate)duration="Período em andamento ou sem data final";return card((ev?.title||"Evento")+" — "+x.recordType,[x.description,amount,duration,x.startDate,x.endDate,x.source,x.status].filter(Boolean).join(" · "),"Registro detalhado","assessment",x.id)}).join("");
document.querySelector("#causeList").innerHTML=db.causes.slice().reverse().map(c=>card(c.mechanism,[c.impact,c.evidence,c.limits].filter(Boolean).join(" · "),c.status,"cause",c.id)).join("")}
function card(title,desc,status,type,key){return '<article class="record"><h3>'+esc(title)+'</h3><p>'+esc(desc||"Sem descrição adicional")+'</p><span class="tag">'+esc(status||"Sem classificação")+'</span><br><button class="delete" data-delete="'+type+'" data-id="'+esc(key)+'">Excluir registro</button></article>'}
document.querySelectorAll("nav button").forEach(b=>b.addEventListener("click",()=>{document.querySelectorAll("nav button,.view").forEach(x=>x.classList.remove("active"));b.classList.add("active");document.getElementById(b.dataset.tab).classList.add("active")}));
document.querySelector("#eventForm").addEventListener("submit",e=>{e.preventDefault();const x=formData(e.currentTarget);db.events.push({...x,status:x.status||"Em investigação",id:id(),createdAt:new Date().toISOString()});e.currentTarget.reset();save()});
document.querySelector("#evidenceForm").addEventListener("submit",e=>{e.preventDefault();const x=formData(e.currentTarget);db.evidences.push({...x,kind:x.kind||"Registro / evidência",id:id(),createdAt:new Date().toISOString()});e.currentTarget.reset();save()});
document.querySelector("#impactForm").addEventListener("submit",e=>{e.preventDefault();const x=formData(e.currentTarget);const before=Number(x.before),after=Number(x.after),difference=after-before,percent=before===0?null:(difference/Math.abs(before))*100;const rec={...x,before,after,difference,percent:percent===null?null:Number(percent.toFixed(4)),id:id(),createdAt:new Date().toISOString()};db.impacts=db.impacts||[];db.impacts.push(rec);e.currentTarget.reset();const box=document.querySelector("#impactResult");box.hidden=false;box.innerHTML="<b>Teste calculado e registrado</b><p>Diferença: "+esc(rec.difference)+" "+esc(rec.unit)+"</p><p>Variação: "+(rec.percent===null?"não calculável porque o valor de referência é zero":esc(rec.percent)+"%")+"</p><p class='muted'>Resultado aritmético dos valores informados; não representa atribuição causal nem pontuação ICEH.</p>";save()});
document.querySelector("#assessmentForm").addEventListener("submit",e=>{e.preventDefault();const x=formData(e.currentTarget);const amount=x.amount.trim()===""?null:Number(x.amount);if(amount!==null&&!Number.isFinite(amount)){alert("Informe um montante válido ou deixe o campo em branco.");return;}if(x.startDate&&x.endDate&&x.endDate<x.startDate){alert("A data final não pode ser anterior à data inicial.");return;}db.assessments=db.assessments||[];db.assessments.push({...x,amount,id:id(),createdAt:new Date().toISOString()});e.currentTarget.reset();save()});
document.querySelector("#causeForm").addEventListener("submit",e=>{e.preventDefault();const x=formData(e.currentTarget);db.causes.push({...x,status:x.status||"Hipótese",id:id(),createdAt:new Date().toISOString()});e.currentTarget.reset();save()});
document.addEventListener("click",e=>{const b=e.target.closest("[data-delete]");if(!b)return;const k={event:"events",evidence:"evidences",cause:"causes",impact:"impacts",assessment:"assessments"}[b.dataset.delete];if(confirm("Excluir este registro?")){db[k]=db[k].filter(x=>x.id!==b.dataset.id);save()}});
document.querySelector("#exportBtn").addEventListener("click",()=>{const blob=new Blob([JSON.stringify({format:"GENIALIDADE-PROJETO-INTEGRADO",version:1,exportedAt:new Date().toISOString(),data:db},null,2)],{type:"application/json"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="backup-genialidade-projeto.json";a.click();URL.revokeObjectURL(a.href);document.querySelector("#backupMsg").textContent="Backup exportado. Guarde o arquivo em local seguro."});
document.querySelector("#importFile").addEventListener("change",async e=>{const f=e.target.files[0];if(!f)return;try{const x=JSON.parse(await f.text());const d=x.data||x;if(!Array.isArray(d.events)||!Array.isArray(d.evidences)||!Array.isArray(d.causes))throw Error("Formato inválido");if(!Array.isArray(d.impacts))d.impacts=[];if(!Array.isArray(d.assessments))d.assessments=[];if(confirm("A importação substituirá os registros locais atuais. Deseja continuar?")){db=d;save();document.querySelector("#backupMsg").textContent="Backup importado."}}catch{document.querySelector("#backupMsg").textContent="Não foi possível importar: arquivo inválido."}e.target.value=""});

function initCatalog(){
 const list=document.querySelector("#catalogList"),detail=document.querySelector("#catalogDetail"),search=document.querySelector("#catalogSearch"),category=document.querySelector("#catalogCategory");
 if(!list||!window.EVENT_CATALOG)return;
 const categories=[...new Set(EVENT_CATALOG.map(x=>x.category))].sort();
 category.innerHTML='<option value="">Todas as categorias</option>'+categories.map(x=>'<option>'+esc(x)+'</option>').join("");
 function draw(){
  const q=search.value.trim().toLocaleLowerCase("pt-BR"),cat=category.value;
  const rows=EVENT_CATALOG.filter(x=>(!cat||x.category===cat)&&(!q||[x.title,x.region,x.category,x.summary].join(" ").toLocaleLowerCase("pt-BR").includes(q)));
  list.innerHTML=rows.map(x=>'<article class="record catalog-card"><small>'+esc(x.year)+' · '+esc(x.category)+'</small><h3>'+esc(x.title)+'</h3><p>'+esc(x.region)+'</p><p>'+esc(x.summary)+'</p><button class="primary" data-catalog="'+esc(x.id)+'">Investigar acontecimento</button></article>').join("")||'<p class="muted">Nenhum acontecimento encontrado.</p>';
 }
 function open(id){
  const x=EVENT_CATALOG.find(e=>e.id===id);if(!x)return;
  const bullets=(arr)=>'<ul>'+arr.map(v=>'<li>'+esc(v)+'</li>').join("")+'</ul>';
  detail.hidden=false;
  detail.innerHTML='<div class="detail-head"><small>'+esc(x.period)+' · '+esc(x.category)+'</small><h2>'+esc(x.title)+'</h2><p>'+esc(x.region)+'</p><p>'+esc(x.summary)+'</p></div>'+
   '<h3>1. O que levou ao acontecimento?</h3>'+bullets(x.causes)+
   '<h3>2. Como as consequências se propagaram?</h3>'+bullets(x.sequence)+
   '<h3>3. Quais consequências devem ser investigadas?</h3>'+bullets(x.impacts)+
   '<h3>4. Danos e montantes</h3><p>'+esc(x.amounts)+'</p><p class="tag">Valores quantitativos: pesquisa e validação necessárias</p>'+
   '<h3>5. Reconstrução e resposta</h3><p>'+esc(x.reconstruction)+'</p>'+
   '<h3>6. Tempo de recuperação</h3><p>'+esc(x.recovery)+'</p>'+
   '<h3>7. Fontes de referência para pesquisa</h3><ul>'+x.sources.map(s=>'<li><a href="'+esc(s[1])+'" target="_blank" rel="noopener">'+esc(s[0])+'</a></li>').join("")+'</ul>'+
   '<p class="muted">Este resumo orienta a investigação. Não substitui a coleta dos dados primários nem comprova, sozinho, relações causais.</p>'+
   '<button class="primary" id="useCatalogEvent">Adicionar aos meus eventos</button>';
  document.querySelector("#useCatalogEvent").addEventListener("click",()=>{
   const existing=db.events.find(e=>e.catalogId===x.id);
   if(!existing){db.events.push({id:id(),catalogId:x.id,title:x.title,start:"",end:"",places:x.region,description:x.summary,status:"Em investigação",createdAt:new Date().toISOString()});save();}
   document.querySelectorAll("nav button,.view").forEach(n=>n.classList.remove("active"));
   document.querySelector('nav button[data-tab="eventos"]').classList.add("active");document.querySelector("#eventos").classList.add("active");
  });
  detail.scrollIntoView({behavior:"smooth",block:"start"});
 }
 list.addEventListener("click",e=>{const b=e.target.closest("[data-catalog]");if(b)open(b.dataset.catalog)});
 search.addEventListener("input",draw);category.addEventListener("change",draw);draw();
}

if("serviceWorker" in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
render();
initCatalog();