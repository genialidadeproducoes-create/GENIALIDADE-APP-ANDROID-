"use strict";
(function(root){
  const LEGACY_COLLECTIONS=Object.freeze(["events","sources","evidences","causes","impacts","assessments","countryStudies"]);
  const isRecord=value=>value!==null&&typeof value==="object"&&!Array.isArray(value);
  function deepFreeze(value){
    if(value===null||typeof value!=="object"||Object.isFrozen(value))return value;
    Object.freeze(value);
    for(const nested of Object.values(value))deepFreeze(nested);
    return value;
  }
  function planLegacyMigration(legacy,core){
    if(!isRecord(legacy))throw new Error("Banco legado inválido.");
    for(const key of LEGACY_COLLECTIONS){
      // Backups anteriores ao SRC não tinham esta coleção; preservá-los como sources: [].
      if(key==="sources"&&legacy.sources===undefined)continue;
      if(!Array.isArray(legacy[key]))throw new Error("Coleção legada ausente ou inválida: "+key);
    }
    if(!core||typeof core.emptyWorkspace!=="function"||typeof core.validateWorkspace!=="function")throw new Error("Núcleo integrado indisponível.");
    const sourceCollections=Object.fromEntries(LEGACY_COLLECTIONS.map(key=>[key,key==="sources"?(legacy.sources||[]):legacy[key]]));
    let sourceSnapshot,archive;
    try{
      sourceSnapshot=JSON.stringify(sourceCollections);
      if(typeof sourceSnapshot!=="string")throw new Error("Snapshot serializado indisponível.");
      archive=JSON.parse(sourceSnapshot);
    }catch(error){
      throw new Error("Não foi possível criar uma cópia de segurança integral dos dados legados: "+(error&&error.message?error.message:"erro de serialização"));
    }
    const archiveChecks=Object.fromEntries(LEGACY_COLLECTIONS.map(key=>[key,JSON.stringify(archive[key])===JSON.stringify(sourceCollections[key])]));
    const archiveVerified=Object.values(archiveChecks).every(Boolean);
    if(!archiveVerified)throw new Error("A cópia de segurança não corresponde às coleções originais; prévia bloqueada.");
    const blockers=[];
    const seen=new Set();
    const events=[];
    for(let i=0;i<archive.events.length;i++){
      const row=archive.events[i];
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
      sources:"Fontes SRC precisam ser preservadas e revisadas; nenhum vínculo antigo é inferido ou promovido automaticamente.",
      evidences:"Esquema legado não comprova afirmação delimitada, localizador verificável, fonte vinculada e classificação epistemológica.",
      causes:"Relação causal precisa ser reconciliada com agentes, papéis, evidências e identificadores do núcleo.",
      impacts:"Impacto precisa ser reconciliado com evento, unidade, período, método, fonte e evidência.",
      assessments:"Avaliação precisa ser reconciliada com critérios, método, evidências, autoria e estado de aprovação.",
      countryStudies:"Estudo por país precisa ser reconciliado com evento de catálogo, país, período, indicadores e fontes."
    };
    for(const collection of LEGACY_COLLECTIONS.slice(1)){
      for(let i=0;i<archive[collection].length;i++){
        blockers.push({collection,index:i,reason:"Migração suspensa: "+reasons[collection]+" Não converter automaticamente; registro integral preservado no arquivo legado."});
      }
    }
    core.validateWorkspace(candidate);
    const sourceUnchanged=JSON.stringify(sourceCollections)===sourceSnapshot;
    if(!sourceUnchanged)throw new Error("Os dados de origem mudaram durante a prévia; operação bloqueada.");
    return Object.freeze({
      status:blockers.length?"review_required":"events_only_candidate",
      canCommit:false,
      eligibleForReview:blockers.length===0,
      counts:{...Object.fromEntries(LEGACY_COLLECTIONS.map(key=>[key,archive[key].length])),eventsMapped:events.length},
      archiveIntegrity:Object.freeze({
        verified:archiveVerified,
        method:"JSON structural comparison",
        collections:Object.freeze(archiveChecks),
        serializedCharacters:sourceSnapshot.length
      }),
      blockers,
      candidateWorkspace:candidate,
      legacyArchive:deepFreeze(archive),
      sourceUnchanged,
      requiresExplicitApproval:true
    });
  }
  root.ProjectLegacyMigration=Object.freeze({LEGACY_COLLECTIONS,planLegacyMigration});
})(typeof globalThis!=="undefined"?globalThis:this);
