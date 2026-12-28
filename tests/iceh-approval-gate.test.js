"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const {evaluateApproval}=require("../iceh-approval-gate.js");
const hash="a".repeat(64),calcHash="b".repeat(64),recordHash="c".repeat(64);
function fixture(){
 const approval={approvalId:"APR-1",componentId:"R1",ruleId:"RULE-R1",ruleVersion:"1.0",
  evidenceId:"EVD-1",sourceId:"SRC-1",evidenceSourceLinkId:"REL-1",inputHash:hash,calculationHash:calcHash,
  recordHash,decision:"approved",status:"active",approvedAt:"2026-12-28T12:00:00Z",
  reviewers:[{reviewerId:"rev-tech",roles:["technical"]},{reviewerId:"rev-method",roles:["methodological"]}]};
 return {approvalId:"APR-1",approvalRegistry:[approval],expected:{componentId:"R1",ruleId:"RULE-R1",
  ruleVersion:"1.0",evidenceId:"EVD-1",sourceId:"SRC-1",evidenceSourceLinkId:"REL-1",calculationAuthorId:"author"},
  currentHashes:{inputHash:hash,calculationHash:calcHash},verifiedRecordHash:recordHash,verifiedEvidenceSourceLinkId:"REL-1",evidenceSourceLinks:[{relationId:"REL-1",sourceId:"SRC-1",evidenceId:"EVD-1",status:"active"}],
  authorizedReviewers:{"rev-tech":{active:true,roles:["technical"]},"rev-method":{active:true,roles:["methodological"]}},
  now:Date.parse("2026-12-28T13:00:00Z")};
}
test("aprova somente com registro único, hashes correspondentes e revisores autorizados distintos",()=>{
 const result=evaluateApproval(fixture());
 assert.equal(result.approved,true);
 assert.equal(result.status,"APROVACAO_INDEPENDENTE_VERIFICADA");
});
test("bloqueia quando todos os campos do indicador dizem validado, mas não há registro",()=>{
 const data=fixture();data.approvalRegistry=[];
 assert.equal(evaluateApproval(data).approved,false);
});
test("bloqueia ID de aprovação duplicado",()=>{
 const data=fixture();data.approvalRegistry.push({...data.approvalRegistry[0]});
 assert.ok(evaluateApproval(data).problems.includes("ID_DE_APROVACAO_AUSENTE_O_DUPLICADO"));
});
test("bloqueia divergência de componente, regra, versão, fonte ou evidência",()=>{
 for(const field of ["componentId","ruleId","ruleVersion","sourceId","evidenceId"]){
  const data=fixture();data.approvalRegistry[0][field]="outro";
  assert.equal(evaluateApproval(data).approved,false,field);
 }
});
test("bloqueia hash de entrada ou cálculo alterado",()=>{
 for(const field of ["inputHash","calculationHash"]){
  const data=fixture();data.currentHashes[field]="d".repeat(64);
  assert.equal(evaluateApproval(data).approved,false,field);
 }
});
test("bloqueia registro cujo hash não foi verificado",()=>{
 const data=fixture();data.verifiedRecordHash="d".repeat(64);
 assert.ok(evaluateApproval(data).problems.includes("INTEGRIDADE_DO_REGISTRO_NAO_VERIFICADA"));
});
test("bloqueia autor como revisor e revisores duplicados",()=>{
 const self=fixture();self.approvalRegistry[0].reviewers[0].reviewerId="author";
 assert.ok(evaluateApproval(self).problems.includes("AUTOAPROVACAO_PROIBIDA"));
 const duplicate=fixture();duplicate.approvalRegistry[0].reviewers[1]={...duplicate.approvalRegistry[0].reviewers[0]};
 assert.ok(evaluateApproval(duplicate).problems.includes("REVISORES_NAO_DISTINTOS_OU_INSUFICIENTES"));
});
test("bloqueia revisor sem papel autorizado independente",()=>{
 const data=fixture();data.authorizedReviewers["rev-method"].roles=[];
 assert.ok(evaluateApproval(data).problems.includes("REVISOR_AUTORIZADO_AUSENTE_METHODOLOGICAL"));
});
test("bloqueia aprovação revogada, superada, expirada ou não ativa",()=>{
 for(const mutate of [
  x=>x.status="withdrawn",
  x=>x.withdrawnAt="2026-12-28T12:30:00Z",
  x=>x.supersededBy="APR-2",
  x=>x.expiresAt="2026-12-28T12:30:00Z"
 ]){
  const data=fixture();mutate(data.approvalRegistry[0]);
  assert.equal(evaluateApproval(data).approved,false);
 }
});
test("não reconhece componente fora de R1-R5/F1-F6",()=>{
 const data=fixture();data.approvalRegistry[0].componentId="U1";data.expected.componentId="U1";
 assert.ok(evaluateApproval(data).problems.includes("COMPONENTE_DIVERGENTE"));
});
test("falha fechada quando registro de autorização está ausente",()=>{
 const data=fixture();data.authorizedReviewers={};
 assert.equal(evaluateApproval(data).approved,false);
});

test("exige revisores diferentes para os papéis técnico e metodológico",()=>{
 const data=fixture();
 data.approvalRegistry[0].reviewers=[
  {reviewerId:"rev-dual",roles:["technical","methodological"]},
  {reviewerId:"rev-other",roles:["technical"]}
 ];
 data.authorizedReviewers["rev-dual"]={active:true,roles:["technical","methodological"]};
 data.authorizedReviewers["rev-other"]={active:true,roles:["technical"]};
 assert.ok(evaluateApproval(data).problems.includes("PAPEIS_TECNICO_E_METODOLOGICO_EXIGEM_REVISORES_DISTINTOS"));
});

test("bloqueia aprovação datada no futuro",()=>{
 const data=fixture();data.approvalRegistry[0].approvedAt="2026-12-28T14:00:00Z";
 assert.ok(evaluateApproval(data).problems.includes("DATA_DE_APROVACAO_NO_FUTURO"));
});
test("bloqueia validade anterior ou igual à data de aprovação",()=>{
 const data=fixture();data.approvalRegistry[0].expiresAt="2026-12-28T12:00:00Z";
 assert.ok(evaluateApproval(data).problems.includes("APROVACAO_EXPIRADA"));
});
test("bloqueia validade anterior à aprovação mesmo que ainda esteja no futuro",()=>{
 const data=fixture();data.approvalRegistry[0].approvedAt="2026-12-28T12:30:00Z";
 data.approvalRegistry[0].expiresAt="2026-12-28T12:15:00Z";
 data.now=Date.parse("2026-12-28T12:00:00Z");
 assert.ok(evaluateApproval(data).problems.includes("VALIDADE_ANTERIOR_A_APROVACAO"));
});

test("bloqueia vínculo fonte-evidência ausente, duplicado ou divergente",()=>{
 const missing=fixture();missing.verifiedEvidenceSourceLinkId=null;
 assert.ok(evaluateApproval(missing).problems.includes("VINCULO_FONTE_E_EVIDENCIA_NAO_VERIFICADO"));
 const mismatch=fixture();mismatch.approvalRegistry[0].evidenceSourceLinkId="REL-OTHER";
 assert.ok(evaluateApproval(mismatch).problems.includes("VINCULO_FONTE_E_EVIDENCIA_NAO_VERIFICADO"));
 const duplicate=fixture();duplicate.evidenceSourceLinks.push({...duplicate.evidenceSourceLinks[0]});
 assert.ok(evaluateApproval(duplicate).problems.includes("VINCULO_FONTE_E_EVIDENCIA_NAO_VERIFICADO"));
 const wrongEndpoints=fixture();wrongEndpoints.evidenceSourceLinks[0].sourceId="SRC-OTHER";
 assert.ok(evaluateApproval(wrongEndpoints).problems.includes("VINCULO_FONTE_E_EVIDENCIA_NAO_VERIFICADO"));
 const inactive=fixture();inactive.evidenceSourceLinks[0].status="withdrawn";
 assert.ok(evaluateApproval(inactive).problems.includes("VINCULO_FONTE_E_EVIDENCIA_NAO_VERIFICADO"));
});
