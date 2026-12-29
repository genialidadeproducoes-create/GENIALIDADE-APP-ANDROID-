// Interface v34: cadastro canônico SRC/EVD e validação de backups legados.
const KEY="genialidade-projeto-integrado-v1";
const empty=()=>({events:[],sources:[],evidences:[],agents:[],evidenceAgentLinks:[],causes:[],impacts:[],assessments:[],countryStudies:[],icehCandidates:[]});
function validateBackupData(data){return window.BackupValidation.validateBackupData(data,window.EVENT_CATALOG||[]);}
function findUniqueById(rows,recordId){
 const matches=(Array.isArray(rows)?rows:[]).filter(item=>item&&item.id===recordId);
 return matches.length===1?matches[0]:null;
}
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
 try{db=validateBackupData(db);}catch(error){alert("Alteração recusada para preservar a integridade dos vínculos: "+error.message);return false;}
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
function safeHref(value){try{const url=new URL(String(value||""));return (url.protocol==="https:"||url.protocol==="http:")&&!url.username&&!url.password?url.href:""}catch{return ""}}
function formData(form){return Object.fromEntries(new FormData(form).entries())}
function findEvent(eventId){
 return window.EventReference.findEvent(eventId,db.events,window.EVENT_CATALOG||[]);
}
function options(){
 return '<option value="">Selecione</option>'+window.EventReference.listEventOptions(db.events,window.EVENT_CATALOG||[]).map(event=>'<option value="'+esc(event.id)+'">'+esc(event.title)+' · '+esc(event.origin)+'</option>').join("");
}
function icehCandidateContextKey(row){return JSON.stringify([String(row.eventId||"").trim(),String(row.country||"").trim().toLocaleLowerCase("pt-BR"),String(row.period||"").trim().toLocaleUpperCase("pt-BR")]);}
function selectedIcehCandidateContext(){
 const select=document.querySelector("#icehCandidateContext");
 if(!select||!select.value)return null;
 try{const value=JSON.parse(select.value);return Array.isArray(value)&&value.length===3?value:null;}catch(_){return null;}
}
function icehCandidateAuditForSelectedContext(){
 const context=selectedIcehCandidateContext(),grouped=new Map();
 if(!context)return {components:{},presentCount:0,duplicates:[]};
 for(const row of db.icehCandidates||[]){
  if(icehCandidateContextKey(row)!==JSON.stringify(context))continue;
  if(!grouped.has(row.componentId))grouped.set(row.componentId,[]);
  grouped.get(row.componentId).push(row);
 }
 const components={},duplicates=[];
 for(const [componentId,records] of grouped){
  if(records.length!==1){duplicates.push(componentId);continue;}
  const row=records[0];
  components[componentId]={
   value:row.value,normalized:false,validation:"Pendente",
   evidence:row.evidenceId||"",evidenceId:row.evidenceId||"",evidenceLocator:row.evidence||"",
   normalizationReference:row.normalizationReference||"",unit:row.unit,period:row.period,
   sourceId:row.sourceId||"",source:row.source,sourceUrl:row.sourceUrl,method:row.method,
   classification:row.classification,limitations:row.limitations,
   evidenceLocator:row.evidence||"",ruleDefinition:row.ruleDefinition||"",
   universe:row.universe||"",indicatorId:row.indicatorId||"",vintage:row.vintage||"",
   frequency:row.frequency||"",direction:row.direction||"",transformation:row.transformation||"",
   normalizationFormula:row.normalizationFormula||"",scale:row.scale||"",limits:row.limits||"",
   outlierPolicy:row.outlierPolicy||"",missingDataPolicy:row.missingDataPolicy||"",
   inputHash:row.inputHash||"",calculationAuthor:row.calculationAuthor||"",
   technicalReviewer:row.technicalReviewer||"",methodologicalReviewer:row.methodologicalReviewer||"",
   reproductionReference:row.reproductionReference||"",testReference:row.testReference||"",
   responsibleApprover:row.responsibleApprover||"",approvalDate:row.approvalDate||"",
   approvalVersion:row.approvalVersion||"",approvalReference:row.approvalReference||""
  };
 }
 return {components,presentCount:Object.keys(components).length,duplicates};
}
function icehComponentsForSelectedContext(){
 return icehCandidateAuditForSelectedContext().components;
}
function selectedIcehIntegrationContext(){
 const selected=selectedIcehCandidateContext();
 if(!selected)return {selected:false};
 const [eventId,country,period]=selected;
 const event=(db.events||[]).find(row=>row.id===eventId);
 return {selected:true,eventId,catalogId:event?.catalogId||null,country,period};
}
function render(){
 const put=(sel,val)=>{const el=document.querySelector(sel);if(el)el.textContent=val};
 put("#nEventos",db.events.length);put("#nEvidencias",db.evidences.length);put("#nFontes",(db.sources||[]).length);put("#nCausas",db.causes.length);
 put("#nPendentes",[...db.events,...db.causes].filter(x=>/pendente|hipótese|investigação|parcial/i.test(x.status||"")).length);
 ["eventSelect","causeEvent"].forEach(id=>{const el=document.getElementById(id);if(el){const old=el.value;el.innerHTML=options();el.value=old}});
 const candidateEvent=document.querySelector("#icehCandidateEvent");
 if(candidateEvent){const old=candidateEvent.value;candidateEvent.innerHTML=options();candidateEvent.value=old;}
 const sourceSelect=document.querySelector("#evidenceSourceSelect");
 if(sourceSelect){
  const old=sourceSelect.value;
  const validSources=(db.sources||[]).filter(item=>item&&typeof item.id==="string"&&findUniqueById(db.sources,item.id)===item);
  sourceSelect.innerHTML='<option value="">Selecione uma fonte SRC cadastrada</option>'+validSources.map(item=>'<option value="'+esc(item.id)+'">'+esc(item.title||"Fonte sem título")+' · '+esc(item.id)+'</option>').join("");
  sourceSelect.value=validSources.some(item=>item.id===old)?old:"";
 }

 const agentList=document.querySelector("#agentList");
 if(agentList)agentList.innerHTML=(db.agents||[]).slice().reverse().map(agent=>'<article class="record"><b>'+esc(agent.name||"Agente sem nome")+'</b><p><b>Tipo:</b> '+esc(agent.agentType||"Não informado")+' · <b>Contexto:</b> '+esc(agent.jurisdiction||"Não informado")+'</p><p><b>ID AGT:</b> '+esc(agent.id)+'</p><p>'+esc(agent.notes||"Sem observações adicionais.")+'</p><button type="button" data-delete="agent" data-id="'+esc(agent.id)+'">Excluir agente</button></article>').join("")||'<p class="muted">Nenhum agente cadastrado.</p>';
 const associationEvidence=document.querySelector("#associationEvidenceSelect");
 if(associationEvidence){const old=associationEvidence.value;const rows=(db.evidences||[]).filter(item=>findUniqueById(db.evidences,item.id)===item&&findUniqueById(db.sources,item.sourceId));associationEvidence.innerHTML='<option value="">Selecione uma evidência EVD íntegra</option>'+rows.map(item=>'<option value="'+esc(item.id)+'">'+esc(item.title||"Evidência sem título")+' · '+esc(item.id)+'</option>').join("");associationEvidence.value=rows.some(item=>item.id===old)?old:"";}
 const associationAgent=document.querySelector("#associationAgentSelect");
 if(associationAgent){const old=associationAgent.value;const rows=(db.agents||[]).filter(item=>findUniqueById(db.agents,item.id)===item);associationAgent.innerHTML='<option value="">Selecione um agente cadastrado</option>'+rows.map(item=>'<option value="'+esc(item.id)+'">'+esc(item.name||"Agente sem nome")+' · '+esc(item.id)+'</option>').join("");associationAgent.value=rows.some(item=>item.id===old)?old:"";}
 const associationList=document.querySelector("#evidenceAgentLinkList");
 if(associationList)associationList.innerHTML=(db.evidenceAgentLinks||[]).slice().reverse().map(link=>{const evidence=findUniqueById(db.evidences,link.evidenceId),agent=findUniqueById(db.agents,link.agentId);return '<article class="record"><b>'+esc(agent?.name||"Agente não localizado")+' — '+esc(link.role)+'</b><p><b>Evidência:</b> '+esc(evidence?.title||"EVD não localizada")+' · '+esc(link.evidenceId)+'</p><p><b>Tipo:</b> '+esc(link.relationType)+' · <b>Período:</b> '+esc(link.period)+'</p><p><b>Localizador:</b> '+esc(link.locator)+' · <b>Código interno (não é tradução aprovada):</b> '+esc(link.status)+'</p><p><b>Status literal na fonte:</b> '+esc(link.sourceStatusRaw||"Não informado")+' · <b>Crosswalk:</b> '+(link.statusMappingApproved===true&&link.statusMappingVersion?"Aprovada ("+esc(link.statusMappingVersion)+")":"Não aprovada")+'</p><p><b>Limite:</b> registro de papel documental; não representa atribuição causal ou responsabilidade jurídica.</p><p>'+esc(link.notes||"")+'</p><button type="button" data-edit-evidence-agent-link="true" data-id="'+esc(link.id)+'">Editar vínculo</button><button type="button" data-delete="evidenceAgentLink" data-id="'+esc(link.id)+'">Excluir vínculo</button></article>';}).join("")||'<p class="muted">Nenhum vínculo EVD–AGENTE cadastrado.</p>';

 const evidenceAgentIntegrityStatus=document.querySelector("#evidenceAgentIntegrityStatus");
 if(evidenceAgentIntegrityStatus){
  const attributionAudit=window.BackupValidation.auditEvidenceAgentConflicts(db);
  if(attributionAudit.reviewRequired){
   const detail=attributionAudit.conflicts.map(item=>item.evidenceId+": agente legado "+item.directAgentId+"; agentes EVAG "+item.linkedAgentIds.join(", ")+"; IDs EVAG "+(item.linkIds||[]).join(", ")).join("; ");
   evidenceAgentIntegrityStatus.textContent="REVISÃO OBRIGATÓRIA — "+attributionAudit.conflicts.length+" divergência(s) entre o agente legado da evidência e a tabela EVD–AGENTE. "+detail+". Os registros foram preservados separadamente; nenhum agente foi escolhido ou corrigido.";
  }else{
   evidenceAgentIntegrityStatus.textContent="Nenhuma divergência entre agente legado e vínculos explícitos foi detectada nesta leitura.";
  }
 }
 const sourceList=document.querySelector("#sourceList");
 if(sourceList)sourceList.innerHTML=(db.sources||[]).slice().reverse().map(source=>'<article class="record"><b>'+esc(source.title||"Fonte sem título")+'</b><p><b>Tipo:</b> '+esc(source.kind||"Não informado")+' · <b>Responsável:</b> '+esc(source.responsible||"Não informado")+'</p><p><b>URL:</b> '+(safeHref(source.url)?'<a href="'+esc(safeHref(source.url))+'" target="_blank" rel="noopener noreferrer">Abrir fonte</a>':"URL pendente")+' · <b>Localizador:</b> '+esc(source.locator||"Não informado")+'</p><p><b>ID SRC:</b> '+esc(source.id)+'</p><button type="button" data-delete="source" data-id="'+esc(source.id)+'">Excluir SRC</button></article>').join("")||'<p class="muted">Nenhuma fonte canônica SRC cadastrada.</p>';
 const candidateEvidence=document.querySelector("#icehCandidateEvidence");
 if(candidateEvidence){
  const old=candidateEvidence.value;
  const candidateEvidenceRows=(db.evidences||[]).filter(item=>{
   const source=item&&findUniqueById(db.sources,item.sourceId);
   return !!source&&!!findUniqueById(db.evidences,item.id)&&!!safeHref(source.url);
  });
  candidateEvidence.innerHTML='<option value="">Selecione uma evidência EVD com fonte SRC vinculada</option>'+candidateEvidenceRows.map(item=>'<option value="'+esc(item.id)+'">'+esc(item.title||"Evidência sem título")+' · '+esc(item.id)+'</option>').join("");
  candidateEvidence.value=candidateEvidenceRows.some(item=>item.id===old)?old:"";
 }
 const candidateEvidenceSelect=document.querySelector("#icehCandidateEvidence");
 if(candidateEvidenceSelect&&!candidateEvidenceSelect.dataset.sourceAutofill){
  candidateEvidenceSelect.addEventListener("change",()=>{
   const selected=findUniqueById(db.evidences,candidateEvidenceSelect.value);
   const source=selected?findUniqueById(db.sources,selected.sourceId):null;
   const sourceInput=document.querySelector('#icehCandidateForm [name="source"]');
   const sourceUrlInput=document.querySelector('#icehCandidateForm [name="sourceUrl"]');
   if(sourceInput)sourceInput.value=source?(source.responsible||source.title||""):"";
   if(sourceUrlInput)sourceUrlInput.value=source?(source.url||""):"";
  });
  candidateEvidenceSelect.dataset.sourceAutofill="true";
 }
 const candidateContext=document.querySelector("#icehCandidateContext");
 const candidateGroups=new Map();
 for(const row of db.icehCandidates||[])candidateGroups.set(icehCandidateContextKey(row),row);
 if(candidateContext){
  const old=candidateContext.value;
  candidateContext.innerHTML='<option value="">Selecione acontecimento, país e período</option>'+Array.from(candidateGroups.entries()).map(([key,row])=>'<option value="'+esc(key)+'">'+esc(findEvent(row.eventId)?.title||row.eventId)+' · '+esc(row.country)+' · '+esc(row.period)+'</option>').join("");
  candidateContext.value=candidateGroups.has(old)?old:(candidateGroups.size?Array.from(candidateGroups.keys()).at(-1):"");
  if(!candidateContext.dataset.icehContextRefresh){
   candidateContext.addEventListener("change",initIcehIntegrity);
   candidateContext.dataset.icehContextRefresh="true";
  }
 }
 const candidateRows=(db.icehCandidates||[]).slice().reverse();
 const candidateList=document.querySelector("#icehCandidateList");
 if(candidateList)candidateList.innerHTML=candidateRows.map(row=>{
  const linkedEvidence=findUniqueById(db.evidences,row.evidenceId);
  const linkedSource=linkedEvidence?findUniqueById(db.sources,linkedEvidence.sourceId):null;
  const canonical=!!linkedEvidence&&!!linkedSource&&row.sourceId===linkedSource.id;
  const evidenceLink=canonical
   ?"SRC "+linkedSource.id+" → EVD "+linkedEvidence.id+" · vínculo canônico conferido"
   :"VÍNCULO SRC/EVD PENDENTE — legado, ausente ou ambíguo; requer reconciliação";
  return '<article class="record"><b>'+esc(row.componentId)+' — '+esc(findEvent(row.eventId)?.title||"Acontecimento não localizado")+' / '+esc(row.country)+'</b><p><b>Período:</b> '+esc(row.period)+' · <b>Valor candidato:</b> '+esc(row.value)+' '+esc(row.unit)+'</p><p><b>Fonte declarada:</b> '+esc(row.source)+' · <a href="'+esc(safeHref(row.sourceUrl))+'" target="_blank" rel="noopener noreferrer">Abrir fonte</a></p><p><b>Rastreabilidade:</b> '+esc(evidenceLink)+'</p><p><b>Localizador:</b> '+esc(row.evidence)+'</p><p><b>Classe:</b> '+esc(row.classification)+' · <b>Estado:</b> PENDENTE DE RECONCILIAÇÃO</p><p><b>Limitações:</b> '+esc(row.limitations)+'</p><button type="button" data-delete="icehCandidate" data-id="'+esc(row.id)+'">Excluir candidato</button></article>';
 }).join("")||'<p class="muted">Nenhuma entrada candidata registrada. Os resultados preliminares continuam separados e não são importados automaticamente.</p>';
 const candidateStatus=document.querySelector("#icehCandidateStatus");
 if(candidateStatus){const audit=icehCandidateAuditForSelectedContext();candidateStatus.textContent=candidateRows.length+" entrada(s) candidata(s) preservada(s). Contexto selecionado: "+audit.presentCount+"/11 componentes com registro único; "+audit.duplicates.length+" componente(s) duplicado(s) excluído(s) da integração. Nenhuma entrada está validada ou normalizada."; }
 const eventList=document.querySelector("#eventList");if(eventList)eventList.innerHTML=db.events.slice().reverse().map(e=>card(e.title,[e.start,e.end,e.places,e.description].filter(Boolean).join(" · "),e.status,"event",e.id)).join("");
 const evidenceList=document.querySelector("#evidenceList");if(evidenceList)evidenceList.innerHTML=db.evidences.slice().reverse().map(e=>{
  const source=e.sourceId?findUniqueById(db.sources,e.sourceId):null;
  const provenance=source?"SRC "+source.id+" · "+(source.title||"Fonte"):"LEGADO — sem vínculo SRC";
  return card(e.title,[e.dataClass||"Classificação pendente",provenance,e.period,e.locator,e.notes].filter(Boolean).join(" · "),findEvent(e.eventId)?.title||"Sem evento vinculado","evidence",e.id);
 }).join("");
 const causeList=document.querySelector("#causeList");if(causeList)causeList.innerHTML=db.causes.slice().reverse().map(x=>card(x.mechanism,[x.impact,x.evidence,x.limits].filter(Boolean).join(" · "),x.status,"cause",x.id)).join("");
 const causalEvent=document.querySelector("#causalEvent");if(causalEvent){const old=causalEvent.value;causalEvent.innerHTML=options();causalEvent.value=old;}
 const causalRecords=document.querySelector("#causalRecords"),causalStatus=document.querySelector("#causalRecordStatus");
 const impactEvent=document.querySelector("#impactEvent");if(impactEvent){const old=impactEvent.value;impactEvent.innerHTML=options();impactEvent.value=old;}
 const impactRecords=document.querySelector("#impactRecords"),impactStatus=document.querySelector("#impactRecordStatus");
 if(impactRecords){const rows=db.impacts||[];const overlaps=window.ImpactCostIntegrity&&typeof window.ImpactCostIntegrity.analyzeOverlap==="function"?window.ImpactCostIntegrity.analyzeOverlap(rows):[];const overlapIds=new Set(overlaps.flatMap(group=>group.records));impactRecords.innerHTML=rows.slice().reverse().map(x=>{const check=window.ImpactCostIntegrity?.assess(x)||{missing:[]};const href=safeHref(x.sourceUrl);const event=findEvent(x.eventId);const warning=overlapIds.has(x.id)?'<p class="notice">Possível sobreposição no grupo '+esc(x.overlapGroup)+'. Revisão manual necessária antes de agregar.</p>':'';return '<article class="record"><b>'+esc(x.description||"Impacto sem descrição")+'</b><p><b>Acontecimento:</b> '+esc(event?.title||"Não localizado")+' · <b>Categoria:</b> '+esc(x.category||"Não classificada")+'</p><p><b>Valor:</b> '+esc(x.value)+' '+esc(x.unit||"unidade não informada")+' · <b>Período:</b> '+esc(x.period||"não informado")+'</p><p><b>Escopo:</b> '+esc(x.scope||"não informado")+'</p><p><b>Fonte:</b> '+(href?'<a href="'+esc(href)+'" target="_blank" rel="noopener noreferrer">Abrir fonte</a>':"URL não validada")+' · '+esc(x.source||"")+'</p><p><b>Método:</b> '+esc(x.method||"não informado")+'</p><p><b>Limitações:</b> '+esc(x.limitations||"não informadas")+'</p><p><b>Estado:</b> '+(check.status==="COMPLETO_PARA_REVISAO"?"Completo para revisão":"Pendente — "+esc(check.missing.join(", ")))+'</p>'+warning+'<p class="muted">Completude não valida valor nem ausência de dupla contagem.</p><button type="button" data-delete="impact" data-id="'+esc(x.id)+'">Excluir registro</button></article>';}).join("")||'<p class="muted">Nenhum registro de custo ou impacto foi informado.</p>';if(impactStatus)impactStatus.textContent=rows.length+" registro(s). "+overlaps.length+" grupo(s) com possível sobreposição; nenhum total foi calculado.";}

 if(causalRecords){causalRecords.innerHTML=db.causes.slice().reverse().map(x=>{const check=window.CausalRecordIntegrity?.assess(x)||{missing:[]};const href=safeHref(x.sourceUrl);const relatedEvent=findEvent(x.eventId);const attributionLabels={IDENTIFICADO:"Pessoa/agente individual identificado",GRUPO_INSTITUICAO:"Grupo ou instituição identificados",MULTIPLOS_AGENTES:"Múltiplos agentes — vínculos individuais pendentes",NAO_IDENTIFICADO:"Não identificado nas evidências disponíveis",EM_APURACAO:"Em apuração",NAO_APLICAVEL:"Não aplicável a agente neste registro"};const attributionLabel=attributionLabels[x.agentIdentificationStatus]||"Estado da identificação não registrado";const agentName=x.agent||"Não individualizado";const attributionState=check.attributionReady?"Identificação individual pronta para revisão de evidência":check.agentEntityReady?"Grupo/instituição documentado; pessoa física não individualizada":check.pendingAgentAssociations?"Vínculos individuais pendentes":check.agentIdentificationStatus==="NAO_APLICAVEL"?"Não aplicável":"Não estabelecida";return '<article class="record"><b>'+esc(x.action||"Ação não descrita")+'</b><p><b>Acontecimento relacionado:</b> '+esc(relatedEvent?.title||relatedEvent?.name||"Registro de evento não localizado")+'</p><p><b>Identificação do agente:</b> '+esc(attributionLabel)+' · <b>Agente:</b> '+esc(agentName)+(x.agentRole?' · <b>Papel:</b> '+esc(x.agentRole):"")+' · <b>Mecanismo:</b> '+esc(x.mechanism||"Não informado")+'</p>'+(x.agentIdentificationNote?'<p><b>Observação de identificação:</b> '+esc(x.agentIdentificationNote)+'</p>':"")+'<p><b>Estado dos campos:</b> '+(check.readyForReview?"Completo para revisão":"Pendente — "+esc(check.missing.join(", ")))+'</p><p><b>Atribuição individual:</b> '+attributionState+'</p><p><b>Contrafactual:</b> '+esc(x.counterfactual||"Pendente")+'</p><p><b>Fatores concorrentes:</b> '+esc(x.competingFactors||"Pendente")+'</p><p><b>Método de atribuição:</b> '+esc(x.attributionMethod||"Pendente")+'</p><p><b>Fonte:</b> '+(href?'<a href="'+esc(href)+'" target="_blank" rel="noopener noreferrer">Abrir evidência</a>':"URL não validada")+' · '+esc(x.period||"Período não informado")+'</p><p><b>Limitações:</b> '+esc(x.limitations||"Não informadas")+'</p><p class="muted">'+esc(check.note||"")+'</p><button type="button" data-delete="cause" data-id="'+esc(x.id)+'">Excluir registro</button></article>';}).join("")||'<p class="muted">Nenhuma relação causal estruturada foi registrada.</p>';}
 if(causalStatus)causalStatus.textContent=db.causes.length+" registro(s) causal(is) salvo(s). Completude não significa validação causal.";

 initIcehIntegrity();
 renderDashboard();
}
function renderProjectIntegration(){
 const panel=document.querySelector("#projectIntegration");
 if(!panel||!window.ProjectIntegration)return;
 const snapshot=window.ProjectIntegration.build({
  catalog:window.EVENT_CATALOG||[],
  events:db.events||[],
  sources:db.sources||[],
  evidences:db.evidences||[],
  agents:db.agents||[],
  evidenceAgentLinks:db.evidenceAgentLinks||[],
  causes:db.causes||[],
  impacts:db.impacts||[],
  countryStudies:db.countryStudies||[],
  icehContext:selectedIcehIntegrationContext(),
  master:window.ICEHIntegrity?.getTrustedMasterReference?.(),
  icehComponents:icehComponentsForSelectedContext()
 },{
  calculator:window.ConsequenceCalculator,
  impactIntegrity:window.ImpactCostIntegrity,
  causalIntegrity:window.CausalRecordIntegrity,
  icehIntegrity:window.ICEHIntegrity
 });
 if(snapshot.status==="BLOQUEADO_SERVICOS_AUSENTES"){
  panel.innerHTML='<p class="notice"><b>Integração técnica bloqueada.</b> Serviços ausentes: '+esc(snapshot.missingServices.join(", "))+'.</p>';
  return;
 }
 const calc=snapshot.calculator,causal=snapshot.causality,impact=snapshot.impacts,iceh=snapshot.iceh,overview=snapshot.panel;
 const rejectedIceh=Array.isArray(iceh.rejectedCandidates)?iceh.rejectedCandidates:[];
 const rejectedIcehHtml=rejectedIceh.length
  ?'<details class="advanced-analysis"><summary>Candidaturas rejeitadas e motivos</summary><ul>'+rejectedIceh.map(item=>'<li>'+esc(item.component||"Componente não identificado")+": "+esc(item.reason||"Motivo não informado")+(item.candidateCount?" ("+esc(item.candidateCount)+" candidaturas)":"")+(Array.isArray(item.fields)&&item.fields.length?" — campos divergentes: "+esc(item.fields.join(", ")):"")+'</li>').join("")+'</ul></details>'
  :'<p class="muted">Nenhuma candidatura rejeitada nesta leitura.</p>';
 const cards=[
  '<article class="integration-card"><h3>Calculadora das Consequências</h3><span class="integration-status">'+esc(calc.status)+'</span><p><b>Indicadores no catálogo:</b> '+esc(calc.catalogIndicatorCount)+'</p><p><b>Com linha de base explícita:</b> '+esc(calc.explicitBaselineCount)+'</p><p><b>Comparações calculadas:</b> '+esc(calc.calculatedCount)+' · <b>Pendentes:</b> '+esc(calc.pendingCount)+'</p><p><b>Sem linha de base:</b> '+esc(calc.withoutBaselineCount)+'</p></article>',
  '<article class="integration-card"><h3>Relações causais</h3><span class="integration-status">'+esc(causal.status)+'</span><p><b>Registros:</b> '+esc(causal.recordCount)+'</p><p><b>Completos para revisão:</b> '+esc(causal.completeForReviewCount)+'</p><p><b>Pendentes:</b> '+esc(causal.pendingCount)+'</p><p class="muted">Completude não comprova causalidade nem responsabilidade.</p></article>',
  '<article class="integration-card"><h3>Custos e impactos</h3><span class="integration-status">'+esc(impact.status)+'</span><p><b>Registros:</b> '+esc(impact.recordCount)+'</p><p><b>Completos para revisão:</b> '+esc(impact.completeForReviewCount)+'</p><p><b>Pendentes:</b> '+esc(impact.pendingCount)+'</p><p><b>Grupos com possível sobreposição:</b> '+esc(impact.possibleOverlapGroupCount)+'</p><p class="muted">Os registros não são somados nem validados automaticamente.</p></article>',
  '<article class="integration-card"><h3>ICEH</h3><span class="integration-status">'+esc(iceh.status)+'</span><p><b>Versão-Mestre:</b> '+esc(iceh.masterVersion||"não reconhecida")+'</p><p><b>Integridade da referência:</b> '+(iceh.masterTrusted&&iceh.specificationMatchesMaster?"Confirmada":"Divergente ou não validada")+'</p><p><b>Regras pendentes:</b> '+esc(iceh.pendingRuleComponents.length?iceh.pendingRuleComponents.join(", "):"nenhuma informada")+'</p><p><b>Componentes com evidência vinculada:</b> '+esc(iceh.linkedEvidenceComponentCount)+' de 11</p><p><b>Componentes ausentes:</b> '+esc(iceh.missingComponents.length?iceh.missingComponents.join(", "):"nenhum informado")+'</p><p><b>Candidaturas rejeitadas:</b> '+esc(rejectedIceh.length)+'</p><p class="muted">Score: '+(iceh.score===null?"não calculado":esc(iceh.score))+'. Nenhuma pontuação é inferida a partir dos indicadores do catálogo.</p>'+rejectedIcehHtml+'</article>',
  '<article class="integration-card"><h3>Painel e rastreabilidade</h3><span class="integration-status">LEITURA CONSOLIDADA</span><p><b>Acontecimentos:</b> '+esc(overview.eventCount)+'</p><p><b>Evidências:</b> '+esc(overview.evidenceCount)+'</p><p><b>Fichas nacionais:</b> '+esc(overview.countryStudyCount)+'</p><p><b>Indicadores nas fichas:</b> '+esc(overview.countryStudyIndicatorCount)+'</p></article>'
 ].join("");
 const limits=snapshot.limitations.map(item=>'<li>'+esc(item)+'</li>').join("");
 panel.innerHTML='<p class="notice"><b>'+esc(snapshot.status)+'</b> — resumo de leitura entre os módulos; não libera score nem encerra pendências.</p><div class="integration-grid">'+cards+'</div><details class="advanced-analysis"><summary>Limites e regras da integração</summary><ul>'+limits+'</ul></details>';
}
function renderDashboard(){
 const studies=db.countryStudies||[],summary=document.querySelector("#dashboardSummary"),list=document.querySelector("#dashboardStudies"),quality=document.querySelector("#dashboardQuality");
 if(summary)summary.innerHTML=[["ACONTECIMENTOS",db.events.length],["PAÍSES INVESTIGADOS",new Set(studies.map(x=>x.country)).size],["EVIDÊNCIAS REGISTRADAS",db.evidences.length],["RELAÇÕES CAUSAIS",db.causes.length],["INVESTIGAÇÕES POR PAÍS",studies.length],["PENDÊNCIAS",studies.filter(x=>x.status!=="Validado").length]].map(x=>'<article><small>'+x[0]+'</small><strong>'+x[1]+'</strong></article>').join("");
 if(list)list.innerHTML=studies.length?studies.slice().reverse().map(x=>card(x.eventTitle+" — "+x.country,[x.periodLabel||[x.startDate,x.endDate].filter(Boolean).join(" a ")||"período não definido",(x.indicatorData||[]).map(v=>v.name+": "+v.value+" "+v.unit).join(" | "),x.durationText||"duração cronológica não consolidada",x.status].join(" · "),x.status||"Em investigação","study",x.id)).join(""):'<p class="muted">Nenhuma investigação nacional salva. Abra um acontecimento no catálogo e escolha um país.</p>';
 if(quality){
  const fields=[["tipo",e=>e.kind],["instituição ou autor",e=>e.author],["período",e=>e.period],["link da fonte",e=>e.url]];
  const audited=(db.evidences||[]).map(e=>({e,missing:fields.filter(([,get])=>!String(get(e)||"").trim()).map(([name])=>name)}));
  const ready=audited.filter(x=>x.missing.length===0).length;
  const pending=audited.length-ready;
  const rows=audited.filter(x=>x.missing.length).map(({e,missing})=>'<article class="record"><b>'+esc(e.title||"Fonte sem título")+'</b><p>Campos ainda não informados: '+esc(missing.join(", "))+'</p></article>').join("");
  const withIndicators=studies.filter(x=>(x.indicatorData||[]).length>0).length;
  const catalog=window.EVENT_CATALOG||[];
  const catalogCountries=catalog.flatMap(event=>(event.countries||[]).filter(country=>window.isCatalogCountryLabel(country)).map(country=>({country,indicators:event.countryData?.[country]?.indicators||[],dimensionAssessments:event.countryData?.[country]?.dimensionAssessments||{}})));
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
  const dimensionStateCounts={INDICADOR_LOCALIZADO:0,NAO_APLICAVEL:0,NAO_OBSERVADO:0,NAO_LOCALIZADO:0,PENDENTE_CLASSIFICACAO:0,PENDENTE_AVALIACAO:0};
  catalogCountries.forEach(item=>Object.entries(categoryMatchers).forEach(([key,matcher])=>{
   const state=window.DimensionStatus.classifyDimension({indicators:item.indicators,dimensionAssessments:item.dimensionAssessments},key,matcher,categoryMatchers).status;
   dimensionStateCounts[state]=(dimensionStateCounts[state]||0)+1;
  }));
  const dimensionStateLabels=window.DimensionStatus.LABELS;
  const dimensionStatesHtml='<ul>'+Object.entries(dimensionStateCounts).map(([key,count])=>'<li>'+esc(dimensionStateLabels[key])+': '+count+'</li>').join("")+'</ul>';
  quality.innerHTML='<div class="quality-summary"><p><b>Fontes com identificação básica completa:</b> '+ready+' de '+audited.length+'</p><p><b>Fontes com campos pendentes:</b> '+pending+'</p><p><b>Fichas nacionais com indicadores associados:</b> '+withIndicators+' de '+studies.length+'</p><p><b>Combinações acontecimento-país do catálogo com indicadores cadastrados:</b> '+coveredCountries+' de '+catalogCountries.length+'</p><p><b>Combinações acontecimento-país sem indicadores nacionais cadastrados:</b> '+(catalogCountries.length-coveredCountries)+'</p><p><b>Indicadores por classificação:</b> '+classificationSummary+'</p><p><b>Indicadores sem classificação declarada:</b> '+unclassifiedIndicators+' de '+catalogIndicators.length+'</p><p><b>Cobertura nominal por dimensão:</b></p>'+dimensionCoverageHtml+'<p><b>Estado metodológico das dimensões (país-evento × dimensão):</b></p>'+dimensionStatesHtml+'</div><p class="muted">Os estados explícitos “não aplicável”, “não observado”, “não localizado” e “pendente de classificação” só são aceitos com justificativa, fonte, URL, método, data de revisão, escopo e limitações. Sem avaliação documentada, o estado permanece pendente; ausência de indicador não é tratada como zero nem como prova de inexistência do impacto.</p><p class="muted">A cobertura por dimensão é uma correspondência nominal entre nomes de indicadores e categorias. Ela mede presença de dados reconhecidos, não intensidade do dano, não comprova completude ou qualidade e não é pontuação nem peso do ICEH. As classificações descrevem a natureza do dado, não a gravidade do impacto.</p>'+(audited.length?'<details class="advanced-analysis"><summary>Verificar campos pendentes das fontes</summary>'+(rows||'<p class="muted">Todas as fontes registradas possuem os campos básicos preenchidos.</p>')+'</details>':'<p class="muted">Ainda não há fontes adicionais registradas manualmente. As fontes do catálogo aparecem dentro de cada dossiê.</p>')+'<p class="muted">A lista verifica somente o preenchimento dos metadados. Não comprova autenticidade, qualidade metodológica, independência ou veracidade da fonte. Quantidade de documentos não equivale a força da evidência.</p>';
 }
 renderProjectIntegration();
 renderDiagnosticsPanel();
}
function renderDiagnosticsPanel(){
 const status=document.querySelector("#diagnosticsStatus"),list=document.querySelector("#diagnosticsLog");
 if(!status||!list)return;
 const snapshot=window.AppDiagnostics?.getSnapshot();
 if(!snapshot){status.textContent="Módulo de diagnóstico local indisponível; nenhuma condição saudável foi presumida.";list.textContent="";return;}
 const selfCheck=snapshot.selfCheck;
 const checkLabel=!selfCheck?"Verificação ainda não executada":selfCheck.status==="HEALTHY"?"Verificações locais concluídas sem falha detectada":selfCheck.status==="DEGRADED"?"Verificação degradada: "+selfCheck.failedCount+" item(ns) exigem análise":"Estado de verificação não reconhecido";
 const persistence=snapshot.storageStatus==="LOCAL_DEVICE_ONLY"?"Histórico local neste aparelho":snapshot.storageStatus==="CORRUPT_PRESERVED"?"Histórico local corrompido preservado; novas ocorrências ficam apenas em memória":"Histórico apenas em memória nesta sessão";
 status.textContent=checkLabel+" · "+persistence+". Não é um monitor independente e não executa reparos.";
 list.replaceChildren();
 if(!snapshot.events.length){const empty=document.createElement("p");empty.className="muted";empty.textContent="Nenhum incidente técnico registrado nesta sessão/dispositivo.";list.appendChild(empty);return;}
 for(const event of snapshot.events){const article=document.createElement("article");article.className="record";const title=document.createElement("b");title.textContent=event.code+" · "+event.component;article.appendChild(title);const details=document.createElement("p");details.textContent="ID "+event.id+" · "+event.detectedAt+" · "+event.errorName+" · "+event.status;article.appendChild(details);list.appendChild(article);}
}
function currencyReferenceHtml(indicator){
 if(!indicator||!indicator.currencyCode)return '<p class="muted">Moeda de origem não identificada explicitamente; conversão internacional pendente.</p>';
 const converted=window.CurrencyReference?.convertCurrencyReference(indicator)||[];
 if(!converted.length)return '<p class="muted">Valor original em '+esc(indicator.currencyCode)+'. Equivalentes em USD, EUR e BRL ainda não exibidos: falta taxa histórica com fonte, data e método validados. A moeda original foi preservada.</p>';
 const meta=indicator.currencyReference;
 const values=converted.map(item=>'<li><b>'+item.currency+':</b> '+new Intl.NumberFormat("pt-BR",{style:"currency",currency:item.currency,maximumFractionDigits:2}).format(item.value)+'</li>').join("");
 return '<div class="currency-reference"><b>Equivalentes monetários de referência</b><ul>'+values+'</ul><p class="muted">Taxa de referência: '+esc(meta.rateDate)+' · '+esc(meta.rateSource)+' · '+esc(meta.rateMethod)+'. O valor original em '+esc(indicator.currencyCode)+' permanece preservado.</p></div>';
}
function consequenceComparisonHtml(indicator){
 if(!window.ConsequenceCalculator)return '<p class="muted">Motor de comparação indisponível.</p>';
 const hasBaseline=indicator&&Object.prototype.hasOwnProperty.call(indicator,"baselineValue");
 if(!hasBaseline)return '<div class="notice"><b>Comparação quantitativa:</b> não calculada. O cadastro ainda não fornece uma linha de base explícita para este indicador.</div>';
 const result=window.ConsequenceCalculator.calculateChange({
  baseline:indicator.baselineValue,
  observed:indicator.value,
  unit:indicator.unit,
  baselinePeriod:indicator.baselinePeriod,
  observedPeriod:indicator.period,
  source:indicator.source,
  sourceUrl:indicator.url,
  method:indicator.method,
  limitations:indicator.limitations
 });
 if(result.status!=="CALCULADO")return '<div class="notice"><b>Comparação quantitativa:</b> pendente — '+esc(result.reason)+' . Nenhum valor foi estimado.</div>';
 const fmt=value=>new Intl.NumberFormat("pt-BR",{maximumFractionDigits:4}).format(value);
 const pct=result.percentChange===null?"não calculável (base zero)":fmt(result.percentChange)+"%";
 return '<div class="notice"><b>Variação documentada</b><p>Variação absoluta: '+fmt(result.absoluteChange)+' '+esc(result.unit)+'</p><p>Variação percentual: '+pct+'</p><p>Base: '+esc(result.baselinePeriod)+' · Observação: '+esc(result.observedPeriod)+'</p><p class="muted">Cálculo: observado − base; variação percentual = (observado − base) ÷ base × 100. Não é atribuição causal nem custo total.</p></div>';
}
function catalogDataStatusHtml(data){
 if(!data?.dataStatus)return "";
 const labels={PENDENTE_DE_SERIES:"Série quantitativa pendente",SERIES_PARCIAIS:"Séries parciais — complementação em andamento",INDICADORES_INICIAIS:"Indicadores iniciais — cobertura parcial"};
 return '<div class="notice"><b>Estado da série:</b> '+esc(labels[data.dataStatus]||data.dataStatus)+'<p>'+esc(data.pendingReason||"A cobertura quantitativa ainda está em complementação.")+'</p></div>';
}
function initCalculator(){
 const event=document.querySelector("#calcEvent"),country=document.querySelector("#calcCountry"),results=document.querySelector("#calcResults");if(!event||!country||!results)return;
 const items=window.EVENT_CATALOG||[];event.innerHTML='<option value="">Selecione um acontecimento</option>'+items.map(x=>'<option value="'+esc(x.id)+'">'+esc(x.title)+'</option>').join("");
 function countryList(x){return (x?.countries||[]).filter(v=>window.isCatalogCountryLabel(v));}
 function bullets(arr){return '<ul>'+(arr||[]).map(v=>'<li>'+esc(v)+'</li>').join("")+'</ul>';}
 function draw(){const x=items.find(z=>z.id===event.value),countries=countryList(x);country.innerHTML='<option value="">Selecione um país</option>'+countries.map(v=>'<option value="'+esc(v)+'">'+esc(v)+'</option>').join("");results.innerHTML=x?'<div class="result-intro"><h3>'+esc(x.title)+'</h3><p>'+esc(x.summary||"Consulte as informações registradas para este acontecimento.")+'</p><div class="result-period">Agora escolha o país para ver as consequências documentadas.</div></div>':'<div class="result-intro"><h3>Vamos começar</h3><p>Escolha um acontecimento na primeira lista. Depois, selecione o país que deseja conhecer.</p></div>';const causal=document.querySelector("#causeCatalogResults");if(causal)causal.innerHTML=x?'<article class="record"><h3>'+esc(x.title)+'</h3><h4>Causas documentadas</h4>'+bullets(x.causes)+'<h4>Como os efeitos se espalharam</h4>'+bullets(x.sequence)+'<h4>Consequências investigadas</h4>'+bullets(x.impacts)+'</article>':'<p class="muted">Selecione um acontecimento.</p>';}
 function show(){const x=items.find(z=>z.id===event.value),name=country.value;if(!x||!name){draw();return;}const d=x.countryData?.[name],indicators=d?.indicators||[];const fmt=n=>typeof n==="number"?new Intl.NumberFormat("pt-BR",{maximumFractionDigits:1}).format(n):esc(n);
 const cards=indicators.map(i=>'<article class="indicator-card"><span>'+esc(i.name)+'</span><strong>'+(typeof i.value==="number"&&i.value<0?"−":"")+fmt(typeof i.value==="number"?Math.abs(i.value):i.value)+esc(i.unit)+'</strong><small>'+esc(i.period||"Período não informado")+'</small></article>').join("");
 const details=indicators.map((i,index)=>{const slug=String(i.name||"indicador").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");const traceId="IND-"+x.id+"-"+slug+"-"+(index+1);const href=safeHref(i.url);const sourceLink=href?'<a href="'+esc(href)+'" target="_blank" rel="noopener noreferrer">'+esc(i.source||"Abrir referência")+'</a>':esc(i.source||"Fonte não informada");return '<article class="record trace-record"><h4>'+esc(i.name)+'</h4><p><b>ID do indicador:</b> <code>'+esc(traceId)+'</code></p><p><b>Valor original registrado:</b> '+(typeof i.value==="number"?fmt(i.value):esc(i.value))+esc(i.unit)+'</p>'+currencyReferenceHtml(i)+consequenceComparisonHtml(i)+'<p><b>País:</b> '+esc(name)+'</p><p><b>Período:</b> '+esc(i.period||"Não informado")+'</p><p><b>Como interpretar:</b> '+esc(i.method||"Método não documentado")+'</p><p><b>Classificação do dado:</b> '+esc(i.classification||"Não declarada no cadastro")+'</p><p><b>Limitações e ressalvas:</b> '+esc(i.limitations||"Limitações específicas ainda não documentadas.")+'</p><p><b>Fonte de referência cadastrada:</b> '+sourceLink+'</p><p><b>Estado da rastreabilidade:</b> Referência cadastrada; transformação detalhada e linhagem documental ainda não registradas neste indicador.</p><p class="muted">A presença de um link identifica uma referência indicada no catálogo; não comprova, por si só, acesso, autenticidade, independência ou validação do conteúdo.</p></article>';}).join("");
 results.innerHTML='<div class="result-intro"><h3>'+esc(x.title)+' — '+esc(name)+'</h3><p>'+esc(x.summary||"Este acontecimento tem informações registradas no catálogo.")+'</p><div class="result-period"><b>Período nacional:</b> '+esc(d?.period||"Período específico deste país ainda não consolidado")+'</div></div>'+catalogDataStatusHtml(d)+(indicators.length?'<h4>O que os dados mostram</h4><div class="indicator-grid">'+cards+'</div><p class="muted">Os números representam indicadores específicos. Eles não são, por si só, o custo total do acontecimento.</p>':'<div class="no-data"><b>Os dados deste país ainda estão sendo completados.</b><br>Já temos o contexto do acontecimento, mas ainda não há indicadores nacionais validados nesta ficha. Nenhum valor será inventado ou preenchido como zero.</div>')+'<details class="advanced-analysis"><summary>Ver causas, impactos, fontes e detalhes</summary><h4>O que levou ao acontecimento?</h4>'+bullets(x.causes)+'<h4>Como as consequências se espalharam?</h4>'+bullets(x.sequence)+'<h4>Quais áreas foram afetadas?</h4>'+bullets(x.impacts)+'<h4>Dados e fontes utilizados</h4>'+(details||'<p class="muted">Não há série estatística nacional validada nesta ficha.</p>')+'<h4>Contexto e cronologia geral</h4><ol class="event-timeline">'+(x.timeline||[]).map(t=>'<li><b>'+esc(t[0])+'</b><span>'+esc(t[1])+'</span></li>').join("")+'</ol><p class="muted">O período mundial não é automaticamente atribuído ao país. Duração, contração e recuperação nacionais exigem séries próprias. Dados ausentes permanecem identificados como pendentes.</p></details>';}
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
document.querySelector("#eventForm").addEventListener("submit",e=>{e.preventDefault();if(!canMutate())return;const form=e.currentTarget,x=formData(form);db.events.push({...x,status:x.status||"Em investigação",id:id(),createdAt:new Date().toISOString()});if(save())form.reset()});
const sourceForm=document.querySelector("#sourceForm");
if(sourceForm)sourceForm.addEventListener("submit",e=>{
 e.preventDefault();if(!canMutate())return;
 const form=e.currentTarget,x=formData(form),url=safeHref(x.url);
 if(!url){alert("A fonte SRC exige uma URL HTTP(S) válida e sem credenciais.");return;}
 const record={...x,url,id:id(),createdAt:new Date().toISOString()};
 try{validateBackupData({...db,sources:[...(db.sources||[]),record]});}
 catch(error){alert("Fonte SRC recusada: "+error.message);return;}
 db.sources.push(record);
 if(save()){form.reset();const status=document.querySelector("#sourceStatus");if(status)status.textContent="Fonte SRC cadastrada. Ainda não é uma evidência nem valida qualquer indicador.";}
});
document.querySelector("#evidenceForm").addEventListener("submit",e=>{
 e.preventDefault();if(!canMutate())return;
 const form=e.currentTarget,x=formData(form),source=findUniqueById(db.sources,x.sourceId);
 if(!source){alert("Selecione uma única fonte SRC cadastrada e íntegra.");return;}
 const record={...x,sourceId:source.id,id:id(),createdAt:new Date().toISOString()};
 try{validateBackupData({...db,evidences:[...(db.evidences||[]),record]});}
 catch(error){alert("Evidência EVD recusada: "+error.message);return;}
 db.evidences.push(record);
 if(save()){form.reset();const status=document.querySelector("#evidenceStatus");if(status)status.textContent="Evidência EVD cadastrada e vinculada à SRC "+source.id+"; a classificação não significa validação metodológica.";}
});

 const agentForm=document.querySelector("#agentForm");
 if(agentForm)agentForm.addEventListener("submit",e=>{
  e.preventDefault();if(!canMutate())return;
  const form=e.currentTarget,x=formData(form);
  const record={...x,id:id(),createdAt:new Date().toISOString()};
  try{validateBackupData({...db,agents:[...(db.agents||[]),record]});}
  catch(error){alert("Cadastro de agente recusado: "+error.message);return;}
  db.agents.push(record);
  if(save()){form.reset();const status=document.querySelector("#agentStatus");if(status)status.textContent="Agente cadastrado. A identificação não implica responsabilidade."; }
 });
 const associationForm=document.querySelector("#evidenceAgentLinkForm");
 let editingEvidenceAgentLinkId=null;
 const cancelAssociationEdit=()=>{
  editingEvidenceAgentLinkId=null;
  associationForm?.reset();
  const submit=associationForm?.querySelector('button[type="submit"]');
  if(submit)submit.textContent="Salvar vínculo EVD–AGENTE";
  const cancel=associationForm?.querySelector('[data-cancel-association-edit]');
  if(cancel)cancel.hidden=true;
 };
 if(associationForm)associationForm.addEventListener("submit",e=>{
  e.preventDefault();if(!canMutate())return;
  const form=e.currentTarget,x=formData(form);
  const evidence=findUniqueById(db.evidences,x.evidenceId),agent=findUniqueById(db.agents,x.agentId);
  if(!evidence||!findUniqueById(db.sources,evidence.sourceId)||!agent){alert("Selecione uma EVD com SRC íntegra e um agente único cadastrado.");return;}
  const existing=editingEvidenceAgentLinkId?findUniqueById(db.evidenceAgentLinks,editingEvidenceAgentLinkId):null;
  if(editingEvidenceAgentLinkId&&!existing){alert("O vínculo em edição não existe ou está duplicado. Nenhuma alteração foi salva.");cancelAssociationEdit();return;}
  const sourceStatusRawChanged=!!existing&&Object.prototype.hasOwnProperty.call(x,"sourceStatusRaw")&&x.sourceStatusRaw!==existing.sourceStatusRaw;
  const mappingMetadata=existing?.statusMappingApproved===true&&(x.status!==existing.status||sourceStatusRawChanged)?{statusMappingApproved:false,statusMappingVersion:null}:{};
  const record={...(existing||{}),...mappingMetadata,...x,eventId:evidence.eventId||"",validated:false,causalAttribution:false,legalResponsibility:false,
   id:existing?existing.id:id(),createdAt:existing?existing.createdAt:new Date().toISOString()};
  const nextLinks=(db.evidenceAgentLinks||[]).map(item=>item.id===record.id?record:item);
  if(!existing)nextLinks.push(record);
  try{validateBackupData({...db,evidenceAgentLinks:nextLinks});}
  catch(error){alert("Vínculo EVD–AGENTE recusado: "+error.message);return;}
  db.evidenceAgentLinks=nextLinks;
  if(save()){cancelAssociationEdit();const status=document.querySelector("#associationStatus");if(status)status.textContent=existing?"Vínculo atualizado; ID e data de criação preservados. Nenhuma atribuição causal ou jurídica foi criada.":"Vínculo salvo como registro documental. Não houve atribuição causal ou jurídica.";}
 });
 associationForm?.querySelector('[data-cancel-association-edit]')?.addEventListener("click",cancelAssociationEdit);
 document.addEventListener("click",e=>{
  const button=e.target.closest("[data-edit-evidence-agent-link]");
  if(!button)return;
  if(!canMutate())return;
  const link=findUniqueById(db.evidenceAgentLinks,button.dataset.id);
  if(!link){alert("Vínculo ausente ou ambíguo; edição bloqueada.");return;}
  const form=document.querySelector("#evidenceAgentLinkForm");
  for(const field of ["evidenceId","agentId","relationType","role","period","locator","status","notes"]){
   const input=form?.elements.namedItem(field);if(input)input.value=link[field]||"";
  }
  editingEvidenceAgentLinkId=link.id;
  const submit=form?.querySelector('button[type="submit"]');if(submit)submit.textContent="Salvar alterações do vínculo";
  const cancel=form?.querySelector('[data-cancel-association-edit]');if(cancel)cancel.hidden=false;
  document.querySelector("#associationStatus").textContent="Editando vínculo "+link.id+". O registro original será substituído somente após validação integral.";
  form?.scrollIntoView({behavior:"smooth",block:"start"});
 });
 const impactForm=document.querySelector("#impactRecordForm");
 if(impactForm)impactForm.addEventListener("submit",e=>{
  e.preventDefault();if(!canMutate())return;
  const form=e.currentTarget,x=formData(form);
  if(!findEvent(x.eventId)){alert("Selecione um acontecimento do catálogo ou um acontecimento salvo.");return;}
  x.value=x.value===""?NaN:Number(x.value);
  const check=window.ImpactCostIntegrity.assess(x);
  if(check.status!=="COMPLETO_PARA_REVISAO"){alert("Registro não aceito: confira valor, categoria, fonte e campos obrigatórios.");return;}
  db.impacts.push({...x,id:id(),createdAt:new Date().toISOString(),validated:false});
  if(save()){form.reset();const status=document.querySelector("#impactRecordStatus");if(status)status.textContent="Registro salvo para revisão documental. Nenhum total foi calculado.";}
 });
 const causalForm=document.querySelector("#causalRecordForm");
 if(causalForm)causalForm.addEventListener("submit",e=>{
  e.preventDefault();if(!canMutate())return;
  const form=e.currentTarget,x=formData(form);
  if(!findEvent(x.eventId)){alert("Selecione um acontecimento do catálogo ou um acontecimento salvo antes de registrar a relação causal.");return;}
  const check=window.CausalRecordIntegrity.assess(x);
  db.causes.push({...x,status:check.status==="COMPLETO_PARA_REVISAO"?"Completo para revisão":"Pendente de evidências",id:id(),createdAt:new Date().toISOString(),validated:false});
  if(save()){form.reset();const status=document.querySelector("#causalRecordStatus");if(status)status.textContent="Registro salvo. "+(check.readyForReview?"Campos completos para revisão humana; ainda não validado.":"Registro salvo como pendente. Complete os campos faltantes em uma nova revisão.");}
 });


 const icehCandidateForm=document.querySelector("#icehCandidateForm");
 if(icehCandidateForm)icehCandidateForm.addEventListener("submit",e=>{
  e.preventDefault();if(!canMutate())return;
  const form=e.currentTarget,x=formData(form),raw=String(x.value||"").trim(),value=raw?Number(raw):NaN;
  if(!findEvent(x.eventId)){alert("Selecione um acontecimento válido para esta entrada ICEH.");return;}
  if(!raw||!Number.isFinite(value)){alert("Informe um valor numérico explícito; ausência não será convertida em zero.");return;}
  const linkedEvidence=findUniqueById(db.evidences,x.evidenceId);
  if(!linkedEvidence){alert("Selecione uma evidência EVD única já cadastrada.");return;}
  const linkedSource=findUniqueById(db.sources,linkedEvidence.sourceId);
  if(!linkedSource){alert("A evidência selecionada não possui uma única fonte SRC canônica vinculada.");return;}
  if(!linkedEvidence.title||!linkedEvidence.claim||!linkedEvidence.locator||!linkedEvidence.dataClass){
   alert("Complete e confira os metadados da evidência EVD antes de criar o vínculo.");return;
  }
  const sourceUrl=safeHref(linkedSource.url),candidateUrl=safeHref(x.sourceUrl);
  if(!sourceUrl||!candidateUrl||sourceUrl!==candidateUrl){alert("A URL candidata deve corresponder exatamente à URL da fonte SRC vinculada à evidência.");return;}
  if(linkedEvidence.eventId&&linkedEvidence.eventId!==x.eventId){alert("A evidência EVD está vinculada a outro acontecimento. Escolha uma evidência compatível.");return;}
  const record={...x,id:id(),value,sourceId:linkedSource.id,evidenceId:linkedEvidence.id,normalizationReference:String(x.normalizationReference||""),normalized:false,validation:"Pendente",status:"PENDENTE_RECONCILIACAO",validated:false,createdAt:new Date().toISOString()};
  try{validateBackupData({...db,icehCandidates:[...(db.icehCandidates||[]),record]});}
  catch(error){alert("Entrada candidata recusada: "+error.message);return;}
  db.icehCandidates.push(record);
  if(save()){form.reset();const status=document.querySelector("#icehCandidateStatus");if(status)status.textContent="Entrada registrada como candidata pendente. A regra oficial ainda não foi reconciliada; nenhum score foi liberado.";}
 });
 document.querySelector("#icehCandidateContext")?.addEventListener("change",()=>{initIcehIntegrity();renderDashboard();});
document.addEventListener("click",e=>{
 const b=e.target.closest("[data-delete]");if(!b)return;if(!canMutate())return;
 const type=b.dataset.delete,k={event:"events",source:"sources",evidence:"evidences",agent:"agents",evidenceAgentLink:"evidenceAgentLinks",cause:"causes",impact:"impacts",assessment:"assessments",study:"countryStudies",icehCandidate:"icehCandidates"}[type];
 if(!k){console.warn("Tipo de registro não reconhecido:",type);return;}
 const recordId=b.dataset.id;
 if(type==="event"){
  const event=db.events.find(x=>x.id===recordId);
  const related=[...(db.evidences||[]),...(db.evidenceAgentLinks||[]),...(db.causes||[]),...(db.impacts||[]),...(db.assessments||[]),...(db.icehCandidates||[])].filter(x=>x.eventId===recordId).length;
  const relatedStudies=event?.catalogId?(db.countryStudies||[]).filter(x=>x.catalogId===event.catalogId).length:0;
  if(related||relatedStudies){alert("Este acontecimento possui "+related+" registro(s) vinculado(s) e "+relatedStudies+" ficha(s) nacional(is) associada(s). Para preservar a rastreabilidade, exclua ou reassocie os registros dependentes antes de excluir o acontecimento.");return;}
 }
 if(type==="agent"&&(db.evidenceAgentLinks||[]).some(x=>x.agentId===recordId)){alert("Este agente possui vínculo(s) EVD–AGENTE. Exclua ou reassocie os vínculos antes de excluir o agente.");return;}
 if(type==="evidence"&&(db.evidenceAgentLinks||[]).some(x=>x.evidenceId===recordId)){alert("Esta EVD possui vínculo(s) com agentes. Exclua ou reassocie os vínculos antes de excluir a evidência.");return;}
 if(type==="source"&&(db.evidences||[]).some(x=>x.sourceId===recordId)){alert("Esta SRC possui evidência(s) EVD vinculada(s). Reassocie ou arquive as evidências antes de excluir a fonte.");return;}
 if(type==="evidence"&&(db.icehCandidates||[]).some(x=>x.evidenceId===recordId)){alert("Esta EVD está vinculada a uma entrada candidata ICEH. Reassocie ou arquive os candidatos antes de excluir a evidência.");return;}
 if(confirm("Excluir este registro?")){db[k]=db[k].filter(x=>x.id!==recordId);save();}
});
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
  const structural=/^(Lista inválida|Registro inválido|Identificador duplicado|Registro vinculado|Ficha nacional|País da ficha|Vínculo EVD-AGENTE|Campo obrigatório ausente em vínculo EVD-AGENTE|Status inválido em vínculo EVD-AGENTE)/.test(error.message||"");
  const reason=known.includes(error.message)||structural?error.message:"arquivo inválido ou danificado";
  msg.textContent="Não foi possível importar: "+reason+".";
  console.error(error);
 }
 e.target.value="";
});

function catalogPeriodFor(eventId){
 const ev=findEvent(eventId);if(!ev)return "";
 const source=(window.EVENT_CATALOG||[]).find(item=>item.id===eventId||item.id===ev.catalogId);
 return source?.period||[ev.start,ev.end].filter(Boolean).join("–")||"";
}
function syncEventPeriod(selectId,inputId){
 const select=document.getElementById(selectId),input=document.getElementById(inputId);if(!select||!input)return;
 const update=()=>{
  const period=catalogPeriodFor(select.value);
  const autoValue=input.dataset.autofilledValue;
  const canAutofill=!input.value.trim()||(input.dataset.autofilled==="true"&&input.value===autoValue);
  if(period&&canAutofill){input.value=period;input.dataset.autofilled="true";input.dataset.autofilledValue=period;}
  else if(!period&&input.dataset.autofilled==="true"&&input.value===autoValue){input.value="";delete input.dataset.autofilled;delete input.dataset.autofilledValue;}
 };
 input.addEventListener("input",()=>{if(input.value!==input.dataset.autofilledValue){delete input.dataset.autofilled;delete input.dataset.autofilledValue;}});
 select.addEventListener("change",update);update();
}
syncEventPeriod("impactEvent","impactPeriod");
syncEventPeriod("causalEvent","causalPeriod");
syncEventPeriod("assessmentEvent","assessmentPeriod");
const WORLD_COUNTRIES=["Afeganistão","África do Sul","Albânia","Alemanha","Andorra","Angola","Antígua e Barbuda","Arábia Saudita","Argélia","Argentina","Armênia","Austrália","Áustria","Azerbaijão","Bahamas","Bangladesh","Barbados","Barein","Belarus","Bélgica","Belize","Benim","Bolívia","Bósnia e Herzegovina","Botsuana","Brasil","Brunei","Bulgária","Burkina Faso","Burundi","Butão","Cabo Verde","Camarões","Camboja","Canadá","Catar","Cazaquistão","Chade","Chile","China","Chipre","Colômbia","Comores","Congo","Coreia do Norte","Coreia do Sul","Costa do Marfim","Costa Rica","Croácia","Cuba","Dinamarca","Djibuti","Dominica","Egito","El Salvador","Emirados Árabes Unidos","Equador","Eritreia","Eslováquia","Eslovênia","Espanha","Estados Unidos","Estônia","Eswatini","Etiópia","Fiji","Filipinas","Finlândia","França","Gabão","Gâmbia","Gana","Geórgia","Granada","Grécia","Guatemala","Guiana","Guiné","Guiné-Bissau","Guiné Equatorial","Haiti","Honduras","Hungria","Iêmen","Ilhas Marshall","Ilhas Salomão","Índia","Indonésia","Irã","Iraque","Irlanda","Islândia","Israel","Itália","Jamaica","Japão","Jordânia","Kiribati","Kosovo","Kuwait","Laos","Lesoto","Letônia","Líbano","Libéria","Líbia","Liechtenstein","Lituânia","Luxemburgo","Macedônia do Norte","Madagascar","Malásia","Malaui","Maldivas","Mali","Malta","Marrocos","Maurício","Mauritânia","México","Micronésia","Moçambique","Moldávia","Mônaco","Mongólia","Montenegro","Myanmar","Namíbia","Nauru","Nepal","Nicarágua","Níger","Nigéria","Noruega","Nova Zelândia","Omã","Países Baixos","Palau","Palestina","Panamá","Papua-Nova Guiné","Paquistão","Paraguai","Peru","Polônia","Portugal","Quênia","Quirguistão","Reino Unido","República Centro-Africana","República Democrática do Congo","República Dominicana","República Tcheca","Romênia","Ruanda","Rússia","Samoa","San Marino","Santa Lúcia","São Cristóvão e Névis","São Tomé e Príncipe","São Vicente e Granadinas","Senegal","Serra Leoa","Sérvia","Seicheles","Singapura","Síria","Somália","Sri Lanka","Sudão","Sudão do Sul","Suécia","Suíça","Suriname","Tailândia","Taiwan","Tajiquistão","Tanzânia","Timor-Leste","Togo","Tonga","Trinidad e Tobago","Tunísia","Turcomenistão","Turquia","Tuvalu","Ucrânia","Uganda","Uruguai","Uzbequistão","Vanuatu","Vaticano","Venezuela","Vietnã","Zâmbia","Zimbábue"];
function initCatalog(){
 const list=document.querySelector("#catalogList"),detail=document.querySelector("#catalogDetail"),search=document.querySelector("#catalogSearch"),category=document.querySelector("#catalogCategory"),country=document.querySelector("#catalogCountry"),period=document.querySelector("#catalogPeriod"),count=document.querySelector("#catalogCount");
 if(!list||!window.EVENT_CATALOG)return;
 const catalogHistoricalLabels=EVENT_CATALOG.flatMap(x=>(x.countries||[]).filter(window.isCatalogCountryLabel));
 const allCountries=[...new Set([...WORLD_COUNTRIES,...catalogHistoricalLabels])].sort((a,b)=>a.localeCompare(b,"pt-BR"));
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
   '<form id="catalogEvidenceForm" class="module"><label>Nome do documento ou série<input name="title" required placeholder="Ex.: Contas Nacionais Trimestrais — 2008 a 2009"></label><label>Instituição ou responsável<input name="responsible" required placeholder="Ex.: IBGE, Banco Central, FMI"></label><label>Tipo de fonte<select name="kind" required><option>Fonte primária</option><option>Documento oficial</option><option>Série estatística</option><option>Fonte secundária</option></select></label><label>Link oficial da fonte<input name="url" type="url" required placeholder="https://"></label><label>Localizador institucional<input name="sourceLocator" required placeholder="Identificador da série, catálogo ou seção"></label><label>Período/data<input name="period" placeholder="Ex.: 2007–2010"></label><label>O que esta evidência sustenta?<textarea name="claim" rows="2" required placeholder="Afirmação delimitada sustentada pelo documento."></textarea></label><label>Localizador da evidência<input name="locator" required placeholder="Página, tabela, linha, célula ou seção"></label><label>Classificação epistemológica<select name="dataClass" required><option value="observed">Observado</option><option value="derived">Derivado</option><option value="proxy_estimate">Proxy/estimativa</option><option value="projection">Projeção</option><option value="hypothesis">Hipótese</option><option value="pending">Pendente</option><option value="inconclusive">Inconclusivo</option></select></label><button class="primary" type="submit">Salvar SRC e EVD neste evento</button></form><div id="catalogEventEvidenceList" class="records"></div>';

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
   const indicatorsHtml=indicators.length?indicators.map(i=>{const href=safeHref(i.url);return '<article class="record"><b>'+esc(i.name)+'</b><p><strong>'+esc(i.value)+esc(i.unit)+'</strong> · '+esc(i.period)+'</p><p>'+esc(i.method)+'</p><p>'+(href?'<a href="'+esc(href)+'" target="_blank" rel="noopener noreferrer">'+esc(i.source)+'</a>':esc(i.source||"Fonte sem link permitido"))+'</p></article>'}).join(""):'<div class="notice"><b>Série nacional ainda não incorporada</b><p>O país foi registrado e a ficha foi preenchida com as informações gerais já disponíveis sobre o acontecimento. Não é necessário digitar descrição, datas ou custos. A série nacional será acrescentada quando houver fonte verificável.</p></div>';
   const coverageLabels={macroeconomia:"PIB, produto e produção",emprego_renda:"Emprego, salários e renda",comercio:"Comércio e fluxos externos",financeiro:"Crédito, bancos, juros, câmbio e dívida",social_humano:"Consequências humanas e sociais",custos_danos:"Custos, danos e perdas",recuperacao:"Recuperação e reconstrução"};
   const coverageDefs=window.CATALOG_INDICATOR_CATEGORIES||{};
   const coverageEntries=Object.entries(coverageDefs);
   const coveredAreas=coverageEntries.filter(([key,re])=>indicators.some(i=>{re.lastIndex=0;return re.test(String(i.name||""));})).map(([key])=>key);
   const visibleAreas=Object.keys(coverageLabels).filter(key=>coverageEntries.some(([k])=>k===key));
   const coverageHtml='<h4>Auditoria de cobertura desta ficha</h4><p class="muted">'+coveredAreas.length+' de '+visibleAreas.length+' áreas identificadas pelos nomes dos indicadores.</p><ul>'+visibleAreas.map(key=>'<li>'+esc(coverageLabels[key])+' — <b>'+(coveredAreas.includes(key)?'indicador localizado':'não identificado na ficha')+'</b></li>').join("")+'</ul><p class="muted">“Não identificado” significa que ainda não há indicador reconhecido nesta categoria pelo catálogo; não significa resultado zero. A classificação é uma triagem automática pelo nome e exige conferência documental.</p>';

   studyBox.innerHTML='<h4>'+esc(x.title)+' — '+esc(countryName)+'</h4><div class="dossier-grid"><div><span>PAÍS</span><b>'+esc(countryName)+'</b></div><div><span>PERÍODO NACIONAL</span><b>'+esc(data?.period||"Não consolidado") +'</b></div><div><span>INÍCIO NACIONAL</span><b>'+esc(data?.startYear||"Não consolidado")+'</b></div><div><span>FIM NACIONAL</span><b>'+esc(data?.endYear||"Não consolidado")+'</b></div></div>'+catalogDataStatusHtml(data)+'<h4>Contexto e cronologia geral do acontecimento (não equivale à cronologia nacional)</h4><ol class="event-timeline">'+timelineHtml+'</ol><h4>Causas já registradas</h4>'+bullet(x.causes)+'<h4>Propagação das consequências</h4>'+bullet(x.sequence)+'<h4>Impactos a verificar neste país</h4>'+bullet(x.impacts)+coverageHtml+'<h4>Indicadores nacionais disponíveis</h4>'+indicatorsHtml+'<p class="muted">Ficha salva no Painel Integrado. O período mundial é apenas referência: a duração nacional, a contração e a recuperação serão preenchidas pelo sistema quando as séries específicas forem documentadas. Não se confunde indicador com custo total nem com ICEH.</p>';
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
   if(box)box.innerHTML=rows.length?'<h4>Evidências deste evento</h4>'+rows.map(e=>{
    const source=findUniqueById(db.sources,e.sourceId);
    const href=source?safeHref(source.url):"";
    const provenance=source?"SRC "+source.id+" · "+(source.title||"Fonte"):"EVD legado sem vínculo SRC";
    return '<article class="record"><b>'+esc(e.title)+'</b><p>'+esc([provenance,e.dataClass,e.period,e.claim,e.locator].filter(Boolean).join(" · "))+'</p>'+(href?'<a href="'+esc(href)+'" target="_blank" rel="noopener noreferrer">Abrir fonte ↗</a>':'')+'</article>';
   }).join(""):'<p class="muted">Nenhuma evidência EVD registrada neste evento.</p>';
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
   if(!canMutate())return;
   const saved=ensureCatalogEvent();
   if(!saved)return;
   const form=e.currentTarget,xRecord=formData(form),url=safeHref(xRecord.url);
   if(!url){alert("A fonte SRC precisa de uma URL HTTP(S) válida e sem credenciais.");return;}
   const source={id:id(),title:xRecord.title,kind:xRecord.kind,responsible:xRecord.responsible,
    url,locator:xRecord.sourceLocator,period:xRecord.period||"",notes:"",createdAt:new Date().toISOString()};
   const evidence={id:id(),sourceId:source.id,title:xRecord.title,claim:xRecord.claim,
    locator:xRecord.locator,dataClass:xRecord.dataClass,eventId:saved.id,period:xRecord.period||"",
    notes:"",catalogId:x.id,createdAt:new Date().toISOString()};
   try{validateBackupData({...db,sources:[...(db.sources||[]),source],evidences:[...(db.evidences||[]),evidence]});}
   catch(error){alert("Registro SRC/EVD recusado: "+error.message);return;}
   db.sources.push(source);db.evidences.push(evidence);
   if(save()){form.reset();drawCatalogEvidence();}
   else drawCatalogEvidence();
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



function buildIcehMasterTableForSelectedContext(){
 const context=selectedIcehCandidateContext();
 const candidates=context?(db.icehCandidates||[]).filter(row=>icehCandidateContextKey(row)===JSON.stringify(context)):[];
 const workspace=window.ProjectIntegratedCore.emptyWorkspace();
 const classMap={observado:"observed",derivado:"derived",estimativa:"proxy_estimate",proxy:"proxy_estimate"};
 const uniqueSources=(db.sources||[]).filter(source=>source&&findUniqueById(db.sources,source.id)===source&&source.title&&source.kind&&source.responsible&&source.locator&&safeHref(source.url));
 const uniqueSourceIds=new Set(uniqueSources.map(source=>source.id));
 workspace.sources=uniqueSources.map(source=>({...source,url:safeHref(source.url)}));
 const uniqueEvidence=(db.evidences||[]).filter(evidence=>{
  const source=findUniqueById(db.sources,evidence?.sourceId);
  return evidence&&findUniqueById(db.evidences,evidence.id)===evidence&&!!source&&uniqueSourceIds.has(source.id)&&
   evidence.title&&evidence.claim&&evidence.locator&&evidence.dataClass;
 });
 workspace.evidences=uniqueEvidence.map(evidence=>({...evidence}));
 for(const row of candidates){
  const linkedEvidence=findUniqueById(db.evidences,row.evidenceId);
  const linkedSource=linkedEvidence?findUniqueById(db.sources,linkedEvidence.sourceId):null;
  const canonical=!!linkedEvidence&&!!linkedSource&&row.sourceId===linkedSource.id&&
   linkedEvidence.sourceId===linkedSource.id&&uniqueSourceIds.has(linkedSource.id);
  const sourceId=canonical?linkedSource.id:null;
  const evidenceId=canonical?linkedEvidence.id:null;
  const dataClass=classMap[String(row.classification||"").toLocaleLowerCase("pt-BR")]||"pending";
  workspace.icehInputs.push({
   id:row.id,componentId:row.componentId,
   value:typeof row.value==="number"&&Number.isFinite(row.value)?row.value:null,
   valueBasis:row.normalized===true&&row.valueBasis==="normalized"?"normalized":null,status:"candidate",sourceId,
   sourceTitle:canonical?(linkedSource.responsible||linkedSource.title):String(row.source||"").trim()||null,
   sourceUrl:canonical?safeHref(linkedSource.url):safeHref(row.sourceUrl)||null,evidenceId,
   evidenceTitle:canonical?linkedEvidence.title:null,
   originalEvidenceId:linkedEvidence?.id||row.evidenceId||null,
   evidenceLocator:row.evidence||linkedEvidence?.locator||null,unit:row.unit||null,period:row.period||null,
   method:row.method||null,dataClass,
   specificationVersion:row.approvalVersion||null,
   normalizationVersion:row.normalizationReference||row.approvalVersion||null,
   definitionApproved:false
  });
 }
 const master=window.ICEHIntegrity?.getTrustedMasterReference?.();
 const specification=window.ICEHIntegrity?.getSpecification?.()||{};
 const methodology={approved:!!master&&specification.calculationEnabled===true,version:master?.version||master?.masterVersion||"ICEH-MESTRE-1.0",specificationId:specification.specificationId||null,componentSpecifications:specification.componentSpecifications||[],preliminaryResults:specification.preliminaryResults||[],preliminarySource:specification.preliminarySource||null,preliminaryContext:specification.preliminarySource?{eventTitle:specification.preliminarySource.eventTitle||null,country:specification.preliminarySource.country||null,period:specification.preliminarySource.period||null}:null,candidateContext:context?{eventTitle:findEvent(context[0])?.title||context[0],eventId:context[0],country:context[1],period:context[2]}:null};
 return window.ProjectIntegratedCore.buildIcehMasterResultsTable(workspace,methodology);
}
function renderIcehMasterResults(){
 const panel=document.querySelector("#icehMasterResults");
 if(!panel||!window.ProjectIntegratedCore?.buildIcehMasterResultsTable)return;
 try{
  const context=selectedIcehCandidateContext();
  const table=buildIcehMasterTableForSelectedContext();
  const event=context?findEvent(context[0]):null;
  const contextLabel=context?((event?.title||"Acontecimento não localizado")+" · "+context[1]+" · "+context[2]):"Nenhum contexto selecionado";
  const preliminaryContext=table.preliminaryContext;
  const preliminaryContextLabel=preliminaryContext?[preliminaryContext.eventTitle,preliminaryContext.country,preliminaryContext.period].filter(Boolean).join(" · "):"Contexto histórico não identificado";
  const fmt=value=>value===null||value===undefined?"—":new Intl.NumberFormat("pt-BR",{maximumFractionDigits:8}).format(value);
  const classLabel={observed:"Observado",derived:"Derivado",proxy_estimate:"Estimativa/proxy",pending:"Classificação pendente"};
  const statusLabel={missing:"Sem registro",value_missing:"Valor ausente",present_blocked:"Registrado · bloqueado",included:"Incluído no cálculo"};
  const rows=table.rows.map(row=>{
   const weight=row.block==="R"?"10%":"1/12 (8,333…%)";
   const provenance=[row.sourceTitle?esc(row.sourceTitle):"Fonte pendente",row.sourceUrl?'<a href="'+esc(safeHref(row.sourceUrl))+'" target="_blank" rel="noopener noreferrer">abrir fonte</a>':"URL não disponível",row.sourceId?"Fonte ID "+esc(row.sourceId):"ID da fonte pendente",row.evidenceId?"Evidência ID "+esc(row.evidenceId):"ID da evidência pendente",row.evidenceTitle?esc(row.evidenceTitle):"Evidência pendente",row.evidenceLocator?esc(row.evidenceLocator):"localizador pendente",row.evidenceReferenceId?"ID "+esc(row.evidenceReferenceId):"ID documental pendente"].join(" · ");
   const preliminary=row.preliminaryResult?'<b>'+esc(row.preliminaryResult)+'</b><br><span class="muted">PRELIMINAR · NÃO VALIDADO</span><br>'+esc(row.preliminaryDescription||"")+'<br><b>Limitações:</b> '+esc(row.preliminaryLimitations||"")+'<br><b>Referência:</b> '+esc(row.preliminarySourceId||"")+" · "+(row.preliminarySourceUrl?'<a href="'+esc(safeHref(row.preliminarySourceUrl))+'" target="_blank" rel="noopener noreferrer">'+esc(row.preliminarySourceTitle||"Abrir matriz de rastreabilidade")+'</a>':esc(row.preliminarySourceTitle||"Matriz não localizada")):"—";
   return '<tr><th scope="row">'+esc(row.componentId)+'</th><td>'+weight+'</td><td>'+fmt(row.resultValue)+'</td><td>'+preliminary+'</td><td>'+esc(row.unit||"—")+'</td><td>'+esc(row.period||"—")+'</td><td>'+esc(row.method||"Método pendente")+' · Base: '+esc(row.valueBasis||"não informada")+' · Especificação: '+esc(row.specificationVersion||"—")+' · Normalização: '+esc(row.normalizationVersion||"—")+'</td><td>'+provenance+'</td><td>'+esc(classLabel[row.dataClass]||"—")+'</td><td>'+esc(statusLabel[row.status]||row.status)+'</td><td>'+fmt(row.weightedContribution)+'</td></tr>';
  }).join("");
  const aggregate=table.calculationStatus==="calculated_in_controlled_run"
   ?'<p><b>R:</b> '+fmt(table.aggregate.R)+' · <b>F:</b> '+fmt(table.aggregate.F)+' · <b>ICEH:</b> '+fmt(table.aggregate.ICEH)+'</p>'
   :'<p class="notice"><b>Agregado bloqueado.</b> R, F, ICEH e contribuições ponderadas permanecem ausentes; nenhum valor faltante foi convertido em zero ou teve peso redistribuído.</p>';
  const blockers=table.blockers.length?'<details class="advanced-analysis"><summary>Bloqueios do mecanismo ('+table.blockers.length+')</summary><ul>'+table.blockers.map(item=>'<li>'+esc(item)+'</li>').join("")+'</ul></details>':'<p class="muted">Nenhum bloqueio informado pelo mecanismo.</p>';
  panel.innerHTML='<h3>Tabela-Mestre de Resultados ICEH</h3><p><button type="button" id="icehMasterExportCsv">Exportar tabela completa em CSV</button></p><p><b>Contexto dos candidatos:</b> '+esc(contextLabel)+'</p><p><b>Contexto dos preliminares históricos:</b> '+esc(preliminaryContextLabel)+'</p><p><b>Origem:</b> mecanismo ProjectIntegratedCore · <b>Componentes:</b> '+esc(table.componentCountPresent)+' de 11 · <b>Estado:</b> '+esc(table.calculationStatus)+'</p><p class="muted">Os valores apresentados são registros candidatos preservados do contexto selecionado. Eles não são normalizados nem validados por esta visualização. Resultados preliminares históricos permanecem em seção separada e não são somados a esta tabela.</p>'+aggregate+'<div class="table-scroll" role="region" aria-label="Tabela-mestre de resultados ICEH" tabindex="0"><table class="iceh-table"><thead><tr><th>Componente</th><th>Peso no total</th><th>Valor candidato registrado</th><th>Resultado histórico preliminar (não validado)</th><th>Unidade</th><th>Período</th><th>Método, base e versões</th><th>Fonte e evidência</th><th>Classe</th><th>Estado</th><th>Contribuição ponderada</th></tr></thead><tbody>'+rows+'</tbody></table></div>'+blockers;
  const exportButton=panel.querySelector("#icehMasterExportCsv");
  if(exportButton)exportButton.addEventListener("click",()=>{
   try{
    const csv=window.ProjectIntegratedCore.icehMasterResultsToCsv(table);
    const blob=new Blob([csv],{type:"text/csv;charset=utf-8"});
    const url=URL.createObjectURL(blob);
    const link=document.createElement("a");
    link.href=url;
    link.download="ICEH_Tabela_Mestre_"+new Date().toISOString().slice(0,10)+".csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
   }catch(exportError){alert("Não foi possível exportar a Tabela-Mestre: "+(exportError.message||"erro desconhecido"));}
  });

 }catch(error){
  panel.innerHTML='<p class="notice"><b>Tabela-Mestre indisponível nesta leitura.</b> '+esc(error.message||"Falha de validação.")+' Nenhum dado local foi alterado.</p>';
 }
}

function initIcehIntegrity(){
 const panel=document.querySelector("#icehIntegrity");
 if(!panel||!window.ICEHIntegrity)return;
 const spec=window.ICEHIntegrity.getSpecification();
 const master=window.ICEHIntegrity.getTrustedMasterReference();
 const audit=window.ICEHIntegrity.evaluate({master,components:icehComponentsForSelectedContext()});
 const rows=spec.components.map(item=>'<li><b>'+esc(item.id)+' / '+esc(item.parameter)+'</b> — bloco '+esc(item.block)+' — peso '+esc(item.label)+'</li>').join("");
 const preliminaryRows=(spec.preliminaryResults||[]).map(item=>'<article class="record"><b>'+esc(item.parameter)+' / '+esc(item.component)+' — '+esc(item.displayValue)+'</b><p><b>Estado:</b> preliminar recuperado, não validado e não incorporado ao score.</p><p>'+esc(item.description)+'</p><p><b>Limitações:</b> '+esc(item.limitations)+'</p></article>').join("");
 const pendingRows=(spec.pendingComponents||[]).map(item=>'<li><b>'+esc(item.parameter)+' / '+esc(item.component)+'</b><p><b>Estado documental:</b> '+esc(item.statusLabel||item.documentaryStatus||"Pendente")+'</p><p>'+esc(item.reason)+'</p><p><b>Próxima ação verificável:</b> '+esc(item.nextAction||"Reconciliar a regra, a fonte e a memória de cálculo conforme os documentos mestres.")+'</p><p class="muted">Referências: '+esc(item.authority||"DOC-ICEH-005")+' · '+esc(item.reconciliation||"DOC-ICEH-006")+' · '+esc(item.closurePlan||"DOC-ICEH-009")+'</p></li>').join("");
 const invalidRows=(audit.invalidComponents||[]).map(item=>'<li><b>'+esc(item.component)+'</b> — '+(item.problems||[]).map(problem=>'<code>'+esc(problem)+'</code>').join(' · ')+'</li>').join("");
 const missingEntryRows=(audit.missingComponents||[]).map(component=>'<li>'+esc(component)+'</li>').join("");
 const inputAuditHtml='<h4>Verificação das entradas candidatas no contexto selecionado</h4><p><b>Componentes com metadados incompletos:</b> '+esc((audit.invalidComponents||[]).length)+'</p><p><b>Componentes sem entrada:</b> '+esc((audit.missingComponents||[]).length)+'</p>'+(invalidRows?'<details class="advanced-analysis"><summary>Campos pendentes por componente</summary><ul>'+invalidRows+'</ul></details>':'<p class="muted">Nenhuma entrada candidata com erro de metadados nesta seleção. Isso não significa que a regra esteja reconciliada ou aprovada.</p>')+(missingEntryRows?'<details class="advanced-analysis"><summary>Componentes sem entrada candidata</summary><ul>'+missingEntryRows+'</ul></details>':'');
 const sourceLink=spec.preliminarySource?.url?'<a href="'+esc(spec.preliminarySource.url)+'" target="_blank" rel="noopener noreferrer">'+esc(spec.preliminarySource.id)+' — '+esc(spec.preliminarySource.title)+'</a>':"Documento de rastreabilidade não localizado.";
 const coverage=spec.historicalCoverage2008||{};
 const coverageRows=(coverage.components||[]).map(item=>'<tr><th>'+esc(item.id)+' / '+esc(item.parameter)+' — '+esc(item.label)+'</th><td>'+esc(item.observations)+'</td><td>'+esc(item.frequency)+'</td><td>'+esc(item.coverage)+'</td></tr>').join("");
 const coverageSource=coverage.source?.url?'<a href="'+esc(coverage.source.url)+'" target="_blank" rel="noopener noreferrer">'+esc(coverage.source.title)+'</a>':"Relatório de cobertura não localizado.";
 const coverageLimits=(coverage.limitations||[]).map(item=>'<li>'+esc(item)+'</li>').join("");
 const coverageHtml='<h4>Cobertura financeira bruta — caso 2008</h4><p><b>'+esc(coverage.observationCount)+' observações</b> em <b>'+esc(coverage.indicatorCount)+' indicadores</b>, nas planilhas '+esc((coverage.workbookVersions||[]).join(" e "))+'. Pontuações oficiais F1–F6 calculadas: <b>'+esc(coverage.officialScoresCalculated)+'</b>.</p><p class="notice">Estado: '+esc(coverage.status)+'. Dados brutos organizados não são scores, não estão automaticamente validados e não entram no cálculo ICEH.</p><div class="table-wrap"><table><thead><tr><th>Componente</th><th>Observações</th><th>Frequência</th><th>Descrição da cobertura</th></tr></thead><tbody>'+coverageRows+'</tbody></table></div><p class="muted">Fonte: '+coverageSource+'.</p><ul>'+coverageLimits+'</ul>';
 panel.innerHTML='<h3>Integridade metodológica do ICEH</h3><p><b>'+esc(spec.formula)+'</b></p><p>Bloco R: 50% · Bloco F: 50% · Total estrutural: 100%.</p><ul>'+rows+'</ul><p><b>Pesos:</b> '+esc(spec.individualWeightsStatus)+'</p><p><b>Versão-Mestre:</b> '+esc(spec.masterRegistryStatus)+'</p><p><b>Estado do motor:</b> '+esc(audit.status)+'</p><p class="muted">A autoridade metodológica está estabelecida. Os resultados preliminares recuperados abaixo permanecem separados do cálculo. Nenhum componente ausente é convertido em zero e nenhum peso é redistribuído.</p><h4>Resultados preliminares recuperados — não validados</h4><p class="muted">Os valores abaixo foram transcritos da matriz histórica de rastreabilidade. Não foram recalculados nas fontes primárias, não são score final e não entram na fórmula nesta etapa. Fonte: '+sourceLink+'.</p><div class="records">'+preliminaryRows+'</div><h4>Componentes com regra/dados ainda pendentes</h4><ul>'+pendingRows+'</ul>'+inputAuditHtml+coverageHtml+'<p class="notice"><b>Resultado ICEH:</b> '+esc(audit.status)+' — score não calculado. A reconciliação de regras, fontes, unidades, períodos, transformação e cobertura continua necessária.</p>';
 renderIcehMasterResults();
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

function reportRuntimeFailure(error,kind="execução"){
 const status=document.querySelector("#appStatus");let report=null;
 try{report=window.AppDiagnostics?.recordRuntimeFailure(error,kind);}catch(_){report=null;}
 const incidentId=report?.event?.id||"não disponível";
 const saved=report?.persisted?"Registro local salvo.":"Persistência local indisponível; não foi declarado como salvo.";
 if(status)status.textContent="Falha técnica na "+kind+". Identificador DIAG: "+incidentId+". "+saved+" O diagnóstico não altera os dados locais.";
 console.error("[GENIALIDADE][DIAG]",{incidentId,persisted:Boolean(report?.persisted),kind:String(kind||"execução").slice(0,40)});
 renderDiagnosticsPanel();
}
window.addEventListener("error",event=>{
 const failure=event.error||new Error(event.target?"ResourceLoadError":"RuntimeError");
 reportRuntimeFailure(failure,event.target?"carregamento de recurso":"execução");
},true);
window.addEventListener("unhandledrejection",event=>{
 reportRuntimeFailure(event.reason,"operação assíncrona");
});
try{
 render();
 initCatalog();
 initCalculator();
 initTemporalIndex();
 initIcehIntegrity();
 window.LegacyMigrationPreview?.init({
  getState:()=>({db,loadIssue}),
  core:window.ProjectIntegratedCore,
  migration:window.ProjectLegacyMigration,
  transaction:window.LegacyMigrationTransaction,
  getStorage:()=>localStorage,
  sourceKey:KEY
 });
 const status=document.querySelector("#appStatus");
 if(status)status.textContent=loadIssue
  ?(loadIssueRaw!==null
    ?"ATENÇÃO: os dados locais foram preservados em formato bruto. Use Exportar recuperação bruta antes de qualquer reparo."
    :"ATENÇÃO: o armazenamento local não pôde ser lido. Nenhuma gravação foi feita e não há cópia bruta disponível; verifique o acesso ao armazenamento ou importe um backup válido.")
  :"Aplicativo carregado · "+(window.EVENT_CATALOG||[]).length+" fichas históricas disponíveis.";
}catch(error){
 reportRuntimeFailure(error,"inicialização");
}
try{
 const diagnosticResult=window.AppDiagnostics?.runReadOnlyChecks({root:window,document});
 if(diagnosticResult?.status==="DEGRADED")window.AppDiagnostics.recordSelfCheckFailure(diagnosticResult);
 renderDiagnosticsPanel();
}catch(_){
 const diagnosticStatus=document.querySelector("#diagnosticsStatus");
 if(diagnosticStatus)diagnosticStatus.textContent="A verificação local falhou; o estado permanece inconclusivo. Nenhuma correção automática foi tentada.";
}