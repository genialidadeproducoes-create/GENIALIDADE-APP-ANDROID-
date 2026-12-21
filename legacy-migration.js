"use strict";
(function(root){
  const LEGACY_COLLECTIONS=Object.freeze(["events","evidences","causes","impacts","assessments","countryStudies"]);
  const clone=value=>JSON.parse(JSON.stringify(value));
  const isRecord=value=>value!==null&&typeof value==="object"&&!Array.isArray(value);
  function planLegacyMigration(legacy,core){
    if(!isRecord(legacy))throw new Error("Banco legado inválido.");
    for(const key of LEGACY_COLLECTIONS){
      if(!Array.isArray(legacy[key]))throw new Error("Coleção legada ausente ou inválida: "+key);
    }
    if(!core||typeof core.emptyWorkspace!=="function"||typeof core.validateWorkspace!=="function")throw new Error("Núcleo integrado indisponível.");
    const archive=clone(Object.fromEntries(LEGACY_COLLECTIONS.map(key=>[key,legacy[key]])));
    const blockers=[];
    const seen=new Set();
    const events=[];
    for(let i=0;i<legacy.events.length;i++){
      const row=legacy.events[i];
      if(!isRecord(row)||typeof row.id!=="string"||!row.id.trim()||typeof row.title!=="string"||!row.title.trim()){
        blockers.push({collection:"events",index:i,reason:"Evento sem ID ou título válido; preservado no arquivo legado."});
        continue;
      }
      if(seen.has(row.id)){blockers.push({collection:"events",index:i,reason:"ID de evento duplicado; preservado no arquivo legado."});continue;}
      seen.add(row.id);
      events.push({id:row.id,title:row.title,legacyStatus:"migration_candidate"});
    }
    const candidate=core.emptyWorkspace();
    candidate.events=events;
    const reasons={
      evidences:"Esquema legado não comprova afirmação delimitada, localizador verificável, fonte vinculada e classificação epistemológica.",
      causes:"Relação causal precisa ser reconciliada com agentes, papéis, evidências e identificadores do núcleo.",
      impacts:"Impacto precisa ser reconciliado com evento, unidade, período, método, fonte e evidência.",
      assessments:"Avaliação precisa ser reconciliada com critérios, método, evidências, autoria e estado de aprovação.",
      countryStudies:"Estudo por país precisa ser reconciliado com evento de catálogo, país, período, indicadores e fontes."
    };
    for(const collection of LEGACY_COLLECTIONS.slice(1)){
      for(let i=0;i<legacy[collection].length;i++){
        blockers.push({collection,index:i,reason:"Migração suspensa: "+reasons[collection]+" Não converter automaticamente; registro integral preservado no arquivo legado."});
      }
    }
    core.validateWorkspace(candidate);
    return Object.freeze({
      status:blockers.length?"review_required":"events_only_candidate",
      canCommit:false,
      eligibleForReview:blockers.length===0,
      counts:{...Object.fromEntries(LEGACY_COLLECTIONS.map(key=>[key,legacy[key].length])),eventsMapped:events.length},
      blockers,
      candidateWorkspace:candidate,
      legacyArchive:archive,
      sourceUnchanged:true,
      requiresExplicitApproval:true
    });
  }
  root.ProjectLegacyMigration=Object.freeze({LEGACY_COLLECTIONS,planLegacyMigration});
})(typeof globalThis!=="undefined"?globalThis:this);
