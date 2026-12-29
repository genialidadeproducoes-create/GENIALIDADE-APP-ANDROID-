"use strict";
(function(root){
 const COMPONENTS=new Set(["R1","R2","R3","R4","R5","F1","F2","F3","F4","F5","F6"]);
 const HASH=/^[a-f0-9]{64}$/i;
 const text=value=>typeof value==="string"&&value.trim().length>0;
 function evaluateApproval(input){
  const data=input&&typeof input==="object"?input:{};
  const registry=Array.isArray(data.approvalRegistry)?data.approvalRegistry:[];
  const id=data.approvalId;
  const matches=registry.filter(item=>item&&item.approvalId===id);
  if(!text(id)||matches.length!==1)return {status:"BLOQUEADO_APROVACAO_AUSENTE_OU_AMBIGUA",approved:false,problems:["ID_DE_APROVACAO_AUSENTE_O_DUPLICADO"]};
  const approval=matches[0],problems=[];
  const expected=data.expected&&typeof data.expected==="object"?data.expected:{};
  const hashes=data.currentHashes&&typeof data.currentHashes==="object"?data.currentHashes:{};
  const reviewers=data.authorizedReviewers&&typeof data.authorizedReviewers==="object"?data.authorizedReviewers:{};
  const now=Number.isFinite(data.now)?data.now:Date.now();
  if(!COMPONENTS.has(approval.componentId)||approval.componentId!==expected.componentId)problems.push("COMPONENTE_DIVERGENTE");
  for(const field of ["ruleId","ruleVersion","evidenceId","sourceId"]){
   if(!text(expected[field])||approval[field]!==expected[field])problems.push("REFERENCIA_"+field.toUpperCase()+"_DIVERGENTE");
  }
  const relationId=expected.evidenceSourceLinkId;
  const relations=Array.isArray(data.evidenceSourceLinks)?data.evidenceSourceLinks:[];
  const relationMatches=relations.filter(item=>item&&item.relationId===relationId);
  if(!text(relationId)||approval.evidenceSourceLinkId!==relationId||relationMatches.length!==1||
   relationMatches[0].sourceId!==approval.sourceId||relationMatches[0].evidenceId!==approval.evidenceId||
   relationMatches[0].status!=="active"||data.verifiedEvidenceSourceLinkId!==relationId){
   problems.push("VINCULO_FONTE_E_EVIDENCIA_NAO_VERIFICADO");
  }
  if(approval.decision!=="approved")problems.push("DECISAO_NAO_APROVADA");
  if(approval.status!=="active")problems.push("APROVACAO_NAO_ATIVA");
  const approvedAt=Date.parse(approval.approvedAt);
  if(!text(approval.approvedAt)||!Number.isFinite(approvedAt))problems.push("DATA_DE_APROVACAO_INVALIDA");
  else if(approvedAt>now)problems.push("DATA_DE_APROVACAO_NO_FUTURO");
  if(approval.expiresAt){
   const expiresAt=Date.parse(approval.expiresAt);
   if(!Number.isFinite(expiresAt)||expiresAt<=now)problems.push("APROVACAO_EXPIRADA");
   else if(Number.isFinite(approvedAt)&&expiresAt<=approvedAt)problems.push("VALIDADE_ANTERIOR_A_APROVACAO");
  }
  if(approval.supersededBy||approval.withdrawnAt)problems.push("APROVACAO_SUPERADA_OU_REVOGADA");
  for(const field of ["inputHash","calculationHash"]){
   if(!HASH.test(String(approval[field]||""))||!HASH.test(String(hashes[field]||""))||approval[field]!==hashes[field])problems.push("HASH_"+field.toUpperCase()+"_DIVERGENTE");
  }
  if(!HASH.test(String(approval.recordHash||""))||approval.recordHash!==data.verifiedRecordHash)problems.push("INTEGRIDADE_DO_REGISTRO_NAO_VERIFICADA");
  const list=Array.isArray(approval.reviewers)?approval.reviewers:[];
  const ids=list.map(item=>item&&item.reviewerId).filter(text);
  if(ids.length<2||new Set(ids).size!==ids.length)problems.push("REVISORES_NAO_DISTINTOS_OU_INSUFICIENTES");
  const authorId=expected.calculationAuthorId;
  if(authorId&&ids.includes(authorId))problems.push("AUTOAPROVACAO_PROIBIDA");
  const reviewerForRole={};
  for(const role of ["technical","methodological"]){
   const authorized=list.filter(item=>{
    const profile=reviewers[item&&item.reviewerId];
    return profile&&profile.active===true&&Array.isArray(profile.roles)&&profile.roles.includes(role)&&Array.isArray(item.roles)&&item.roles.includes(role);
   });
   if(!authorized.length)problems.push("REVISOR_AUTORIZADO_AUSENTE_"+role.toUpperCase());
   else reviewerForRole[role]=authorized[0].reviewerId;
  }
  if(reviewerForRole.technical&&reviewerForRole.methodological&&reviewerForRole.technical===reviewerForRole.methodological){
   problems.push("PAPEIS_TECNICO_E_METODOLOGICO_EXIGEM_REVISORES_DISTINTOS");
  }
  if(problems.length)return {status:"BLOQUEADO_APROVACAO_INVALIDA",approved:false,problems};
  return {status:"APROVACAO_INDEPENDENTE_VERIFICADA",approved:true,approvalId:id,componentId:approval.componentId};
 }
 const api={evaluateApproval};
 root.IcehApprovalGate=api;
 if(typeof module!=="undefined"&&module.exports)module.exports=api;
})(typeof window!=="undefined"?window:globalThis);
