# Matriz de transição — fontes e evidências (SRC/EVD)

**Projeto:** GENIALIDADE ICEH — sistema único integrado  
**Data:** 31/12/2026  
**Estado:** proposta de compatibilidade e governança; não autoriza migração, importação ou promoção de dados.

## 1. Objetivo e limite

O aplicativo atual mantém registros documentais na coleção `evidences`. Esses registros contêm campos bibliográficos e de evidência no mesmo objeto (por exemplo: `title`, `author`, `period`, `url`, `notes`, `kind`, `eventId` e `catalogId`). O contrato de intercâmbio XLSX 0.2.0-draft já separa as tabelas `Fontes` e `Evidencias`, com referências tipadas e proveniência por célula.

Esta matriz descreve como reconciliar os dois modelos sem presumir equivalência. Não cria identificadores SRC/EVD para registros existentes, não divide registros automaticamente e não altera o banco atual.

## 2. Três conceitos que não podem ser confundidos

| Conceito | Identidade | Função |
|---|---|---|
| Artefato de extração (`sources[]` no envelope) | `sourceId` do pacote | Identifica o arquivo/extração recebida: esquema, versão do extrator, nome do arquivo, SHA-256 e metadados brutos. Não é a instituição citada nem uma evidência individual. |
| Fonte bibliográfica (`Fontes`) | `fonte_id`, referenciada por `sourceRef` | Identifica a publicação, base de dados, instituição ou recurso consultado, com os metadados próprios da fonte. |
| Evidência documental (`Evidencias`) | `evidencia_id`, referenciada por `evidenceRef` | Identifica o documento, observação, tabela, trecho, registro ou item probatório efetivamente usado para sustentar uma afirmação. |

A presença de um arquivo no envelope não cria uma fonte bibliográfica. A existência de uma fonte bibliográfica não prova que um documento específico foi consultado. A existência de uma evidência não valida, por si só, o conteúdo ou a interpretação.

## 3. Campos do modelo operacional atual

O objeto operacional `evidences[]` usa `id` como identificador do registro e reúne, conforme a origem do cadastro:

- `title`, `author`, `period`, `url`, `notes`, `kind`;
- `eventId` e, em registros oriundos do catálogo, `catalogId`;
- `createdAt`.

A coleção pode conter registros legados com campos incompletos ou classificação genérica `Registro / evidência`. A auditoria estrutural agora expõe essas pendências, mas não as corrige nem decide a natureza documental.

## 4. Crosswalk conservador proposto

| Campo operacional | Destino candidato | Regra |
|---|---|---|
| `evidences[].id` | `Evidencias.evidencia_id` | Preservar como candidato a ID de evidência, sujeito a unicidade e conferência do registro original. Nunca reutilizar automaticamente como `fonte_id`. |
| `title`, `author`, `period`, `url`, `notes`, `kind` | `Evidencias.rawRecord` e/ou `Fontes.rawRecord` | Preservar os valores brutos. A alocação entre fonte bibliográfica e evidência só ocorre após revisão semântica registro a registro. Não duplicar os mesmos campos em duas entidades sem justificativa. |
| `eventId` | referência tipada para `Acontecimentos` | Criar `eventRef` apenas se o ID resolver para um único evento no escopo e a relação for confirmada. |
| `catalogId` | referência ao catálogo histórico | Manter como referência/campo legado separado; não converter em `eventRef` sem demonstrar equivalência de identidade. |
| `createdAt` | metadado operacional de captura | Preservar como data de registro no sistema; não confundir com data de publicação, ocorrência, vigência ou consulta da fonte. |

**Regra crítica:** um único objeto operacional não pode ser dividido em dois registros só porque o contrato de intercâmbio possui duas tabelas. Se a distinção entre publicação e item documental não estiver demonstrada, manter o registro em staging/quarentena como não reconciliado.

## 5. Referências tipadas no contrato 0.2.0-draft

- `sources[]`: manifesto dos artefatos de extração, com hash e versão.
- `Fontes`: destino de `sourceRef` em relações bibliográficas.
- `Evidencias`: destino de `evidenceRef`.
- `Evidencias` pode apontar para `Fontes` por `fonte_id` + `references.sourceRef`, e para `Acontecimentos` por `evento_id` + `references.eventRef`.
- `Indicadores` pode referenciar fonte, evento e evidência.
- `Cadeia_Causal` pode referenciar evento, agente e uma lista explícita de evidências.
- `ICEH_Triagem_2008` pode referenciar evidência e indicador.
- `Vinculos_Evidencia_Agentes` mantém vínculo documental explícito entre evidência e agente.

Cada referência composta por `sourceId` + `recordId` deve resolver para exatamente um registro da tabela de destino. IDs iguais em arquivos distintos não são a mesma identidade. Referências ausentes, órfãs, ambíguas ou divergentes ficam pendentes; não se resolvem por semelhança textual.

## 6. Estados de reconciliação

1. `LEGACY_UNCLASSIFIED`: registro operacional preservado, sem decisão sobre sua decomposição em fonte/evidência.
2. `CANDIDATE_EVIDENCE`: há elementos para tratar o registro como evidência, mas falta revisão.
3. `CANDIDATE_SOURCE`: há elementos para tratar o registro como fonte bibliográfica, mas falta revisão.
4. `CANDIDATE_SOURCE_AND_EVIDENCE`: possível relação entre duas entidades, ainda sem promoção automática.
5. `RECONCILED`: identidade e relações conferidas com proveniência e revisão documentadas.
6. `QUARANTINED`: conflito, ausência ou ambiguidade impede a reconciliação.

Esses estados são proposta de staging; não são valores gravados na coleção operacional atual nem aprovação metodológica.

## 7. Critérios mínimos antes de qualquer migração

- Cópia de origem preservada e hash conferido.
- Inventário e contagem dos registros operacionais antes/depois.
- IDs originais preservados e duplicidades explicitamente resolvidas por revisão, sem fusão automática.
- Separação demonstrável entre publicação/fonte e documento/evidência.
- Referências tipadas resolvidas por `sourceId` + `recordId`.
- Proveniência por campo/célula mantida quando a origem for XLSX.
- Campos ausentes mantidos como ausentes; nunca preenchidos com zero, texto presumido ou proxy.
- Para a elegibilidade de cálculo ICEH, `proxy_estimate`, projeções e hipóteses não substituem observações nem valores derivados reproduzíveis; registros candidatos podem permanecer classificados no catálogo, mas não entram no score final por essa classificação.
- Valores `derived` só podem ser considerados quando a transformação, entradas, unidade, período, método, fonte e evidência estiverem documentados e aprovados pelos gates aplicáveis.
- Teste de round-trip sem perda do conteúdo bruto.
- Relatório de diferenças e aprovação humana independente.
- Plano de rollback e autorização específica antes de qualquer gravação no cadastro operacional.

## 8. Não objetivos e salvaguardas

Esta proposta não:

- altera o esquema operacional nem o XLSX original;
- cria, renomeia, funde ou exclui registros SRC/EVD;
- atribui automaticamente uma fonte a uma evidência;
- altera indicadores, períodos, unidades, fórmulas, pesos, parâmetros, scores ou gates;
- valida autenticidade, causalidade, responsabilidade ou qualidade metodológica;
- autoriza importação, merge, deploy ou publicação em produção.

O contrato `genialidade.iceh.interchange` 0.2.0 permanece `preview-only`. A Calculadora, o Índice ICEH e o Painel continuam módulos do mesmo projeto integrado.
