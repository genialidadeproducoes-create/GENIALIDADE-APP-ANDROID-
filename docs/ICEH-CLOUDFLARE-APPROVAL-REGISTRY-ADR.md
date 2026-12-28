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
