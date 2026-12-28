# ICEH — contrato do serviço confiável de aprovação

Status: especificação técnica para revisão. Não é implementação, autorização de ativação, nem confirmação de que existe armazenamento/identidade configurados.

## 1. Objetivo e fronteira de confiança

O serviço confiável deve ser o único componente autorizado a criar, resolver, revogar ou superseder aprovações. O navegador, o aplicativo e o módulo `iceh-approval-gate.js` são clientes não confiáveis. Nenhum campo enviado pelo cliente pode provar identidade, papel, autorização, horário, hash, estado do vínculo ou integridade do registro.

A camada isolada atual é apenas um validador de contrato. Não deve ser chamada como autoridade final pelo motor ICEH.

## 2. Dados que o servidor deve resolver

Antes de registrar uma aprovação, o servidor deve buscar por IDs canônicos, no armazenamento autoritativo:

- regra adotada e versão vigente;
- componente R1–R5 ou F1–F6;
- evidência EVD e fonte SRC;
- vínculo SRC–EVD único, ativo e com os endpoints exatos;
- unidade, período, método, transformação, normalização, escala, limites e limitações;
- versão da Tabela-Mestre e estado de reconciliação do componente;
- identidade do autor do cálculo e política de revisão vigente.

O servidor não aceita do cliente cópias desses objetos como fonte de verdade. Se algum registro não puder ser resolvido, houver duplicidade, versão divergente ou estado incompleto, a operação é bloqueada.

## 3. Identidade e segregação de funções

- Validar a sessão/token no servidor: assinatura, emissor, audiência, expiração e destinatário.
- Derivar o ID do revisor da identidade autenticada; ignorar `reviewerId`, `roles` ou `active` enviados pelo cliente.
- Consultar papéis e situação do revisor em política/registro administrado separadamente do pacote de evidências.
- Exigir dois sujeitos diferentes: um revisor técnico e um revisor metodológico.
- Proibir o autor do cálculo como qualquer um dos revisores.
- Rejeitar papéis expirados, suspensos, conflitantes ou sem escopo para o componente.
- Registrar versão da política e decisão de autorização usada na operação.
- Não armazenar senha, token, chave privada ou segredo no registro de aprovação.

## 4. Operações mínimas

### POST /v1/iceh/approvals

Recebe apenas IDs de referência, decisão, justificativa não sensível e chave de idempotência. O servidor resolve os dados, autentica o solicitante, verifica segregação e calcula hashes. Não aceita hashes, data de aprovação, reviewer IDs ou flags de validação do cliente.

### GET /v1/iceh/approvals/{approvalId}

Retorna o registro de aprovação e estado de resolução, com dados pessoais minimizados. A leitura respeita autorização e escopo.

### POST /v1/iceh/approvals/{approvalId}/withdrawals

Cria evento de revogação; não atualiza nem apaga o evento original. Exige identidade autorizada, motivo e idempotência.

### POST /v1/iceh/approvals/{approvalId}/supersessions

Cria nova decisão e evento de supersessão vinculando a anterior. Não reescreve o histórico.

## 5. Hash e canonicalização

- Definir uma versão explícita de canonicalização JSON (por exemplo, RFC 8785) e fixar codificação UTF-8.
- Definir exatamente os campos incluídos em cada hash; excluir campos voláteis e segredos.
- Calcular SHA-256 no servidor a partir dos registros resolvidos, não a partir de hashes enviados pelo cliente.
- `inputHash`: dados, proveniência, unidade, período, método, transformações e relações SRC–EVD efetivamente revisados.
- `calculationHash`: regra adotada/versionada, algoritmo, parâmetros, escala, limites, arredondamento e memória reprodutível.
- `recordHash`: representação canônica do registro de aprovação, incluindo IDs, decisão, política, hashes, data do servidor e referências dos eventos.
- Guardar `canonicalizationVersion`, `hashAlgorithm` e versões dos esquemas.
- Recalcular os hashes na leitura/resolução; qualquer diferença invalida a aprovação.
- Não interpretar hash igual como prova de identidade ou de independência do revisor.

## 6. Persistência transacional e histórico

O armazenamento escolhido deve suportar transação atômica, unicidade e controle de concorrência. Requisitos mínimos:

- unicidade global de `approvalId`;
- unicidade da chave de idempotência por ator/operação;
- vínculo imutável entre aprovação, componente, regra, SRC, EVD e relação SRC–EVD;
- eventos append-only de criação, revogação e supersessão;
- sequência monotônica ou mecanismo equivalente para ordenar eventos;
- controle otimista/serializável para impedir duas aprovações concorrentes incompatíveis;
- trilha de auditoria separada do registro corrente;
- backup, retenção, restauração testada e acesso mínimo;
- nenhuma operação de atualização destrutiva ou exclusão física de decisões históricas.

A tecnologia concreta (D1, Durable Objects ou outro armazenamento) só pode ser escolhida após validar disponibilidade, garantias transacionais, custo, limites, backup e permissões do ambiente real. Não presumir que bindings existentes de IA ou rate limit sejam armazenamento ICEH.

## 7. Resposta do serviço e bloqueio

Uma resolução aprovada só pode retornar estado positivo se todas as verificações forem refeitas no servidor. Estados sugeridos:

- `APPROVED_CURRENT`
- `BLOCKED_NOT_FOUND`
- `BLOCKED_AMBIGUOUS`
- `BLOCKED_RULE_NOT_ADOPTED`
- `BLOCKED_SOURCE_EVIDENCE_LINK`
- `BLOCKED_HASH_MISMATCH`
- `BLOCKED_REVIEWER_POLICY`
- `BLOCKED_WITHDRAWN`
- `BLOCKED_SUPERSEDED`
- `BLOCKED_EXPIRED`
- `BLOCKED_REGISTRY_UNAVAILABLE`

Falha de autenticação/autorização deve ser distinta de ausência de evidência. Indisponibilidade, timeout ou erro de leitura é sempre fail-closed. Não retornar fallback positivo com base em `normalized=true` ou `validation="Validado"`.

## 8. Testes de integração e adversariais obrigatórios

1. Cliente tenta forjar reviewer ID, papéis, estado ativo, data e hashes.
2. Revisor técnico tenta acumular também o papel metodológico sozinho.
3. Autor do cálculo tenta aprovar.
4. Relação SRC–EVD ausente, duplicada, revogada ou com endpoints alterados.
5. Fonte, evidência, período, unidade, método ou regra mudam após aprovação.
6. Requisição repetida com mesma chave de idempotência.
7. Duas aprovações concorrentes para o mesmo componente/regra.
8. Revogação concorrente com resolução.
9. Falha/timeout do armazenamento durante criação ou leitura.
10. Tentativa de atualizar ou apagar evento histórico.
11. Token expirado, assinatura inválida, emissor/audiência incorretos e usuário suspenso.
12. Restauração de backup e verificação da cadeia de auditoria.

Os testes positivos só podem ser habilitados depois que as regras dos componentes forem formalmente adotadas e todos os requisitos de dados/metodologia forem aprovados.

## 9. Implantação e governança

- Implementar primeiro em ambiente isolado, sem rotas de produção e sem segredos de produção.
- Não criar binding, banco, namespace ou recurso Cloudflare até confirmar arquitetura, permissões, retenção, custos e aprovação explícita.
- Fazer threat model, revisão independente de segurança, testes de carga/concor­rência, recuperação e observabilidade sem dados sensíveis.
- Feature flag deve permanecer desativada por padrão.
- Não conectar ao cálculo ICEH nem publicar ICEH/ICEH* até validação independente do serviço e reconciliação de todas as onze regras.
- Toda migração deve ser reversível e preservar planilhas, pesos, fórmulas, fontes e cadastro-mestre originais.

## 10. Estado conhecido

A PR #61 contém somente um validador local isolado e esta especificação. Não há evidência nesta etapa de serviço de identidade, registro transacional ICEH, binding de armazenamento, trilha imutável ou autoridade de papéis já configurados. Nenhum deles é presumido ou ativado por este documento.
