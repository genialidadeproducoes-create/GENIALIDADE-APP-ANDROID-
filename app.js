// Interface v33: validação de backups e recuperação segura dos dados locais.
const KEY="genialidade-projeto-integrado-v1";
const empty=()=>({events:[],evidences:[],causes:[],impacts:[],assessments:[],countryStudies:[],icehCandidates:[],srcEvdRegistry:{tables:{Fontes:[],Evidencias:[]}}});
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
function safeHref(value){try{const url=new URL(String(value||""));return url.protocol==="https:"||url.protocol==="http:"?url.href:""}catch{return ""}}
function originalIndicatorValueHtml(indicator,formatValue){
 const value=indicator?.value;
 const valueLabel=value===null||value===undefined||value===""?"não informado":typeof value==="number"?formatValue(value):esc(value);
 const unitLabel=indicator?.unit?" "+esc(indicator.unit):"";
 return '<p><b>Valor original registrado:</b> '+valueLabel+unitLabel+'</p>';
}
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
   source:row.source,sourceUrl:row.sourceUrl,method:row.method,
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
let deferredPanelsQueued=false;
function scheduleDeferredPanels(){
 if(deferredPanelsQueued)return;
 deferredPanelsQueued=true;
 const queueWhenReady=()=>{
  const run=()=>{
   deferredPanelsQueued=false;
   const started=ICEH_STARTUP_CLOCK();
   try{
    const diagnosticResult=window.AppDiagnostics?.runReadOnlyChecks({root:window,document});
    if(diagnosticResult?.status==="DEGRADED")window.AppDiagnostics.recordSelfCheckFailure(diagnosticResult);
    initIcehIntegrity();
    renderDashboard();
    icehStartupLog("deferred-panels",started,{diagnostics:diagnosticResult?.status||"unavailable"});
   }catch(error){
    reportRuntimeFailure(error,"painéis integrados");
    const diagnosticStatus=document.querySelector("#diagnosticsStatus");
    if(diagnosticStatus)diagnosticStatus.textContent="A verificação local falhou; o estado permanece inconclusivo. Nenhuma correção automática foi tentada.";
    console.error("[ICEH_DEFERRED_PANELS]",JSON.stringify({stage:"deferred-panels-exception",message:String(error&&error.message||error),sinceStartMs:Math.round((ICEH_STARTUP_CLOCK()-ICEH_STARTUP_T0)*10)/10}));
   }
  };
  if(typeof window.requestIdleCallback==="function")window.requestIdleCallback(run,{timeout:3000});
  else window.setTimeout(run,250);
 };
 if(document.readyState==="complete")queueWhenReady();
 else window.addEventListener("load",queueWhenReady,{once:true});
}
function render(){
 const put=(sel,val)=>{const el=document.querySelector(sel);if(el)el.textContent=val};
 put("#nEventos",db.events.length);put("#nEvidencias",db.evidences.length);put("#nFontes",db.evidences.filter(x=>x.kind!=="Registro / evidência").length);put("#nCausas",db.causes.length);
 put("#nPendentes",[...db.events,...db.causes].filter(x=>/pendente|hipótese|investigação|parcial/i.test(x.status||"")).length);
 ["eventSelect","causeEvent"].forEach(id=>{const el=document.getElementById(id);if(el){const old=el.value;el.innerHTML=options();el.value=old}});
 const candidateEvent=document.querySelector("#icehCandidateEvent");
 if(candidateEvent){const old=candidateEvent.value;candidateEvent.innerHTML=options();candidateEvent.value=old;}
 const candidateEvidence=document.querySelector("#icehCandidateEvidence");
 if(candidateEvidence){
  const old=candidateEvidence.value;
  const linkedEvidence=(db.evidences||[]).filter(item=>typeof item.url==="string"&&safeHref(item.url));
  candidateEvidence.innerHTML='<option value="">Selecione uma evidência cadastrada</option>'+linkedEvidence.map(item=>'<option value="'+esc(item.id)+'">'+esc(item.title||"Fonte sem título")+' · '+esc(item.id)+'</option>').join("");
  candidateEvidence.value=linkedEvidence.some(item=>item.id===old)?old:"";
 }
 const candidateEvidenceSelect=document.querySelector("#icehCandidateEvidence");
 if(candidateEvidenceSelect&&!candidateEvidenceSelect.dataset.sourceAutofill){
  candidateEvidenceSelect.addEventListener("change",()=>{
   const selected=(db.evidences||[]).find(item=>item.id===candidateEvidenceSelect.value);
   const sourceInput=document.querySelector('#icehCandidateForm [name="source"]');
   const sourceUrlInput=document.querySelector('#icehCandidateForm [name="sourceUrl"]');
   if(selected){
    if(sourceInput)sourceInput.value=selected.author||selected.title||"";
    if(sourceUrlInput)sourceUrlInput.value=selected.url||"";
   }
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
 }
 const candidateRows=(db.icehCandidates||[]).slice().reverse();
 const candidateList=document.querySelector("#icehCandidateList");
 if(candidateList)candidateList.innerHTML=candidateRows.map(row=>{const linkedEvidence=(db.evidences||[]).find(item=>item.id===row.evidenceId);const evidenceLink=linkedEvidence?("Vínculo documental confirmado: "+(linkedEvidence.title||linkedEvidence.id)+" · "+linkedEvidence.id):"VÍNCULO DOCUMENTAL POR ID PENDENTE — registro legado; requer reconciliação";return '<article class="record"><b>'+esc(row.componentId)+' — '+esc(findEvent(row.eventId)?.title||"Acontecimento não localizado")+' / '+esc(row.country)+'</b><p><b>Período:</b> '+esc(row.period)+' · <b>Valor candidato:</b> '+esc(row.value)+' '+esc(row.unit)+'</p><p><b>Fonte:</b> '+esc(row.source)+' · <a href="'+esc(safeHref(row.sourceUrl))+'" target="_blank" rel="noopener noreferrer">Abrir fonte</a></p><p><b>Registro documental:</b> '+esc(evidenceLink)+'</p><p><b>Localizador:</b> '+esc(row.evidence)+'</p><p><b>Classe:</b> '+esc(row.classification)+' · <b>Estado:</b> PENDENTE DE RECONCILIAÇÃO</p><p><b>Limitações:</b> '+esc(row.limitations)+'</p><button type="button" data-delete="icehCandidate" data-id="'+esc(row.id)+'">Excluir candidato</button></article>'}).join("")||'<p class="muted">Nenhuma entrada candidata registrada. Os resultados preliminares continuam separados e não são importados automaticamente.</p>';
 const candidateStatus=document.querySelector("#icehCandidateStatus");
 if(candidateStatus){const audit=icehCandidateAuditForSelectedContext();candidateStatus.textContent=candidateRows.length+" entrada(s) candidata(s) preservada(s). Contexto selecionado: "+audit.presentCount+"/11 componentes com registro único; "+audit.duplicates.length+" componente(s) duplicado(s) excluído(s) da integração. Nenhuma entrada está validada ou normalizada."; }
 const eventList=document.querySelector("#eventList");if(eventList)eventList.innerHTML=db.events.slice().reverse().map(e=>card(e.title,[e.start,e.end,e.places,e.description].filter(Boolean).join(" · "),e.status,"event",e.id)).join("");
 const evidenceList=document.querySelector("#evidenceList");if(evidenceList)evidenceList.innerHTML=db.evidences.slice().reverse().map(e=>card(e.title,[e.kind,e.author,e.period,e.url,e.notes].filter(Boolean).join(" · "),findEvent(e.eventId)?.title||"Sem evento vinculado","evidence",e.id)).join("");
 const causeList=document.querySelector("#causeList");if(causeList)causeList.innerHTML=db.causes.slice().reverse().map(x=>card(x.mechanism,[x.impact,x.evidence,x.limits].filter(Boolean).join(" · "),x.status,"cause",x.id)).join("");
 const causalEvent=document.querySelector("#causalEvent");if(causalEvent){const old=causalEvent.value;causalEvent.innerHTML=options();causalEvent.value=old;}
 const causalRecords=document.querySelector("#causalRecords"),causalStatus=document.querySelector("#causalRecordStatus");
 const impactEvent=document.querySelector("#impactEvent");if(impactEvent){const old=impactEvent.value;impactEvent.innerHTML=options();impactEvent.value=old;}
 const impactRecords=document.querySelector("#impactRecords"),impactStatus=document.querySelector("#impactRecordStatus");
 if(impactRecords){const rows=db.impacts||[];const overlaps=window.ImpactCostIntegrity&&typeof window.ImpactCostIntegrity.analyzeOverlap==="function"?window.ImpactCostIntegrity.analyzeOverlap(rows):[];const overlapIds=new Set(overlaps.flatMap(group=>group.records));impactRecords.innerHTML=rows.slice().reverse().map(x=>{const check=window.ImpactCostIntegrity?.assess(x)||{missing:[]};const href=safeHref(x.sourceUrl);const event=findEvent(x.eventId);const warning=overlapIds.has(x.id)?'<p class="notice">Possível sobreposição no grupo '+esc(x.overlapGroup)+'. Revisão manual necessária antes de agregar.</p>':'';return '<article class="record"><b>'+esc(x.description||"Impacto sem descrição")+'</b><p><b>Acontecimento:</b> '+esc(event?.title||"Não localizado")+' · <b>Categoria:</b> '+esc(x.category||"Não classificada")+'</p><p><b>Valor:</b> '+esc(x.value)+' '+esc(x.unit||"unidade não informada")+' · <b>Período:</b> '+esc(x.period||"não informado")+'</p><p><b>Escopo:</b> '+esc(x.scope||"não informado")+'</p><p><b>Fonte:</b> '+(href?'<a href="'+esc(href)+'" target="_blank" rel="noopener noreferrer">Abrir fonte</a>':"URL não validada")+' · '+esc(x.source||"")+'</p><p><b>Método:</b> '+esc(x.method||"não informado")+'</p><p><b>Limitações:</b> '+esc(x.limitations||"não informadas")+'</p><p><b>Estado:</b> '+(check.status==="COMPLETO_PARA_REVISAO"?"Completo para revisão":"Pendente — "+esc(check.missing.join(", ")))+'</p>'+warning+'<p class="muted">Completude não valida valor nem ausência de dupla contagem.</p><button type="button" data-delete="impact" data-id="'+esc(x.id)+'">Excluir registro</button></article>';}).join("")||'<p class="muted">Nenhum registro de custo ou impacto foi informado.</p>';if(impactStatus)impactStatus.textContent=rows.length+" registro(s). "+overlaps.length+" grupo(s) com possível sobreposição; nenhum total foi calculado.";}

 if(causalRecords){causalRecords.innerHTML=db.causes.slice().reverse().map(x=>{const check=window.CausalRecordIntegrity?.assess(x)||{missing:[]};const href=safeHref(x.sourceUrl);const relatedEvent=findEvent(x.eventId);const attributionLabels={IDENTIFICADO:"Pessoa/agente individual identificado",GRUPO_INSTITUICAO:"Grupo ou instituição identificados",MULTIPLOS_AGENTES:"Múltiplos agentes — vínculos individuais pendentes",NAO_IDENTIFICADO:"Não identificado nas evidências disponíveis",EM_APURACAO:"Em apuração",NAO_APLICAVEL:"Não aplicável a agente neste registro"};const attributionLabel=attributionLabels[x.agentIdentificationStatus]||"Estado da identificação não registrado";const agentName=x.agent||"Não individualizado";const attributionState=check.attributionReady?"Identificação individual pronta para revisão de evidência":check.agentEntityReady?"Grupo/instituição documentado; pessoa física não individualizada":check.pendingAgentAssociations?"Vínculos individuais pendentes":check.agentIdentificationStatus==="NAO_APLICAVEL"?"Não aplicável":"Não estabelecida";return '<article class="record"><b>'+esc(x.action||"Ação não descrita")+'</b><p><b>Acontecimento relacionado:</b> '+esc(relatedEvent?.title||relatedEvent?.name||"Registro de evento não localizado")+'</p><p><b>Identificação do agente:</b> '+esc(attributionLabel)+' · <b>Agente:</b> '+esc(agentName)+(x.agentRole?' · <b>Papel:</b> '+esc(x.agentRole):"")+' · <b>Mecanismo:</b> '+esc(x.mechanism||"Não informado")+'</p>'+(x.agentIdentificationNote?'<p><b>Observação de identificação:</b> '+esc(x.agentIdentificationNote)+'</p>':"")+'<p><b>Estado dos campos:</b> '+(check.readyForReview?"Completo para revisão":"Pendente — "+esc(check.missing.join(", ")))+'</p><p><b>Atribuição individual:</b> '+attributionState+'</p><p><b>Contrafactual:</b> '+esc(x.counterfactual||"Pendente")+'</p><p><b>Fatores concorrentes:</b> '+esc(x.competingFactors||"Pendente")+'</p><p><b>Método de atribuição:</b> '+esc(x.attributionMethod||"Pendente")+'</p><p><b>Fonte:</b> '+(href?'<a href="'+esc(href)+'" target="_blank" rel="noopener noreferrer">Abrir evidência</a>':"URL não validada")+' · '+esc(x.period||"Período não informado")+'</p><p><b>Limitações:</b> '+esc(x.limitations||"Não informadas")+'</p><p class="muted">'+esc(check.note||"")+'</p><button type="button" data-delete="cause" data-id="'+esc(x.id)+'">Excluir registro</button></article>';}).join("")||'<p class="muted">Nenhuma relação causal estruturada foi registrada.</p>';}
 if(causalStatus)causalStatus.textContent=db.causes.length+" registro(s) causal(is) salvo(s). Completude não significa validação causal.";

 scheduleDeferredPanels();
}
function renderProjectIntegration(){
 const panel=document.querySelector("#projectIntegration");
 if(!panel||!window.ProjectIntegration)return;
 const snapshot=window.ProjectIntegration.build({
  catalog:window.EVENT_CATALOG||[],
  events:db.events||[],
  evidences:db.evidences||[],
  causes:db.causes||[],
  impacts:db.impacts||[],
  countryStudies:db.countryStudies||[],
  icehContext:selectedIcehIntegrationContext(),
  srcEvdRegistry:db.srcEvdRegistry||{tables:{Fontes:[],Evidencias:[]}},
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
 const eventRefs=snapshot.eventReferences||{status:"AUDITORIA_INDISPONIVEL",eventCount:0,duplicateEventIds:[],issues:[]};
 const eventRefIssues=Array.isArray(eventRefs.issues)?eventRefs.issues:[];
 const evidenceRefs=snapshot.evidenceReferences||{status:"AUDITORIA_INDISPONIVEL",issues:[],duplicateEvidenceIds:[]};

 const evidenceMetadata=snapshot.evidenceMetadata||{status:"AUDITORIA_INDISPONIVEL",issues:[]};
 const sourceEvidence=snapshot.sourceEvidenceReconciliation||{status:"AUDITORIA_INDISPONIVEL",summary:{},perFiche:[],sharedEvidenceReferences:[],sharedSourceReferences:[],unclassifiedLegacyRecords:[]};
 const sourceEvidenceSummary=sourceEvidence.summary||{};
 const sourceEvidencePendingIndicators=(sourceEvidence.perFiche||[]).flatMap(fiche=>(fiche.indicators||[]).filter(item=>item.extractable===false).map(item=>({...item,fichaId:fiche.fichaId,origin:fiche.origin||"FICHA",country:fiche.country||"país não informado"})));
 const sourceEvidenceComponentKeys=["R1","R2","R3","R4","R5","F1","F2","F3","F4","F5","F6"];
 const sourceEvidenceComponentCounts=Object.fromEntries(sourceEvidenceComponentKeys.map(key=>[key,sourceEvidencePendingIndicators.filter(item=>item.component===key).length]));
 const sourceEvidenceUnclassifiedCount=sourceEvidencePendingIndicators.filter(item=>!sourceEvidenceComponentKeys.includes(item.component)).length;
 const sourceEvidenceComponentSummary='<details class="advanced-analysis"><summary>Pendências por componente R/F — '+esc(sourceEvidencePendingIndicators.length)+' indicadores</summary><ul>'+sourceEvidenceComponentKeys.map(key=>'<li><b>'+key+'</b>: '+esc(sourceEvidenceComponentCounts[key])+'</li>').join("")+'<li><b>Não classificado / fora do padrão</b>: '+esc(sourceEvidenceUnclassifiedCount)+'</li></ul><p class="muted">Contagem baseada somente em indicadores explicitamente bloqueados. Componentes ausentes ou fora da lista oficial não são inferidos nem redistribuídos.</p></details>';
 const sourceEvidenceRefLabel=ref=>ref&&ref.sourceId&&ref.recordId?esc(ref.sourceId+"/"+ref.recordId):"não informado";
 const sourceEvidenceFicheDetails=(sourceEvidence.perFiche||[]).length?'<details class="advanced-analysis"><summary>Pendências detalhadas por ficha e indicador ('+esc(sourceEvidence.perFiche.length)+' fichas)</summary>'+sourceEvidence.perFiche.map(fiche=>'<details><summary>'+esc(fiche.origin||"FICHA")+' · '+esc(fiche.fichaId)+' · '+esc(fiche.country||"país não informado")+' · '+esc(fiche.period||"período não informado")+' · '+esc(fiche.blockedIndicatorCount)+'/'+esc(fiche.indicatorCount)+' indicadores pendentes</summary><ul>'+fiche.indicators.map(item=>'<li><b>'+esc(item.indicatorId)+'</b> · componente: '+esc(item.component||"não classificado")+' · período: '+esc(item.period||fiche.period||"não informado")+' · '+esc(item.status)+(item.issues?.length?' · pendências: '+esc(item.issues.map(issue=>issue.code).join(", ")):"")+(item.issues?.some(issue=>issue.field)?' · campos: '+esc([...new Set(item.issues.map(issue=>issue.field).filter(Boolean))].join(", ")):"")+(item.evidenceRef?' · evidência: '+sourceEvidenceRefLabel(item.evidenceRef):' · evidência: não informada')+(item.sourceRef?' · fonte vinculada: '+sourceEvidenceRefLabel(item.sourceRef):' · fonte vinculada: não informada')+(item.declaredSourceRef?' · fonte declarada: '+sourceEvidenceRefLabel(item.declaredSourceRef):' · fonte declarada: não informada')+'</li>').join("")+'</ul></details>').join("")+'</details>':'<p class="muted">Nenhuma ficha com indicadores foi encontrada nesta leitura.</p>';
 const sharedEvidenceDetails=(sourceEvidence.sharedEvidenceReferences||[]).length?'<details class="advanced-analysis"><summary>Referências documentais repetidas entre fichas ('+esc(sourceEvidence.sharedEvidenceReferences.length)+')</summary><ul>'+sourceEvidence.sharedEvidenceReferences.map(item=>'<li><b>'+esc(item.recordId)+'</b> · '+esc(item.fichaCount)+' fichas · '+esc(item.useCount)+' usos: '+esc(item.uses.map(use=>use.fichaId+'/'+use.indicatorId).join("; "))+'</li>').join("")+'</ul></details>':'<p class="muted">Nenhuma referência documental compartilhada entre fichas foi identificada.</p>';
 const sharedSourceDetails=(sourceEvidence.sharedSourceReferences||[]).length?'<details class="advanced-analysis"><summary>Fontes bibliográficas repetidas entre fichas ('+esc(sourceEvidence.sharedSourceReferences.length)+')</summary><ul>'+sourceEvidence.sharedSourceReferences.map(item=>'<li><b>'+esc(item.recordId)+'</b> · '+esc(item.fichaCount)+' fichas · '+esc(item.useCount)+' usos: '+esc(item.uses.map(use=>use.fichaId+'/'+use.indicatorId).join("; "))+'</li>').join("")+'</ul></details>':'<p class="muted">Nenhuma referência bibliográfica compartilhada entre fichas foi identificada.</p>';
 const legacySourceEvidenceDetails=(sourceEvidence.unclassifiedLegacyRecords||[]).length?'<details class="advanced-analysis"><summary>Registros legados preservados sem classificação ('+esc(sourceEvidence.unclassifiedLegacyRecords.length)+')</summary><ul>'+sourceEvidence.unclassifiedLegacyRecords.map(item=>'<li>'+esc(item.evidenceId||"sem ID")+' · '+esc(item.title||"sem título")+' · '+esc(item.status)+'</li>').join("")+'</ul></details>':'<p class="muted">Nenhum registro legado nesta coleção.</p>';
 const unclassifiedRegistryDetails=(sourceEvidence.unclassifiedRegistryRecords||[]).length?'<details class="advanced-analysis"><summary>Registros SRC/EVD sem classificação final ('+esc(sourceEvidence.unclassifiedRegistryRecords.length)+')</summary><ul>'+sourceEvidence.unclassifiedRegistryRecords.map(item=>'<li>'+esc(item.kind)+' · '+esc(item.recordId||"sem ID composto")+' · '+esc(item.status)+' · '+esc(item.type)+' · '+esc(item.reason)+'</li>').join("")+'</ul></details>':'<p class="muted">Nenhum registro SRC/EVD tipado aguarda classificação final.</p>';
 const registryStructureDetails=(sourceEvidence.registryStructureIssues||[]).length?'<details class="advanced-analysis"><summary>Problemas estruturais nos registros SRC/EVD ('+esc(sourceEvidence.registryStructureIssues.length)+')</summary><ul>'+sourceEvidence.registryStructureIssues.map(item=>'<li>'+esc(item.table)+' · linha '+esc(item.index+1)+' · '+esc(item.recordId||"sem ID")+' · '+esc(item.code)+'</li>').join("")+'</ul></details>':'<p class="muted">Nenhum problema estrutural foi identificado nas tabelas SRC/EVD.</p>';
 const registryMetadataDetails=(sourceEvidence.registryMetadataIssues||[]).length?'<details class="advanced-analysis"><summary>Metadados bibliográficos/documentais incompletos ('+esc(sourceEvidence.registryMetadataIssues.length)+')</summary><ul>'+sourceEvidence.registryMetadataIssues.map(item=>'<li>'+esc(item.table)+' · '+esc(item.recordId||"sem ID")+' · '+esc(item.field)+' · '+esc(item.code)+'</li>').join("")+'</ul></details>':'<p class="muted">Nenhuma pendência de metadados foi identificada nos registros SRC/EVD tipados.</p>';
 const sharedLegacyEvidenceDetails=(sourceEvidence.sharedLegacyEvidenceReferences||[]).length?'<details class="advanced-analysis"><summary>IDs documentais legados repetidos entre fichas ('+esc(sourceEvidence.sharedLegacyEvidenceReferences.length)+')</summary><ul>'+sourceEvidence.sharedLegacyEvidenceReferences.map(item=>'<li><b>'+esc(item.recordId)+'</b> · '+esc(item.fichaCount)+' fichas · '+esc(item.uses.map(use=>use.fichaId+'/'+use.indicatorId).join("; "))+'</li>').join("")+'</ul></details>':'<p class="muted">Nenhum ID documental legado repetido entre fichas foi detectado.</p>';
 const sharedLegacySourceDetails=(sourceEvidence.sharedLegacySourceUrls||[]).length?'<details class="advanced-analysis"><summary>URLs legadas de fonte repetidas entre fichas ('+esc(sourceEvidence.sharedLegacySourceUrls.length)+')</summary><ul>'+sourceEvidence.sharedLegacySourceUrls.map(item=>'<li>'+esc(item.reference)+' · '+esc(item.fichaCount)+' fichas · '+esc(item.uses.map(use=>use.fichaId+'/'+use.indicatorId).join("; "))+'</li>').join("")+'</ul></details>':'<p class="muted">Nenhuma URL legada idêntica repetida entre fichas foi detectada.</p>';
 const duplicateSourceDetails=(sourceEvidence.possibleDuplicateSources||[]).length?'<details class="advanced-analysis"><summary>Fontes bibliográficas com DOI/URL idêntico para revisão ('+esc(sourceEvidence.possibleDuplicateSources.length)+')</summary><ul>'+sourceEvidence.possibleDuplicateSources.map(item=>'<li>'+esc(item.fingerprint)+' · '+esc(item.records.map(record=>record.sourceId+'/'+record.recordId).join("; "))+'</li>').join("")+'</ul></details>':'<p class="muted">Nenhuma possível duplicidade bibliográfica exata foi detectada.</p>';
 const duplicateEvidenceDetails=(sourceEvidence.possibleDuplicateEvidences||[]).length?'<details class="advanced-analysis"><summary>Evidências com mesma fonte, título e localizador ('+esc(sourceEvidence.possibleDuplicateEvidences.length)+')</summary><ul>'+sourceEvidence.possibleDuplicateEvidences.map(item=>'<li>'+esc(item.records.map(record=>record.sourceId+'/'+record.recordId).join("; "))+'</li>').join("")+'</ul></details>':'<p class="muted">Nenhuma possível duplicidade documental exata foi detectada.</p>';
 const evidenceMetadataIssues=Array.isArray(evidenceMetadata.issues)?evidenceMetadata.issues:[];
 const evidenceMetadataDetails=evidenceMetadataIssues.length?'<details class="advanced-analysis"><summary>Detalhes dos metadados documentais pendentes</summary><ul>'+evidenceMetadataIssues.map(item=>'<li>Documento '+esc(item.index+1)+' · '+esc(item.reason||"PENDÊNCIA")+(item.evidenceId?' · ID: '+esc(item.evidenceId):"")+(item.missingFields?.length?' · Campos: '+esc(item.missingFields.join(", ")):"")+'</li>').join("")+'</ul></details>':'<p class="muted">Os campos documentais obrigatórios estão preenchidos; isso não valida a autenticidade ou o conteúdo da fonte.</p>';
 const evidenceRefIssues=Array.isArray(evidenceRefs.issues)?evidenceRefs.issues:[];
 const evidenceRefDetails=evidenceRefIssues.length?'<details class="advanced-analysis"><summary>Detalhes dos vínculos de evidência pendentes</summary><ul>'+evidenceRefIssues.map(item=>'<li>'+esc(item.kind||"Registro")+' · item '+esc(item.index+1)+' · '+esc(item.reason||"PENDÊNCIA")+(item.evidenceId?' · ID: '+esc(item.evidenceId):"")+'</li>').join("")+'</ul></details>':'<p class="muted">Nenhuma inconsistência de vínculo foi encontrada nesta leitura; isso não valida o conteúdo das evidências.</p>';
 const eventRefDetails=eventRefIssues.length?'<details class="advanced-analysis"><summary>Detalhes das referências pendentes</summary><ul>'+eventRefIssues.map(item=>'<li>'+esc(item.kind||"Registro")+' · item '+esc(item.index+1)+' · '+esc(item.reason||"PENDÊNCIA")+(item.eventId?' · ID: '+esc(item.eventId):"")+'</li>').join("")+'</ul></details>':'<p class="muted">Nenhuma inconsistência de referência foi encontrada nesta leitura; isso não valida o conteúdo das relações.</p>';
 const rejectedIceh=Array.isArray(iceh.rejectedCandidates)?iceh.rejectedCandidates:[];
 const rejectedIcehHtml=rejectedIceh.length
  ?'<details class="advanced-analysis"><summary>Candidaturas rejeitadas e motivos</summary><ul>'+rejectedIceh.map(item=>'<li>'+esc(item.component||"Componente não identificado")+": "+esc(item.reason||"Motivo não informado")+(item.candidateCount?" ("+esc(item.candidateCount)+" candidaturas)":"")+(Array.isArray(item.fields)&&item.fields.length?" — campos divergentes: "+esc(item.fields.join(", ")):"")+'</li>').join("")+'</ul></details>'
  :'<p class="muted">Nenhuma candidatura rejeitada nesta leitura.</p>';
 const cards=[
  '<article class="integration-card"><h3>Calculadora das Consequências</h3><span class="integration-status">'+esc(calc.status)+'</span><p><b>Indicadores no catálogo:</b> '+esc(calc.catalogIndicatorCount)+'</p><p><b>Com linha de base explícita:</b> '+esc(calc.explicitBaselineCount)+'</p><p><b>Comparações calculadas:</b> '+esc(calc.calculatedCount)+' · <b>Pendentes:</b> '+esc(calc.pendingCount)+'</p><p><b>Sem linha de base:</b> '+esc(calc.withoutBaselineCount)+'</p></article>',
  '<article class="integration-card"><h3>Rastreabilidade entre eventos e impactos</h3><span class="integration-status">'+esc(eventRefs.status)+'</span><p><b>Eventos registrados:</b> '+esc(eventRefs.eventCount)+'</p><p><b>Eventos no catálogo histórico:</b> '+esc(eventRefs.catalogEventCount??0)+'</p><p><b>Impactos verificados:</b> '+esc(eventRefs.checkedImpactCount??0)+'</p><p><b>Relações causais com evento informado:</b> '+esc(eventRefs.checkedCauseCount??0)+'</p><p><b>Referências pendentes:</b> '+esc(eventRefIssues.length)+'</p><p><b>IDs de evento duplicados:</b> '+esc((eventRefs.duplicateEventIds||[]).length)+'</p>'+eventRefDetails+'</article>',

  '<article class="integration-card"><h3>Rastreabilidade de fontes e evidências</h3><span class="integration-status">'+esc(evidenceRefs.status)+'</span><p><b>Registros documentais:</b> '+esc(evidenceRefs.evidenceCount??0)+'</p><p><b>Referências verificadas:</b> '+esc(evidenceRefs.checkedReferenceCount??0)+'</p><p><b>Vínculos pendentes:</b> '+esc(evidenceRefIssues.length)+'</p><p><b>IDs documentais duplicados:</b> '+esc((evidenceRefs.duplicateEvidenceIds||[]).length)+'</p><p><b>Registros sem ID próprio:</b> '+esc(evidenceRefs.invalidEvidenceIdCount??0)+'</p><p><b>Registros sem vínculo direto a indicador/candidatura ICEH:</b> '+esc(evidenceRefs.unreferencedEvidenceCount??0)+'</p>'+evidenceRefDetails+'<hr><b>Qualidade dos metadados:</b> '+esc(evidenceMetadata.status)+'<p><b>Registros com campos obrigatórios completos:</b> '+esc(evidenceMetadata.completeCount??0)+' / '+esc(evidenceMetadata.recordCount??0)+'</p><p><b>URLs HTTP(S) válidas:</b> '+esc(evidenceMetadata.validUrlCount??0)+'</p><p><b>Registros com campos faltantes:</b> '+esc(evidenceMetadata.incompleteCount??0)+'</p><p><b>Pendências de metadados/classificação:</b> '+esc(evidenceMetadata.pendingCount??evidenceMetadataIssues.length)+'</p>'+evidenceMetadataDetails+'</article>',
  '<article class="integration-card"><h3>Reconciliação SRC/EVD — fonte bibliográfica × evidência documental</h3><span class="integration-status">'+esc(sourceEvidence.status)+'</span><p><b>Fichas do catálogo atual:</b> '+esc(sourceEvidenceSummary.catalogFicheCount??0)+' · <b>Fichas operacionais:</b> '+esc(sourceEvidenceSummary.operationalFicheCount??0)+'</p><p><b>Total de fichas revisadas:</b> '+esc(sourceEvidenceSummary.fichaCount??0)+'</p><p><b>Indicadores verificados:</b> '+esc(sourceEvidenceSummary.indicatorCount??0)+'</p><p><b>Elegíveis após reconciliação:</b> '+esc(sourceEvidenceSummary.eligibleIndicatorCount??0)+'</p><p><b>Indicadores bloqueados:</b> '+esc(sourceEvidenceSummary.blockedIndicatorCount??0)+'</p><p><b>Registros legados preservados:</b> '+esc(sourceEvidenceSummary.legacyUnclassifiedCount??0)+'</p><p><b>Registros SRC/EVD sem classificação final:</b> '+esc(sourceEvidenceSummary.unclassifiedRegistryRecordCount??0)+'</p><p><b>Pendências estruturais SRC/EVD:</b> '+esc(sourceEvidenceSummary.registryStructureIssueCount??0)+'</p><p><b>Referências tipadas compartilhadas:</b> '+esc((sourceEvidenceSummary.sharedEvidenceReferenceCount??0)+(sourceEvidenceSummary.sharedSourceReferenceCount??0))+'</p><p><b>IDs/URLs legados repetidos entre fichas:</b> '+esc((sourceEvidenceSummary.sharedLegacyEvidenceIdCount??0)+(sourceEvidenceSummary.sharedLegacySourceUrlCount??0))+'</p><p><b>Identidades SRC/EVD duplicadas:</b> '+esc((sourceEvidenceSummary.duplicateSourceIdentityCount??0)+(sourceEvidenceSummary.duplicateEvidenceIdentityCount??0))+'</p><p><b>Possíveis duplicidades por conteúdo:</b> '+esc((sourceEvidenceSummary.possibleDuplicateSourceCount??0)+(sourceEvidenceSummary.possibleDuplicateEvidenceCount??0))+'</p>'+sourceEvidenceComponentSummary+sourceEvidenceFicheDetails+sharedEvidenceDetails+sharedSourceDetails+sharedLegacyEvidenceDetails+sharedLegacySourceDetails+duplicateSourceDetails+duplicateEvidenceDetails+unclassifiedRegistryDetails+registryStructureDetails+registryMetadataDetails+legacySourceEvidenceDetails+'<p class="muted">Referência repetida não é fundida automaticamente. Registros sem classificação, revisão ou localização documental permanecem fora da extração ICEH.</p></article>',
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
 if(summary)summary.innerHTML=[["ACONTECIMENTOS",db.events.length],["ENTIDADES GEOGRÁFICAS INVESTIGADAS",new Set(studies.map(x=>x.country)).size],["EVIDÊNCIAS REGISTRADAS",db.evidences.length],["RELAÇÕES CAUSAIS",db.causes.length],["INVESTIGAÇÕES POR ENTIDADE GEOGRÁFICA",studies.length],["PENDÊNCIAS",studies.filter(x=>x.status!=="Validado").length]].map(x=>'<article><small>'+x[0]+'</small><strong>'+x[1]+'</strong></article>').join("");
 if(list)list.innerHTML=studies.length?studies.slice().reverse().map(x=>card(x.eventTitle+" — "+x.country,[x.periodLabel||[x.startDate,x.endDate].filter(Boolean).join(" a ")||"período não definido",(x.indicatorData||[]).map(v=>v.name+": "+v.value+" "+v.unit).join(" | "),x.durationText||"duração cronológica não consolidada",x.status].join(" · "),x.status||"Em investigação","study",x.id)).join(""):'<p class="muted">Nenhuma investigação geográfica salva. Abra um acontecimento no catálogo e escolha um país, território ou entidade.</p>';
 if(quality){
  const fields=[["tipo",e=>e.kind],["instituição ou autor",e=>e.author],["período",e=>e.period],["link da fonte",e=>e.url]];
  const audited=(db.evidences||[]).map(e=>({e,missing:fields.filter(([,get])=>!String(get(e)||"").trim()).map(([name])=>name)}));
  const ready=audited.filter(x=>x.missing.length===0).length;
  const pending=audited.length-ready;
  const rows=audited.filter(x=>x.missing.length).map(({e,missing})=>'<article class="record"><b>'+esc(e.title||"Fonte sem título")+'</b><p>Campos ainda não informados: '+esc(missing.join(", "))+'</p></article>').join("");
  const withIndicators=studies.filter(x=>(x.indicatorData||[]).length>0).length;
  const catalog=window.EVENT_CATALOG||[];
  const catalogCountries=catalog.flatMap(event=>[...new Set([...(event.countries||[]).filter(country=>window.isCatalogCountryLabel(country)),...Object.keys(event.countryData||{})])].map(country=>({country,indicators:event.countryData?.[country]?.indicators||[],dimensionAssessments:event.countryData?.[country]?.dimensionAssessments||{}})));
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
  quality.innerHTML='<div class="quality-summary"><p><b>Fontes com identificação básica completa:</b> '+ready+' de '+audited.length+'</p><p><b>Fontes com campos pendentes:</b> '+pending+'</p><p><b>Fichas de entidades geográficas com indicadores associados:</b> '+withIndicators+' de '+studies.length+'</p><p><b>Combinações acontecimento-entidade geográfica com indicadores cadastrados:</b> '+coveredCountries+' de '+catalogCountries.length+'</p><p><b>Combinações acontecimento-entidade geográfica sem indicadores cadastrados:</b> '+(catalogCountries.length-coveredCountries)+'</p><p><b>Indicadores por classificação:</b> '+classificationSummary+'</p><p><b>Indicadores sem classificação declarada:</b> '+unclassifiedIndicators+' de '+catalogIndicators.length+'</p><p><b>Cobertura nominal por dimensão:</b></p>'+dimensionCoverageHtml+'<p><b>Estado metodológico das dimensões (entidade-evento × dimensão):</b></p>'+dimensionStatesHtml+'</div><p class="muted">Os estados explícitos “não aplicável”, “não observado”, “não localizado” e “pendente de classificação” só são aceitos com justificativa, fonte, URL, método, data de revisão, escopo e limitações. Sem avaliação documentada, o estado permanece pendente; ausência de indicador não é tratada como zero nem como prova de inexistência do impacto.</p><p class="muted">A cobertura por dimensão é uma correspondência nominal entre nomes de indicadores e categorias. Ela mede presença de dados reconhecidos, não intensidade do dano, não comprova completude ou qualidade e não é pontuação nem peso do ICEH. As classificações descrevem a natureza do dado, não a gravidade do impacto.</p>'+(audited.length?'<details class="advanced-analysis"><summary>Verificar campos pendentes das fontes</summary>'+(rows||'<p class="muted">Todas as fontes registradas possuem os campos básicos preenchidos.</p>')+'</details>':'<p class="muted">Ainda não há fontes adicionais registradas manualmente. As fontes do catálogo aparecem dentro de cada dossiê.</p>')+'<p class="muted">A lista verifica somente o preenchimento dos metadados. Não comprova autenticidade, qualidade metodológica, independência ou veracidade da fonte. Quantidade de documentos não equivale a força da evidência.</p>';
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
 function countryList(){return WORLD_ENTITY_REGISTRY.map(entity=>entity.name);}
 function bullets(arr){return '<ul>'+(arr||[]).map(v=>'<li>'+esc(v)+'</li>').join("")+'</ul>';}
 function draw(){const x=items.find(z=>z.id===event.value),countries=countryList(x);country.innerHTML='<option value="">Selecione um país, território ou entidade geográfica</option>'+countries.map(v=>'<option value="'+esc(v)+'">'+esc(v)+'</option>').join("");results.innerHTML=x?'<div class="result-intro"><h3>'+esc(x.title)+'</h3><p>'+esc(x.summary||"Consulte as informações registradas para este acontecimento.")+'</p><div class="result-period">Agora escolha o país para ver as consequências documentadas.</div></div>':'<div class="result-intro"><h3>Vamos começar</h3><p>Escolha um acontecimento na primeira lista. Depois, selecione o país que deseja conhecer.</p></div>';const causal=document.querySelector("#causeCatalogResults");if(causal)causal.innerHTML=x?'<article class="record"><h3>'+esc(x.title)+'</h3><h4>Causas documentadas</h4>'+bullets(x.causes)+'<h4>Como os efeitos se espalharam</h4>'+bullets(x.sequence)+'<h4>Consequências investigadas</h4>'+bullets(x.impacts)+'</article>':'<p class="muted">Selecione um acontecimento.</p>';}
 function show(){const x=items.find(z=>z.id===event.value),name=country.value;if(!x||!name){draw();return;}const d=x.countryData?.[name],indicators=d?.indicators||[],eventEntityNames=new Set([...(x.countries||[]),...Object.keys(x.countryData||{})]),associated=eventEntityNames.has(name);const fmt=n=>typeof n==="number"?new Intl.NumberFormat("pt-BR",{maximumFractionDigits:1}).format(n):esc(n);
 const cards=indicators.map(i=>{
  const classification=String(i.classification||"").trim()||"não declarada";
  const referenceLabel=safeHref(i.url)?"URL de referência cadastrada":"URL de referência não cadastrada";
  const valueLabel=i.value===null||i.value===undefined||i.value===""?"não informado":(typeof i.value==="number"&&i.value<0?"−":"")+fmt(typeof i.value==="number"?Math.abs(i.value):i.value)+esc(i.unit||"");
  return '<article class="indicator-card"><span>'+esc(i.name||"Indicador sem nome")+'</span><strong>'+valueLabel+'</strong><small>'+esc(i.period||"Período não informado")+'</small><small class="indicator-meta">Classificação declarada: '+esc(classification)+' · '+referenceLabel+'</small></article>';
 }).join("");
 const referenceCount=indicators.filter(i=>Boolean(safeHref(i.url))).length;
 const resultSummary='<p class="muted result-summary">'+indicators.length+' indicador(es) catalogado(s) · '+referenceCount+' com URL de referência registrada. A classificação é a declarada no catálogo; a presença de URL não valida o conteúdo nem libera score ICEH.</p>';
 const details=indicators.map((i,index)=>{const slug=String(i.name||"indicador").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");const traceId="IND-"+x.id+"-"+slug+"-"+(index+1);const href=safeHref(i.url);const sourceLink=href?'<a href="'+esc(href)+'" target="_blank" rel="noopener noreferrer">'+esc(i.source||"Abrir referência")+'</a>':esc(i.source||"Fonte não informada");return '<article class="record trace-record"><h4>'+esc(i.name)+'</h4><p><b>ID do indicador:</b> <code>'+esc(traceId)+'</code></p>'+originalIndicatorValueHtml(i,fmt)+''+currencyReferenceHtml(i)+consequenceComparisonHtml(i)+'<p><b>Entidade geográfica:</b> '+esc(name)+'</p><p><b>Período:</b> '+esc(i.period||"Não informado")+'</p><p><b>Como interpretar:</b> '+esc(i.method||"Método não documentado")+'</p><p><b>Classificação do dado:</b> '+esc(i.classification||"Não declarada no cadastro")+'</p><p><b>Limitações e ressalvas:</b> '+esc(i.limitations||"Limitações específicas ainda não documentadas.")+'</p><p><b>Fonte de referência cadastrada:</b> '+sourceLink+'</p><p><b>Estado da rastreabilidade:</b> Referência cadastrada; transformação detalhada e linhagem documental ainda não registradas neste indicador.</p><p class="muted">A presença de um link identifica uma referência indicada no catálogo; não comprova, por si só, acesso, autenticidade, independência ou validação do conteúdo.</p></article>';}).join("");
 results.innerHTML='<div class="result-intro"><h3>'+esc(x.title)+' — '+esc(name)+'</h3><p>'+esc(x.summary||"Este acontecimento tem informações registradas no catálogo.")+'</p><div class="result-period"><b>Período da entidade:</b> '+esc(d?.period||"Período específico desta entidade ainda não consolidado")+'</div></div>'+catalogDataStatusHtml(d)+(indicators.length?'<h4>Indicadores registrados</h4>'+resultSummary+'<div class="indicator-grid">'+cards+'</div><p class="muted">Os números representam indicadores específicos. Eles não são, por si só, o custo total do acontecimento nem um score ICEH.</p>':associated?'<div class="no-data"><b>Esta combinação já aparece no catálogo, mas ainda não possui indicadores associados a esta entidade.</b><br>A ficha permanece parcial ou pendente conforme o estado documental informado. Nenhum valor será inventado ou preenchido como zero.</div>':'<div class="no-data"><b>Ainda não há ficha desta entidade geográfica para este acontecimento.</b><br>A seleção geográfica é independente da cobertura econômica do evento. Isso não significa ausência de impacto: significa apenas que esta combinação ainda não foi cadastrada no catálogo. Nenhum valor será presumido ou preenchido como zero.</div>')+'<details class="advanced-analysis"><summary>Ver causas, impactos, fontes e detalhes</summary><h4>O que levou ao acontecimento?</h4>'+bullets(x.causes)+'<h4>Como as consequências se espalharam?</h4>'+bullets(x.sequence)+'<h4>Quais áreas foram afetadas?</h4>'+bullets(x.impacts)+'<h4>Dados e fontes utilizados</h4>'+(details||'<p class="muted">Não há série estatística específica desta entidade registrada nesta ficha.</p>')+'<h4>Contexto e cronologia geral</h4><ol class="event-timeline">'+(x.timeline||[]).map(t=>'<li><b>'+esc(t[0])+'</b><span>'+esc(t[1])+'</span></li>').join("")+'</ol><p class="muted">O período mundial não é automaticamente atribuído ao país. Duração, contração e recuperação específicas da entidade exigem séries próprias. Dados ausentes permanecem identificados como pendentes.</p></details>';}
 event.addEventListener("change",draw);country.addEventListener("change",show);draw();
}
function card(title,desc,status,type,key){return '<article class="record"><h3>'+esc(title)+'</h3><p>'+esc(desc||"Sem descrição adicional")+'</p><span class="tag">'+esc(status||"Sem classificação")+'</span><br><button class="delete" data-delete="'+type+'" data-id="'+esc(key)+'">Excluir registro</button></article>'}
function preferredScrollBehavior(){return window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches?"auto":"smooth";}
let currentPrimaryViewId=document.querySelector('nav button[data-tab][aria-current="page"]')?.dataset.tab||"catalogo";
function activateView(viewId,sourceViewId=null){
 const target=document.getElementById(viewId);
 if(!target||!target.classList.contains("view"))return;
 const isPrimaryView=Boolean(document.querySelector('nav button[data-tab="'+viewId+'"]'));
 if(isPrimaryView)currentPrimaryViewId=viewId;
 else if(sourceViewId&&document.querySelector('nav button[data-tab="'+sourceViewId+'"]'))currentPrimaryViewId=sourceViewId;
 document.querySelectorAll(".view").forEach(view=>view.classList.toggle("active",view===target));
 document.querySelectorAll("nav button[data-tab]").forEach(button=>{
  const isCurrentPage=button.dataset.tab===viewId;
  const isCurrentLocation=!isPrimaryView&&button.dataset.tab===currentPrimaryViewId;
  button.classList.toggle("active",isCurrentPage||isCurrentLocation);
  if(isCurrentPage)button.setAttribute("aria-current","page");
  else if(isCurrentLocation)button.setAttribute("aria-current","location");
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
document.addEventListener("click",e=>{
 const trigger=e.target.closest("[data-open-view]");
 if(!trigger)return;
 const sourceView=trigger.closest(".view");
 activateView(trigger.dataset.openView,sourceView?.id||null);
});
document.querySelector("#eventForm").addEventListener("submit",e=>{e.preventDefault();if(!canMutate())return;const form=e.currentTarget,x=formData(form);db.events.push({...x,status:x.status||"Em investigação",id:id(),createdAt:new Date().toISOString()});if(save())form.reset()});
document.querySelector("#evidenceForm").addEventListener("submit",e=>{e.preventDefault();if(!canMutate())return;const form=e.currentTarget,x=formData(form);db.evidences.push({...x,kind:x.kind||"Registro / evidência",id:id(),createdAt:new Date().toISOString()});if(save())form.reset()});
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
  const linkedEvidence=(db.evidences||[]).find(item=>item.id===x.evidenceId);
  if(!linkedEvidence){alert("Selecione uma fonte já cadastrada para criar o vínculo documental por ID.");return;}
  const linkedUrl=safeHref(linkedEvidence.url),candidateUrl=safeHref(x.sourceUrl);
  if(!linkedUrl||!candidateUrl||linkedUrl!==candidateUrl){alert("A URL candidata deve corresponder exatamente à URL da fonte documental selecionada.");return;}
  if(linkedEvidence.eventId&&linkedEvidence.eventId!==x.eventId){alert("A fonte selecionada está vinculada a outro acontecimento. Escolha uma fonte compatível.");return;}
  const record={...x,id:id(),value,evidenceId:linkedEvidence.id,normalizationReference:String(x.normalizationReference||""),normalized:false,validation:"Pendente",status:"PENDENTE_RECONCILIACAO",validated:false,createdAt:new Date().toISOString()};
  try{validateBackupData({...db,icehCandidates:[...(db.icehCandidates||[]),record]});}
  catch(error){alert("Entrada candidata recusada: "+error.message);return;}
  db.icehCandidates.push(record);
  if(save()){form.reset();const status=document.querySelector("#icehCandidateStatus");if(status)status.textContent="Entrada registrada como candidata pendente. A regra oficial ainda não foi reconciliada; nenhum score foi liberado.";}
 });
 document.querySelector("#icehCandidateContext")?.addEventListener("change",()=>{initIcehIntegrity();renderDashboard();});
document.addEventListener("click",e=>{const b=e.target.closest("[data-delete]");if(!b)return;if(!canMutate())return;const type=b.dataset.delete,k={event:"events",evidence:"evidences",cause:"causes",impact:"impacts",assessment:"assessments",study:"countryStudies",icehCandidate:"icehCandidates"}[type];if(!k){console.warn("Tipo de registro não reconhecido:",type);return;}if(type==="event"){const event=db.events.find(x=>x.id===b.dataset.id);const related=[...(db.evidences||[]),...(db.causes||[]),...(db.impacts||[]),...(db.assessments||[]),...(db.icehCandidates||[])].filter(x=>x.eventId===b.dataset.id).length;const relatedStudies=event?.catalogId?(db.countryStudies||[]).filter(x=>x.catalogId===event.catalogId).length:0;if(related||relatedStudies){alert("Este acontecimento possui "+related+" registro(s) vinculado(s) e "+relatedStudies+" ficha(s) nacional(is) associada(s). Para preservar a rastreabilidade, exclua ou reassocie os registros dependentes antes de excluir o acontecimento.");return;}}if(confirm("Excluir este registro?")){db[k]=db[k].filter(x=>x.id!==b.dataset.id);save()}});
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
const ICEH_STARTUP_CLOCK = () => (window.performance && typeof performance.now === "function" ? performance.now() : Date.now());
const ICEH_STARTUP_T0 = ICEH_STARTUP_CLOCK();
function icehStartupLog(stage, startedAt, details = {}) {
 const elapsed = ICEH_STARTUP_CLOCK() - startedAt;
 const payload = { stage, durationMs: Math.round(elapsed * 10) / 10, sinceStartMs: Math.round((ICEH_STARTUP_CLOCK() - ICEH_STARTUP_T0) * 10) / 10, ...details };
 const previous = Array.isArray(window.__ICEH_STARTUP_DIAGNOSTICS) ? window.__ICEH_STARTUP_DIAGNOSTICS : [];
 window.__ICEH_STARTUP_DIAGNOSTICS = [...previous, payload].slice(-20);
 console.info("[ICEH_STARTUP]", JSON.stringify(payload));
}
const icehRegistryStartedAt = ICEH_STARTUP_CLOCK();
const WORLD_ENTITY_REGISTRY = [...new Set([...WORLD_COUNTRIES, ...(window.EVENT_CATALOG||[]).flatMap(event => (event.countries||[]).filter(label => window.isCatalogCountryLabel(label))), ...(window.EVENT_CATALOG||[]).flatMap(event => Object.keys(event.countryData||{}))])].sort((a,b)=>a.localeCompare(b,"pt-BR")).map((name,index)=>({id:"world-label-"+(index+1),name,entityType:"CLASSIFICACAO_PENDENTE",sourceStatus:"PENDENTE_FONTE_PRIMARIA",canonicalIdentityStatus:"NAO_RECONCILIADO"}));
window.WORLD_ENTITY_REGISTRY = WORLD_ENTITY_REGISTRY;
icehStartupLog("world-entity-registry", icehRegistryStartedAt, {entities: WORLD_ENTITY_REGISTRY.length, catalogEntries: (window.EVENT_CATALOG||[]).length});

function initCatalog(){
 const list=document.querySelector("#catalogList"),detail=document.querySelector("#catalogDetail"),search=document.querySelector("#catalogSearch"),category=document.querySelector("#catalogCategory"),country=document.querySelector("#catalogCountry"),period=document.querySelector("#catalogPeriod"),count=document.querySelector("#catalogCount");
 if(!list||!window.EVENT_CATALOG)return;
 const PAGE_SIZE=30;
 let visibleLimit=PAGE_SIZE;
 const allCountries=[...new Set(WORLD_ENTITY_REGISTRY.map(entity=>entity.name))].sort((a,b)=>a.localeCompare(b,"pt-BR"));
 country.innerHTML='<option value="">Todos os países e regiões</option>'+allCountries.map(x=>'<option value="'+esc(x)+'">'+esc(x)+'</option>').join("");
 const categories=[...new Set(EVENT_CATALOG.map(x=>x.category))].sort();
 category.innerHTML='<option value="">Todas as categorias</option>'+categories.map(x=>'<option value="'+esc(x)+'">'+esc(x)+'</option>').join("");
 const excludedStudyLabels=/(global|países? de|outros países|a definir|todos os continentes|efeitos internacionais|países importadores)/i;
 function studyEntityNames(event){
  return [...new Set([...(event.countries||[]),...Object.keys(event.countryData||{})]
   .map(value=>String(value||"").trim())
   .filter(value=>value&&!excludedStudyLabels.test(value)))]
   .sort((left,right)=>left.localeCompare(right,"pt-BR"));
 }
 const periods=[["Antes de 1900",0,1899],["1900–1945",1900,1945],["1946–1990",1946,1990],["1991–2000",1991,2000],["2001–2010",2001,2010],["2011–2020",2011,2020],["2021–2026",2021,2026]];
 period.innerHTML='<option value="">Todos os períodos</option>'+periods.map(p=>'<option value="'+p[1]+':'+p[2]+'">'+p[0]+'</option>').join("");
 function draw(){
  const q=search.value.trim().toLocaleLowerCase("pt-BR"),catValue=category.value,countryValue=country.value,periodValue=period.value;
  const range=periodValue?periodValue.split(":").map(Number):null;
  const rows=EVENT_CATALOG.filter(x=>(!catValue||x.category===catValue)&&(!countryValue||studyEntityNames(x).includes(countryValue))&&(!range||((x.endYear||x.year)>=range[0]&&(x.startYear||x.year)<=range[1]))&&(!q||[x.title,x.region,x.category,x.summary,...(x.countries||[])].join(" ").toLocaleLowerCase("pt-BR").includes(q))).sort((a,b)=>(b.startYear||b.year)-(a.startYear||a.year));
  const visibleRows=rows.slice(0,visibleLimit);
  count.textContent="Exibindo "+visibleRows.length+" de "+rows.length+" acontecimento(s) · "+EVENT_CATALOG.length+" fichas no catálogo";
  list.innerHTML=visibleRows.map(x=>'<article class="record catalog-card" role="button" tabindex="0" data-catalog="'+esc(x.id)+'"><div class="catalog-card-top"><small>'+esc(x.period)+'</small><span class="tag">'+esc(x.category)+'</span></div><h3>'+esc(x.title)+'</h3><p class="country-line">'+esc((x.countries||[x.region]).join(" · "))+'</p><p>'+esc(x.summary)+'</p><div class="catalog-card-bottom"><span>'+((x.sources||[]).length)+' fontes de referência</span><b>Abrir dossiê <span aria-hidden="true">→</span></b></div></article>').join("")||'<p class="muted">Nenhum acontecimento encontrado com esses filtros.</p>';
  if(visibleRows.length<rows.length){
   list.insertAdjacentHTML("beforeend",'<button class="primary" type="button" data-catalog-load-more>Mostrar mais acontecimentos ('+(rows.length-visibleRows.length)+' restantes)</button>');
  }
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
   '<div class="dossier-grid"><div><span>INÍCIO REGISTRADO</span><b>'+esc(x.startYear||x.year)+'</b></div><div><span>PERÍODO FINAL / REFERÊNCIA</span><b>'+(x.endYear&&x.endYear>=(new Date()).getFullYear()?"Em andamento / acompanhamento":esc(x.endYear||x.year))+'</b></div><div><span>ENTIDADES LISTADAS</span><b>'+studyEntityNames(x).length+'</b></div><div><span>FONTES LISTADAS</span><b>'+((x.sources||[]).length)+'</b></div></div>'+
   '<h3>1. Linha do tempo do acontecimento</h3><ol class="event-timeline">'+timeline+'</ol>'+
   '<h3>2. O que levou ao acontecimento?</h3>'+bullets(x.causes)+
   '<h3>3. Como as consequências se propagaram?</h3>'+bullets(x.sequence)+
   '<h3>4. Países, territórios e entidades com registros no catálogo</h3>'+bullets(studyEntityNames(x))+
   '<h3>5. Consequências humanas e econômicas a investigar</h3>'+bullets(x.impacts)+
   '<h3>6. Danos, perdas e montantes</h3><p>'+esc(x.amounts)+'</p><p class="muted">Os montantes serão exibidos quando houver fonte, moeda, período, unidade e metodologia identificáveis. Não há preenchimento automático com números sem comprovação.</p>'+
   '<h3>7. Resposta, reconstrução e recuperação</h3><p>'+esc(x.reconstruction)+'</p><h4>Tempo de recuperação</h4><p>'+esc(x.recovery)+'</p>'+
   '<h3>8. Fontes e evidências documentais para consulta</h3><p class="muted">Fontes de referência já associadas ao acontecimento:</p><div class="evidence-list">'+sources+'</div><h4>Outras fontes que podem fundamentar a investigação</h4><p class="muted">Cada instituição oferece tipos diferentes de dados. A fonte escolhida deve corresponder ao indicador, ao país e ao período; resultados divergentes devem ser mantidos com suas versões e metodologias.</p><div class="evidence-list">'+sourceGuideHtml+'</div>'+
   '<h3>9. Investigação por entidade geográfica</h3><p>Selecione um país, território ou outra entidade para abrir uma ficha própria. As datas e os resultados não são copiados automaticamente do período mundial: precisam ser verificados para aquela entidade.</p><div class="module"><label>País, território ou entidade geográfica a investigar<select id="studyCountry"><option value="">Selecione uma entidade geográfica</option>'+studyEntityNames(x).map(c=>'<option>'+esc(c)+'</option>').join("")+'</select></label><button class="primary" id="openCountryStudy" type="button">Abrir ficha desta entidade</button><div id="countryStudyForm"></div><div id="countryStudyHistory"></div></div>'+
   '<div class="module"><button class="primary" id="useCatalogEvent" type="button">Salvar este evento na minha investigação</button><p id="catalogEventSaveStatus" class="muted" aria-live="polite"></p></div>'+
   '<h3>10. Registrar uma fonte ou documento deste evento</h3><p class="muted">Você pode incluir outra fonte encontrada ou trazida para a investigação. O registro ficará vinculado a este acontecimento, com instituição, tipo, período e link.</p>'+
   '<form id="catalogEvidenceForm" class="module"><label>Nome do documento ou série<input name="title" required placeholder="Ex.: Contas Nacionais Trimestrais — 2008 a 2009"></label><label>Instituição ou autor<input name="author" placeholder="Ex.: IBGE, Banco Central, FMI"></label><label>Tipo de fonte<select name="kind"><option>Fonte primária</option><option>Documento oficial</option><option>Série estatística</option><option>Fonte secundária</option><option>Registro / evidência</option></select></label><label>Link da fonte<input name="url" type="url" placeholder="https://"></label><label>Data ou período<input name="period" placeholder="Ex.: 2007–2010"></label><label>O que esta fonte pode comprovar?<textarea name="notes" rows="2" placeholder="Ex.: PIB trimestral, crédito, desemprego, custo fiscal..."></textarea></label><button class="primary" type="submit">Salvar fonte neste evento</button></form><div id="catalogEventEvidenceList" class="records"></div>';

  document.querySelector("#backCatalog").addEventListener("click",()=>{detail.hidden=true;list.scrollIntoView({behavior:preferredScrollBehavior(),block:"start"})});
  const studyBox=document.querySelector("#countryStudyForm"),historyBox=document.querySelector("#countryStudyHistory"),countrySelect=document.querySelector("#studyCountry");
  function drawStudyHistory(){
   const rows=(db.countryStudies||[]).filter(r=>r.catalogId===x.id);
   historyBox.innerHTML=rows.length?'<h4>Entidades geográficas já consultadas</h4>'+rows.map(r=>'<article class="record"><b>'+esc(r.country)+'</b><p>Período da entidade: '+esc(r.periodLabel||"Não consolidado") +'</p><p>'+esc(r.status||"Ficha consultada")+'</p></article>').join(""):'<p class="muted">As fichas de entidades geográficas consultadas aparecerão aqui automaticamente.</p>';
  }
  function showStudyForm(){
   if(!canMutate())return;
   const countryName=countrySelect.value;
   if(!countryName){studyBox.innerHTML='<p class="muted">Selecione um país, território ou entidade geográfica envolvida neste acontecimento.</p>';return;}
   const data=x.countryData?.[countryName],indicators=data?.indicators||[];
   const record={id:id(),catalogId:x.id,eventTitle:x.title,country:countryName,periodLabel:data?.period||"Período específico da entidade não consolidado",indicatorData:indicators,startDate:data?.startDate||"",endDate:data?.endDate||"",durationText:data?.durationText||"Duração nacional não consolidada",status:indicators.length?"Indicadores cadastrados no catálogo; cronologia da entidade não consolidada":"Ficha estruturada; indicadores e cronologia da entidade pendentes",updatedAt:new Date().toISOString()};
   db.countryStudies=db.countryStudies||[];
   const ix=db.countryStudies.findIndex(r=>r.catalogId===x.id&&r.country===countryName);
   if(ix>=0){record.id=db.countryStudies[ix].id;db.countryStudies[ix]=record;}else db.countryStudies.push(record);
   if(!save()){drawStudyHistory();studyBox.innerHTML='<p class="notice">A ficha não foi salva porque o armazenamento recusou a gravação. Os dados anteriores foram restaurados; tente novamente após liberar espaço e exportar um backup.</p>';return;}
    drawStudyHistory();
   const bullet=arr=>'<ul>'+(arr||[]).map(v=>'<li>'+esc(v)+'</li>').join("")+'</ul>';
   const timelineHtml=(x.timeline||[]).map(t=>'<li><b>'+esc(t[0])+'</b><span>'+esc(t[1])+'</span></li>').join("");
   const formatStudyValue=value=>value===null||value===undefined||value===""?"não informado":typeof value==="number"?new Intl.NumberFormat("pt-BR",{maximumFractionDigits:3}).format(value):esc(value);
   const indicatorsHtml=indicators.length?indicators.map(i=>{
    const href=safeHref(i.url),classification=String(i.classification||"").trim()||"não declarada";
    const sourceLink=href?'<a href="'+esc(href)+'" target="_blank" rel="noopener noreferrer">'+esc(i.source||"Abrir referência")+'</a>':esc(i.source||"Fonte sem link permitido");
    return '<article class="record"><b>'+esc(i.name||"Indicador sem nome")+'</b><p><strong>'+formatStudyValue(i.value)+(i.unit?" "+esc(i.unit):"")+'</strong> · '+esc(i.period||"Período não informado")+'</p><p><b>Classificação declarada:</b> '+esc(classification)+'</p><p>'+esc(i.method||"Método não informado")+'</p><p><b>Referência cadastrada:</b> '+sourceLink+'</p><p class="muted">A referência indicada não comprova, por si só, autenticidade, independência ou validação documental.</p></article>';
   }).join(""):'<div class="notice"><b>Série específica da entidade ainda não incorporada</b><p>A ficha foi estruturada com as informações gerais disponíveis. A série específica da entidade será acrescentada quando houver fonte verificável. Nenhum valor será presumido ou preenchido como zero.</p></div>';
   const studyReferenceCount=indicators.filter(i=>Boolean(safeHref(i.url))).length;
   const studyIndicatorsSummary=indicators.length?'<p class="muted">'+indicators.length+' indicador(es) cadastrados; '+studyReferenceCount+' com URL de referência permitida. Isso não equivale à validação documental nem libera score ICEH.</p>':"";
   const coverageLabels={macroeconomia:"PIB, produto e produção",emprego_renda:"Emprego, salários e renda",comercio:"Comércio e fluxos externos",financeiro:"Crédito, bancos, juros, câmbio e dívida",social_humano:"Consequências humanas e sociais",custos_danos:"Custos, danos e perdas",recuperacao:"Recuperação e reconstrução"};
   const coverageDefs=window.CATALOG_INDICATOR_CATEGORIES||{};
   const coverageEntries=Object.entries(coverageDefs);
   const coveredAreas=coverageEntries.filter(([key,re])=>indicators.some(i=>{re.lastIndex=0;return re.test(String(i.name||""));})).map(([key])=>key);
   const visibleAreas=Object.keys(coverageLabels).filter(key=>coverageEntries.some(([k])=>k===key));
   const coverageHtml='<h4>Auditoria de cobertura desta ficha</h4><p class="muted">'+coveredAreas.length+' de '+visibleAreas.length+' áreas identificadas pelos nomes dos indicadores.</p><ul>'+visibleAreas.map(key=>'<li>'+esc(coverageLabels[key])+' — <b>'+(coveredAreas.includes(key)?'indicador localizado':'não identificado na ficha')+'</b></li>').join("")+'</ul><p class="muted">“Não identificado” significa que ainda não há indicador reconhecido nesta categoria pelo catálogo; não significa resultado zero. A classificação é uma triagem automática pelo nome e exige conferência documental.</p>';

   studyBox.innerHTML='<h4>'+esc(x.title)+' — '+esc(countryName)+'</h4><div class="dossier-grid"><div><span>ENTIDADE GEOGRÁFICA</span><b>'+esc(countryName)+'</b></div><div><span>PERÍODO DA ENTIDADE</span><b>'+esc(data?.period||"Não consolidado") +'</b></div><div><span>INÍCIO DA ENTIDADE</span><b>'+esc(data?.startYear||"Não consolidado")+'</b></div><div><span>FIM DA ENTIDADE</span><b>'+esc(data?.endYear||"Não consolidado")+'</b></div></div>'+catalogDataStatusHtml(data)+'<h4>Contexto e cronologia geral do acontecimento (não equivale à cronologia da entidade)</h4><ol class="event-timeline">'+timelineHtml+'</ol><h4>Causas já registradas</h4>'+bullet(x.causes)+'<h4>Propagação das consequências</h4>'+bullet(x.sequence)+'<h4>Impactos a verificar nesta entidade</h4>'+bullet(x.impacts)+coverageHtml+'<h4>Indicadores da entidade cadastrados no catálogo</h4>'+studyIndicatorsSummary+indicatorsHtml+'<p class="muted">Ficha salva no Painel Integrado. O período mundial é apenas referência: a cronologia, a duração, a contração e a recuperação específicas da entidade serão preenchidas quando houver séries documentadas. Não se confunde indicador com custo total nem com ICEH.</p>';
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
 list.addEventListener("click",e=>{
  if(e.target.closest("[data-catalog-load-more]")){visibleLimit+=PAGE_SIZE;draw();return;}
  activate(e.target);
 });
 list.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();activate(e.target)}});
 [search,country,period,category].forEach(el=>el.addEventListener(el===search?"input":"change",()=>{visibleLimit=PAGE_SIZE;draw();}));
 draw();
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
 let startupStepStartedAt = ICEH_STARTUP_CLOCK();
 render();
 icehStartupLog("render-local-records", startupStepStartedAt, {events: db.events.length, evidences: db.evidences.length, causes: db.causes.length, impacts: db.impacts.length});
 startupStepStartedAt = ICEH_STARTUP_CLOCK();
 initCatalog();
 icehStartupLog("init-catalog", startupStepStartedAt);
 startupStepStartedAt = ICEH_STARTUP_CLOCK();
 initCalculator();
 icehStartupLog("init-calculator", startupStepStartedAt);
 startupStepStartedAt = ICEH_STARTUP_CLOCK();
 initTemporalIndex();
 icehStartupLog("init-temporal-index", startupStepStartedAt);
 const status=document.querySelector("#appStatus");
 if(status)status.textContent=loadIssue
  ?(loadIssueRaw!==null
    ?"ATENÇÃO: os dados locais foram preservados em formato bruto. Use Exportar recuperação bruta antes de qualquer reparo."
    :"ATENÇÃO: o armazenamento local não pôde ser lido. Nenhuma gravação foi feita e não há cópia bruta disponível; verifique o acesso ao armazenamento ou importe um backup válido.")
  :"Aplicativo carregado · "+(window.EVENT_CATALOG||[]).length+" fichas históricas disponíveis.";
 icehStartupLog("startup-modules-complete", ICEH_STARTUP_T0, {catalogEntries: (window.EVENT_CATALOG||[]).length});
}catch(error){
 reportRuntimeFailure(error,"inicialização");
 console.error("[ICEH_STARTUP]", JSON.stringify({stage:"startup-exception",message:String(error&&error.message||error),sinceStartMs:Math.round((ICEH_STARTUP_CLOCK()-ICEH_STARTUP_T0)*10)/10}));
}
