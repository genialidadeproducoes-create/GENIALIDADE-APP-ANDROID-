// Interface v35: validação de backups e recuperação segura dos dados locais.
const KEY="genialidade-projeto-integrado-v1";
const empty=()=>({events:[],evidences:[],causes:[],impacts:[],assessments:[],countryStudies:[],evidenceClaims:[],agents:[],relationships:[],indicators:[],consequenceCases:[],icehInputs:[],auditEvents:[],incidents:[]});
function validateBackupData(data){return window.BackupValidation.validateBackupData(data,window.EVENT_CATALOG||[]);}
let loadIssue=null,loadIssueRaw=null,persistedSnapshot=null;
let db=load();
function load(){
 const state=window.StorageSafety.readValidatedData(()=>localStorage,KEY,validateBackupData,empty);
 loadIssue=state.issue;
 loadIssueRaw=state.raw;
 persistedSnapshot=state.snapshot;
 if(loadIssue)console.error("Dados locais preservados sem sobrescrita:",state.error||loadIssue);
 return state.data;
}
function save(){
 if(loadIssue){alert("Os dados locais anteriores apresentam uma estrutura inválida e foram preservados para recuperação. Exporte o arquivo bruto antes de qualquer tentativa de substituição.");return false;}
 const result=window.StorageSafety.writeSnapshot(()=>localStorage,KEY,db,persistedSnapshot);
 if(!result.success){
  if(result.restoredData!==null)db=result.restoredData;
  try{render();}catch(renderError){console.error("Falha ao redesenhar os dados restaurados:",renderError);}
  alert("Não foi possível salvar neste aparelho. Os dados anteriores foram restaurados nesta sessão. O formulário foi preservado; exporte um backup e verifique o espaço disponível.");
  console.error(result.error);
  if(result.restoreError)console.error("Falha ao restaurar a cópia anterior em memória:",result.restoreError);
  return false;
 }
 persistedSnapshot=result.snapshot;
 try{render();}
 catch(error){console.error("Os dados foram salvos, mas a atualização visual falhou:",error);alert("Os dados foram salvos, mas a tela não foi atualizada corretamente. Recarregue o aplicativo.");}
 return true;
}
function canMutate(){
 if(!loadIssue)return true;
 const recoveryAvailable=loadIssueRaw!==null;
 const message=recoveryAvailable
  ?"Os dados locais originais estão protegidos e a cópia bruta foi preservada. Exporte a recuperação bruta ou importe um backup válido antes de adicionar, alterar ou excluir registros."
  :"A leitura do armazenamento local falhou e não há cópia bruta disponível para exportação. As alterações continuam bloqueadas. Verifique o acesso ao armazenamento do navegador ou importe um backup válido.";
 alert(message);
 return false;
}
function id(){return crypto.randomUUID?crypto.randomUUID():String(Date.now())+Math.random().toString(16).slice(2)}
function esc(s=""){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function safeHref(value){try{const url=new URL(String(value||""));return url.protocol==="https:"||url.protocol==="http:"?url.href:""}catch{return ""}}
function formData(form){return Object.fromEntries(new FormData(form).entries())}
function options(){return '<option value="">Selecione</option>'+db.events.map(e=>'<option value="'+esc(e.id)+'">'+esc(e.title)+'</option>').join("")}
function sourceOptions(){return '<option value="">Selecione uma fonte</option>'+(db.evidences||[]).filter(x=>x.title&&x.kind).map(x=>'<option value="'+esc(x.id)+'">'+esc(x.title)+'</option>').join("")}
function evidenceOptions(){return '<option value="">Selecione uma evidência</option>'+(db.evidenceClaims||[]).map(x=>'<option value="'+esc(x.id)+'">'+esc(x.title)+'</option>').join("")}
function entityOptions(type){
 const rows={
  event:(db.events||[]).map(x=>({id:x.id,title:x.title})),
  agent:(db.agents||[]).map(x=>({id:x.id,title:x.name})),
  source:(db.evidences||[]).filter(x=>x.title&&x.kind).map(x=>({id:x.id,title:x.title})),
  evidence:(db.evidenceClaims||[]).map(x=>({id:x.id,title:x.title})),
  indicator:(db.indicators||[]).map(x=>({id:x.id,title:x.name})),
  consequenceCase:(db.consequenceCases||[]).map(x=>({id:x.id,title:x.impactType+" — "+x.period})),
  icehInput:(db.icehInputs||[]).filter(x=>x.status!=="superseded").map(x=>({id:x.id,title:x.componentId+" — "+x.period}))
 }[type]||[];
 return '<option value="">Selecione</option>'+rows.map(x=>'<option value="'+esc(x.id)+'">'+esc(x.title)+'</option>').join("");
}
function refreshRelationSelects(){
 [["relationFromType","relationFromId"],["relationToType","relationToId"]].forEach(([typeId,idId])=>{
  const type=document.getElementById(typeId),select=document.getElementById(idId);
  if(type&&select){const old=select.value;select.innerHTML=entityOptions(type.value);select.value=old;}
 });
}
function coreWorkspace(data=db){
 const sources=(data.evidences||[]).filter(x=>x.title&&x.kind).map(x=>({id:x.id,title:x.title,kind:x.kind}));
 return {
  ...ProjectIntegratedCore.emptyWorkspace(),
  events:(data.events||[]).map(x=>({id:x.id,title:x.title})),
  sources,
  evidences:data.evidenceClaims||[],
  agents:data.agents||[],
  relationships:data.relationships||[],
  indicators:data.indicators||[],
  consequenceCases:data.consequenceCases||[],
  icehInputs:data.icehInputs||[],
  auditEvents:data.auditEvents||[],
  incidents:data.incidents||[]
 };
}
function appendLocalAudit(action,entityType,entityId){
 db.auditEvents.push({id:id(),action,entityType,entityId,actor:"local-session",occurredAt:new Date().toISOString(),storage:"device-local"});
}
function render(){
 const put=(sel,val)=>{const el=document.querySelector(sel);if(el)el.textContent=val};
 put("#nEventos",db.events.length);put("#nEvidencias",db.evidences.length);put("#nFontes",db.evidences.filter(x=>x.kind!=="Registro / evidência").length);put("#nCausas",db.causes.length);
 put("#nPendentes",[...db.events,...db.causes].filter(x=>/pendente|hipótese|investigação|parcial/i.test(x.status||"")).length);
 ["eventSelect","causeEvent","claimEvent","consequenceEvent"].forEach(id=>{const el=document.getElementById(id);if(el){const old=el.value;el.innerHTML=options();el.value=old}});
 ["claimSource","icehSource"].forEach(id=>{const el=document.getElementById(id);if(el){const old=el.value;el.innerHTML=sourceOptions();el.value=old}});
 ["indicatorSource"].forEach(id=>{const el=document.getElementById(id);if(el){const old=el.value;el.innerHTML=sourceOptions();el.value=old}});
 ["icehEvidence","indicatorEvidence","relationEvidence"].forEach(id=>{const el=document.getElementById(id);if(el){const old=el.value;el.innerHTML=evidenceOptions();el.value=old}});
 refreshRelationSelects();
 const icehEvidence=document.querySelector("#icehEvidence");if(icehEvidence){const old=icehEvidence.value;icehEvidence.innerHTML=evidenceOptions();icehEvidence.value=old}
 const eventList=document.querySelector("#eventList");if(eventList)eventList.innerHTML=db.events.slice().reverse().map(e=>card(e.title,[e.start,e.end,e.places,e.description].filter(Boolean).join(" · "),e.status,"event",e.id)).join("");
 const evidenceList=document.querySelector("#evidenceList");if(evidenceList)evidenceList.innerHTML=db.evidences.slice().reverse().map(e=>card(e.title,[e.kind,e.author,e.period,e.url,e.notes].filter(Boolean).join(" · "),db.events.find(x=>x.id===e.eventId)?.title||"Sem evento vinculado","evidence",e.id)).join("");
 const causeList=document.querySelector("#causeList");if(causeList)causeList.innerHTML=db.causes.slice().reverse().map(x=>card(x.mechanism,[x.impact,x.evidence,x.limits].filter(Boolean).join(" · "),x.status,"cause",x.id)).join("");
 const claimList=document.querySelector("#claimList");if(claimList)claimList.innerHTML=(db.evidenceClaims||[]).slice().reverse().map(x=>'<article class="record"><b>'+esc(x.title)+'</b><p>'+esc(x.claim)+'</p><p class="muted">'+esc(x.locator)+' · '+esc(x.dataClass)+'</p></article>').join("")||'<p class="muted">Nenhuma afirmação documental registrada.</p>';
 const consequenceList=document.querySelector("#consequenceList");if(consequenceList)consequenceList.innerHTML=(db.consequenceCases||[]).slice().reverse().map(x=>'<article class="record"><b>'+esc(x.impactType)+'</b><p>'+esc(x.origin)+' · '+esc(x.period)+' · '+esc(x.status||"Em investigação")+'</p><p>'+esc(x.observedImpact||"Impacto ainda não descrito")+'</p>'+currencyReferenceHtml(x)+'</article>').join("")||'<p class="muted">Nenhum caso de consequências registrado.</p>';
 const icehInputList=document.querySelector("#icehInputList");if(icehInputList)icehInputList.innerHTML=(db.icehInputs||[]).slice().reverse().map(x=>'<article class="record"><b>'+esc(x.componentId)+' · versão '+esc(x.revision||1)+'</b><p>'+esc(x.value)+' '+esc(x.unit)+' · '+esc(x.period)+'</p>'+currencyReferenceHtml(x)+'<p class="muted">'+esc(x.status||"pending")+' · '+esc(x.dataClass)+'</p></article>').join("")||'<p class="muted">Nenhuma entrada candidata dos 11 componentes registrada.</p>';
 const agentList=document.querySelector("#agentList");if(agentList)agentList.innerHTML=(db.agents||[]).map(x=>'<article class="record"><b>'+esc(x.name)+'</b><p>'+esc(x.kind)+' · '+esc(x.role)+'</p></article>').join("")||'<p class="muted">Nenhum agente cadastrado.</p>';
 const relationList=document.querySelector("#relationList");if(relationList)relationList.innerHTML=(db.relationships||[]).map(x=>'<article class="record"><b>'+esc(x.fromType)+' → '+esc(x.toType)+'</b><p>'+esc(x.role)+' · evidência: '+esc(x.evidenceId)+'</p></article>').join("")||'<p class="muted">Nenhuma relação explícita cadastrada.</p>';
 const indicatorList=document.querySelector("#indicatorList");if(indicatorList)indicatorList.innerHTML=(db.indicators||[]).map(x=>'<article class="record"><b>'+esc(x.name)+'</b><p>'+esc(x.value)+' '+esc(x.unit)+' · '+esc(x.period)+'</p>'+currencyReferenceHtml(x)+'<p class="muted">'+esc(x.dataClass)+' · '+esc(x.method)+'</p></article>').join("")||'<p class="muted">Nenhum indicador com linhagem cadastrado.</p>';
 const incidentList=document.querySelector("#incidentList");if(incidentList)incidentList.innerHTML=(db.incidents||[]).slice().reverse().map(x=>'<article class="record"><b>'+esc(x.title)+'</b><p>'+esc(x.status)+' · '+esc(x.detectedAt)+'</p></article>').join("")||'<p class="muted">Nenhum incidente registrado.</p>';
 const auditList=document.querySelector("#auditList");if(auditList)auditList.innerHTML=(db.auditEvents||[]).slice().reverse().slice(0,20).map(x=>'<article class="record"><b>'+esc(x.action)+' · '+esc(x.entityType)+'</b><p>'+esc(x.entityId)+' · '+esc(x.occurredAt)+' · local</p></article>').join("")||'<p class="muted">Nenhum evento local de auditoria registrado.</p>';
 renderDashboard();
}
function renderDashboard(){
 const studies=db.countryStudies||[],summary=document.querySelector("#dashboardSummary"),list=document.querySelector("#dashboardStudies"),quality=document.querySelector("#dashboardQuality");
 const gate=document.querySelector("#icehGate");
 if(gate){
  try{
   const state=ProjectIntegratedCore.panelSummary(coreWorkspace(),{approved:false,version:"pendente-de-aprovacao"});
   gate.textContent="BLOQUEADO — "+state.icehStatus+"; "+state.icehBlockers.length+" requisito(s) pendente(s). Entradas ICEH registradas: "+state.componentsPresent+"/"+state.componentsExpected+". Nenhum score é publicado.";
  }catch(error){gate.textContent="BLOQUEADO — dados estruturados exigem revisão: "+error.message+". Nenhum score é publicado.";}
 }
 if(summary)summary.innerHTML=[["ACONTECIMENTOS",db.events.length],["FONTES",db.evidences.length],["AFIRMAÇÕES DOCUMENTAIS",(db.evidenceClaims||[]).length],["CASOS DE CONSEQUÊNCIAS",(db.consequenceCases||[]).length],["ENTRADAS ICEH ATIVAS",(db.icehInputs||[]).filter(x=>x.status!=="superseded").length],["AGENTES",(db.agents||[]).length],["VÍNCULOS RASTREÁVEIS",(db.relationships||[]).length],["INDICADORES COM LINHAGEM",(db.indicators||[]).length],["RELAÇÕES CAUSAIS",db.causes.length],["PAÍSES INVESTIGADOS",new Set(studies.map(x=>x.country)).size],["PENDÊNCIAS",studies.filter(x=>x.status!=="Validado").length]].map(x=>'<article><small>'+x[0]+'</small><strong>'+x[1]+'</strong></article>').join("");
 if(list)list.innerHTML=studies.length?studies.slice().reverse().map(x=>card(x.eventTitle+" — "+x.country,[x.periodLabel||[x.startDate,x.endDate].filter(Boolean).join(" a ")||"período não definido",(x.indicatorData||[]).map(v=>v.name+": "+v.value+" "+v.unit).join(" | "),x.durationText||"duração cronológica não consolidada",x.status].join(" · "),x.status||"Em investigação","study",x.id)).join(""):'<p class="muted">Nenhuma investigação nacional salva. Abra um acontecimento no catálogo e escolha um país.</p>';
 if(quality){
  const fields=[["tipo",e=>e.kind],["instituição ou autor",e=>e.author],["período",e=>e.period],["link da fonte",e=>e.url]];
  const audited=(db.evidences||[]).map(e=>({e,missing:fields.filter(([,get])=>!String(get(e)||"").trim()).map(([name])=>name)}));
  const ready=audited.filter(x=>x.missing.length===0).length;
  const pending=audited.length-ready;
  const rows=audited.filter(x=>x.missing.length).map(({e,missing})=>'<article class="record"><b>'+esc(e.title||"Fonte sem título")+'</b><p>Campos ainda não informados: '+esc(missing.join(", "))+'</p></article>').join("");
  const withIndicators=studies.filter(x=>(x.indicatorData||[]).length>0).length;
  const catalog=window.EVENT_CATALOG||[];
  const catalogCountries=catalog.flatMap(event=>(event.countries||[]).filter(country=>window.isCatalogCountryLabel(country)).map(country=>({country,indicators:event.countryData?.[country]?.indicators||[]})));
  const coveredCountries=catalogCountries.filter(item=>item.indicators.length).length;
  const catalogIndicators=catalogCountries.flatMap(item=>item.indicators);
  const unclassifiedIndicators=catalogIndicators.filter(item=>!String(item.classification||"").trim()).length;
  const classificationCounts={observado:0,derivado:0,estimativa:0,proxy:0};
  catalogIndicators.forEach(item=>{const kind=String(item.classification||"").toLowerCase();if(Object.prototype.hasOwnProperty.call(classificationCounts,kind))classificationCounts[kind]++;});
  const classificationSummary=Object.entries(classificationCounts).map(([kind,count])=>kind+": "+count).join(" · ");
  const dimensionLabels={macroeconomia:"Macroeconomia",emprego_renda:"Emprego e renda",comercio:"Comércio",financeiro:"Financeiro",social_humano:"Social e humano",custos_danos:"Custos e danos",recuperacao:"Recuperação"};
  const categoryMatchers=window.CATALOG_INDICATOR_CATEGORIES||{};
  const dimensionCoverage=Object.entries(categoryMatchers).map(([key,matcher])=>{
   const covered=catalogCountries.filter(item=>item.indicators.some(indicator=>matcher.test(String(indicator.name||"")))).length;
   const percent=catalogCountries.length?((covered/catalogCountries.length)*100).toFixed(1).replace(".",","):"0,0";
   return {label:dimensionLabels[key]||key,covered,total:catalogCountries.length,percent};
  });
  const dimensionCoverageHtml='<ul>'+dimensionCoverage.map(item=>'<li>'+esc(item.label)+': '+item.covered+' de '+item.total+' ('+item.percent+'%)</li>').join("")+'</ul>';
  quality.innerHTML='<div class="quality-summary"><p><b>Fontes com identificação básica completa:</b> '+ready+' de '+audited.length+'</p><p><b>Fontes com campos pendentes:</b> '+pending+'</p><p><b>Fichas nacionais com indicadores associados:</b> '+withIndicators+' de '+studies.length+'</p><p><b>Combinações acontecimento-país do catálogo com indicadores cadastrados:</b> '+coveredCountries+' de '+catalogCountries.length+'</p><p><b>Combinações acontecimento-país sem indicadores nacionais cadastrados:</b> '+(catalogCountries.length-coveredCountries)+'</p><p><b>Indicadores por classificação:</b> '+classificationSummary+'</p><p><b>Indicadores sem classificação declarada:</b> '+unclassifiedIndicators+' de '+catalogIndicators.length+'</p><p><b>Cobertura nominal por dimensão:</b></p>'+dimensionCoverageHtml+'</div><p class="muted">A cobertura por dimensão é uma correspondência nominal entre nomes de indicadores e categorias. Ela mede presença de dados reconhecidos, não intensidade do dano, não comprova completude ou qualidade e não é pontuação nem peso do ICEH. As classificações descrevem a natureza do dado, não a gravidade do impacto.</p>'+(audited.length?'<details class="advanced-analysis"><summary>Verificar campos pendentes das fontes</summary>'+(rows||'<p class="muted">Todas as fontes registradas possuem os campos básicos preenchidos.</p>')+'</details>':'<p class="muted">Ainda não há fontes adicionais registradas manualmente. As fontes do catálogo aparecem dentro de cada dossiê.</p>')+'<p class="muted">A lista verifica somente o preenchimento dos metadados. Não comprova autenticidade, qualidade metodológica, independência ou veracidade da fonte. Quantidade de documentos não equivale a força da evidência.</p>';
 }
}
function currencyReferenceHtml(indicator){
 if(!indicator)return "";
 const inferred=window.CurrencyReference?.inferCurrencyCode(indicator.unit)||null;
 const currencyCode=indicator.currencyCode||inferred;
 if(!currencyCode)return "";
 const normalized={...indicator,currencyCode};
 const converted=window.CurrencyReference?.convertCurrencyReference(normalized)||[];
 if(!converted.length)return '<p class="muted">Moeda original: '+esc(currencyCode)+'. Conversão de referência para USD, EUR e BRL pendente: falta taxa compatível com o período, fonte e método validados. A moeda e o valor originais foram preservados.</p>';
 const meta=indicator.currencyReference;
 const values=converted.map(item=>'<li><b>'+item.currency+':</b> '+new Intl.NumberFormat("pt-BR",{style:"currency",currency:item.currency,maximumFractionDigits:2}).format(item.displayValue)+ (item.displayUnit?" "+item.displayUnit:"") +'</li>').join("");
 const rateUrl=safeHref(meta.rateSourceUrl);const rateSource=rateUrl?'<a href="'+esc(rateUrl)+'" target="_blank" rel="noopener noreferrer">'+esc(meta.rateSource)+'</a>':esc(meta.rateSource);
 return '<div class="currency-reference"><b>Referências monetárias — USD, EUR e BRL</b><p>Moeda original: '+esc(currencyCode)+'</p><ul>'+values+'</ul><p class="muted">Período da taxa: '+esc(meta.ratePeriod||meta.rateDate)+' · Fonte: '+rateSource+' · '+esc(meta.rateMethod)+'. Conversão de referência, não substitui o valor original nem ajusta inflação/paridade de poder de compra.</p></div>';
}
function initCalculator(){
 const event=document.querySelector("#calcEvent"),country=document.querySelector("#calcCountry"),results=document.querySelector("#calcResults");if(!event||!country||!results)return;
 const items=window.EVENT_CATALOG||[];event.innerHTML='<option value="">Selecione um acontecimento</option>'+items.map(x=>'<option value="'+esc(x.id)+'">'+esc(x.title)+'</option>').join("");
 function countryList(x){return (x?.countries||[]).filter(v=>window.isCatalogCountryLabel(v));}
 function bullets(arr){return '<ul>'+(arr||[]).map(v=>'<li>'+esc(v)+'</li>').join("")+'</ul>';}
 function draw(){const x=items.find(z=>z.id===event.value),countries=countryList(x);country.innerHTML='<option value="">Selecione um país</option>'+countries.map(v=>'<option value="'+esc(v)+'">'+esc(v)+'</option>').join("");results.innerHTML=x?'<div class="result-intro"><h3>'+esc(x.title)+'</h3><p>'+esc(x.summary||"Consulte as informações registradas para este acontecimento.")+'</p><div class="result-period">Agora escolha o país para ver as consequências documentadas.</div></div>':'<div class="result-intro"><h3>Vamos começar</h3><p>Escolha um acontecimento na primeira lista. Depois, selecione o país que deseja conhecer.</p></div>';const causal=document.querySelector("#causeCatalogResults");if(causal)causal.innerHTML=x?'<article class="record"><h3>'+esc(x.title)+'</h3><h4>Causas documentadas</h4>'+bullets(x.causes)+'<h4>Como os efeitos se espalharam</h4>'+bullets(x.sequence)+'<h4>Consequências investigadas</h4>'+bullets(x.impacts)+'</article>':'<p class="muted">Selecione um acontecimento.</p>';}
 function show(){const x=items.find(z=>z.id===event.value),name=country.value;if(!x||!name){draw();return;}const d=x.countryData?.[name],indicators=d?.indicators||[];const fmt=n=>typeof n==="number"?new Intl.NumberFormat("pt-BR",{maximumFractionDigits:1}).format(n):esc(n);
 const cards=indicators.map(i=>'<article class="indicator-card"><span>'+esc(i.name)+'</span><strong>'+(typeof i.value==="number"&&i.value<0?"−":"")+fmt(typeof i.value==="number"?Math.abs(i.value):i.value)+esc(i.unit)+'</strong>'+currencyReferenceHtml(i)+'<small>'+esc(i.period||"Período não informado")+'</small></article>').join("");
 const details=indicators.map((i,index)=>{const slug=String(i.name||"indicador").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");const traceId="IND-"+x.id+"-"+slug+"-"+(index+1);const href=safeHref(i.url);const sourceLink=href?'<a href="'+esc(href)+'" target="_blank" rel="noopener noreferrer">'+esc(i.source||"Abrir referência")+'</a>':esc(i.source||"Fonte não informada");return '<article class="record trace-record"><h4>'+esc(i.name)+'</h4><p><b>ID do indicador:</b> <code>'+esc(traceId)+'</code></p><p><b>Valor original registrado:</b> '+(typeof i.value==="number"?fmt(i.value):esc(i.value))+esc(i.unit)+'</p>'+currencyReferenceHtml(i)+'<p><b>País:</b> '+esc(name)+'</p><p><b>Período:</b> '+esc(i.period||"Não informado")+'</p><p><b>Como interpretar:</b> '+esc(i.method||"Método não documentado")+'</p><p><b>Classificação do dado:</b> '+esc(i.classification||"Não declarada no cadastro")+'</p><p><b>Limitações e ressalvas:</b> '+esc(i.limitations||"Limitações específicas ainda não documentadas.")+'</p><p><b>Fonte de referência cadastrada:</b> '+sourceLink+'</p><p><b>Estado da rastreabilidade:</b> Referência cadastrada; transformação detalhada e linhagem documental ainda não registradas neste indicador.</p><p class="muted">A presença de um link identifica uma referência indicada no catálogo; não comprova, por si só, acesso, autenticidade, independência ou validação do conteúdo.</p></article>';}).join("");
 results.innerHTML='<div class="result-intro"><h3>'+esc(x.title)+' — '+esc(name)+'</h3><p>'+esc(x.summary||"Este acontecimento tem informações registradas no catálogo.")+'</p><div class="result-period"><b>Período nacional:</b> '+esc(d?.period||"Período específico deste país ainda não consolidado")+'</div></div>'+(indicators.length?'<h4>O que os dados mostram</h4><div class="indicator-grid">'+cards+'</div><p class="muted">Os números representam indicadores específicos. Eles não são, por si só, o custo total do acontecimento.</p>':'<div class="no-data"><b>Os dados deste país ainda estão sendo completados.</b><br>Já temos o contexto do acontecimento, mas ainda não há indicadores nacionais validados nesta ficha. Nenhum valor será inventado ou preenchido como zero.</div>')+'<details class="advanced-analysis"><summary>Ver causas, impactos, fontes e detalhes</summary><h4>O que levou ao acontecimento?</h4>'+bullets(x.causes)+'<h4>Como as consequências se espalharam?</h4>'+bullets(x.sequence)+'<h4>Quais áreas foram afetadas?</h4>'+bullets(x.impacts)+'<h4>Dados e fontes utilizados</h4>'+(details||'<p class="muted">Não há série estatística nacional validada nesta ficha.</p>')+'<h4>Contexto e cronologia geral</h4><ol class="event-timeline">'+(x.timeline||[]).map(t=>'<li><b>'+esc(t[0])+'</b><span>'+esc(t[1])+'</span></li>').join("")+'</ol><p class="muted">O período mundial não é automaticamente atribuído ao país. Duração, contração e recuperação nacionais exigem séries próprias. Dados ausentes permanecem identificados como pendentes.</p></details>';}
 event.addEventListener("change",draw);country.addEventListener("change",show);draw();
}
function card(title,desc,status,type,key){return '<article class="record"><h3>'+esc(title)+'</h3><p>'+esc(desc||"Sem descrição adicional")+'</p><span class="tag">'+esc(status||"Sem classificação")+'</span><br><button class="delete" data-delete="'+type+'" data-id="'+esc(key)+'">Excluir registro</button></article>'}
function preferredScrollBehavior(){return window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches?"auto":"smooth";}
function activateView(viewId){
 const target=document.getElementById(viewId);
 if(!target||!target.classList.contains("view"))return;
 document.querySelectorAll(".view").forEach(view=>view.classList.toggle("active",view===target));
 document.querySelectorAll("nav button[data-tab]").forEach(button=>{
  const isCurrent=button.dataset.tab===viewId;
  button.classList.toggle("active",isCurrent);
  if(isCurrent)button.setAttribute("aria-current","page");
  else button.removeAttribute("aria-current");
 });
 const heading=target.querySelector("h1");
 if(heading){
  heading.setAttribute("tabindex","-1");
  heading.focus({preventScroll:true});
 }
 window.scrollTo({top:0,behavior:preferredScrollBehavior()});
}
document.querySelectorAll("nav button[data-tab]").forEach(b=>b.addEventListener("click",()=>activateView(b.dataset.tab)));
document.addEventListener("click",e=>{const trigger=e.target.closest("[data-open-view]");if(trigger)activateView(trigger.dataset.openView);});
document.querySelector("#eventForm").addEventListener("submit",e=>{e.preventDefault();if(!canMutate())return;const form=e.currentTarget,x=formData(form),record={...x,status:x.status||"Em investigação",id:id(),createdAt:new Date().toISOString()};db.events.push(record);appendLocalAudit("create","event",record.id);if(save())form.reset()});
document.querySelector("#evidenceForm").addEventListener("submit",e=>{e.preventDefault();if(!canMutate())return;const form=e.currentTarget,x=formData(form),record={...x,kind:x.kind||"Registro / evidência",id:id(),createdAt:new Date().toISOString()};db.evidences.push(record);appendLocalAudit("create","source",record.id);if(save())form.reset()});
document.querySelector("#claimForm")?.addEventListener("submit",e=>{
 e.preventDefault();if(!canMutate())return;
 const form=e.currentTarget,x=formData(form);
 const record={...x,id:id(),createdAt:new Date().toISOString(),status:"pending"};
 try{ProjectIntegratedCore.validateWorkspace(coreWorkspace({...db,evidenceClaims:[...db.evidenceClaims,record]}));}
 catch(error){document.querySelector("#claimMsg").textContent="Registro recusado: "+error.message;return;}
 db.evidenceClaims.push(record);appendLocalAudit("create","evidenceClaim",record.id);
 if(save()){form.reset();document.querySelector("#claimMsg").textContent="Afirmação documental registrada e vinculada à fonte.";}
});
document.querySelector("#consequenceForm")?.addEventListener("submit",e=>{
 e.preventDefault();if(!canMutate())return;
 const form=e.currentTarget,x=formData(form);
 const rawValue=String(x.value||"").trim(),numeric=rawValue?Number(rawValue):null;if(rawValue&&!Number.isFinite(numeric)){document.querySelector("#consequenceMsg").textContent="Valor monetário inválido; corrija ou deixe em branco.";return;}const record={...x,value:numeric,id:id(),createdAt:new Date().toISOString(),status:x.status||"hypothesis"};
 try{ProjectIntegratedCore.validateWorkspace(coreWorkspace({...db,consequenceCases:[...db.consequenceCases,record]}));}
 catch(error){document.querySelector("#consequenceMsg").textContent="Registro recusado: "+error.message;return;}
 db.consequenceCases.push(record);appendLocalAudit("create","consequenceCase",record.id);
 if(save()){form.reset();document.querySelector("#consequenceMsg").textContent="Caso de consequências registrado; a origem e o período foram preservados.";}
});
document.querySelector("#agentForm")?.addEventListener("submit",e=>{
 e.preventDefault();if(!canMutate())return;
 const form=e.currentTarget,x=formData(form),record={...x,id:id(),createdAt:new Date().toISOString()};
 try{ProjectIntegratedCore.validateWorkspace(coreWorkspace({...db,agents:[...db.agents,record]}));}
 catch(error){document.querySelector("#agentMsg").textContent="Agente recusado: "+error.message;return;}
 db.agents.push(record);appendLocalAudit("create","agent",record.id);
 if(save()){form.reset();document.querySelector("#agentMsg").textContent="Agente cadastrado.";}
});
document.querySelector("#relationshipForm")?.addEventListener("submit",e=>{
 e.preventDefault();if(!canMutate())return;
 const form=e.currentTarget,x=formData(form),record={...x,id:id(),createdAt:new Date().toISOString()};
 try{ProjectIntegratedCore.validateWorkspace(coreWorkspace({...db,relationships:[...db.relationships,record]}));}
 catch(error){document.querySelector("#relationshipMsg").textContent="Vínculo recusado: "+error.message;return;}
 db.relationships.push(record);appendLocalAudit("create","relationship",record.id);
 if(save()){form.reset();document.querySelector("#relationshipMsg").textContent="Relação registrada com evidência de suporte.";}
});
document.querySelector("#indicatorForm")?.addEventListener("submit",e=>{
 e.preventDefault();if(!canMutate())return;
 const form=e.currentTarget,x=formData(form),raw=String(x.value||"").trim(),numeric=Number(raw);
 if(!raw||!Number.isFinite(numeric)){document.querySelector("#indicatorMsg").textContent="Informe um valor explícito; ausência não será convertida em zero.";return;}
 const record={...x,id:id(),value:numeric,createdAt:new Date().toISOString()};
 try{ProjectIntegratedCore.validateWorkspace(coreWorkspace({...db,indicators:[...db.indicators,record]}));}
 catch(error){document.querySelector("#indicatorMsg").textContent="Indicador recusado: "+error.message;return;}
 db.indicators.push(record);appendLocalAudit("create","indicator",record.id);
 if(save()){form.reset();document.querySelector("#indicatorMsg").textContent="Indicador registrado com fonte e evidência vinculadas.";}
});
document.querySelector("#incidentForm")?.addEventListener("submit",e=>{
 e.preventDefault();if(!canMutate())return;
 const form=e.currentTarget,x=formData(form),record={...x,id:id(),createdAt:new Date().toISOString()};
 try{ProjectIntegratedCore.validateWorkspace(coreWorkspace({...db,incidents:[...db.incidents,record]}));}
 catch(error){document.querySelector("#incidentMsg").textContent="Incidente recusado: "+error.message;return;}
 db.incidents.push(record);appendLocalAudit("create","incident",record.id);
 if(save()){form.reset();document.querySelector("#incidentMsg").textContent="Incidente registrado para acompanhamento.";}
});
document.querySelector("#relationFromType")?.addEventListener("change",refreshRelationSelects);
document.querySelector("#relationToType")?.addEventListener("change",refreshRelationSelects);
document.querySelector("#icehInputForm")?.addEventListener("submit",e=>{
 e.preventDefault();if(!canMutate())return;
 const form=e.currentTarget,x=formData(form),numeric=Number(x.value);
 if(!String(x.value).trim()||!Number.isFinite(numeric)){document.querySelector("#icehInputMsg").textContent="Informe um valor numérico explícito; dado ausente não será convertido em zero.";return;}
 const history=db.icehInputs.filter(item=>item.componentId===x.componentId);
 const previous=history.filter(item=>item.status!=="superseded");
 const revision=history.reduce((max,item)=>Math.max(max,Number(item.revision)||1),0)+1;
 const record={...x,id:id(),value:numeric,revision,status:"pending",definitionApproved:false,createdAt:new Date().toISOString()};
 try{ProjectIntegratedCore.validateWorkspace(coreWorkspace({...db,icehInputs:[...db.icehInputs,record]}));}
 catch(error){document.querySelector("#icehInputMsg").textContent="Entrada recusada: "+error.message;return;}
 previous.forEach(item=>{item.status="superseded";appendLocalAudit("supersede","icehInput",item.id);});
 db.icehInputs.push(record);appendLocalAudit("create","icehInput",record.id);
 if(save()){form.reset();document.querySelector("#icehInputMsg").textContent="Entrada candidata registrada. Continua pendente; não altera pesos nem libera pontuação.";}
});

document.addEventListener("click",e=>{const b=e.target.closest("[data-delete]");if(!b)return;if(!canMutate())return;const type=b.dataset.delete,k={event:"events",evidence:"evidences",cause:"causes",impact:"impacts",assessment:"assessments",study:"countryStudies"}[type];if(!k){console.warn("Tipo de registro não reconhecido:",type);return;}if(type==="evidence"){const linkedClaims=(db.evidenceClaims||[]).filter(x=>x.sourceId===b.dataset.id).length;const linkedInputs=(db.icehInputs||[]).filter(x=>x.sourceId===b.dataset.id).length;if(linkedClaims||linkedInputs){alert("Esta fonte sustenta "+linkedClaims+" afirmação(ões) documental(is) e "+linkedInputs+" entrada(s) ICEH. Reassocie os registros dependentes antes de excluir a fonte.");return;}}if(type==="event"){const event=db.events.find(x=>x.id===b.dataset.id);const related=[...(db.evidences||[]),...(db.evidenceClaims||[]),...(db.causes||[]),...(db.impacts||[]),...(db.assessments||[]),...(db.consequenceCases||[])].filter(x=>x.eventId===b.dataset.id).length;const relatedStudies=event?.catalogId?(db.countryStudies||[]).filter(x=>x.catalogId===event.catalogId).length:0;if(related||relatedStudies){alert("Este acontecimento possui "+related+" registro(s) vinculado(s) e "+relatedStudies+" ficha(s) nacional(is) associada(s). Para preservar a rastreabilidade, exclua ou reassocie os registros dependentes antes de excluir o acontecimento.");return;}}if(confirm("Excluir este registro?")){db[k]=db[k].filter(x=>x.id!==b.dataset.id);appendLocalAudit("delete",type,b.dataset.id);save()}});
const recoveryBtn=document.querySelector("#exportRecoveryBtn");
const normalExportBtn=document.querySelector("#exportBtn");
if(normalExportBtn)normalExportBtn.disabled=!!loadIssue;
if(recoveryBtn){recoveryBtn.hidden=!loadIssue||loadIssueRaw===null;recoveryBtn.addEventListener("click",()=>{if(loadIssueRaw===null)return;const blob=new Blob([loadIssueRaw],{type:"application/json"});const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="recuperacao-bruta-genialidade.json";document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);document.querySelector("#backupMsg").textContent="Cópia bruta dos dados locais exportada. Guarde-a antes de qualquer reparo.";});}
document.querySelector("#exportBtn").addEventListener("click",()=>{const blob=new Blob([window.BackupFormat.stringifyBackup(db)],{type:"application/json"});const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="backup-genialidade-projeto.json";document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);document.querySelector("#backupMsg").textContent="Backup preparado para exportação. Guarde o arquivo em local seguro."});
document.querySelector("#importFile").addEventListener("change",async e=>{
 const f=e.target.files[0];if(!f)return;
 const msg=document.querySelector("#backupMsg");
 try{
  const parsed=window.BackupFormat.parseBackupText(await f.text());
  const restored=validateBackupData(parsed.data);
  if(confirm("A importação substituirá os registros locais atuais. Deseja continuar?")){
   const previous=db,previousIssue=loadIssue,previousRaw=loadIssueRaw;db=restored;loadIssue=null;loadIssueRaw=null;
   if(save()){msg.textContent="Backup importado e salvo neste aparelho.";const status=document.querySelector("#appStatus");if(status)status.textContent="Backup restaurado · "+(window.EVENT_CATALOG||[]).length+" fichas históricas disponíveis.";if(recoveryBtn)recoveryBtn.hidden=true;if(normalExportBtn)normalExportBtn.disabled=false;}
   else{db=previous;loadIssue=previousIssue;loadIssueRaw=previousRaw;render();msg.textContent="A importação não foi concluída: o armazenamento local recusou os dados. Os registros anteriores foram mantidos.";}
  }
 }catch(error){
  const known=[
   "Arquivo de backup vazio",
   "Arquivo JSON inválido ou danificado",
   "Arquivo de outro sistema",
   "Versão de backup não suportada",
   "Estrutura do backup inválida",
   "Estrutura principal inválida"
  ];
  const structural=/^(Lista inválida|Registro inválido|Identificador duplicado|Registro vinculado|Ficha nacional|País da ficha)/.test(error.message||"");
  const reason=known.includes(error.message)||structural?error.message:"arquivo inválido ou danificado";
  msg.textContent="Não foi possível importar: "+reason+".";
  console.error(error);
 }
 e.target.value="";
});

function catalogPeriodFor(eventId){const ev=db.events.find(e=>e.id===eventId);if(!ev)return "";const source=window.EVENT_CATALOG?.find(x=>x.id===ev.catalogId);return source?.period||[ev.start,ev.end].filter(Boolean).join("–")||""}
function syncEventPeriod(selectId,inputId){const select=document.getElementById(selectId),input=document.getElementById(inputId);if(!select||!input)return;const update=()=>{const p=catalogPeriodFor(select.value);if(p){input.value=p;input.dataset.autofilled="true"}else if(input.dataset.autofilled==="true"){input.value="";delete input.dataset.autofilled}};select.addEventListener("change",update);update()}
syncEventPeriod("impactEvent","impactPeriod");
syncEventPeriod("assessmentEvent","assessmentPeriod");
const WORLD_COUNTRIES=["Afeganistão","África do Sul","Albânia","Alemanha","Andorra","Angola","Antígua e Barbuda","Arábia Saudita","Argélia","Argentina","Armênia","Austrália","Áustria","Azerbaijão","Bahamas","Bangladesh","Barbados","Barein","Belarus","Bélgica","Belize","Benim","Bolívia","Bósnia e Herzegovina","Botsuana","Brasil","Brunei","Bulgária","Burkina Faso","Burundi","Butão","Cabo Verde","Camarões","Camboja","Canadá","Catar","Cazaquistão","Chade","Chile","China","Chipre","Colômbia","Comores","Congo","Coreia do Norte","Coreia do Sul","Costa do Marfim","Costa Rica","Croácia","Cuba","Dinamarca","Djibuti","Dominica","Egito","El Salvador","Emirados Árabes Unidos","Equador","Eritreia","Eslováquia","Eslovênia","Espanha","Estados Unidos","Estônia","Eswatini","Etiópia","Fiji","Filipinas","Finlândia","França","Gabão","Gâmbia","Gana","Geórgia","Granada","Grécia","Guatemala","Guiana","Guiné","Guiné-Bissau","Guiné Equatorial","Haiti","Honduras","Hungria","Iêmen","Ilhas Marshall","Ilhas Salomão","Índia","Indonésia","Irã","Iraque","Irlanda","Islândia","Israel","Itália","Jamaica","Japão","Jordânia","Kiribati","Kosovo","Kuwait","Laos","Lesoto","Letônia","Líbano","Libéria","Líbia","Liechtenstein","Lituânia","Luxemburgo","Macedônia do Norte","Madagascar","Malásia","Malaui","Maldivas","Mali","Malta","Marrocos","Maurício","Mauritânia","México","Micronésia","Moçambique","Moldávia","Mônaco","Mongólia","Montenegro","Myanmar","Namíbia","Nauru","Nepal","Nicarágua","Níger","Nigéria","Noruega","Nova Zelândia","Omã","Países Baixos","Palau","Palestina","Panamá","Papua-Nova Guiné","Paquistão","Paraguai","Peru","Polônia","Portugal","Quênia","Quirguistão","Reino Unido","República Centro-Africana","República Democrática do Congo","República Dominicana","República Tcheca","Romênia","Ruanda","Rússia","Samoa","San Marino","Santa Lúcia","São Cristóvão e Névis","São Tomé e Príncipe","São Vicente e Granadinas","Senegal","Serra Leoa","Sérvia","Seicheles","Singapura","Síria","Somália","Sri Lanka","Sudão","Sudão do Sul","Suécia","Suíça","Suriname","Tailândia","Taiwan","Tajiquistão","Tanzânia","Timor-Leste","Togo","Tonga","Trinidad e Tobago","Tunísia","Turcomenistão","Turquia","Tuvalu","Ucrânia","Uganda","Uruguai","Uzbequistão","Vanuatu","Vaticano","Venezuela","Vietnã","Zâmbia","Zimbábue"];
function initCatalog(){
 const list=document.querySelector("#catalogList"),detail=document.querySelector("#catalogDetail"),search=document.querySelector("#catalogSearch"),category=document.querySelector("#catalogCategory"),country=document.querySelector("#catalogCountry"),period=document.querySelector("#catalogPeriod"),count=document.querySelector("#catalogCount");
 if(!list||!window.EVENT_CATALOG)return;
 const allCountries=WORLD_COUNTRIES;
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
  const sources=(x.sources||[]).map((s,i)=>{const href=safeHref(s[1]);return '<article class="evidence-card"><div><span class="evidence-type">FONTE DE REFERÊNCIA '+(i+1)+'</span><h4>'+esc(s[0])+'</h4>'+(href?'<a href="'+esc(href)+'" target="_blank" rel="noopener noreferrer">Abrir documento ou instituição ↗</a>':'<span class="muted">Link ausente ou não permitido.</span>')+'</div></article>'}).join("");
  const guide=x.sourceGuide||[];
  const sourceGuideHtml=guide.length?guide.map((s,i)=>{const href=safeHref(s.url);return '<article class="evidence-card"><div><span class="evidence-type">'+esc(s.scope||"FONTE PARA CONSULTA")+'</span><h4>'+esc(s.name)+'</h4><p>'+esc(s.use||"Consultar dados e documentos relacionados ao acontecimento.")+'</p>'+(href?'<a href="'+esc(href)+'" target="_blank" rel="noopener noreferrer">Consultar fonte ↗</a>':'<span class="muted">Link ausente ou não permitido.</span>')+'</div></article>'}).join(""):'<p class="muted">O catálogo de fontes específicas deste acontecimento será ampliado com instituições e séries documentais verificadas.</p>';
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
   '<h3>8. Fontes e evidências documentais para consulta</h3><p class="muted">Fontes de referência já associadas ao acontecimento:</p><div class="evidence-list">'+sources+'</div><h4>Outras fontes que podem fundamentar a investigação</h4><p class="muted">Cada instituição oferece tipos diferentes de dados. A fonte escolhida deve corresponder ao indicador, ao país e ao período; resultados divergentes devem ser mantidos com suas versões e metodologias.</p><div class="evidence-list">'+sourceGuideHtml+'</div>'+
   '<h3>9. Investigação por país</h3><p>Selecione um país para abrir uma ficha própria. As datas e os resultados não são copiados automaticamente do período mundial: precisam ser verificados para aquele país.</p><div class="module"><label>País a investigar<select id="studyCountry"><option value="">Selecione um país</option>'+(x.countries||[]).filter(c=>!/(global|países? de|outros países|a definir|todos os continentes|efeitos internacionais|países importadores)/i.test(c)).map(c=>'<option>'+esc(c)+'</option>').join("")+'</select></label><button class="primary" id="openCountryStudy" type="button">Abrir ficha deste país</button><div id="countryStudyForm"></div><div id="countryStudyHistory"></div></div>'+
   '<div class="module"><button class="primary" id="useCatalogEvent" type="button">Salvar este evento na minha investigação</button><p id="catalogEventSaveStatus" class="muted" aria-live="polite"></p></div>'+
   '<h3>10. Registrar uma fonte ou documento deste evento</h3><p class="muted">Você pode incluir outra fonte encontrada ou trazida para a investigação. O registro ficará vinculado a este acontecimento, com instituição, tipo, período e link.</p>'+
   '<form id="catalogEvidenceForm" class="module"><label>Nome do documento ou série<input name="title" required placeholder="Ex.: Contas Nacionais Trimestrais — 2008 a 2009"></label><label>Instituição ou autor<input name="author" placeholder="Ex.: IBGE, Banco Central, FMI"></label><label>Tipo de fonte<select name="kind"><option>Fonte primária</option><option>Documento oficial</option><option>Série estatística</option><option>Fonte secundária</option><option>Registro / evidência</option></select></label><label>Link da fonte<input name="url" type="url" placeholder="https://"></label><label>Data ou período<input name="period" placeholder="Ex.: 2007–2010"></label><label>O que esta fonte pode comprovar?<textarea name="notes" rows="2" placeholder="Ex.: PIB trimestral, crédito, desemprego, custo fiscal..."></textarea></label><button class="primary" type="submit">Salvar fonte neste evento</button></form><div id="catalogEventEvidenceList" class="records"></div>';
  document.querySelector("#backCatalog").addEventListener("click",()=>{detail.hidden=true;list.scrollIntoView({behavior:preferredScrollBehavior(),block:"start"})});
  const studyBox=document.querySelector("#countryStudyForm"),historyBox=document.querySelector("#countryStudyHistory"),countrySelect=document.querySelector("#studyCountry");
  function drawStudyHistory(){
   const rows=(db.countryStudies||[]).filter(r=>r.catalogId===x.id);
   historyBox.innerHTML=rows.length?'<h4>Países já consultados</h4>'+rows.map(r=>'<article class="record"><b>'+esc(r.country)+'</b><p>Período nacional: '+esc(r.periodLabel||"Não consolidado") +'</p><p>'+esc(r.status||"Ficha consultada")+'</p></article>').join(""):'<p class="muted">As fichas nacionais consultadas aparecerão aqui automaticamente.</p>';
  }
  function showStudyForm(){
   if(!canMutate())return;
   const countryName=countrySelect.value;
   if(!countryName){studyBox.innerHTML='<p class="muted">Selecione um país envolvido neste acontecimento.</p>';return;}
   const data=x.countryData?.[countryName],indicators=data?.indicators||[];
   const record={id:id(),catalogId:x.id,eventTitle:x.title,country:countryName,periodLabel:data?.period||"Período nacional não consolidado",indicatorData:indicators,startDate:data?.startDate||"",endDate:data?.endDate||"",durationText:data?.durationText||"Duração nacional não consolidada",status:indicators.length?"Indicadores nacionais documentados; cronologia nacional pendente":"Ficha estruturada; indicadores e cronologia nacionais pendentes",updatedAt:new Date().toISOString()};
   db.countryStudies=db.countryStudies||[];
   const ix=db.countryStudies.findIndex(r=>r.catalogId===x.id&&r.country===countryName);
   if(ix>=0){record.id=db.countryStudies[ix].id;db.countryStudies[ix]=record;}else db.countryStudies.push(record);
   if(!save()){drawStudyHistory();studyBox.innerHTML='<p class="notice">A ficha não foi salva porque o armazenamento recusou a gravação. Os dados anteriores foram restaurados; tente novamente após liberar espaço e exportar um backup.</p>';return;}
    drawStudyHistory();
   const bullet=arr=>'<ul>'+(arr||[]).map(v=>'<li>'+esc(v)+'</li>').join("")+'</ul>';
   const timelineHtml=(x.timeline||[]).map(t=>'<li><b>'+esc(t[0])+'</b><span>'+esc(t[1])+'</span></li>').join("");
   const indicatorsHtml=indicators.length?indicators.map(i=>{const href=safeHref(i.url);return '<article class="record"><b>'+esc(i.name)+'</b><p><strong>'+esc(i.value)+esc(i.unit)+'</strong> · '+esc(i.period)+'</p>'+currencyReferenceHtml(i)+'<p>'+esc(i.method)+'</p><p>'+(href?'<a href="'+esc(href)+'" target="_blank" rel="noopener noreferrer">'+esc(i.source)+'</a>':esc(i.source||"Fonte sem link permitido"))+'</p></article>'}).join(""):'<div class="notice"><b>Série nacional ainda não incorporada</b><p>O país foi registrado e a ficha foi preenchida com as informações gerais já disponíveis sobre o acontecimento. Não é necessário digitar descrição, datas ou custos. A série nacional será acrescentada quando houver fonte verificável.</p></div>';
   const coverageLabels={macroeconomia:"PIB, produto e produção",emprego_renda:"Emprego, salários e renda",comercio:"Comércio e fluxos externos",financeiro:"Crédito, bancos, juros, câmbio e dívida",social_humano:"Consequências humanas e sociais",custos_danos:"Custos, danos e perdas",recuperacao:"Recuperação e reconstrução"};
   const coverageDefs=window.CATALOG_INDICATOR_CATEGORIES||{};
   const coverageEntries=Object.entries(coverageDefs);
   const coveredAreas=coverageEntries.filter(([key,re])=>indicators.some(i=>{re.lastIndex=0;return re.test(String(i.name||""));})).map(([key])=>key);
   const visibleAreas=Object.keys(coverageLabels).filter(key=>coverageEntries.some(([k])=>k===key));
   const coverageHtml='<h4>Auditoria de cobertura desta ficha</h4><p class="muted">'+coveredAreas.length+' de '+visibleAreas.length+' áreas identificadas pelos nomes dos indicadores.</p><ul>'+visibleAreas.map(key=>'<li>'+esc(coverageLabels[key])+' — <b>'+(coveredAreas.includes(key)?'indicador localizado':'não identificado na ficha')+'</b></li>').join("")+'</ul><p class="muted">“Não identificado” significa que ainda não há indicador reconhecido nesta categoria pelo catálogo; não significa resultado zero. A classificação é uma triagem automática pelo nome e exige conferência documental.</p>';

   studyBox.innerHTML='<h4>'+esc(x.title)+' — '+esc(countryName)+'</h4><div class="dossier-grid"><div><span>PAÍS</span><b>'+esc(countryName)+'</b></div><div><span>PERÍODO NACIONAL</span><b>'+esc(data?.period||"Não consolidado") +'</b></div><div><span>INÍCIO NACIONAL</span><b>'+esc(data?.startYear||"Não consolidado")+'</b></div><div><span>FIM NACIONAL</span><b>'+esc(data?.endYear||"Não consolidado")+'</b></div></div><h4>Contexto e cronologia geral do acontecimento (não equivale à cronologia nacional)</h4><ol class="event-timeline">'+timelineHtml+'</ol><h4>Causas já registradas</h4>'+bullet(x.causes)+'<h4>Propagação das consequências</h4>'+bullet(x.sequence)+'<h4>Impactos a verificar neste país</h4>'+bullet(x.impacts)+coverageHtml+'<h4>Indicadores nacionais disponíveis</h4>'+indicatorsHtml+'<p class="muted">Ficha salva no Painel Integrado. O período mundial é apenas referência: a duração nacional, a contração e a recuperação serão preenchidas pelo sistema quando as séries específicas forem documentadas. Não se confunde indicador com custo total nem com ICEH.</p>';
  }
  document.querySelector("#openCountryStudy").addEventListener("click",showStudyForm);
  drawStudyHistory();
  function ensureCatalogEvent(){
   if(!canMutate())return null;
   let existing=db.events.find(e=>e.catalogId===x.id);
   if(!existing){existing={id:id(),catalogId:x.id,title:x.title,start:String(x.startYear||x.year),end:x.endYear?String(x.endYear):"",places:(x.countries||[]).join(", "),description:x.summary,status:"Em investigação",createdAt:new Date().toISOString()};db.events.push(existing);if(!save())return null;}
   return existing;
  }
  const saveStatus=document.querySelector("#catalogEventSaveStatus");
  function drawCatalogEvidence(){
   const saved=db.events.find(e=>e.catalogId===x.id);
   const box=document.querySelector("#catalogEventEvidenceList");
   const rows=saved?(db.evidences||[]).filter(e=>e.eventId===saved.id):[];
   if(box)box.innerHTML=rows.length?'<h4>Fontes já registradas neste evento</h4>'+rows.map(e=>{const href=safeHref(e.url);return '<article class="record"><b>'+esc(e.title)+'</b><p>'+esc([e.author,e.kind,e.period,e.notes].filter(Boolean).join(" · "))+'</p>'+(href?'<a href="'+esc(href)+'" target="_blank" rel="noopener noreferrer">Abrir fonte ↗</a>':'')+'</article>'}).join(""):'<p class="muted">Nenhuma fonte adicional registrada neste evento.</p>';
  }
  const savedEvent=db.events.find(e=>e.catalogId===x.id);
  if(savedEvent&&saveStatus)saveStatus.textContent="Este evento já está salvo em Meus eventos.";
  document.querySelector("#useCatalogEvent").addEventListener("click",()=>{
   const saved=ensureCatalogEvent();
   if(saveStatus)saveStatus.textContent=saved?"Evento salvo em Meus eventos. Você pode voltar ao catálogo e abrir o próximo acontecimento.":"O evento não foi salvo. Os dados anteriores foram preservados; tente novamente após verificar o armazenamento.";
   drawCatalogEvidence();
  });
  document.querySelector("#catalogEvidenceForm").addEventListener("submit",e=>{
   e.preventDefault();
   const saved=ensureCatalogEvent();
   if(!saved)return;
   const form=e.currentTarget,record=formData(form);
   db.evidences.push({...record,eventId:saved.id,catalogId:x.id,kind:record.kind||"Fonte primária",id:id(),createdAt:new Date().toISOString()});
   if(save()){form.reset();drawCatalogEvidence();}else{drawCatalogEvidence();}
  });
  drawCatalogEvidence();
  detail.scrollIntoView({behavior:preferredScrollBehavior(),block:"start"});
 }
 function activate(target){const card=target.closest("[data-catalog]");if(card)open(card.dataset.catalog)}
 list.addEventListener("click",e=>activate(e.target));
 list.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();activate(e.target)}});
 [search,country,period,category].forEach(el=>el.addEventListener(el===search?"input":"change",draw));
 draw();
}


function initTemporalIndex(){
 const cadence=document.querySelector("#icehCadence");
 const info=document.querySelector("#icehCadenceInfo");
 const series=document.querySelector("#icehTimeSeries");
 if(!cadence||!info||!series)return;
 const descriptions={
  auto:["Cadência adaptativa","A frequência será definida conforme a velocidade do acontecimento, a atualização das fontes e a disponibilidade de séries comparáveis. O sistema não deve publicar uma leitura sem dados novos ou evidência suficiente."],
  daily:["Acompanhamento diário","Adequado quando o acontecimento muda rapidamente e há dados diários confiáveis. Cada leitura deverá indicar data e hora de referência, fonte e eventual atraso de publicação."],
  weekly:["Acompanhamento semanal","Adequado para acompanhar a evolução de acontecimentos com mudanças frequentes, mas sem uma série diária consistente. Comparações devem usar semanas equivalentes."],
  monthly:["Acompanhamento mensal","Adequado para indicadores econômicos e financeiros divulgados mensalmente. O painel deverá respeitar o mês de referência e a data de publicação."],
  semiannual:["Acompanhamento semestral","Adequado para balanços intermediários e indicadores cuja atualização seja semestral ou para os quais essa janela seja metodologicamente justificável."],
  annual:["Acompanhamento anual","Adequado para balanços estruturais e séries anuais. Não deve substituir uma frequência mais curta quando o acontecimento exigir acompanhamento mais próximo."]
 };
 function draw(){
  const [heading,body]=descriptions[cadence.value]||descriptions.auto;
  info.innerHTML="<b>"+esc(heading)+"</b><p>"+esc(body)+"</p>";
  series.innerHTML='<p><b>Estado da série:</b> ainda não calculada.</p><p class="muted">A escolha da periodicidade organiza a apresentação; ela não cria dados nem autoriza interpolar valores ausentes. Cada leitura futura deverá guardar período de referência, data de publicação, país, acontecimento, indicadores utilizados, fontes, versão metodológica e limitações.</p><p class="muted">O índice oficial só será exibido depois da validação da tabela-mestre ICEH. Até lá, o painel pode mostrar indicadores observados separadamente, sem convertê-los em pontuação ICEH.</p>';
 }
 cadence.addEventListener("change",draw);
 draw();
}
if("serviceWorker" in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
try{
 render();
 initCatalog();
 initCalculator();
 initTemporalIndex();
 const status=document.querySelector("#appStatus");
 if(status)status.textContent=loadIssue
  ?(loadIssueRaw!==null
    ?"ATENÇÃO: os dados locais foram preservados em formato bruto. Use Exportar recuperação bruta antes de qualquer reparo."
    :"ATENÇÃO: o armazenamento local não pôde ser lido. Nenhuma gravação foi feita e não há cópia bruta disponível; verifique o acesso ao armazenamento ou importe um backup válido.")
  :"Aplicativo carregado · "+(window.EVENT_CATALOG||[]).length+" fichas históricas disponíveis.";
}catch(error){
 console.error("Falha ao iniciar o aplicativo GENIALIDADE:",error);
 const status=document.querySelector("#appStatus");
 if(status)status.textContent="Falha ao carregar uma função. Atualize a página; se persistir, envie esta mensagem ao suporte.";
}