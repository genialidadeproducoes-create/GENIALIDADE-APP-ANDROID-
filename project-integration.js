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
 function collectIcehComponents(countryStudies,evidences,specification,context,sources){
  const expected=new Set(list(specification?.components).map(item=>item.id));
  let scopedStudies=list(countryStudies);
  if(isObject(context)){
   if(context.selected!==true){
    scopedStudies=[];
   }else{
    const norm=value=>typeof value==="string"?value.normalize("NFKC").trim().toLocaleLowerCase("pt-BR"):"";
    const selectedCountry=norm(context.country),selectedPeriod=norm(context.period);
    if(!context.eventId||!selectedCountry||!selectedPeriod){
     scopedStudies=[];
    }else{
     scopedStudies=scopedStudies.filter(study=>{
      const sameEvent=(study?.eventId===context.eventId)||(Boolean(context.catalogId)&&study?.catalogId===context.catalogId);
      return sameEvent&&norm(study?.country)===selectedCountry&&norm(study?.periodLabel||study?.period)===selectedPeriod;
     });
    }
   }
  }
  const evidenceGroups=new Map();
  for(const evidence of list(evidences)){
   if(!evidence||typeof evidence.id!=="string")continue;
   if(!evidenceGroups.has(evidence.id))evidenceGroups.set(evidence.id,[]);
   evidenceGroups.get(evidence.id).push(evidence);
  }
  const evidenceById=new Map([...evidenceGroups].filter(([,items])=>items.length===1).map(([id,items])=>[id,items[0]]));
  const ambiguousEvidenceIds=new Set([...evidenceGroups].filter(([,items])=>items.length>1).map(([id])=>id));
  const sourceGroups=new Map();
  for(const source of list(sources)){
   if(!source||typeof source.id!=="string")continue;
   if(!sourceGroups.has(source.id))sourceGroups.set(source.id,[]);
   sourceGroups.get(source.id).push(source);
  }
  const sourceById=new Map([...sourceGroups].filter(([,items])=>items.length===1).map(([id,items])=>[id,items[0]]));
  const ambiguousSourceIds=new Set([...sourceGroups].filter(([,items])=>items.length>1).map(([id])=>id));
  const candidates=new Map(),rejected=[];
  for(const study of scopedStudies)for(const indicator of list(study?.indicatorData)){
   const component=String(indicator?.icehComponent||indicator?.componentId||"").trim();
   if(!expected.has(component))continue;
   if(ambiguousEvidenceIds.has(indicator.evidenceId)){
    rejected.push({component,reason:"ID_EVIDENCIA_AMBIGUO"});continue;
   }
   const evidence=evidenceById.get(indicator.evidenceId);
   if(!evidence){
    rejected.push({component,reason:"EVIDENCIA_CANONICA_AUSENTE"});continue;
   }
   if(!evidence.sourceId||typeof evidence.sourceId!=="string"){
    rejected.push({component,reason:"EVIDENCIA_LEGADA_SEM_VINCULO_SRC"});continue;
   }
   if(ambiguousSourceIds.has(evidence.sourceId)){
    rejected.push({component,reason:"ID_FONTE_AMBIGUO"});continue;
   }
   const source=sourceById.get(evidence.sourceId);
   if(!source){
    rejected.push({component,reason:"FONTE_SRC_AUSENTE_OU_ID_NAO_UNICO"});continue;
   }
   if(!isHttpUrl(source.url)){
    rejected.push({component,reason:"URL_DA_FONTE_INVALIDA"});continue;
   }
   if(!source.title||!source.kind||!source.responsible||!source.locator){
    rejected.push({component,reason:"FONTE_SRC_COM_METADADOS_INCOMPLETOS"});continue;
   }
   if(!evidence.title||!evidence.claim||!evidence.locator||
      !["observed","derived","proxy_estimate","projection","hypothesis","pending","inconclusive"].includes(evidence.dataClass)){
    rejected.push({component,reason:"EVIDENCIA_EVD_SEM_METADADOS_CANONICOS"});continue;
   }
   const entry={value:indicator.value,normalized:indicator.normalized===true,
    validation:indicator.validation==="Validado"?"Validado":"Pendente",evidence:indicator.evidenceId||"",
    evidenceId:evidence.id,sourceId:source.id,
    evidenceTitle:evidence.title,evidenceClaim:evidence.claim,
    evidenceLocator:indicator.evidenceLocator||evidence.locator||indicator.locator||"",
    normalizationReference:indicator.normalizationReference||"",unit:indicator.unit||"",
    period:indicator.period||study.periodLabel||"",source:source.responsible||source.title,
    sourceUrl:source.url,method:indicator.method||"",
    classification:indicator.classification||"",limitations:indicator.limitations||evidence.notes||"",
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
   if(!entry.evidence||!entry.sourceId||!entry.sourceUrl||!entry.method||!entry.limitations){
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
  const causalReviews=causes.map(record=>causalIntegrity.assess(record));
  const causalReady=causalReviews.filter(result=>result.readyForReview===true).length;

  const master=data.master||icehIntegrity.getTrustedMasterReference();
  const extracted=collectIcehComponents(data.countryStudies,data.evidences,icehIntegrity.getSpecification(),data.icehContext,data.sources);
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
  const evidenceById=new Map();
  for(const evidence of list(data.evidences)){
   if(typeof evidence?.id!=="string"||!evidence.id.trim())continue;
   evidenceIdCounts.set(evidence.id,(evidenceIdCounts.get(evidence.id)||0)+1);
   if(!evidenceById.has(evidence.id))evidenceById.set(evidence.id,evidence);
  }
  const sourceIdCounts=new Map();
  const sourceById=new Map();
  for(const source of list(data.sources)){
   if(typeof source?.id!=="string"||!source.id.trim())continue;
   sourceIdCounts.set(source.id,(sourceIdCounts.get(source.id)||0)+1);
   if(!sourceById.has(source.id))sourceById.set(source.id,source);
  }
  const rejectedLinkComponents=[];
  for(const [componentId,item] of Object.entries(components)){
   const evidence=evidenceById.get(item?.evidenceId);
   const source=sourceById.get(item?.sourceId);
   const validLink=isObject(item)&&typeof item.evidenceId==="string"&&item.evidenceId.trim()&&
    item.evidence===item.evidenceId&&evidenceIdCounts.get(item.evidenceId)===1&&
    typeof item.sourceId==="string"&&item.sourceId.trim()&&sourceIdCounts.get(item.sourceId)===1&&
    evidence?.sourceId===item.sourceId&&source?.id===item.sourceId&&
    (!item.sourceUrl||item.sourceUrl===source.url)&&isHttpUrl(source?.url);
   if(!validLink){
    delete components[componentId];
    rejectedLinkComponents.push({component:componentId,reason:"VINCULO_CANONICO_SRC_EVD_AUSENTE_AMBIGUO_O_DIVERGENTE"});
   }
  }
  const linkedEvidenceComponentCount=Object.values(components).filter(item=>
   isObject(item)&&typeof item.evidenceId==="string"&&item.evidenceId.trim()&&
   item.evidence===item.evidenceId&&evidenceIdCounts.get(item.evidenceId)===1
  ).length;
  const linkedSourceComponentCount=Object.values(components).filter(item=>
   isObject(item)&&typeof item.sourceId==="string"&&item.sourceId.trim()&&
   sourceIdCounts.get(item.sourceId)===1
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
  const sources=list(data.sources);
  const evidences=list(data.evidences);
  const countryStudies=list(data.countryStudies);
  const studyIndicators=countryStudies.reduce((sum,study)=>sum+list(study?.indicatorData).length,0);

  return {
   status:"INTEGRACAO_COM_PENDENCIAS",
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
    linkedSourceComponentCount,
    rejectedCandidates:[...extracted.rejected,...integrationConflicts,...rejectedLinkComponents],
    invalidComponents:invalidIceh,
    masterVersion:icehResult.masterVersion||null
   },
   panel:{
    eventCount:events.length,
    sourceCount:sources.length,
    evidenceCount:evidences.length,
    countryStudyCount:countryStudies.length,
    countryStudyIndicatorCount:studyIndicators
   },
   limitations:[
    "Comparações usam somente indicadores com linha de base explícita; ausência de linha de base não é convertida em zero.",
    "Registros causais e de custos completos ficam disponíveis para revisão humana, não são automaticamente validados.",
    "Grupos de possível sobreposição são sinalizados e não são somados.",
    "Nenhum indicador é associado a R1–R5 ou F1–F6 sem regra metodológica e evidência aprovadas.",
    "O ICEH permanece sem score enquanto houver regra de componente, dado ou validação pendente."
   ]
  };
 }
 root.ProjectIntegration={build,hasExplicitBaseline,collectIcehComponents,isHttpUrl};
 if(typeof module!=="undefined"&&module.exports)module.exports=root.ProjectIntegration;
})(typeof window!=="undefined"?window:globalThis);
