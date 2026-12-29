# ICEH — decisão arquitetural preliminar: registro de aprovações Cloudflare

Status: ADR preliminar para revisão; **não autorizado para provisionamento ou produção**.
Data da avaliação: 2026-12-28.
Contexto: inventário read-only da conta Cloudflare ligada ao projeto.

## 1. Evidência do ambiente consultado

A API da conta retornou:
- 2 Workers: `genialidade-app-android` e `genialidade-ia-preview`;
- 0 bancos D1 listados;
- 0 namespaces KV listados;
- 0 namespaces Durable Objects listados;
- 1 Pages project: `genialidade-producoes-app`;
- a consulta de buckets R2 retornou HTTP 403 / código 10042: R2 precisa ser habilitado no Dashboard; não há inventário de buckets confirmado.

Os diagramas dos Workers consultados não mostram binding D1, KV ou Durable Objects no Worker Android; o Worker de IA tem binding de IA e rate limit, não um armazenamento ICEH. A cobertura dos diagramas foi completa para bindings implantados e categorias consultadas, mas isso não equivale a inspeção de todo serviço externo fora da conta.

Pages permanece conectado ao repositório `genialidadeproducoes-create/GENIALIDADE-APP-ANDROID-`; branch de produção `tests/backup-validation-isolation`. A produção observada continua no commit `d0829a19ce7e0707733d29874d0de994cb0766c4`. O commit desta PR foi enviado somente a preview; nenhum recurso Cloudflare foi alterado.

## 2. Opções avaliadas

### D1 como registro relacional primário — candidato preferencial

Adequado para:
- regras/componentes, SRC, EVD e relações canônicas;
- aprovações e eventos de revogação/supersessão;
- chaves únicas, referências estrangeiras, índices e consultas de auditoria;
- gravações correlatas em uma única transação por `DB.batch([...])`.

A documentação Cloudflare consultada confirma que D1 executa statements de um batch, em ordem, numa transação SQLite; se um statement falhar ou a transação não puder ser confirmada, as alterações do batch são revertidas. D1 rejeita comandos explícitos de controle transacional enviados via binding/REST; a transação é gerenciada pelo serviço. Para mudanças condicionais simples, usar `UPDATE ... WHERE ... RETURNING`.

### Durable Objects SQLite — não adicionar na primeira versão

Reservar para uma necessidade demonstrada de coordenação por componente, serialização de operações concorrentes ou fluxo que precise ler, decidir e gravar dentro de uma única transação síncrona local ao objeto. A documentação indica `transactionSync()` para operações SQLite condicionais com leitura e escrita dentro da mesma transação. Um DO adicional aumenta superfície operacional e deve ser justificado por teste de concorrência que D1 com constraints/batch não resolva.

### KV — não adequado como registro autoritativo

Não usar KV como fonte primária para decisões append-only que dependem de unicidade, relações e transações. Poderá ser avaliado apenas para cache derivado e não autoritativo, com invalidação explícita, nunca como prova de aprovação.

### R2 — fora do escopo inicial

Não é necessário para os pequenos registros relacionais. R2 não estava habilitado/consultável no inventário. Não habilitar apenas para armazenar aprovações.

## 3. Recomendação preliminar

Começar com **um Worker API isolado + D1** como registro autoritativo, se o orçamento e as condições de identidade forem aprovados. Evitar criar Durable Object na primeira etapa. Implementar operações transacionais em batches, restrições de unicidade e chaves estrangeiras, além de uma tabela de eventos append-only. A API não deve expor update/delete de eventos históricos; revogação e supersessão são novos eventos.

D1 não fornece, por si só, autenticação independente dos revisores nem imutabilidade contra um operador privilegiado. Essas garantias dependem de autenticação server-side, autorização independente, controle mínimo de acesso, trilha de auditoria externa/backup e revisão de segurança. Triggers de proteção contra UPDATE/DELETE são defesa adicional, não fronteira completa contra administrador com acesso ao banco.

## 4. Custo e continuidade

A documentação de preços consultada informa, no Workers Free:
- 5 milhões de linhas lidas por dia;
- 100 mil linhas gravadas por dia;
- 5 GB de armazenamento total;
- até 10 bancos D1.

A partir de 2026-09-01, exceder limites diários de leitura ou escrita no Free faz consultas falharem até a reposição do limite à meia-noite UTC; os dados armazenados não são apagados. Portanto, Free permite prototipar sem custo dentro dos limites, mas não garante disponibilidade contínua nem custo zero em qualquer volume. Antes de produção, medir uso, configurar alertas/limites de gasto quando disponíveis e aprovar plano de contingência. A condição comercial atual da conta não foi presumida nesta avaliação.

## 5. Sequência segura de implementação (ainda não iniciada)

1. Aprovar formalmente este ADR e a opção de custo.
2. Definir provedor de identidade e política de papéis independente do pacote de evidências.
3. Criar ambiente de teste isolado, sem bindings de produção.
4. Definir migrações D1 versionadas, esquema, constraints, idempotência e eventos append-only.
5. Implementar Worker API com autenticação e autorização server-side.
6. Recalcular hashes no servidor a partir de dados canônicos e resolver SRC–EVD no banco.
7. Testar spoofing, autoaprovação, duplicidade, revogação concorrente, falha de banco, idempotência, recuperação e tentativas de alteração histórica.
8. Fazer revisão de segurança independente e medir custos/limites.
9. Manter feature flag desativada; não conectar ao cálculo ICEH até validação formal das 11 regras e autorização expressa.

## 6. Não ações

Esta avaliação não criou banco, Worker, namespace, binding, migration, secret, domínio, rota, trigger, deployment, nem alterou Pages ou produção. Não modificou fórmulas, pesos, planilhas originais, cadastro-mestre ou pontuação ICEH.


## 7. Reauditoria read-only do ambiente — 29/12/2026, 17:50 UTC

A consulta foi repetida diretamente à API Cloudflare depois da auditoria inicial. Resultado atual:

- Pages project: `genialidade-producoes-app`, conectado ao repositório `GENIALIDADE-APP-ANDROID-`.
- Branch de produção Pages: `tests/backup-validation-isolation`.
- Produção mais recente confirmada: commit `d0829a19ce7e0707733d29874d0de994cb0766c4`, deployment `5c0479d3-dcb2-42f9-8101-72ff9891ef0b`, estado `success`, criado em 19/12/2026.
- Preview da branch `feat/genialidade-iceh-single-install-2026-12-29`: commit `cdc969e89ea2d24b9100672af4c64ab753e6c095`, deployment `92abd5fc-caff-4a8b-8721-8972f82f44e7`, estado `success`, URL `https://92abd5fc.genialidade-producoes-app.pages.dev`, criado em 29/12/2026.
- Inventário D1 direto: `result=[]`, `total_count=0`.
- Os dois Workers existentes foram consultados por diagramas de arquitetura implantada. `genialidade-app-android` não apresenta binding D1, KV ou Durable Objects; `genialidade-ia-preview` mantém somente os bindings de IA e rate limit. Nenhum dos dois constitui o registro autoritativo de aprovações ICEH.
- A conta continua sem namespace D1, KV ou Durable Objects identificado para o ICEH. Nenhuma base, binding, rota, secret, Worker ou migration foi criada nesta reauditoria.

### Consequência para a decisão

A arquitetura recomendada no ADR continua sendo uma API Worker isolada + D1, mas permanece **proposta, não implantada**. É necessário aprovar separadamente identidade/autorização, política de revisores, orçamento/limites, retenção, backup e restauração antes de provisionar qualquer recurso. O Worker de IA não será reaproveitado, e o Pages/Worker atual não receberá dados ou autoridade de aprovação por conveniência.

### Proteção de produção

O Preview acima comprova apenas que o commit da branch de testes foi publicado com sucesso. Não comprova testes funcionais completos nem autorização para promoção. A produção continua na branch e no commit registrados acima; nenhum deployment de produção foi disparado.


## 8. Atualização de Preview e confirmação de isolamento — 29/12/2026, 18:17 UTC

- Pages Preview mais recente verificado: deployment `40c9264e-3158-4800-a02d-c1e20fde4015`, commit `180c1bedf169dbe20f81ffd13d58c903ec90e28f`, URL `https://40c9264e.genialidade-producoes-app.pages.dev`, build e deploy `success`.
- Preview anterior `f6366471` do commit `c9f1922f5819b68051104b546d33d106f0198380` também concluiu build/deploy com sucesso.
- Produção continua na branch `tests/backup-validation-isolation`, commit `d0829a19ce7e0707733d29874d0de994cb0766c4`, deployment `5c0479d3-dcb2-42f9-8101-72ff9891ef0b`. Nenhuma promoção ou alteração de produção ocorreu.
- A reconsulta de inventário D1 realizada nesta mesma rodada havia retornado zero bancos. Não existe ainda storage transacional para ledger de aprovações ICEH.
- A verificação de integridade do projeto Android no commit `180c1bed...` passou: 235 testes, zero falhas e zero ignorados. Isso não é evidência de autenticação do revisor nem de autorização de cálculo ICEH.
- A compilação Android Debug de prévia no commit `180c1bed...` chegou à instalação no emulador Android 13; no momento desta atualização o passo ainda estava em andamento, portanto não registrar instalação/aprovação até obter o artefato de diagnóstico ADB.

### Estado da decisão

A API Worker isolada + D1 permanece como arquitetura proposta. A conta ainda não tem D1 provisionado para ICEH; nenhum Worker, namespace, database, binding, secret, route, migration, identidade ou política de retenção foi criado. O serviço de aprovação permanece fora do cálculo e a feature flag deve permanecer desligada.
