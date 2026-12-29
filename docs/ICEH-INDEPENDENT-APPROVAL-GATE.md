# ICEH — Independent Approval Gate (design specification)

Status: implementation specification only; **not an authorization to enable calculation**.

## Purpose

Prevent an indicator record from approving itself. Fields stored on an indicator (including `normalized`, `validation`, `responsibleApprover`, `approvalDate`, `approvalVersion`, and `approvalReference`) are claims supplied with that record. They are not independent evidence that a methodological review occurred.

The current ICEH engine must remain fail-closed. The adopted master currently has no reconciled component rules and `calculationEnabled=false`; this document does not change either condition.

## Required data model

Store approval decisions in a separate, append-only approval registry, not inside the indicator record.

Minimum approval record:

- `approvalId`: globally unique immutable ID.
- `componentId`: exactly one of R1–R5 or F1–F6.
- `ruleId` and `ruleVersion`: exact adopted rule/version.
- `evidenceId`: canonical EVD ID; must resolve uniquely.
- `sourceId`: canonical SRC ID; must resolve uniquely.
- `evidenceSourceLinkId`: canonical relationship ID; the approval must bind the exact SRC–EVD relationship, and the evaluator must independently resolve that relationship as current.
- `inputHash`: SHA-256 of canonicalized input data and provenance fields reviewed.
- `calculationHash`: SHA-256 of the reproducible calculation specification/memory reviewed.
- `decision`: explicit enum; only `approved` can satisfy the gate.
- `approvedAt`: ISO-8601 timestamp.
- `reviewerIds`: at least two distinct authorized reviewers: one technical reviewer and a different methodological reviewer; no self-approval by the data author.
- `reviewPolicyVersion`: version of the access-control/review policy.
- `recordHash`: integrity hash over the canonical approval record.
- `supersedesApprovalId`: optional link to a prior decision; never overwrite history.

The registry must retain rejected, withdrawn, superseded, and expired decisions. No secret, credential, personal contact data, or authentication token belongs in this record.

## Evaluation contract

The evaluator receives `approvalRegistry` as a separate input. For every component it must:

1. Resolve exactly one approval record by `approvalId`; reject missing, duplicate, malformed, or ambiguous IDs.
2. Verify `decision === "approved"` and that the approval is not withdrawn, expired, or superseded.
3. Verify the component ID, adopted rule ID/version, evidence ID, source ID, and resolve exactly one active SRC–EVD relationship record with matching endpoints and relationship ID.
4. Recompute the canonical input and calculation hashes from the current records; compare them to the approved hashes. Never trust a hash copied from the indicator.
5. Verify reviewer identities and roles against an independently controlled authorization policy; require distinct reviewers and prohibit author self-approval.
6. Verify the approval record hash and append-only history.
7. Reject the approval if any reviewed input, evidence, source, unit, period, method, transformation, normalization, limits, or calculation specification changed.
8. Keep the component blocked if any check fails. Do not fall back to `validation="Validado"` or `normalized=true`.

A UI label such as “Validado” is display-only and must be derived from a successful registry resolution. It must never be accepted as an authorization input.

## Required negative tests

- All indicator-level approval fields populated, but no registry entry: blocked.
- A forged `approvalReference` or `approvalId`: blocked.
- Duplicate approval IDs: blocked.
- Approval for another component, evidence, source, period, or rule version: blocked.
- Approval hash does not match current input: blocked.
- Evidence/source relationship changed after approval: blocked.
- Author is also sole approver: blocked.
- Reviewer is not authorized or reviewer identities are not distinct: blocked.
- Approval withdrawn, expired, superseded, or record hash invalid: blocked.
- Registry unavailable or unreadable: blocked (fail closed).

## Required positive-path tests (only after rule adoption)

A component may pass this gate only when:
- its rule is formally adopted and calculation is explicitly enabled by the project authority;
- the registry record is unique, approved, current, and integrity-verified;
- reviewers satisfy the independently controlled policy;
- all canonical identifiers and hashes match the current inputs;
- all other existing ICEH data-quality and master-version checks pass.

Passing this gate alone does not authorize a total ICEH score. All eleven component rules, formula specifications, units, directions, scales, limits, normalization methods, overlap treatment, and reproducibility tests must separately be reconciled and approved.

## Migration and compatibility

- Preserve all existing indicator-level approval-like fields as historical claims; do not silently delete or reinterpret them.
- Do not auto-migrate those claims into approval records.
- Existing records without a verified registry entry remain pending.
- Do not change original XLSX workbooks, weights, formulas, source values, or master registry as part of this gate.
- Any future implementation must be introduced behind tests and a feature gate, with a migration report and rollback plan.

## Current status and non-goals

- The current master continues to declare `calculationEnabled=false`.
- `RECONCILED_COMPONENT_RULES` remains empty.
- No ICEH/ICEH* score is authorized by this specification.
- This branch adds documentation only. It does not implement the registry, change runtime behavior, enable calculation, or publish a release.

## Implementação isolada inicial — limites explícitos

A PR também contém `iceh-approval-gate.js` e `tests/iceh-approval-gate.test.js`. O módulo valida a estrutura do registro, unicidade do ID, referências de componente/regra/SRC/EVD, hashes esperados, estado da aprovação, validade temporal e revisores distintos com papéis autorizados.

**Limite de segurança importante:** esta primeira camada não calcula SHA-256, não autentica usuários, não consulta por si só uma autoridade de papéis, não garante armazenamento append-only e não prova que `verifiedRecordHash`, `currentHashes` ou `authorizedReviewers` vieram de um serviço confiável. Esses valores são entradas fornecidas pelo chamador. Portanto, o módulo é uma validação isolada de contrato, não uma fronteira de segurança pronta para produção. Não deve ser conectado ao cálculo até existir adaptador confiável no backend/serviço de autorização, com hash recalculado, autenticação de revisores, trilha imutável e testes de integração/adversariais.

O módulo não foi incluído no bundle web nem chamado pelo motor ICEH. Isso é intencional: evita aparentar segurança ou alterar o comportamento atual antes de a camada confiável existir.

## Correção de revisão — segregação dos papéis

A implementação isolada foi reforçada para impedir que a mesma pessoa cubra simultaneamente os papéis técnico e metodológico, mesmo que seu perfil contenha ambos. Há um teste negativo específico para essa tentativa de concentração de autoridade. A alteração ainda aguarda CI no novo commit e não está conectada ao cálculo.

## Validação temporal adicional

O contrato também rejeita aprovações com data futura e janelas de validade impossíveis (expiração anterior ou igual à aprovação). O relógio informado ao validador continua sendo parâmetro de teste fornecido pelo chamador; em produção, deve vir de serviço confiável, e a autoridade temporal não é estabelecida por este módulo isolado.

## Vínculo canônico SRC–EVD

A aprovação agora exige um identificador explícito para o vínculo entre a fonte e a evidência, além da resolução independente do mesmo identificador no contexto atual. A presença isolada de SRC e EVD não basta para demonstrar que aquela fonte sustenta aquela evidência. O validador ainda recebe a confirmação da relação como entrada do chamador; a resolução confiável no repositório/backend permanece pendente.

## Resolução única do vínculo

A validação isolada passou a receber a coleção de vínculos SRC–EVD e exige exatamente um registro ativo para o ID aprovado, com os mesmos IDs de fonte e evidência. Vínculo ausente, duplicado, revogado ou com endpoints divergentes é bloqueado. Essa verificação estrutural não autentica a origem da coleção nem substitui a resolução no armazenamento canônico; o backend confiável ainda deve fornecer a coleção diretamente do registro mestre e validar sua versão/hash.

## Próxima camada: serviço confiável

A especificação complementar `docs/ICEH-TRUSTED-APPROVAL-SERVICE-CONTRACT.md` define a fronteira de confiança necessária para autenticação, autorização independente, resolução canônica SRC–EVD, hashing no servidor, persistência transacional append-only, idempotência, concorrência e revogação/supersessão por eventos. Ela é uma especificação, não uma implementação nem evidência de que os recursos estejam configurados. A tecnologia de armazenamento e identidade permanece em aberto até auditoria do ambiente e aprovação explícita.
