"use strict";
(function(root){
  function summarizePlan(plan){
    return {
      status:plan.status,
      canCommit:plan.canCommit,
      eligibleForReview:plan.eligibleForReview,
      sourceUnchanged:plan.sourceUnchanged,
      requiresExplicitApproval:plan.requiresExplicitApproval,
      counts:{...plan.counts},
      archiveIntegrity:{
        verified:plan.archiveIntegrity?.verified===true,
        method:plan.archiveIntegrity?.method||"unavailable",
        collections:{...(plan.archiveIntegrity?.collections||{})},
        serializedCharacters:plan.archiveIntegrity?.serializedCharacters??null
      },
      blockers:plan.blockers.map(item=>({collection:item.collection,index:item.index,reason:item.reason}))
    };
  }
  function appendText(parent,tag,text,className){
    const node=document.createElement(tag);
    node.textContent=String(text);
    if(className)node.className=className;
    parent.appendChild(node);
    return node;
  }
  function renderPlan(plan,container){
    const summary=summarizePlan(plan);
    container.replaceChildren();
    appendText(container,"p","Estado da prévia: "+summary.status+". Nenhum dado foi gravado.");
    const counts=appendText(container,"ul","");
    Object.entries(summary.counts).forEach(([key,value])=>appendText(counts,"li",key+": "+value));
    appendText(container,"p",summary.archiveIntegrity.verified
      ?"Arquivo de migração verificado e protegido contra alterações acidentais durante a revisão."
      :"Arquivo de migração não verificado; nenhuma gravação pode prosseguir.");
    const integrityList=appendText(container,"ul","");
    Object.entries(summary.archiveIntegrity.collections).forEach(([key,verified])=>appendText(integrityList,"li",key+": "+(verified?"correspondência confirmada":"divergência")));
    appendText(container,"p","Registros que exigem revisão: "+summary.blockers.length+".");
    appendText(container,"p",summary.canCommit?"Commit permitido":"Gravação/migração desativada: canCommit = false");
    appendText(container,"p",summary.sourceUnchanged?"O objeto de origem foi preservado.":"A integridade da origem não foi confirmada.");
    appendText(container,"p","Aprovação explícita necessária: "+(summary.requiresExplicitApproval?"sim":"não")+".");
    if(summary.blockers.length){
      appendText(container,"h4","Pendências por coleção");
      const list=appendText(container,"ul","");
      summary.blockers.forEach(item=>appendText(list,"li",item.collection+" ["+(item.index+1)+"]: "+item.reason));
    }else{
      appendText(container,"p","Não há bloqueios de conversão identificados nesta prévia; isso não autoriza gravação.");
    }
    return summary;
  }
  function init(options){
    const button=document.querySelector("#migrationPreviewBtn");
    const output=document.querySelector("#migrationPreviewResults");
    if(!button||!output)return;
    button.addEventListener("click",()=>{
      output.replaceChildren();
      const state=options.getState();
      if(state.loadIssue){
        appendText(output,"p","Prévia bloqueada: o armazenamento local apresenta problema de leitura/validação. Preserve e exporte a cópia bruta antes de qualquer tentativa de migração.");
        return;
      }
      try{
        const plan=options.migration.planLegacyMigration(state.db,options.core);
        renderPlan(plan,output);
      }catch(error){
        appendText(output,"p","Não foi possível gerar a prévia: "+(error&&error.message?error.message:"erro desconhecido"));
      }
    });
  }
  root.LegacyMigrationPreview=Object.freeze({summarizePlan,renderPlan,init});
})(typeof globalThis!=="undefined"?globalThis:this);
