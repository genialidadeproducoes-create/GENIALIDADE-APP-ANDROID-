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
 function collectIcehComponents(countryStudies,evidences,specification,context,srcEvdRegistry,srcEvdIndex){
  const expected=new Set(list(specification?.components).map(item=>item.id));
  const entries=list(countryStudies).map((study,index)=>({study,index}));
  let scopedStudies=entries;
  if(!isObject(context)||context.selected!==true){
   scopedStudies=[];
  }else{
   const norm=value=>typeof value==="string"?value.normalize("NFKC").trim().toLocaleLowerCase("pt-BR"):"";
   const selectedCountry=norm(context.country),selectedPeriod=norm(context.period);
   if(!context.eventId||!selectedCountry||!selectedPeriod){
    scopedStudies=[];
   }else{
    scopedStudies=scopedStudies.filter(({study})=>{
     const hasEventId=isObject(study)&&Object.prototype.hasOwnProperty.call(study,"eventId");
     const sameEvent=hasEventId?study.eventId===context.eventId:(Boolean(context.catalogId)&&study?.catalogId===context.catalogId);
     return sameEvent&&norm(study?.country)===selectedCountry&&norm(study?.periodLabel||study?.period)===selectedPeriod;
    });
   }
  }
  const registryIndex=srcEvdIndex||indexSourceEvidenceRegistry(srcEvdRegistry);
  const candidates=new Map(),rejected=[];
  for(const {study, index:studyIndex} of scopedStudies)for(let indicatorIndex=0;indicatorIndex<list(study?.indicatorData).length;indicatorIndex++){
   const indicator=list(study.indicatorData)[indicatorIndex];
   const component=String(indicator?.icehComponent||indicator?.componentId||"").trim();
   if(!expected.has(component))continue;
   const fichaId=firstText(study,["fichaId","id","recordId"])||"FICHA_SEM_ID_"+(studyIndex+1);
   const indicatorId=firstText(indicator,["indicatorId","code","id","name","label"])||"INDICADOR_SEM_ID_"+(indicatorIndex+1);
   const legacyEvidenceId=firstText(indicator,["evidenceId"])||firstText(indicator?.evidenceRef,["recordId"]);
   if(!legacyEvidenceId){
    rejected.push({component,reason:"ID_EVIDENCIA_AUSENTE",fichaId,indicatorId,fields:["evidenceRef","evidenceId"]});
    continue;
   }
   if(indicator?.evidenceId){
    const legacyMatches=list(evidences).filter(record=>record?.id===indicator.evidenceId);
    if(legacyMatches.length>1){
     rejected.push({component,reason:"ID_EVIDENCIA_AMBIGUO",fichaId,indicatorId,fields:["evidenceId"]});
     continue;
    }
   }
   const reconciliationStudy=isObject(study)&&!Object.prototype.hasOwnProperty.call(study,"eventId")&&firstText(context,["eventId"])
    ?{...study,eventId:firstText(context,["eventId"])}
    :study;
   const use=sourceEvidenceUse(indicator,reconciliationStudy,registryIndex);
   if(!use.ok){
    rejected.push({component,reason:"SRC_EVD_RECONCILIATION_BLOCKED",fichaId,indicatorId,
     fields:use.issues.map(issue=>issue.code)});
    continue;
   }
   const evidence=use.evidenceRaw,sourceRecord=use.sourceRaw;
   const evidenceId=use.evidenceRef.recordId;
   const sourceUrl=normalizedUrl(sourceRecord.url||sourceRecord.source_url||sourceRecord.link)||
    (validDoi(sourceRecord.doi||sourceRecord.DOI||sourceRecord.identificador_doi)?"https://doi.org/"+validDoi(sourceRecord.doi||sourceRecord.DOI||sourceRecord.identificador_doi):"");
   const entry={value:indicator.value,normalized:indicator.normalized===true,
    validation:indicator.validation==="Validado"?"Validado":"Pendente",evidence:evidenceId,evidenceId,
    evidenceRef:use.evidenceRef,sourceRef:use.sourceRef,
    evidenceLocator:indicator.evidenceLocator||evidence.locator||evidence.localizador||evidence.document_locator||"",
    normalizationReference:indicator.normalizationReference||"",unit:indicator.unit||"",
    period:indicator.period||study.periodLabel||study.period||"",source:firstText(sourceRecord,["institution","instituicao","author","autor","publisher","editor","title","titulo"]),
    sourceTitle:firstText(sourceRecord,["title","titulo","name","nome"]),
    sourceUrl,method:indicator.method||"",classification:indicator.classification||"",
    limitations:indicator.limitations||evidence.limitations||evidence.notes||"",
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
   if(!entry.sourceUrl||!entry.method||!entry.limitations){
    rejected.push({component,reason:"METADADOS_DO_INDICADOR_INCOMPLETOS",fields:[!entry.sourceUrl?"sourceUrl":"",!entry.method?"method":"",!entry.limitations?"limitations":""].filter(Boolean)});
    continue;
   }
   if(!candidates.has(component))candidates.set(component,[]);
   candidates.get(component).push(entry);
  }
  const components={};
  for(const [id,componentEntries] of candidates){
   if(componentEntries.length===1)components[id]=componentEntries[0];
   else rejected.push({component:id,reason:"MULTIPLAS_CANDIDATURAS_EXIGEM_REVISAO",candidateCount:componentEntries.length});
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
  const issues=[...inspect(impacts,"IMPACTO",true),...inspect(causes,"CAUSALIDADE",true)];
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

 function typedReference(value){
  return isObject(value)&&Object.keys(value).length===2&&
   typeof value.sourceId==="string"&&value.sourceId.trim()&&
   typeof value.recordId==="string"&&value.recordId.trim();
 }
 function typedReferenceKey(value){
  return typedReference(value)?JSON.stringify([value.sourceId,value.recordId]):"";
 }
 function stableValue(value){
  if(value===null||typeof value!=="object")return JSON.stringify(value);
  if(Array.isArray(value))return "["+value.map(stableValue).join(",")+"]";
  return "{"+Object.keys(value).sort().map(key=>JSON.stringify(key)+":"+stableValue(value[key])).join(",")+"}";
 }
function hasLocatorValue(value){
  return value!==null&&value!==undefined&&!(typeof value==="string"&&!value.trim());
 }
 function resolveDocumentLocator(raw){
  return ["locator","localizador","document_locator"]
   .map(field=>raw?.[field]).find(hasLocatorValue);
 }
 function normalizedLocatorValue(value){
  if(typeof value==="string")return value.normalize("NFKC").trim().replace(/\s+/g," ").toLocaleLowerCase("pt-BR");
  if(Array.isArray(value))return value.map(normalizedLocatorValue);
  if(isObject(value)){
   const normalized={};
   for(const key of Object.keys(value).sort()){
    const item=value[key];
    if(!hasLocatorValue(item))continue;
    normalized[key]=normalizedLocatorValue(item);
   }
   return normalized;
  }
  return value;
 }
 function locatorComponentValueIssue(field,value){
  if(!hasLocatorValue(value))return "";
  if(typeof value==="number")return Number.isSafeInteger(value)&&value>=1?"":"INVALID_NUMERIC_VALUE";
  if(typeof value==="string"){
   const normalized=value.normalize("NFKC").trim();
   const coordinateFields=["page","page_number","row","linha","cell","celula"];
   if(coordinateFields.includes(field)&&/^[+-]?[0-9]+([.][0-9]*)?$|^[+-]?[.][0-9]+$/.test(normalized)){
    const numeric=Number(normalized);
    return Number.isSafeInteger(numeric)&&numeric>=1?"":"INVALID_NUMERIC_COORDINATE";
   }
   return "";
  }
  return "INVALID_COMPONENT_TYPE";
 }
 function locatorComponentValueIssues(locator){
  if(!isObject(locator)||Array.isArray(locator))return [];
  const fields=["page","page_number","table","tabela","row","linha","cell","celula",
   "sheet","folha","section","secao","paragraph","paragrafo","figure","figura","item","record","registro"];
  return fields.flatMap(field=>{
   if(!hasLocatorValue(locator[field]))return [];
   const reason=locatorComponentValueIssue(field,locator[field]);
   return reason?[{field,reason}]:[];
  });
 }
 function locatorComponentConflicts(locator){
  if(!isObject(locator)||Array.isArray(locator))return [];
  const groups=[
   ["page","page_number"],["table","tabela"],["row","linha"],["cell","celula"],
   ["sheet","folha"],["section","secao"],["paragraph","paragrafo"],
   ["figure","figura"]
  ];
  return groups.filter(fields=>{
   const values=fields.filter(field=>hasLocatorValue(locator[field]))
    .map(field=>stableValue(normalizedLocatorValue(locator[field])));
   return new Set(values).size>1;
  });
 }
 function inspectDocumentLocator(raw){
  const aliasFields=["locator","localizador","document_locator"];
  const locator=resolveDocumentLocator(raw);
  const aliases=aliasFields.filter(field=>hasLocatorValue(raw?.[field]))
   .map(field=>({field,value:stableValue(normalizedLocatorValue(raw[field]))}));
  const issues=[];
  if(new Set(aliases.map(item=>item.value)).size>1)
   issues.push({code:"DOCUMENT_LOCATOR_ALIAS_CONFLICT",field:"locator",aliases:aliases.map(item=>item.field)});
  const componentConflicts=locatorComponentConflicts(locator);
  if(componentConflicts.length)
   issues.push({code:"DOCUMENT_LOCATOR_COMPONENT_CONFLICT",field:"locator",components:componentConflicts});
  const invalidComponents=locatorComponentValueIssues(locator);
  if(invalidComponents.length)
   issues.push({code:"DOCUMENT_LOCATOR_COMPONENT_INVALID",field:"locator",invalidComponents});
  const containerInvalid=hasLocatorValue(locator)&&typeof locator!=="string"&&
   (!isObject(locator)||Array.isArray(locator));
  if(containerInvalid)issues.push({code:"DOCUMENT_LOCATOR_INVALID_TYPE",field:"locator"});
  const fields=["page","page_number","table","tabela","row","linha","cell","celula",
   "sheet","folha","section","secao","paragraph","paragrafo","figure","figura","item","record","registro"];
  const invalidFields=new Set(invalidComponents.map(item=>item.field));
  const complete=typeof locator==="string"?Boolean(locator.trim()):
   isObject(locator)&&!Array.isArray(locator)&&fields.some(field=>
    hasLocatorValue(locator[field])&&!invalidFields.has(field));
  if(!complete&&!invalidComponents.length&&!containerInvalid)
   issues.push({code:"DOCUMENT_LOCATOR_MISSING",field:"locator"});
  return {locator,complete,issues};
 }
 function validDoi(value){
  if(typeof value!=="string")return "";
  const doi=value.trim().replace(/^https?:\/\/(?:dx\.)?doi\.org\//i,"").replace(/^doi:\s*/i,"").toLowerCase();
  return /^10\.\d{4,9}\/\S+$/.test(doi)?doi:"";
 }
 function normalizedUrl(value){
  if(!isHttpUrl(value))return "";
  try{
   const url=new URL(value);
   url.hash="";
   for(const key of [...url.searchParams.keys()])if(/^utm_/i.test(key)||["fbclid","gclid"].includes(key.toLowerCase()))url.searchParams.delete(key);
   if(url.pathname.length>1)url.pathname=url.pathname.replace(/\/+$/,"");
   return url.href;
  }catch{return "";}
 }
 function bibliographicAliasConflict(raw,fields,normalizer){
  const entries=fields.filter(field=>hasLocatorValue(raw?.[field]))
   .map(field=>({field,value:normalizer(raw[field])})).filter(item=>item.value);
  return new Set(entries.map(item=>item.value)).size>1?entries.map(item=>item.field):[];
 }
 function firstText(record,fields){
  for(const field of fields){
   const value=record?.[field];
   if(typeof value==="string"&&value.trim())return value.trim();
   if(typeof value==="number"&&Number.isFinite(value))return String(value);
  }
  return "";
 }
 function fieldsWithValue(record,fields){
  const raw=isObject(record?.rawRecord)?record.rawRecord:{};
  return fields.filter(field=>{
   const value=raw[field];
   return typeof value==="string"?Boolean(value.trim()):value!==null&&value!==undefined;
  });
 }
 function validSpreadsheetCellReference(value){
  if(typeof value!=="string")return false;
  const match=value.trim().match(/^\$?([A-Z]{1,3})\$?([1-9]\d{0,6})(?::\$?([A-Z]{1,3})\$?([1-9]\d{0,6}))?$/i);
  if(!match)return false;
  const columnNumber=letters=>{
   let number=0;
   for(const letter of letters.toUpperCase())number=number*26+letter.charCodeAt(0)-64;
   return number;
  };
  const firstColumn=columnNumber(match[1]),firstRow=Number(match[2]);
  const lastColumn=match[3]?columnNumber(match[3]):firstColumn;
  const lastRow=match[4]?Number(match[4]):firstRow;
  return firstColumn<=16384&&lastColumn<=16384&&firstRow<=1048576&&lastRow<=1048576&&
   lastColumn>=firstColumn&&lastRow>=firstRow;
 }
 function fieldProvenanceProblem(record,field,expectedSheet){
  const fields=record?.provenance?.fields;
  const entry=isObject(fields)?fields[field]:null;
  if(!isObject(entry)||!firstText(entry,["sheet"])||!firstText(entry,["cell"]))return "MISSING";
  if(expectedSheet&&firstText(entry,["sheet"])!==expectedSheet)return "SHEET_MISMATCH";
  if(!validSpreadsheetCellReference(firstText(entry,["cell"])))return "INVALID_CELL_REFERENCE";
  return "";
 }
 function hasFieldProvenance(record,field,expectedSheet){
  return fieldProvenanceProblem(record,field,expectedSheet)==="";
 }
 function addFieldProvenanceIssue(issues,record,kind,fields){
  const expectedSheet=kind==="SOURCE"?"Fontes":"Evidencias";
  for(const field of fieldsWithValue(record,fields)){
   const problem=fieldProvenanceProblem(record,field,expectedSheet);
   if(problem)issues.push({code:kind+"_FIELD_PROVENANCE_"+problem,field});
  }
 }
 function sourceFingerprint(record){
  const raw=record?.rawRecord||{};
  const doi=validDoi(raw.doi||raw.DOI||raw.identificador_doi);
  if(doi)return "doi:"+doi;
  const url=normalizedUrl(raw.url||raw.source_url||raw.link);
  if(!url)return "";
  const title=firstText(raw,["title","titulo","name","nome"])
   .normalize("NFKC").trim().replace(/\s+/g," ").toLocaleLowerCase("pt-BR");
  const publication=firstText(raw,["publication_year","ano_publicacao","published_at","period","periodo","date","data"])
   .normalize("NFKC").trim().toLocaleLowerCase("pt-BR");
  return "url:"+url+(title||publication?"|"+title+"|"+publication:"");
 }
 function normalizedDocumentTitle(record){
  return firstText(record?.rawRecord||{},["document_title","titulo_documento","title","titulo"])
   .normalize("NFKC").trim().replace(/\s+/g," ").toLocaleLowerCase("pt-BR");
 }
 function evidenceTitleFingerprint(record){
  const sourceKey=typedReferenceKey(record?.references?.sourceRef);
  const title=normalizedDocumentTitle(record);
  return sourceKey&&title?JSON.stringify([sourceKey,title]):"";
 }
 function evidenceDocumentFingerprint(record){
  const raw=record?.rawRecord||{};
  const titleKey=evidenceTitleFingerprint(record);
  const period=firstText(raw,["period","periodo","publication_year","ano_publicacao","date","data"])
   .normalize("NFKC").trim().toLocaleLowerCase("pt-BR");
  if(!titleKey)return "";
  return JSON.stringify([titleKey,period]);
 }
 function evidenceFingerprint(record){
  const documentKey=evidenceDocumentFingerprint(record);
  const raw=record?.rawRecord||{};
  const locator=resolveDocumentLocator(raw)||"";
  const normalizedLocator=stableValue(normalizedLocatorValue(locator));
  if(!documentKey||!normalizedLocator||normalizedLocator==="null"||normalizedLocator==="{}"||normalizedLocator==="\"\"")return "";
  return JSON.stringify([documentKey,normalizedLocator]);
 }
 function indexSourceEvidenceRegistry(registry){
  const tables=isObject(registry?.tables)?registry.tables:{};
  const sources=list(tables.Fontes),evidences=list(tables.Evidencias);
  const group=(rows)=> {
   const map=new Map();
   rows.forEach(record=>{
    const key=typedReferenceKey({sourceId:record?.sourceId,recordId:record?.recordId});
    if(!key)return;
    if(!map.has(key))map.set(key,[]);
    map.get(key).push(record);
   });
   return map;
  };
  const sourceByRef=group(sources),evidenceByRef=group(evidences);
  const groupFingerprint=(rows,fingerprint)=>{
   const map=new Map();
   rows.forEach(record=>{
    const value=fingerprint(record);
    if(!value)return;
    if(!map.has(value))map.set(value,[]);
    map.get(value).push(record);
   });
   return map;
  };
  const sourceFingerprints=groupFingerprint(sources,sourceFingerprint);
  const evidenceFingerprints=groupFingerprint(evidences,evidenceFingerprint);
  const evidenceDocumentFingerprints=groupFingerprint(evidences,evidenceDocumentFingerprint);
  const evidenceTitleFingerprints=groupFingerprint(evidences,evidenceTitleFingerprint);
  const duplicateSourceFingerprintKeys=new Set([...sourceFingerprints].filter(([,rows])=>rows.length>1).map(([key])=>key));
  const duplicateEvidenceFingerprintKeys=new Set([...evidenceFingerprints].filter(([,rows])=>rows.length>1).map(([key])=>key));
  return {sources,evidences,sourceByRef,evidenceByRef,sourceFingerprints,evidenceFingerprints,evidenceDocumentFingerprints,evidenceTitleFingerprints,
   duplicateSourceFingerprintKeys,duplicateEvidenceFingerprintKeys,
   duplicateSourceKeys:new Set([...sourceByRef].filter(([,rows])=>rows.length>1).map(([key])=>key)),
   duplicateEvidenceKeys:new Set([...evidenceByRef].filter(([,rows])=>rows.length>1).map(([key])=>key))};
 }
 function isValidReviewDate(value){
  if(typeof value!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
  const [year,month,day]=value.split("-").map(Number);
  const date=new Date(Date.UTC(year,month-1,day));
  return date.getUTCFullYear()===year&&date.getUTCMonth()===month-1&&date.getUTCDate()===day;
 }
 function reviewMetadataIssues(record,kind){
  const raw=record?.rawRecord||{},issues=[];
  if(raw.reconciliation_status!=="RECONCILED")issues.push({code:kind+"_NOT_RECONCILED",field:"reconciliation_status"});
  if(!firstText(raw,["reconciliation_reviewer"]))issues.push({code:kind+"_REVIEWER_MISSING",field:"reconciliation_reviewer"});
  const reviewDate=firstText(raw,["reconciliation_date"]);
  if(!reviewDate)issues.push({code:kind+"_REVIEW_DATE_MISSING",field:"reconciliation_date"});
  else if(!isValidReviewDate(reviewDate))issues.push({code:kind+"_REVIEW_DATE_INVALID",field:"reconciliation_date"});
  if(!firstText(raw,["reconciliation_reference"]))issues.push({code:kind+"_REVIEW_REFERENCE_MISSING",field:"reconciliation_reference"});
  if(!isObject(record?.provenance)||Object.keys(record.provenance).length===0)issues.push({code:kind+"_PROVENANCE_MISSING",field:"provenance"});
  return issues;
 }
 function sourceEvidenceUse(indicator,study,registryIndex){
  const issues=[];
  if(indicator?.sourceRef!==undefined&&indicator.sourceRef!==null&&!typedReference(indicator.sourceRef))
   issues.push({code:"INDICATOR_SOURCE_REFERENCE_INVALID",field:"sourceRef"});
  const evidenceRef=indicator?.evidenceRef;
  if(!typedReference(evidenceRef)){
   issues.push({code:typeof indicator?.evidenceId==="string"&&indicator.evidenceId.trim()?"LEGACY_EVIDENCE_ID_ONLY":"EVIDENCE_REF_MISSING",field:"evidenceRef"});
   return {ok:false,issues,evidenceRef:null,sourceRef:null,evidenceRecord:null,sourceRecord:null};
  }
  const evidenceKey=typedReferenceKey(evidenceRef);
  if(registryIndex.duplicateEvidenceKeys.has(evidenceKey)){
   issues.push({code:"DUPLICATE_EVIDENCE_REFERENCE",field:"evidenceRef"});
   return {ok:false,issues,evidenceRef,sourceRef:null,evidenceRecord:null,sourceRecord:null};
  }
  const evidenceMatches=registryIndex.evidenceByRef.get(evidenceKey)||[];
  if(evidenceMatches.length!==1){
   issues.push({code:evidenceMatches.length?"AMBIGUOUS_EVIDENCE_REFERENCE":"EVIDENCE_REFERENCE_NOT_FOUND",field:"evidenceRef"});
   return {ok:false,issues,evidenceRef,sourceRef:null,evidenceRecord:null,sourceRecord:null};
  }
  const evidenceRecord=evidenceMatches[0],evidenceRaw=evidenceRecord.rawRecord||{};
  if(evidenceRecord.recordId!==evidenceRaw.evidencia_id)issues.push({code:"EVIDENCE_PRIMARY_KEY_MISMATCH",field:"evidencia_id"});
  if(indicator?.evidenceId&&indicator.evidenceId!==evidenceRef.recordId)issues.push({code:"LEGACY_EVIDENCE_ID_MISMATCH",field:"evidenceId"});
  issues.push(...reviewMetadataIssues(evidenceRecord,"EVIDENCE"));
  const documentTitle=firstText(evidenceRaw,["document_title","titulo_documento","title","titulo"]);
  const documentType=firstText(evidenceRaw,["document_type","tipo_documental","kind","tipo"]);
  if(!documentTitle)issues.push({code:"DOCUMENT_TITLE_MISSING",field:"document_title"});
  if(!documentType||/^(registro\s*\/\s*evid[eê]ncia|documento|não classificado|nao classificado)$/i.test(documentType))
   issues.push({code:"DOCUMENT_TYPE_UNCLASSIFIED",field:"document_type"});
  const locatorAudit=inspectDocumentLocator(evidenceRaw);
  const locator=locatorAudit.locator;
  issues.push(...locatorAudit.issues);
  const sourceRef=evidenceRecord.references?.sourceRef;
  const evidenceSourceId=firstText(evidenceRaw,["fonte_id"]);
  if(!evidenceSourceId)issues.push({code:"EVIDENCE_SOURCE_RAW_ID_MISSING",field:"fonte_id"});
  else if(typedReference(sourceRef)&&evidenceSourceId!==sourceRef.recordId)
   issues.push({code:"EVIDENCE_SOURCE_REFERENCE_MISMATCH",field:"fonte_id"});
  if(!typedReference(sourceRef))issues.push({code:"BIBLIOGRAPHIC_SOURCE_REF_MISSING",field:"references.sourceRef"});
  let sourceRecord=null,sourceRaw={};
  if(typedReference(sourceRef)){
   const sourceKey=typedReferenceKey(sourceRef);
   if(registryIndex.duplicateSourceKeys.has(sourceKey))issues.push({code:"DUPLICATE_SOURCE_REFERENCE",field:"sourceRef"});
   const matches=registryIndex.sourceByRef.get(sourceKey)||[];
   if(matches.length!==1)issues.push({code:matches.length?"AMBIGUOUS_SOURCE_REFERENCE":"SOURCE_REFERENCE_NOT_FOUND",field:"sourceRef"});
   else sourceRecord=matches[0];
  }
  if(sourceRecord){
   sourceRaw=sourceRecord.rawRecord||{};
   if(sourceRecord.recordId!==sourceRaw.fonte_id)issues.push({code:"SOURCE_PRIMARY_KEY_MISMATCH",field:"fonte_id"});
   issues.push(...reviewMetadataIssues(sourceRecord,"SOURCE"));
   const title=firstText(sourceRaw,["title","titulo","name","nome"]);
   const institution=firstText(sourceRaw,["institution","instituicao","author","autor","publisher","editor"]);
   const period=firstText(sourceRaw,["publication_year","ano_publicacao","published_at","period","periodo","date","data"]);
   const sourceType=firstText(sourceRaw,["source_type","tipo_fonte","kind","tipo"]);
   const sourceUrl=sourceRaw.url||sourceRaw.source_url||sourceRaw.link;
   const doi=validDoi(sourceRaw.doi||sourceRaw.DOI||sourceRaw.identificador_doi);
   const urlAliasConflicts=bibliographicAliasConflict(sourceRaw,["url","source_url","link"],normalizedUrl);
   if(urlAliasConflicts.length)issues.push({code:"BIBLIOGRAPHIC_URL_ALIAS_CONFLICT",field:"url",aliases:urlAliasConflicts});
   const doiAliasConflicts=bibliographicAliasConflict(sourceRaw,["doi","DOI","identificador_doi"],validDoi);
   if(doiAliasConflicts.length)issues.push({code:"BIBLIOGRAPHIC_DOI_ALIAS_CONFLICT",field:"doi",aliases:doiAliasConflicts});
   if(!title)issues.push({code:"BIBLIOGRAPHIC_TITLE_MISSING",field:"title"});
   if(!institution)issues.push({code:"BIBLIOGRAPHIC_AUTHOR_OR_INSTITUTION_MISSING",field:"institution"});
   if(!period)issues.push({code:"BIBLIOGRAPHIC_PUBLICATION_PERIOD_MISSING",field:"publication_year"});
   if(!sourceType||/^(registro\s*\/\s*evid[eê]ncia|documento|não classificado|nao classificado)$/i.test(sourceType))issues.push({code:"BIBLIOGRAPHIC_SOURCE_TYPE_UNCLASSIFIED",field:"source_type"});
   if(!normalizedUrl(sourceUrl)&&!doi)issues.push({code:"BIBLIOGRAPHIC_URL_OR_DOI_MISSING",field:"url"});
   if(doi||normalizedUrl(sourceUrl)){
    const fingerprint=sourceFingerprint(sourceRecord);
    if(fingerprint&&registryIndex.duplicateSourceFingerprintKeys.has(fingerprint))
     issues.push({code:"POSSIBLE_DUPLICATE_BIBLIOGRAPHIC_SOURCE",field:"url/doi"});
   }
  }
  if(registryIndex.duplicateEvidenceFingerprintKeys.has(evidenceFingerprint(evidenceRecord)))issues.push({code:"POSSIBLE_DUPLICATE_DOCUMENTARY_EVIDENCE",field:"document_title/locator"});
  if(typedReference(indicator?.sourceRef)&&typedReference(sourceRef)&&
   typedReferenceKey(indicator.sourceRef)!==typedReferenceKey(sourceRef))
   issues.push({code:"INDICATOR_SOURCE_REFERENCE_MISMATCH",field:"sourceRef"});
  const indicatorPeriod=firstText(indicator,["period","periodLabel"])||firstText(study,["periodLabel","period"]);
  if(!indicatorPeriod)issues.push({code:"INDICATOR_PERIOD_MISSING",field:"period"});
  const expectedEventId=firstText(study,["eventId"])||firstText(indicator,["eventId"]);
  const evidenceEventId=firstText(evidenceRaw,["evento_id","eventId"]);
  if(expectedEventId&&!evidenceEventId)issues.push({code:"EVENTO_DA_EVIDENCIA_AUSENTE",field:"evento_id"});
  if(study?.eventId&&evidenceEventId&&study.eventId!==evidenceEventId)issues.push({code:"EVIDENCE_EVENT_MISMATCH",field:"evento_id"});
  if(indicator?.eventId&&evidenceEventId&&indicator.eventId!==evidenceEventId)issues.push({code:"INDICATOR_EVENT_MISMATCH",field:"evento_id"});
  const expectedCatalogId=firstText(study,["catalogId"])||firstText(indicator,["catalogId"]);
  const evidenceCatalogId=firstText(evidenceRaw,["catalog_id","catalogId"]);
  if(expectedCatalogId&&!evidenceCatalogId)issues.push({code:"CATALOGO_DA_EVIDENCIA_AUSENTE",field:"catalog_id"});
  if(study?.catalogId&&evidenceCatalogId&&study.catalogId!==evidenceCatalogId)issues.push({code:"EVIDENCE_CATALOG_MISMATCH",field:"catalog_id"});
  if(indicator?.catalogId&&evidenceCatalogId&&indicator.catalogId!==evidenceCatalogId)issues.push({code:"INDICATOR_CATALOG_MISMATCH",field:"catalog_id"});

  // Proveniência precisa apontar para a célula de cada campo efetivamente usado.
  for(const fields of [
   ["evidencia_id"],
   ["document_title","titulo_documento","title","titulo"],
   ["document_type","tipo_documental","kind","tipo"],
   ["locator","localizador","document_locator"],
   ["fonte_id"]
  ])addFieldProvenanceIssue(issues,evidenceRecord,"EVIDENCE",fields);
  if(expectedEventId||evidenceEventId)addFieldProvenanceIssue(issues,evidenceRecord,"EVIDENCE",["evento_id","eventId"]);
  if(expectedCatalogId||evidenceCatalogId)addFieldProvenanceIssue(issues,evidenceRecord,"EVIDENCE",["catalog_id","catalogId"]);
  if(firstText(evidenceRaw,["event_scope_status","eventScopeStatus"]))
   addFieldProvenanceIssue(issues,evidenceRecord,"EVIDENCE",["event_scope_status","eventScopeStatus"]);
  if(firstText(evidenceRaw,["event_scope_reason","eventScopeReason"]))
   addFieldProvenanceIssue(issues,evidenceRecord,"EVIDENCE",["event_scope_reason","eventScopeReason"]);

  for(const fields of [
   ["fonte_id"],
   ["title","titulo","name","nome"],
   ["institution","instituicao","author","autor","publisher","editor"],
   ["publication_year","ano_publicacao","published_at","period","periodo","date","data"],
   ["source_type","tipo_fonte","kind","tipo"]
  ])addFieldProvenanceIssue(issues,sourceRecord,"SOURCE",fields);
  const sourceLocationFields=[
   ...["url","source_url","link"].filter(field=>normalizedUrl(sourceRaw[field])),
   ...["doi","DOI","identificador_doi"].filter(field=>validDoi(sourceRaw[field]))
  ];
  for(const sourceLocationField of sourceLocationFields){
   const problem=fieldProvenanceProblem(sourceRecord,sourceLocationField,"Fontes");
   if(problem)issues.push({code:"SOURCE_FIELD_PROVENANCE_"+problem,field:sourceLocationField});
  }
  return {ok:issues.length===0,issues,evidenceRef,sourceRef,evidenceRecord,sourceRecord,evidenceRaw,sourceRaw};
 }
 function auditSourceEvidenceReconciliation(countryStudies,legacyEvidences,registry){
  const registryIndex=indexSourceEvidenceRegistry(registry);
  const perFiche=[],perIndicator=[],evidenceUses=new Map(),sourceUses=new Map(),
   legacyEvidenceUses=new Map(),legacySourceUrlUses=new Map(),unclassifiedLegacyRecords=[];
  const track=(map,key,use)=>{
   if(!key)return;
   if(!map.has(key))map.set(key,[]);
   map.get(key).push(use);
  };
  for(let studyIndex=0;studyIndex<list(countryStudies).length;studyIndex++){
   const study=list(countryStudies)[studyIndex];
   const fichaId=firstText(study,["fichaId","id","recordId"])||"FICHA_SEM_ID_"+(studyIndex+1);
   const origin=firstText(study,["origin"])||"FICHA_OPERACIONAL";
   const fiche={studyIndex,fichaId,origin,country:firstText(study,["country","pais"]),
    period:firstText(study,["periodLabel","period"]),indicatorCount:0,blockedIndicatorCount:0,
    issueCount:0,status:"SEM_INDICADORES",indicators:[]};
   for(let indicatorIndex=0;indicatorIndex<list(study?.indicatorData).length;indicatorIndex++){
    const indicator=list(study.indicatorData)[indicatorIndex];
    const indicatorId=firstText(indicator,["indicatorId","code","id","name","label","componentId","icehComponent"])||"INDICADOR_SEM_ID_"+(indicatorIndex+1);
    const use=sourceEvidenceUse(indicator,study,registryIndex);
    const item={studyIndex,indicatorIndex,fichaId,origin,indicatorId,
     component:firstText(indicator,["icehComponent","componentId"]),country:fiche.country,
     period:firstText(indicator,["period"])||fiche.period,evidenceRef:use.evidenceRef,sourceRef:use.sourceRef,
     declaredSourceRef:indicator?.sourceRef??null,
     extractable:use.ok,status:use.ok?"RECONCILIADO":"PENDENTE",issues:use.issues};
    if(use.evidenceRef)track(evidenceUses,typedReferenceKey(use.evidenceRef),{
     fichaId,origin,indicatorId,country:item.country,period:item.period,component:item.component
    });
    if(use.sourceRef)track(sourceUses,typedReferenceKey(use.sourceRef),{
     fichaId,origin,indicatorId,country:item.country,period:item.period,component:item.component
    });
    if(!typedReference(indicator?.evidenceRef)){
     const legacyId=firstText(indicator,["evidenceId"]);
     if(legacyId)track(legacyEvidenceUses,legacyId,{fichaId,origin,indicatorId,country:item.country,period:item.period,component:item.component});
     const legacyUrl=normalizedUrl(firstText(indicator,["sourceUrl","url"]));
     if(legacyUrl)track(legacySourceUrlUses,legacyUrl,{fichaId,origin,indicatorId,country:item.country,period:item.period,component:item.component});
    }
    fiche.indicatorCount++;
    if(!use.ok){fiche.blockedIndicatorCount++;fiche.issueCount+=use.issues.length;}
    fiche.indicators.push(item);
    perIndicator.push(item);
   }
   fiche.status=fiche.indicatorCount===0?"SEM_INDICADORES":fiche.blockedIndicatorCount?"PENDENTE_RECONCILIACAO_SRC_EVD":"RECONCILIADA";
   fiche.issueCodes=[...new Set(fiche.indicators.flatMap(item=>item.issues.map(issue=>issue.code)))].sort();
   fiche.pendingIndicators=fiche.indicators.filter(item=>!item.extractable).map(item=>({
    indicatorId:item.indicatorId,component:item.component,period:item.period,
    evidenceRef:item.evidenceRef,sourceRef:item.sourceRef,declaredSourceRef:item.declaredSourceRef,
    issueCodes:[...new Set(item.issues.map(issue=>issue.code))].sort(),
    fields:[...new Set(item.issues.map(issue=>issue.field).filter(Boolean))].sort()
   }));
   perFiche.push(fiche);
  }
  const ficheIdentityGroups=new Map();
  for(const fiche of perFiche){
   const key=JSON.stringify([fiche.origin,fiche.fichaId]);
   if(!ficheIdentityGroups.has(key))ficheIdentityGroups.set(key,[]);
   ficheIdentityGroups.get(key).push({studyIndex:fiche.studyIndex,fichaId:fiche.fichaId,origin:fiche.origin});
  }
  const duplicateFicheIdentities=[...ficheIdentityGroups].filter(([,rows])=>rows.length>1)
   .map(([identity,rows])=>({identity,origin:rows[0].origin,fichaId:rows[0].fichaId,occurrences:rows}));
  const shared=(map)=>[...map].map(([reference,uses])=>{
   const ficheIdentities=new Map();
   for(const use of uses){
    const identity=JSON.stringify([use.origin||"FICHA_OPERACIONAL",use.fichaId]);
    if(!ficheIdentities.has(identity))ficheIdentities.set(identity,{origin:use.origin||"FICHA_OPERACIONAL",fichaId:use.fichaId});
   }
   const fichas=[...ficheIdentities.values()];
   return {reference,recordId:(()=>{try{return JSON.parse(reference)[1];}catch{return reference;}})(),
    useCount:uses.length,fichaCount:fichas.length,fichas,uses};
  }).filter(item=>item.fichaCount>1);
  for(let index=0;index<list(legacyEvidences).length;index++){
   const record=list(legacyEvidences)[index];
   unclassifiedLegacyRecords.push({index,evidenceId:firstText(record,["id"]),title:firstText(record,["title"]),
    status:"LEGACY_UNCLASSIFIED",
    reason:"Registro operacional legado; não há separação comprovada entre fonte bibliográfica e evidência documental."});
  }
  const unclassifiedRegistryRecords=[],registryStructureIssues=[],registryMetadataIssues=[];
  const addRegistryMetadataIssue=(table,index,recordId,field,code)=>{
   registryMetadataIssues.push({table,index,recordId,field,code});
  };
  const inspectRegistryRows=(table,kind,typeFields)=>{
   const rows=list(registryIndex[table==="Fontes"?"sources":"evidences"]);
   rows.forEach((record,index)=>{
    const raw=isObject(record?.rawRecord)?record.rawRecord:{};
    const recordId=firstText(record,["recordId"])||firstText(raw,[table==="Fontes"?"fonte_id":"evidencia_id"]);
    const typed=typedReference({sourceId:record?.sourceId,recordId:record?.recordId});
    const compositeKey=typedReferenceKey({sourceId:record?.sourceId,recordId:record?.recordId});
    const duplicateIdentitySet=table==="Fontes"?registryIndex.duplicateSourceKeys:registryIndex.duplicateEvidenceKeys;
    if(compositeKey&&duplicateIdentitySet.has(compositeKey))
     registryStructureIssues.push({table,index,recordId,sourceId:record.sourceId,
      code:table==="Fontes"?"DUPLICATE_SOURCE_COMPOSITE_IDENTITY":"DUPLICATE_EVIDENCE_COMPOSITE_IDENTITY"});
    const type=firstText(raw,typeFields);
    const generic=!type||/^(registro\s*\/\s*evid[eê]ncia|documento|não classificado|nao classificado)$/i.test(type);
    const reviewDate=firstText(raw,["reconciliation_date"]);
    const reviewComplete=raw.reconciliation_status==="RECONCILED"&&
     Boolean(firstText(raw,["reconciliation_reviewer"]))&&
     isValidReviewDate(reviewDate)&&
     Boolean(firstText(raw,["reconciliation_reference"]));
    if(!typed)registryStructureIssues.push({table,index,recordId,code:"COMPOSITE_RECORD_IDENTITY_MISSING"});
    if(!isObject(record?.rawRecord))registryStructureIssues.push({table,index,recordId,code:"RAW_RECORD_MISSING"});
    if(!isObject(record?.provenance)||Object.keys(record.provenance).length===0)registryStructureIssues.push({table,index,recordId,code:"PROVENANCE_MISSING"});
    if(!isObject(record?.provenance?.fields)||Object.keys(record.provenance.fields).length===0)
     registryStructureIssues.push({table,index,recordId,code:"PROVENANCE_FIELDS_MISSING"});
    const primaryKey=table==="Fontes"?"fonte_id":"evidencia_id";
    const rawPrimaryKey=firstText(raw,[primaryKey]);
    if(!rawPrimaryKey||recordId!==rawPrimaryKey)
     registryStructureIssues.push({table,index,recordId,field:primaryKey,code:"PRIMARY_KEY_MISMATCH"});
    const requiredProvenanceGroups=table==="Fontes"?[
     ["fonte_id"],["title","titulo","name","nome"],
     ["institution","instituicao","author","autor","publisher","editor"],
     ["publication_year","ano_publicacao","published_at","period","periodo","date","data"],
     ["source_type","tipo_fonte","kind","tipo"]
    ]:[
     ["evidencia_id"],["document_title","titulo_documento","title","titulo"],
     ["document_type","tipo_documental","kind","tipo"],
     ["locator","localizador","document_locator"],["fonte_id"],
     ["evento_id","eventId"],["catalog_id","catalogId"],
     ["event_scope_status","eventScopeStatus"],["event_scope_reason","eventScopeReason"]
    ];
    for(const fields of requiredProvenanceGroups){
     for(const field of fieldsWithValue(record,fields)){
      const problem=fieldProvenanceProblem(record,field,table);
      if(problem)registryStructureIssues.push({table,index,recordId,field,code:"FIELD_PROVENANCE_"+problem});
     }
    }
    if(table==="Evidencias"){
     const rawSourceId=firstText(raw,["fonte_id"]);
     const sourceRef=record?.references?.sourceRef;
     if(!rawSourceId)registryStructureIssues.push({table,index,recordId,field:"fonte_id",code:"EVIDENCE_SOURCE_RAW_ID_MISSING"});
     if(!typedReference(sourceRef))
      registryStructureIssues.push({table,index,recordId,field:"references.sourceRef",code:"EVIDENCE_SOURCE_REFERENCE_MISSING"});
     else{
      if(rawSourceId&&sourceRef.recordId!==rawSourceId)
       registryStructureIssues.push({table,index,recordId,field:"fonte_id",code:"EVIDENCE_SOURCE_REFERENCE_MISMATCH"});
      const sourceMatches=registryIndex.sourceByRef.get(typedReferenceKey(sourceRef))||[];
      if(sourceMatches.length!==1)
       registryStructureIssues.push({table,index,recordId,field:"references.sourceRef",
        code:sourceMatches.length?"EVIDENCE_SOURCE_REFERENCE_AMBIGUOUS":"EVIDENCE_SOURCE_REFERENCE_UNRESOLVED"});
     }
    }
    if(!reviewComplete){
     for(const [field,value] of [
      ["reconciliation_status",raw.reconciliation_status],
      ["reconciliation_reviewer",raw.reconciliation_reviewer],
      ["reconciliation_date",raw.reconciliation_date],
      ["reconciliation_reference",raw.reconciliation_reference]
     ])if(!firstText({value},["value"]))addRegistryMetadataIssue(table,index,recordId,field,"REVIEW_METADATA_MISSING");
    }
    if(reviewDate&&!isValidReviewDate(reviewDate))
     addRegistryMetadataIssue(table,index,recordId,"reconciliation_date","REVIEW_DATE_INVALID");
    if(generic)addRegistryMetadataIssue(table,index,recordId,typeFields[0],"TYPE_UNCLASSIFIED");
    if(table==="Fontes"){
     if(!firstText(raw,["title","titulo","name","nome"]))addRegistryMetadataIssue(table,index,recordId,"title","BIBLIOGRAPHIC_TITLE_MISSING");
     if(!firstText(raw,["institution","instituicao","author","autor","publisher","editor"]))addRegistryMetadataIssue(table,index,recordId,"institution","BIBLIOGRAPHIC_AUTHOR_OR_INSTITUTION_MISSING");
     if(!firstText(raw,["publication_year","ano_publicacao","published_at","period","periodo","date","data"]))addRegistryMetadataIssue(table,index,recordId,"publication_year","BIBLIOGRAPHIC_PUBLICATION_PERIOD_MISSING");
     const url=raw.url||raw.source_url||raw.link,doi=raw.doi||raw.DOI||raw.identificador_doi;
     if(!normalizedUrl(url)&&!validDoi(doi))addRegistryMetadataIssue(table,index,recordId,"url/doi","BIBLIOGRAPHIC_URL_OR_DOI_MISSING");
     const urlAliasConflicts=bibliographicAliasConflict(raw,["url","source_url","link"],normalizedUrl);
     if(urlAliasConflicts.length)addRegistryMetadataIssue(table,index,recordId,"url","BIBLIOGRAPHIC_URL_ALIAS_CONFLICT");
     const doiAliasConflicts=bibliographicAliasConflict(raw,["doi","DOI","identificador_doi"],validDoi);
     if(doiAliasConflicts.length)addRegistryMetadataIssue(table,index,recordId,"doi","BIBLIOGRAPHIC_DOI_ALIAS_CONFLICT");
    }else{
     if(!firstText(raw,["document_title","titulo_documento","title","titulo"]))addRegistryMetadataIssue(table,index,recordId,"document_title","DOCUMENT_TITLE_MISSING");
     const locatorAudit=inspectDocumentLocator(raw);
     for(const issue of locatorAudit.issues)
      addRegistryMetadataIssue(table,index,recordId,"locator",issue.code);
     const eventId=firstText(raw,["evento_id","eventId"]);
     const eventScopeStatus=firstText(raw,["event_scope_status","eventScopeStatus"]).toUpperCase();
     const eventScopeReason=firstText(raw,["event_scope_reason","eventScopeReason"]);
     const reviewedNonEventScopes=new Set(["GENERAL_METHODOLOGY","REGIONAL_CONTEXT","MULTI_EVENT_CONTEXT"]);
     const explicitNonEventScope=!eventId&&reviewedNonEventScopes.has(eventScopeStatus)&&Boolean(eventScopeReason)&&reviewComplete;
     if(!eventId&&!explicitNonEventScope)addRegistryMetadataIssue(table,index,recordId,"evento_id","EVENT_REFERENCE_UNCLASSIFIED");
     if(eventId&&reviewedNonEventScopes.has(eventScopeStatus))addRegistryMetadataIssue(table,index,recordId,"event_scope_status","EVENT_SCOPE_CONFLICT");
    }
    if(!reviewComplete||generic){
     const reason=raw.reconciliation_status!=="RECONCILED"?"Revisão SRC/EVD não concluída":
      generic?"Tipo bibliográfico/documental ausente ou genérico":"Metadados de revisão incompletos";
     unclassifiedRegistryRecords.push({table,kind,index,sourceId:firstText(record,["sourceId"]),
      recordId,status:firstText(raw,["reconciliation_status"])||"UNCLASSIFIED",
      type:type||"SEM_TIPO_DOCUMENTAL",reason});
    }
   });
  };
  inspectRegistryRows("Fontes","FONTE_BIBLIOGRAFICA",["source_type","tipo_fonte","kind","tipo"]);
  inspectRegistryRows("Evidencias","EVIDENCIA_DOCUMENTAL",["document_type","tipo_documental","kind","tipo"]);
  // Inventário informativo: registros válidos do catálogo podem ainda não estar em uso.
  // Ausência de uso não é, por si só, erro documental nem bloqueio de extração.
  const referencedSourceKeys=new Set(registryIndex.evidences.map(record=>record?.references?.sourceRef)
   .filter(typedReference).map(typedReferenceKey));
  const referencedEvidenceKeys=new Set([...evidenceUses.keys()]);
  const unlinkedSourceRecords=registryIndex.sources.filter(record=>{
   const key=typedReferenceKey({sourceId:record?.sourceId,recordId:record?.recordId});
   return key&&!referencedSourceKeys.has(key);
  }).map(record=>({sourceId:record.sourceId,recordId:record.recordId,
   status:"CATALOG_SOURCE_NOT_USED",reason:"Fonte bibliográfica cadastrada sem evidência documental vinculada; requer classificação de uso, não fusão automática."}));
  const unlinkedEvidenceRecords=registryIndex.evidences.filter(record=>{
   const key=typedReferenceKey({sourceId:record?.sourceId,recordId:record?.recordId});
   return key&&!referencedEvidenceKeys.has(key);
  }).map(record=>({sourceId:record.sourceId,recordId:record.recordId,
   status:"DOCUMENT_EVIDENCE_NOT_USED",reason:"Evidência documental cadastrada sem vínculo com indicador nesta população auditada; pode ser válida e não bloqueia outros indicadores."}));
  const sharedEvidenceReferences=shared(evidenceUses),sharedSourceReferences=shared(sourceUses);
  const sharedLegacyEvidenceReferences=shared(legacyEvidenceUses),sharedLegacySourceUrls=shared(legacySourceUrlUses);
  const possibleDuplicateSources=[...registryIndex.sourceFingerprints].filter(([,rows])=>rows.length>1).map(([fingerprint,rows])=>({fingerprint,records:rows.map(row=>({sourceId:row.sourceId,recordId:row.recordId}))}));
  const possibleDuplicateEvidences=[...registryIndex.evidenceFingerprints].filter(([,rows])=>rows.length>1).map(([fingerprint,rows])=>({fingerprint,records:rows.map(row=>({sourceId:row.sourceId,recordId:row.recordId}))}));
  const sameDocumentDifferentLocatorCandidates=[...registryIndex.evidenceDocumentFingerprints].filter(([,rows])=>{
   if(rows.length<2)return false;
   const locators=new Set(rows.map(row=>stableValue(normalizedLocatorValue(resolveDocumentLocator(row.rawRecord||{})??""))));
   return locators.size>1;
  }).map(([fingerprint,rows])=>({fingerprint,records:rows.map(row=>({sourceId:row.sourceId,recordId:row.recordId,
   locator:resolveDocumentLocator(row.rawRecord||{})??null}))}));
  const sameTitleDifferentPeriodCandidates=[...registryIndex.evidenceTitleFingerprints].filter(([,rows])=>{
   if(rows.length<2)return false;
   const periods=new Set(rows.map(row=>firstText(row.rawRecord||{},["period","periodo","publication_year","ano_publicacao","date","data"]).normalize("NFKC").trim().toLocaleLowerCase("pt-BR")));
   return periods.size>1;
  }).map(([fingerprint,rows])=>({fingerprint,records:rows.map(row=>({sourceId:row.sourceId,recordId:row.recordId,
   period:firstText(row.rawRecord||{},["period","periodo","publication_year","ano_publicacao","date","data"])||null,
   locator:row.rawRecord?.locator??row.rawRecord?.localizador??row.rawRecord?.document_locator??null}))}));
  // Mesmo recordId em pacotes diferentes não é colisão: sourceId integra a identidade.
  // O inventário destaca a coincidência para conferência humana de importação.
  const sameRecordIdAcrossPackages=(records)=>{
   const groups=new Map();
   for(const record of records){
    const recordId=firstText(record,["recordId"]),sourceId=firstText(record,["sourceId"]);
    if(!recordId||!sourceId)continue;
    if(!groups.has(recordId))groups.set(recordId,new Map());
    const packages=groups.get(recordId);
    if(!packages.has(sourceId))packages.set(sourceId,[]);
    packages.get(sourceId).push(record);
   }
   return [...groups].filter(([,packages])=>packages.size>1).map(([recordId,packages])=>({
    recordId,sourcePackages:[...packages].map(([sourceId,rows])=>({sourceId,occurrenceCount:rows.length}))
   }));
  };
  const sameSourceRecordIdAcrossPackages=sameRecordIdAcrossPackages(registryIndex.sources);
  const sameEvidenceRecordIdAcrossPackages=sameRecordIdAcrossPackages(registryIndex.evidences);
  const eligibleCount=perIndicator.filter(item=>item.extractable).length;
  const blockedCount=perIndicator.length-eligibleCount;
  const catalogFicheCount=perFiche.filter(item=>item.origin==="CATALOGO_ATUAL").length;
  const operationalFicheCount=perFiche.length-catalogFicheCount;
  return {
   status:blockedCount||registryIndex.duplicateSourceKeys.size||registryIndex.duplicateEvidenceKeys.size||
    possibleDuplicateSources.length||possibleDuplicateEvidences.length||
    unclassifiedLegacyRecords.length||unclassifiedRegistryRecords.length||registryStructureIssues.length||registryMetadataIssues.length||
    duplicateFicheIdentities.length
    ?"PENDENTE_RECONCILIACAO_SRC_EVD":"SRC_EVD_RECONCILIADO",
   summary:{fichaCount:perFiche.length,catalogFicheCount,operationalFicheCount,
    duplicateFicheIdentityCount:duplicateFicheIdentities.length,
    indicatorCount:perIndicator.length,eligibleIndicatorCount:eligibleCount,blockedIndicatorCount:blockedCount,
    legacyUnclassifiedCount:unclassifiedLegacyRecords.length,sourceRecordCount:registryIndex.sources.length,
    documentaryEvidenceCount:registryIndex.evidences.length,unclassifiedRegistryRecordCount:unclassifiedRegistryRecords.length,
    registryStructureIssueCount:registryStructureIssues.length,registryMetadataIssueCount:registryMetadataIssues.length,
    duplicateSourceIdentityCount:registryIndex.duplicateSourceKeys.size,
    duplicateEvidenceIdentityCount:registryIndex.duplicateEvidenceKeys.size,
    possibleDuplicateSourceCount:possibleDuplicateSources.length,
    possibleDuplicateEvidenceCount:possibleDuplicateEvidences.length,
    sameDocumentDifferentLocatorCandidateCount:sameDocumentDifferentLocatorCandidates.length,
    sameTitleDifferentPeriodCandidateCount:sameTitleDifferentPeriodCandidates.length,
    sharedEvidenceReferenceCount:sharedEvidenceReferences.length,
    sharedSourceReferenceCount:sharedSourceReferences.length,
    sharedLegacyEvidenceIdCount:sharedLegacyEvidenceReferences.length,
    sharedLegacySourceUrlCount:sharedLegacySourceUrls.length,
    unlinkedSourceRecordCount:unlinkedSourceRecords.length,
    unlinkedEvidenceRecordCount:unlinkedEvidenceRecords.length,
    sameSourceRecordIdAcrossPackagesCount:sameSourceRecordIdAcrossPackages.length,
    sameEvidenceRecordIdAcrossPackagesCount:sameEvidenceRecordIdAcrossPackages.length},
   perFiche,perIndicator,duplicateFicheIdentities,sharedEvidenceReferences,sharedSourceReferences,
   sharedLegacyEvidenceReferences,sharedLegacySourceUrls,unlinkedSourceRecords,unlinkedEvidenceRecords,
   sameSourceRecordIdAcrossPackages,sameEvidenceRecordIdAcrossPackages,
   possibleDuplicateSources,possibleDuplicateEvidences,sameDocumentDifferentLocatorCandidates,sameTitleDifferentPeriodCandidates,unclassifiedLegacyRecords,
   unclassifiedRegistryRecords,registryStructureIssues,registryMetadataIssues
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
  const srcEvdRegistry=isObject(data.srcEvdRegistry)?data.srcEvdRegistry:{tables:{Fontes:[],Evidencias:[]}};
  const srcEvdIndex=indexSourceEvidenceRegistry(srcEvdRegistry);
  const catalogFiches=[];
  for(const event of catalog){
   if(!isObject(event)||!isObject(event.countryData))continue;
   for(const [country,countryRecord] of Object.entries(event.countryData)){
    const indicatorData=list(countryRecord?.indicators).map((indicator,index)=>isObject(indicator)?{
     ...indicator,
     indicatorId:firstText(indicator,["indicatorId","indicator_id","code","id","name","label"])||"INDICADOR_CATALOGO_"+(index+1)
    }:indicator);
    catalogFiches.push({
     fichaId:"CATALOGO:"+(firstText(event,["id"])||"EVENTO_SEM_ID")+":"+country,
     origin:"CATALOGO_ATUAL",eventId:event.id||null,catalogId:event.id||null,
     country,periodLabel:firstText(countryRecord,["periodLabel","period"]),indicatorData
    });
   }
  }
  const reconciliationFiches=[...catalogFiches,...list(data.countryStudies).map(study=>({
   ...study,origin:firstText(study,["origin"])||"FICHA_OPERACIONAL"
  }))];
  const sourceEvidenceReconciliation=auditSourceEvidenceReconciliation(reconciliationFiches,data.evidences,srcEvdRegistry);
  const evidenceReferenceAudit=auditEvidenceReferences(data.countryStudies,data.evidences,[...list(data.icehCandidates),...candidateComponentRecords]);
  const evidenceMetadataAudit=auditEvidenceMetadata(data.evidences);
  const causalReviews=causes.map(record=>causalIntegrity.assess(record));
  const causalReady=causalReviews.filter(result=>result.readyForReview===true).length;

  const master=data.master||icehIntegrity.getTrustedMasterReference();
  const extracted=collectIcehComponents(data.countryStudies,data.evidences,icehIntegrity.getSpecification(),data.icehContext,srcEvdRegistry,srcEvdIndex);
  const components={...extracted.components};
  const integrationConflicts=[];
  const candidateComponents=isObject(data.icehComponents)?data.icehComponents:{};
  const comparableFields=["value","evidenceId","unit","period","sourceUrl","method","normalizationReference"];
  for(const [componentId,candidate] of Object.entries(candidateComponents)){
   const candidateUse=sourceEvidenceUse(candidate,{period:candidate?.period,eventId:candidate?.eventId,catalogId:candidate?.catalogId},srcEvdIndex);
   if(!candidateUse.ok){
    integrationConflicts.push({component:componentId,reason:"CANDIDATO_SRC_EVD_NAO_RECONCILIADO",fields:candidateUse.issues.map(issue=>issue.code)});
    continue;
   }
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
  const linkedEvidenceComponentCount=Object.values(components).filter(item=>
   isObject(item)&&sourceEvidenceUse(item,{period:item.period,eventId:item.eventId,catalogId:item.catalogId},srcEvdIndex).ok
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
   sourceEvidenceReconciliation,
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
    "A auditoria documental verifica campos operacionais e referências estruturais; não autentica documentos, não avalia a qualidade da fonte e não classifica conteúdo metodológico.",
    "A extração ICEH exige referência tipada reconciliada de Evidencias para Fontes bibliográficas; registros legados mistos ou sem revisão permanecem fora da extração."
   ]
  };
 }
 root.ProjectIntegration={build,hasExplicitBaseline,collectIcehComponents,isHttpUrl,auditEventReferences,auditEvidenceReferences,auditEvidenceMetadata,auditSourceEvidenceReconciliation,indexSourceEvidenceRegistry,sourceEvidenceUse};
 if(typeof module!=="undefined"&&module.exports)module.exports=root.ProjectIntegration;
})(typeof window!=="undefined"?window:globalThis);
