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
document.querySelector("#assessmentList").innerHTML=(db.assessments||[]).slice().reverse().map(x=>{const ev=db.events.find(e=>e.id===x.eventId);const amount=x.amount===null||x.amount===undefined||x.amount===""?"Montante não informado":"Montante: "+x.amount+" "+(x.unit||"");const period=x.period||[x.startDate,x.endDate].filter(Boolean).join(" a ")||"Período não informado";return card((ev?.title||"Evento")+" — "+x.recordType,[x.description,amount,"Período: "+period,x.source,x.status].filter(Boolean).join(" · "),"Registro detalhado","assessment",x.id)}).join("");
document.querySelector("#causeList").innerHTML=db.causes.slice().reverse().map(c=>card(c.mechanism,[c.impact,c.evidence,c.limits].filter(Boolean).join(" · "),c.status,"cause",c.id)).join("")}
function card(title,desc,status,type,key){return '<article class="record"><h3>'+esc(title)+'</h3><p>'+esc(desc||"Sem descrição adicional")+'</p><span class="tag">'+esc(status||"Sem classificação")+'</span><br><button class="delete" data-delete="'+type+'" data-id="'+esc(key)+'">Excluir registro</button></article>'}
document.querySelectorAll("nav button").forEach(b=>b.addEventListener("click",()=>{document.querySelectorAll("nav button,.view").forEach(x=>x.classList.remove("active"));b.classList.add("active");document.getElementById(b.dataset.tab).classList.add("active")}));
document.querySelector("#eventForm").addEventListener("submit",e=>{e.preventDefault();const x=formData(e.currentTarget);db.events.push({...x,status:x.status||"Em investigação",id:id(),createdAt:new Date().toISOString()});e.currentTarget.reset();save()});
document.querySelector("#evidenceForm").addEventListener("submit",e=>{e.preventDefault();const x=formData(e.currentTarget);db.evidences.push({...x,kind:x.kind||"Registro / evidência",id:id(),createdAt:new Date().toISOString()});e.currentTarget.reset();save()});
document.querySelector("#impactForm").addEventListener("submit",e=>{e.preventDefault();const x=formData(e.currentTarget);const before=Number(x.before),after=Number(x.after),difference=after-before,percent=before===0?null:(difference/Math.abs(before))*100;const rec={...x,before,after,difference,percent:percent===null?null:Number(percent.toFixed(4)),id:id(),createdAt:new Date().toISOString()};db.impacts=db.impacts||[];db.impacts.push(rec);e.currentTarget.reset();const box=document.querySelector("#impactResult");box.hidden=false;box.innerHTML="<b>Teste calculado e registrado</b><p>Diferença: "+esc(rec.difference)+" "+esc(rec.unit)+"</p><p>Variação: "+(rec.percent===null?"não calculável porque o valor de referência é zero":esc(rec.percent)+"%")+"</p><p class='muted'>Resultado aritmético dos valores informados; não representa atribuição causal nem pontuação ICEH.</p>";save()});
document.querySelector("#assessmentForm").addEventListener("submit",e=>{e.preventDefault();const x=formData(e.currentTarget);const amount=x.amount.trim()===""?null:Number(x.amount);if(amount!==null&&!Number.isFinite(amount)){alert("Informe um montante válido ou deixe o campo em branco.");return;}db.assessments=db.assessments||[];db.assessments.push({...x,amount,id:id(),createdAt:new Date().toISOString()});e.currentTarget.reset();save()});
document.querySelector("#causeForm").addEventListener("submit",e=>{e.preventDefault();const x=formData(e.currentTarget);db.causes.push({...x,status:x.status||"Hipótese",id:id(),createdAt:new Date().toISOString()});e.currentTarget.reset();save()});
document.addEventListener("click",e=>{const b=e.target.closest("[data-delete]");if(!b)return;const type=b.dataset.delete,k={event:"events",evidence:"evidences",cause:"causes",impact:"impacts",assessment:"assessments"}[type];if(type==="event"){const related=[...(db.evidences||[]),...(db.causes||[]),...(db.impacts||[]),...(db.assessments||[])].filter(x=>x.eventId===b.dataset.id).length;if(related){alert("Este acontecimento possui "+related+" registro(s) relacionado(s). Para preservar a rastreabilidade, exclua ou reassocie esses registros antes de excluir o acontecimento.");return;}}if(confirm("Excluir este registro?")){db[k]=db[k].filter(x=>x.id!==b.dataset.id);save()}});
document.querySelector("#exportBtn").addEventListener("click",()=>{const blob=new Blob([JSON.stringify({format:"GENIALIDADE-PROJETO-INTEGRADO",version:1,exportedAt:new Date().toISOString(),data:db},null,2)],{type:"application/json"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="backup-genialidade-projeto.json";a.click();URL.revokeObjectURL(a.href);document.querySelector("#backupMsg").textContent="Backup exportado. Guarde o arquivo em local seguro."});
document.querySelector("#importFile").addEventListener("change",async e=>{const f=e.target.files[0];if(!f)return;try{const x=JSON.parse(await f.text());const d=x.data||x;if(!Array.isArray(d.events)||!Array.isArray(d.evidences)||!Array.isArray(d.causes))throw Error("Formato inválido");if(!Array.isArray(d.impacts))d.impacts=[];if(!Array.isArray(d.assessments))d.assessments=[];if(confirm("A importação substituirá os registros locais atuais. Deseja continuar?")){db=d;save();document.querySelector("#backupMsg").textContent="Backup importado."}}catch{document.querySelector("#backupMsg").textContent="Não foi possível importar: arquivo inválido."}e.target.value=""});

function catalogPeriodFor(eventId){const ev=db.events.find(e=>e.id===eventId);if(!ev)return "";const source=window.EVENT_CATALOG?.find(x=>x.id===ev.catalogId);return source?.period||[ev.start,ev.end].filter(Boolean).join("–")||""}
function syncEventPeriod(selectId,inputId){const select=document.getElementById(selectId),input=document.getElementById(inputId);if(!select||!input)return;const update=()=>{const p=catalogPeriodFor(select.value);if(p){input.value=p;input.dataset.autofilled="true"}else if(input.dataset.autofilled==="true"){input.value="";delete input.dataset.autofilled}};select.addEventListener("change",update);update()}
syncEventPeriod("impactEvent","impactPeriod");
syncEventPeriod("assessmentEvent","assessmentPeriod");
function initCatalog(){
 const list=document.querySelector("#catalogList"),detail=document.querySelector("#catalogDetail"),search=document.querySelector("#catalogSearch"),category=document.querySelector("#catalogCategory"),country=document.querySelector("#catalogCountry"),period=document.querySelector("#catalogPeriod"),count=document.querySelector("#catalogCount");
 if(!list||!window.EVENT_CATALOG)return;
 const allCountries=[...new Set(EVENT_CATALOG.flatMap(x=>x.countries||[x.region]))].sort((a,b)=>a.localeCompare(b,"pt-BR"));
 country.innerHTML='<option value="">Todos os países e regiões</option>'+allCountries.map(x=>'<option value="'+esc(x)+'">'+esc(x)+'</option>').join("");
 const categories=[...new Set(EVENT_CATALOG.map(x=>x.category))].sort();
 category.innerHTML='<option value="">Todas as categorias</option>'+categories.map(x=>'<option value="'+esc(x)+'">'+esc(x)+'</option>').join("");
 const periods=[["Antes de 1900",0,1899],["1900–1945",1900,1945],["1946–1990",1946,1990],["1991–2000",1991,2000],["2001–2010",2001,2010],["2011–2020",2011,2020],["2021–2026",2021,2026]];
 period.innerHTML='<option value="">Todos os períodos</option>'+periods.map(p=>'<option value="'+p[1]+':'+p[2]+'">'+p[0]+'</option>').join("");
 function draw(){
  const q=search.value.trim().toLocaleLowerCase("pt-BR"),catValue=category.value,countryValue=country.value,periodValue=period.value;
  const range=periodValue?periodValue.split(":").map(Number):null;
  const rows=EVENT_CATALOG.filter(x=>(!catValue||x.category===catValue)&&(!countryValue||(x.countries||[]).includes(countryValue))&&(!range||((x.endYear||x.year)>=range[0]&&(x.startYear||x.year)<=range[1]))&&(!q||[x.title,x.region,x.category,x.summary,...(x.countries||[])].join(" ").toLocaleLowerCase("pt-BR").includes(q))).sort((a,b)=>(b.startYear||b.year)-(a.startYear||a.year));
  count.textContent=rows.length+" acontecimento(s) no catálogo · "+EVENT_CATALOG.length+" fichas disponíveis";
  list.innerHTML=rows.map(x=>'<article class="record catalog-card" role="button" tabindex="0" data-catalog="'+esc(x.id)+'"><div class="catalog-card-top"><small>'+esc(x.period)+'</small><span class="tag">'+esc(x.category)+'</span></div><h3>'+esc(x.title)+'</h3><p class="country-line">'+esc((x.countries||[x.region]).join(" · "))+'</p><p>'+esc(x.summary)+'</p><div class="catalog-card-bottom"><span>'+((x.sources||[]).length)+' fontes de referência</span><b>Abrir dossiê <span aria-hidden="true">→</span></b></div></article>').join("")||'<p class="muted">Nenhum acontecimento encontrado com esses filtros.</p>';
 }
 function open(id){
  const x=EVENT_CATALOG.find(e=>e.id===id);if(!x)return;
  const bullets=(arr)=>'<ul>'+arr.map(v=>'<li>'+esc(v)+'</li>').join("")+'</ul>';
  const timeline=(x.timeline||[]).map(t=>'<li><b>'+esc(t[0])+'</b><span>'+esc(t[1])+'</span></li>').join("");
  const sources=(x.sources||[]).map((s,i)=>'<article class="evidence-card"><div><span class="evidence-type">FONTE DE REFERÊNCIA '+(i+1)+'</span><h4>'+esc(s[0])+'</h4><a href="'+esc(s[1])+'" target="_blank" rel="noopener">Abrir documento ou instituição ↗</a></div></article>').join("");
  detail.hidden=false;
  detail.innerHTML='<button class="back-catalog" id="backCatalog">← Voltar ao catálogo</button><div class="detail-head"><small>'+esc(x.period)+' · '+esc(x.category)+'</small><h2>'+esc(x.title)+'</h2><p class="country-line">'+esc((x.countries||[x.region]).join(" · "))+'</p><p>'+esc(x.summary)+'</p></div>'+
   '<div class="dossier-grid"><div><span>INÍCIO REGISTRADO</span><b>'+esc(x.startYear||x.year)+'</b></div><div><span>PERÍODO FINAL / REFERÊNCIA</span><b>'+(x.endYear&&x.endYear>=(new Date()).getFullYear()?"Em andamento / acompanhamento":esc(x.endYear||x.year))+'</b></div><div><span>PAÍSES / REGIÕES</span><b>'+((x.countries||[]).length)+'</b></div><div><span>FONTES LISTADAS</span><b>'+((x.sources||[]).length)+'</b></div></div>'+
   '<h3>1. Linha do tempo do acontecimento</h3><ol class="event-timeline">'+timeline+'</ol>'+
   '<h3>2. O que levou ao acontecimento?</h3>'+bullets(x.causes)+
   '<h3>3. Como as consequências se propagaram?</h3>'+bullets(x.sequence)+
   '<h3>4. Países e regiões envolvidos</h3>'+bullets(x.countries||[x.region])+
   '<h3>5. Consequências humanas e econômicas a investigar</h3>'+bullets(x.impacts)+
   '<h3>6. Danos, perdas e montantes</h3><p>'+esc(x.amounts)+'</p><p class="muted">Os montantes serão exibidos quando houver fonte, moeda, período, unidade e metodologia identificáveis. Não há preenchimento automático com números sem comprovação.</p>'+
   '<h3>7. Resposta, reconstrução e recuperação</h3><p>'+esc(x.reconstruction)+'</p><h4>Tempo de recuperação</h4><p>'+esc(x.recovery)+'</p>'+
   '<h3>8. Fontes e evidências documentais para consulta</h3><p class="muted">Estas são referências iniciais. A ficha deve ser ampliada com documentos específicos, séries estatísticas e fontes de cada país.</p><div class="evidence-list">'+sources+'</div>'+
   '<button class="primary" id="useCatalogEvent">Adicionar este dossiê à minha investigação</button>';
  document.querySelector("#backCatalog").addEventListener("click",()=>{detail.hidden=true;list.scrollIntoView({behavior:"smooth",block:"start"})});
  document.querySelector("#useCatalogEvent").addEventListener("click",()=>{
   let existing=db.events.find(e=>e.catalogId===x.id);
   if(!existing){existing={id:id(),catalogId:x.id,title:x.title,start:String(x.startYear||x.year),end:x.endYear?String(x.endYear):"",places:(x.countries||[]).join(", "),description:x.summary,status:"Em investigação",createdAt:new Date().toISOString()};db.events.push(existing);save();}
   document.querySelectorAll("nav button,.view").forEach(n=>n.classList.remove("active"));
   document.querySelector('nav button[data-tab="eventos"]').classList.add("active");document.querySelector("#eventos").classList.add("active");
  });
  detail.scrollIntoView({behavior:"smooth",block:"start"});
 }
 function activate(target){const card=target.closest("[data-catalog]");if(card)open(card.dataset.catalog)}
 list.addEventListener("click",e=>activate(e.target));
 list.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();activate(e.target)}});
 [search,country,period,category].forEach(el=>el.addEventListener(el===search?"input":"change",draw));
 draw();
}

if("serviceWorker" in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
render();
initCatalog();