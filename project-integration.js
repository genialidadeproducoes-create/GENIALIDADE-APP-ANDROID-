"use strict";
(function(root){
 function list(value){return Array.isArray(value)?value:[];}
 function isObject(value){return Boolean(value&&typeof value==="object"&&!Array.isArray(value));}
 function isHttpUrl(value){
  if(typeof value!=="string"||!value||value!==value.trim())return false;
  try{
   const parsed=new URL(value);
   return (parsed.protocol==="https:"||parsed.protocol==="http:")&&Boolean(parsed.hostname)&&!parsed.username&&!parsed.password;
  }catch{return false;}
 }
 function hasExplicitBaseline(indicator){
  return isObject(indicator)&&Object.prototype.hasOwnProperty.call(indicator,"baselineValue")&&indicator.baselineValue!==null&&indicator.baselineValue!==undefined&&indicator.baselineValue!=="";
 }
 function collectIcehComponents(countryStudies,evidences,specification,context){
  const expected=new Set(list(specification?.components).map(item=>item.id));
  let scopedStudies=list(countryStudies);
  if(!isObject(context)||context.selected!==true){
   scopedStudies=[];
  }else{
   const norm=value=>typeof value==="string"?value.normalize("NFKC").trim().toLocaleLowerCase("pt-BR"):"";
   const selectedCountry=norm(context.country),selectedPeriod=norm(context.period);
   if(!context.eventId||!selectedCountry||!selectedPeriod){
    scopedStudies=[];
   }else{
    scopedStudies=scopedStudies.filter(study=>{
     const hasEventId=isObject(study)&&Object.prototype.hasOwnProperty.call(study,"eventId");
     const sameEvent=hasEventId?study.eventId===context.eventId:(Boolean(context.catalogId)&&study?.catalogId===context.catalogId);
     return sameEvent&&norm(study?.country)===selectedCountry&&norm(study?.periodLabel||study?.period)===selectedPeriod;
    });
   }
  }
  const evidenceGroups=new Map();
  for(const evidence of list(evidences)){
   if(!evidence||typeof evidence.id!=="string"||!evidence.id.trim())continue;
   if(!evidenceGroups.has(evidence.id))evidenceGroups.set(evidence.id,[]);
   evidenceGroups.get(evidence.id).push(evidence);
  }
  const evidenceById=new Map([...evidenceGroups].filter(([,items])=>items.length===1).map(([id,items])=>[id,items[0]]));
  const ambiguousEvidenceIds=new Set([...evidenceGroups].filter(([,items])=>items.length>1).map(([id])=>id));
  const candidates=new Map(),rejected=[];
  for(const study of scopedStudies)for(const indicator of list(study?.indicatorData)){
   const component=String(indicator?.icehComponent||indicator?.componentId||"").trim();
   if(!expected.has(component))continue;
   if(typeof indicator.evidenceId!=="string"||!indicator.evidenceId.trim()){
    rejected.push({component,reason:"ID_EVIDENCIA_AUSENTE"});continue;
   }
   if(ambiguousEvidenceIds.has(indicator.evidenceId)){
    rejected.push({component,reason:"ID_EVIDENCIA_AMBIGUO"});continue;
   }
   const evidence=evidenceById.get(indicator.evidenceId);
   const entry={value:indicator.value,normalized:indicator.normalized===true,
    validation:indicator.validation==="Validado"?"Validado":"Pendente",evidence:indicator.evidenceId||"",
    evidenceId:indicator.evidenceId||"",
    evidenceLocator:indicator.evidenceLocator||evidence?.locator||indicator.locator||"",
    normalizationReference:indicator.normalizationReference||"",unit:indicator.unit||"",
    period:indicator.period||study.periodLabel||"",source:evidence?.author||evidence?.title||indicator.source||"",
    sourceUrl:isHttpUrl(evidence?.url)?evidence.url:"",method:indicator.method||"",
    classification:indicator.classification||"",limitations:indicator.limitations||evidence?.notes||"",
    ruleDefinition:indicator.ruleDefinition||"",universe:indicator.universe||"",
    indicatorId:indicator.indicatorId||"",vintage:indicator.vintage||"",frequency:indicator.frequency||"",
    direction:indicator.direction||"",transformation:indicator.transformation||"",
    normalizationFormula:indicator.normalizationFormula||"",scale:indicator.scale||"",
    limits:indicator.limits||"",outlierPolicy:indicator.outlierPolicy||"",
    missingDataPolicy:indicator.missingDataPolicy||"",inputHash:indicator.inputHash||"",
    calculationAuthor:indicator.calculationAuthor||"",technicalReviewer:indicator.technicalReviewer||"",
    methodologicalReviewer:indicator.methodologicalReviewer||"",
    reproductionReference:indicator.reproductionReference||"",testReference:indicator.testReference||"",
    responsibleApprover:indicator.responsibleApprover||"",approvalDate:indicator.approvalDate||"",
    approvalVersion:indicator.approvalVersion||"",approvalReference:indicator.approvalReference||""};
   if(evidence?.url&&!entry.sourceUrl){
    rejected.push({component,reason:"URL_DA_EVIDENCIA_INVALIDA"});continue;
   }
   if(!evidence||!entry.evidence||!entry.sourceUrl||!entry.method||!entry.limitations){
    rejected.push({component,reason:"EVIDENCIA_VINCULADA_O_METADADOS_INCOMPLETOS"});continue;
   }
   if(!candidates.has(component))candidates.set(component,[]);
   candidates.get(component).push(entry);
  }
  const components={};
  for(const [id,entries] of candidates){
   if(entries.length===1)components[id]=entries[0];
   else rejected.push({component:id,reason:"MULTIPLAS_CANDIDATURAS_EXIGEM_REVISAO",candidateCount:entries.length});
  }
  return {components,matchedCount:Object.keys(components).length,
   missing:[...expected].filter(id=>!components[id]),rejected};
 }
 function auditEventReferences(events,impacts,causes,catalogEvents){
  const countIds=records=>{
   const counts=new Map();
   for(const event of list(records)){
    if(typeof event?.id!=="string"||!event.id.trim())continue;
    counts.set(event.id,(counts.get(event.id)||0)+1);
   }
   return counts;
  };
  const localCounts=countIds(events);
  const catalogCounts=countIds(catalogEvents);
  // A resolução segue EventReference.findEvent: primeiro o cadastro local,
  // depois o catálogo. IDs repetidos na fonte efetivamente consultada são ambíguos.
  const duplicateEventIds=[
   ...[...localCounts].filter(([,count])=>count>1).map(([id])=>id),
   ...[...catalogCounts].filter(([id,count])=>count>1&&!localCounts.has(id)).map(([id])=>id)
  ];
  const resolve=id=>{
   if(localCounts.has(id))return localCounts.get(id)===1?"VALIDO":"AMBIGUO";
   if(catalogCounts.has(id))return catalogCounts.get(id)===1?"VALIDO":"AMBIGUO";
   return "INEXISTENTE";
  };
  const inspect=(records,kind,required)=>{
   const issues=[];
   for(let index=0;index<list(records).length;index++){
    const id=records[index]?.eventId;
    if(typeof id!=="string"||!id.trim()){
     if(required)issues.push({kind,index,reason:"EVENT_ID_AUSENTE"});
     continue;
    }
    const resolution=resolve(id);
    if(resolution==="INEXISTENTE")issues.push({kind,index,eventId:id,reason:"EVENTO_INEXISTENTE"});
    else if(resolution==="AMBIGUO")issues.push({kind,index,eventId:id,reason:"EVENTO_AMBIGUO"});
   }
   return issues;
  };
  const issues=[...inspect(impacts,"IMPACTO",true),...inspect(causes,"CAUSALIDADE",false)];
  return {status:issues.length||duplicateEventIds.length?"PENDENTE_REFERENCIAS_EVENTO":"REFERENCIAS_EVENTO_CONSISTENTES",
   eventCount:list(events).length,catalogEventCount:list(catalogEvents).length,duplicateEventIds,
   checkedImpactCount:list(impacts).length,
   checkedCauseCount:list(causes).filter(item=>typeof item?.eventId==="string"&&item.eventId.trim()).length,issues};
 }

 function auditEvidenceReferences(countryStudies,evidences,icehCandidates){
  const counts=new Map();
  for(const evidence of list(evidences)){
   if(typeof evidence?.id!=="string"||!evidence.id.trim())continue;
   counts.set(evidence.id,(counts.get(evidence.id)||0)+1);
  }
  const duplicateEvidenceIds=[...counts].filter(([,count])=>count>1).map(([id])=>id);
  const referencedIds=new Set(),issues=[];
  const invalidEvidenceIds=[];
  for(let index=0;index<list(evidences).length;index++){
   const id=list(evidences)[index]?.id;
   if(typeof id!=="string"||!id.trim()){
    invalidEvidenceIds.push(index);
    issues.push({kind:"REGISTRO_DOCUMENTAL",index,reason:"ID_EVIDENCIA_AUSENTE"});
   }
  }
  let checkedReferenceCount=0;
  const inspect=(record,kind,index,required)=>{
   const evidenceId=record?.evidenceId;
   if(typeof evidenceId!=="string"||!evidenceId.trim()){
    if(required)issues.push({kind,index,reason:"EVIDENCE_ID_AUSENTE"});
    return;
   }
   checkedReferenceCount++;
   referencedIds.add(evidenceId);
   const count=counts.get(evidenceId)||0;
   if(count===0){issues.push({kind,index,evidenceId,reason:"EVIDENCIA_INEXISTENTE"});return;}
   if(count>1){issues.push({kind,index,evidenceId,reason:"EVIDENCIA_AMBIGUA"});return;}
   const evidence=list(evidences).find(item=>item?.id===evidenceId);
   if(record?.eventId){
    if(!evidence?.eventId){
     issues.push({kind,index,evidenceId,reason:"EVENTO_DA_EVIDENCIA_AUSENTE"});
    }else if(record.eventId!==evidence.eventId){
     issues.push({kind,index,evidenceId,reason:"EVENTO_DA_EVIDENCIA_DIVERGENTE"});
    }
   }
   if(record?.catalogId){
    if(!evidence?.catalogId){
     issues.push({kind,index,evidenceId,reason:"CATALOGO_DA_EVIDENCIA_AUSENTE"});
    }else if(record.catalogId!==evidence.catalogId){
     issues.push({kind,index,evidenceId,reason:"CATALOGO_DA_EVIDENCIA_DIVERGENTE"});
    }
   }
  };
  for(let studyIndex=0;studyIndex<list(countryStudies).length;studyIndex++){
   const study=list(countryStudies)[studyIndex];
   for(let indicatorIndex=0;indicatorIndex<list(study?.indicatorData).length;indicatorIndex++){
    const indicator=list(study.indicatorData)[indicatorIndex];
    const isIcehComponent=Boolean(String(indicator?.icehComponent||indicator?.componentId||"").trim());
    if(isIcehComponent||typeof indicator?.evidenceId==="string"){
     inspect({...indicator,eventId:indicator?.eventId||study?.eventId,catalogId:indicator?.catalogId||study?.catalogId},
      "INDICADOR_FICHA_NACIONAL",indicatorIndex,isIcehComponent);
    }
   }
  }
  for(let index=0;index<list(icehCandidates).length;index++){
   inspect(list(icehCandidates)[index],"CANDIDATURA_ICEH",index,true);
  }
  const uniqueEvidenceIds=[...counts].filter(([,count])=>count===1).map(([id])=>id);
  const unreferencedEvidenceCount=uniqueEvidenceIds.filter(id=>!referencedIds.has(id)).length;
  return {
   status:issues.length||duplicateEvidenceIds.length||invalidEvidenceIds.length?"PENDENTE_REFERENCIAS_EVIDENCIA":"REFERENCIAS_EVIDENCIA_CONSISTENTES",
   evidenceCount:list(evidences).length,uniqueEvidenceCount:uniqueEvidenceIds.length,
   duplicateEvidenceIds,invalidEvidenceIds,invalidEvidenceIdCount:invalidEvidenceIds.length,
   checkedReferenceCount,unreferencedEvidenceCount,issues
  };
 }
 function auditEvidenceMetadata(evidences){
  const requiredFields=["kind","author","period","url"];
  const issues=[];
  let completeCount=0;
  let validUrlCount=0;
  for(let index=0;index<list(evidences).length;index++){
   const evidence=list(evidences)[index];
   const missingFields=requiredFields.filter(field=>
    typeof evidence?.[field]!=="string"||!evidence[field].trim()
   );
   const urlValid=isHttpUrl(evidence?.url);
   if(urlValid)validUrlCount++;
   if(!urlValid&&!missingFields.includes("url"))missingFields.push("url");
   missingFields.sort((left,right)=>requiredFields.indexOf(left)-requiredFields.indexOf(right));
   if(missingFields.length===0)completeCount++;
   if(missingFields.length){
    issues.push({
     index,evidenceId:typeof evidence?.id==="string"?evidence.id:"",
     reason:"METADADOS_DOCUMENTAIS_INCOMPLETOS",missingFields
    });
   }
   if(evidence?.kind==="Registro / evidência"){
    issues.push({
     index,evidenceId:typeof evidence?.id==="string"?evidence.id:"",
     reason:"TIPO_DOCUMENTAL_GENERICO_PENDENTE",missingFields:[]
    });
   }
  }
  return {
   status:issues.length?"PENDENTE_METADADOS_DOCUMENTAIS":"METADADOS_DOCUMENTAIS_COMPLETOS",
   recordCount:list(evidences).length,completeCount,
   incompleteCount:list(evidences).length-completeCount,
   pendingCount:issues.length,validUrlCount,issues
  };
 }
 function build(input,services){
  const data=isObject(input)?input:{};
  const deps=isObject(services)?services:{};
  const calculator=deps.calculator;
  const impactIntegrity=deps.impactIntegrity;
  const causalIntegrity=deps.causalIntegrity;
  const icehIntegrity=deps.icehIntegrity;
  const requiredServices=[
   ["CALCULATOR",typeof calculator?.calculateChange==="function"],
   ["IMPACT_COST_INTEGRITY",typeof impactIntegrity?.assess==="function"&&typeof impactIntegrity?.analyzeOverlap==="function"],
   ["CAUSAL_RECORD_INTEGRITY",typeof causalIntegrity?.assess==="function"],
   ["ICEH_INTEGRITY",typeof icehIntegrity?.evaluate==="function"&&typeof icehIntegrity?.getTrustedMasterReference==="function"&&typeof icehIntegrity?.getSpecification==="function"&&typeof icehIntegrity?.isTrustedMaster==="function"]
  ];
  const missingServices=requiredServices.filter(([,ok])=>!ok).map(([name])=>name);
  if(missingServices.length){
   return {status:"BLOQUEADO_SERVICOS_AUSENTES",missingServices,score:null};
  }

  const catalog=list(data.catalog);
  const catalogIndicators=[];
  let catalogCountryCount=0;
  for(const event of catalog){
   if(!isObject(event)||!isObject(event.countryData))continue;
   for(const [country,countryRecord] of Object.entries(event.countryData)){
    catalogCountryCount++;
    for(const indicator of list(countryRecord?.indicators)){
     catalogIndicators.push({eventId:event.id||null,country,indicator});
    }
   }
  }

  const comparisons=[];
  let indicatorsWithoutBaseline=0;
  for(const entry of catalogIndicators){
   const indicator=entry.indicator;
   if(!hasExplicitBaseline(indicator)){
    indicatorsWithoutBaseline++;
    continue;
   }
   const result=calculator.calculateChange({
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
   comparisons.push({eventId:entry.eventId,country:entry.country,status:result.status,missing:list(result.missing)});
  }
  const calculatedComparisons=comparisons.filter(item=>item.status==="CALCULADO").length;
  const pendingComparisons=comparisons.length-calculatedComparisons;

  const impacts=list(data.impacts);
  const impactReviews=impacts.map(record=>impactIntegrity.assess(record));
  const impactReady=impactReviews.filter(result=>result.status==="COMPLETO_PARA_REVISAO").length;
  const impactOverlaps=list(impactIntegrity.analyzeOverlap(impacts));

  const causes=list(data.causes);
  const eventReferenceAudit=auditEventReferences(data.events,impacts,causes,catalog);
  const candidateComponentRecords=Object.entries(isObject(data.icehComponents)?data.icehComponents:{}).map(([component,record])=>isObject(record)?{...record,component}:record);
  const evidenceReferenceAudit=auditEvidenceReferences(data.countryStudies,data.evidences,[...list(data.icehCandidates),...candidateComponentRecords]);
  const evidenceMetadataAudit=auditEvidenceMetadata(data.evidences);
  const causalReviews=causes.map(record=>causalIntegrity.assess(record));
  const causalReady=causalReviews.filter(result=>result.readyForReview===true).length;

  const master=data.master||icehIntegrity.getTrustedMasterReference();
  const extracted=collectIcehComponents(data.countryStudies,data.evidences,icehIntegrity.getSpecification(),data.icehContext);
  const components={...extracted.components};
  const integrationConflicts=[];
  const candidateComponents=isObject(data.icehComponents)?data.icehComponents:{};
  const comparableFields=["value","evidenceId","unit","period","sourceUrl","method","normalizationReference"];
  for(const [componentId,candidate] of Object.entries(candidateComponents)){
   const historical=components[componentId];
   if(isObject(historical)&&isObject(candidate)){
    const conflictingFields=comparableFields.filter(field=>{
     const left=historical[field],right=candidate[field];
     return left!==null&&left!==undefined&&left!==""&&right!==null&&right!==undefined&&right!==""&&String(left)!==String(right);
    });
    if(conflictingFields.length){
     delete components[componentId];
     integrationConflicts.push({component:componentId,reason:"CANDIDATO_E_FICHA_HISTORICA_DIVERGENTES",fields:conflictingFields});
     continue;
    }
   }
   components[componentId]=candidate;
  }
  const evidenceIdCounts=new Map();
  for(const evidence of list(data.evidences)){
   if(typeof evidence?.id!=="string"||!evidence.id.trim())continue;
   evidenceIdCounts.set(evidence.id,(evidenceIdCounts.get(evidence.id)||0)+1);
  }
  const linkedEvidenceComponentCount=Object.values(components).filter(item=>
   isObject(item)&&typeof item.evidenceId==="string"&&item.evidenceId.trim()&&
   item.evidence===item.evidenceId&&evidenceIdCounts.get(item.evidenceId)===1
  ).length;
  const icehResult=icehIntegrity.evaluate({master,components});
  const expectedIcehBlockedStatus="PENDENTE_REGRAS_COMPONENTE";
  const icehSpecification=icehIntegrity.getSpecification();
  const masterTrusted=icehIntegrity.isTrustedMaster(master)===true;
  const specMatchesMaster=icehSpecification.masterRegistryStatus==="VERSAO_MESTRE_1_0_ADOTADA"&&
   master?.documentBlobSha1===icehSpecification.masterDocumentBlobSha1&&
   master?.sourceUrl===icehSpecification.masterDocumentUrl;
  const methodologyReady=icehSpecification.calculationEnabled===true&&masterTrusted&&specMatchesMaster;
  const pendingIceh=list(icehResult.pendingRuleComponents);
  const missingIceh=list(icehResult.missingComponents);
  const invalidIceh=list(icehResult.invalidComponents);
  const allowedBlockedStatuses=new Set([expectedIcehBlockedStatus,"PENDENTE_DADOS","BLOQUEADO_VALIDACAO","BLOQUEADO_VERSAO_MESTRE_NAO_RECONHECIDA"]);
  const validCalculatedIceh=methodologyReady&&icehResult.status==="CALCULADO"&&typeof icehResult.score==="number"&&Number.isFinite(icehResult.score)&&pendingIceh.length===0&&missingIceh.length===0&&invalidIceh.length===0;
  const validBlockedIceh=allowedBlockedStatuses.has(icehResult.status)&&icehResult.score===null;
  const icehGatePreserved=validCalculatedIceh||validBlockedIceh;
  const exposedIcehStatus=icehGatePreserved?icehResult.status:"BLOQUEIO_ICEH_NAO_PRESERVADO";
  const exposedIcehScore=validCalculatedIceh?icehResult.score:null;

  const events=list(data.events);
  const evidences=list(data.evidences);
  const countryStudies=list(data.countryStudies);
  const studyIndicators=countryStudies.reduce((sum,study)=>sum+list(study?.indicatorData).length,0);

  return {
   status:"INTEGRACAO_COM_PENDENCIAS",
   eventReferences:eventReferenceAudit,
   evidenceReferences:evidenceReferenceAudit,
   evidenceMetadata:evidenceMetadataAudit,
   calculator:{
    status:comparisons.length===0?"SEM_LINHA_BASE_EXPLICITA":pendingComparisons===0?"COMPARACOES_CALCULADAS":"COMPARACOES_PARCIAIS",
    catalogCountryCount,
    catalogIndicatorCount:catalogIndicators.length,
    explicitBaselineCount:comparisons.length,
    calculatedCount:calculatedComparisons,
    pendingCount:pendingComparisons,
    withoutBaselineCount:indicatorsWithoutBaseline
   },
   causality:{
    status:causalReady===causes.length&&causes.length>0?"COMPLETO_PARA_REVISAO":"PENDENTE_REVISAO",
    recordCount:causes.length,
    completeForReviewCount:causalReady,
    pendingCount:causes.length-causalReady,
    validated:false
   },
   impacts:{
    status:impactReady===impacts.length&&impacts.length>0?"COMPLETO_PARA_REVISAO":"PENDENTE_REVISAO",
    recordCount:impacts.length,
    completeForReviewCount:impactReady,
    pendingCount:impacts.length-impactReady,
    possibleOverlapGroupCount:impactOverlaps.length,
    validated:false
   },
   iceh:{
    status:exposedIcehStatus,
    score:exposedIcehScore,
    gatePreserved:icehGatePreserved,
    masterTrusted,
    specificationMatchesMaster:specMatchesMaster,
    pendingRuleComponents:pendingIceh,
    missingComponents:missingIceh,
    linkedEvidenceComponentCount,
    rejectedCandidates:[...extracted.rejected,...integrationConflicts],
    invalidComponents:invalidIceh,
    masterVersion:icehResult.masterVersion||null
   },
   panel:{
    eventCount:events.length,
    evidenceCount:evidences.length,
    countryStudyCount:countryStudies.length,
    countryStudyIndicatorCount:studyIndicators
   },
   limitations:[
    "Comparações usam somente indicadores com linha de base explícita; ausência de linha de base não é convertida em zero.",
    "Registros causais e de custos completos ficam disponíveis para revisão humana, não são automaticamente validados.",
    "Grupos de possível sobreposição são sinalizados e não são somados.",
    "Nenhum indicador é associado a R1–R5 ou F1–F6 sem regra metodológica e evidência aprovadas.",
    "O ICEH permanece sem score enquanto houver regra de componente, dado ou validação pendente.",
    "A auditoria documental verifica campos operacionais e referências estruturais; não autentica documentos, não avalia a qualidade da fonte e não classifica conteúdo metodológico."
   ]
  };
 }
 root.ProjectIntegration={build,hasExplicitBaseline,collectIcehComponents,isHttpUrl,auditEventReferences,auditEvidenceReferences,auditEvidenceMetadata};
 if(typeof module!=="undefined"&&module.exports)module.exports=root.ProjectIntegration;
})(typeof window!=="undefined"?window:globalThis);
