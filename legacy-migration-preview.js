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
    appendText(container,"p",summary.canCommit?"Commit permitido":"Planejador preservado em modo somente leitura: canCommit = false.");
    appendText(container,"p",summary.sourceUnchanged?"O objeto de origem foi preservado.":"A integridade da origem não foi confirmada.");
    appendText(container,"p","Aprovação explícita necessária: "+(summary.requiresExplicitApproval?"sim":"não")+".");
    if(summary.blockers.length){
      appendText(container,"h4","Pendências por coleção");
      const list=appendText(container,"ul","");
      summary.blockers.forEach(item=>appendText(list,"li",item.collection+" ["+(item.index+1)+"]: "+item.reason));
    }else{
      appendText(container,"p","Não há bloqueios de conversão identificados nesta prévia; isso não autoriza ativação.");
    }
    return summary;
  }
  function init(options){
    const button=document.querySelector("#migrationPreviewBtn");
    const output=document.querySelector("#migrationPreviewResults");
    const panel=document.querySelector("#migrationApprovalPanel");
    const input=document.querySelector("#migrationApprovalInput");
    const checkbox=document.querySelector("#migrationApprovalCheck");
    const commitButton=document.querySelector("#migrationCommitBtn");
    const rollbackButton=document.querySelector("#migrationRollbackBtn");
    const transactionStatus=document.querySelector("#migrationTransactionStatus");
    if(!button||!output)return;
    let currentPreview=null;
    const status=text=>{
      if(transactionStatus)transactionStatus.textContent=String(text);
    };
    const inspect=async()=>{
      if(!options.transaction||!panel||!transactionStatus)return;
      try{
        const current=await options.transaction.inspectMigration({
          storage:options.getStorage(),core:options.core
        });
        if(current.exists){
          panel.hidden=false;
          rollbackButton.hidden=false;
          status(current.valid
            ?"Cópia staged verificada · "+current.blockers+" registros aguardam revisão · núcleo inativo."
            :"Cópia staged preservada, mas a verificação falhou: "+(current.error||current.status)+". Não apague o registro automaticamente.");
        }else{
          rollbackButton.hidden=true;
        }
      }catch(error){
        status("Falha ao inspecionar a cópia staged: "+(error&&error.message?error.message:"erro desconhecido"));
      }
    };
    button.addEventListener("click",async()=>{
      output.replaceChildren();
      currentPreview=null;
      // A new preview requires a new, deliberate approval.
      if(input)input.value="";
      if(checkbox)checkbox.checked=false;
      if(panel)panel.hidden=true;
      if(options.getState().loadIssue){
        appendText(output,"p","Prévia bloqueada: o armazenamento local apresenta problema de leitura/validação. Preserve e exporte a cópia bruta antes de qualquer tentativa de migração.");
        return;
      }
      try{
        const state=options.getState();
        const plan=options.migration.planLegacyMigration(state.db,options.core);
        renderPlan(plan,output);
        if(options.transaction){
          currentPreview=await options.transaction.prepareMigration({
            storage:options.getStorage(),sourceKey:options.sourceKey,plan,core:options.core
          });
          if(panel)panel.hidden=false;
          if(rollbackButton)rollbackButton.hidden=true;
          status("Prévia SHA-256 preparada · "+plan.blockers.length+" registros exigem revisão · banco original intacto · núcleo não ativado. Digite MIGRAR somente após conferir.");
        }
      }catch(error){
        appendText(output,"p","Não foi possível gerar a prévia: "+(error&&error.message?error.message:"erro desconhecido"));
        status("A operação permaneceu bloqueada.");
      }
    });
    if(commitButton){
      commitButton.addEventListener("click",async()=>{
        if(!currentPreview){
          status("Execute uma nova prévia antes de autorizar a cópia.");
          return;
        }
        try{
          const result=await options.transaction.commitMigration({
            storage:options.getStorage(),preview:currentPreview,core:options.core,
            approvalText:input?.value?.trim()||"",confirmed:checkbox?.checked===true
          });
          status(result.message||result.status);
          if(!result.success&&result.status!=="approval_required"){
            currentPreview=null;
            if(input)input.value="";
            if(checkbox)checkbox.checked=false;
            status((result.message||result.status)+" Gere uma nova prévia antes de tentar novamente.");
          }
          if(result.success){
            currentPreview=null;
            if(input)input.value="";
            if(checkbox)checkbox.checked=false;
            await inspect();
          }
        }catch(error){
          status("Transação bloqueada: "+(error&&error.message?error.message:"erro desconhecido"));
        }
      });
    }
    if(rollbackButton){
      rollbackButton.addEventListener("click",async()=>{
        try{
          const result=await options.transaction.rollbackMigration({
            storage:options.getStorage(),core:options.core,
            approvalText:input?.value?.trim()||"",confirmed:checkbox?.checked===true
          });
          status(result.message||result.status);
          if(result.success){
            if(input)input.value="";
            if(checkbox)checkbox.checked=false;
            rollbackButton.hidden=true;
            currentPreview=null;
          }
        }catch(error){
          status("Rollback bloqueado: "+(error&&error.message?error.message:"erro desconhecido"));
        }
      });
    }
    inspect();
  }
  root.LegacyMigrationPreview=Object.freeze({summarizePlan,renderPlan,init});
})(typeof globalThis!=="undefined"?globalThis:this);
