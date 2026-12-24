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
 function collectIcehComponents(countryStudies,evidences,specification){
  const expected=new Set(list(specification?.components).map(item=>item.id));
  const evidenceGroups=new Map();
  for(const evidence of list(evidences)){
   if(!evidence||typeof evidence.id!=="string")continue;
   if(!evidenceGroups.has(evidence.id))evidenceGroups.set(evidence.id,[]);
   evidenceGroups.get(evidence.id).push(evidence);
  }
  const evidenceById=new Map([...evidenceGroups].filter(([,items])=>items.length===1).map(([id,items])=>[id,items[0]]));
  const ambiguousEvidenceIds=new Set([...evidenceGroups].filter(([,items])=>items.length>1).map(([id])=>id));
  const candidates=new Map(),rejected=[];
  for(const study of list(countryStudies))for(const indicator of list(study?.indicatorData)){
   const component=String(indicator?.icehComponent||indicator?.componentId||"").trim();
   if(!expected.has(component))continue;
   if(ambiguousEvidenceIds.has(indicator.evidenceId)){
    rejected.push({component,reason:"ID_EVIDENCIA_AMBIGUO"});continue;
   }
   const evidence=evidenceById.get(indicator.evidenceId);
   // User-entered flags are not proof of independent review or normalization.
   // Keep extracted records pending until a separately governed review record exists.
   const entry={value:indicator.value,normalized:false,
    validation:"Pendente",evidence:indicator.evidenceId||"",
    normalizationReference:indicator.normalizationReference||"",unit:indicator.unit||"",
    period:indicator.period||study.periodLabel||"",source:evidence?.author||evidence?.title||indicator.source||"",
    sourceUrl:isHttpUrl(evidence?.url)?evidence.url:"",method:indicator.method||"",
    classification:indicator.classification||"",limitations:indicator.limitations||evidence?.notes||""};
   if(evidence?.url&&!entry.sourceUrl){
    rejected.push({component,reason:"URL_DA_EVIDENCIA_INVALIDA"});continue;
   }
   if(!evidence||typeof indicator.evidenceId!=="string"||
      !indicator.evidenceId.trim()||indicator.evidenceId!==indicator.evidenceId.trim()||
      !entry.evidence||!entry.sourceUrl){
    rejected.push({component,reason:"EVIDENCIA_VINCULADA_OU_URL_AUSENTE"});continue;
   }
   if(typeof entry.value!=="number"||!Number.isFinite(entry.value)){
    rejected.push({component,reason:"VALOR_AUSENTE_OU_NAO_NUMERICO"});continue;
   }
   if(!String(entry.unit).trim()||!String(entry.period).trim()||
      !String(entry.method).trim()||!String(entry.limitations).trim()||
      !["observado","derivado","estimativa","proxy"].includes(entry.classification)||
      !String(evidence.author||evidence.title||"").trim()){
    rejected.push({component,reason:"METADADOS_OBRIGATORIOS_INCOMPLETOS"});continue;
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
  const extracted=collectIcehComponents(data.countryStudies,data.evidences,icehIntegrity.getSpecification());
  // The evidence-linked extraction is the only input to the ICEH engine.
  // Ignore the legacy parallel object so it cannot override audited records.
  const components=extracted.components;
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
    linkedEvidenceComponentCount:extracted.matchedCount,
    rejectedCandidates:extracted.rejected,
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
    "O ICEH permanece sem score enquanto houver regra de componente, dado ou validação pendente."
   ]
  };
 }
 root.ProjectIntegration={build,hasExplicitBaseline,collectIcehComponents,isHttpUrl};
 if(typeof module!=="undefined"&&module.exports)module.exports=root.ProjectIntegration;
})(typeof window!=="undefined"?window:globalThis);
