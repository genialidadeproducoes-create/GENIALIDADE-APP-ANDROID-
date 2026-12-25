# Contrato da tabela associativa EVD–AGENTE

## Finalidade
Registrar relações explícitas entre uma evidência documental (EVD) e um agente cadastrado. A associação descreve um papel, vínculo ou alegação sustentada por um localizador; não estabelece, por si só, causalidade, intenção ou responsabilidade jurídica.

## Estrutura
- `agents[]`: cadastro de agentes com `id` único. A identidade e a descrição permanecem em registro próprio.
- `evidenceAgentLinks[]`: tabela associativa com `id`, `evidenceId`, `agentId`, `relationType`, `role`, `period`, `locator`, `status` e, opcionalmente, `eventId`.

## Regras de integridade
1. Todo `evidenceId` deve resolver para exatamente um registro em `evidences[]`.
2. Todo `agentId` deve resolver para exatamente um registro em `agents[]`.
3. `relationType`, `role`, `period` e `locator` são obrigatórios e não podem ser apenas espaços.
4. `status` deve ser um de: `PAPEL_DOCUMENTADO`, `PAPEL_ALEGADO`, `PENDENTE_REVISAO`, `CONTESTADO`, `NAO_APLICAVEL`.
5. Se o vínculo informar `eventId` e a evidência também tiver `eventId`, os valores devem coincidir.
6. Duplicidade é definida pela combinação evidência + agente + tipo de relação + papel + período. A mesma evidência pode ser reutilizada por agentes ou papéis diferentes.
7. O vínculo não pode marcar `validated`, `causalAttribution` ou `legalResponsibility` como verdadeiro.
8. EVD legado sem `sourceId` permanece legado; a associação não promove silenciosamente a evidência a fonte canônica.
9. Importação/exportação preserva as duas coleções. Coleções ausentes em backups antigos são normalizadas para arrays vazios.

## Gate ICEH
Este contrato protege a integridade EVD–AGENTE e não substitui a validação tipada de evidências e fontes por componente ICEH, nem a aprovação metodológica ICEH 1.0. Nenhum valor, peso, normalização ou score é liberado por esta associação.

## Limites de validação desta PR
A validação é estrutural e referencial. A suficiência documental, o significado do papel, a atribuição causal e qualquer responsabilidade exigem revisão humana independente.


## Preservação do rótulo literal de origem (XLSX → fixture)

Quando um vínculo é transcrito de uma fonte que contém um rótulo livre na coluna `status`, a fixture conserva o valor original em `sourceStatusRaw`. O campo interno `status` continua restrito ao vocabulário do aplicativo, mas não deve ser interpretado como uma crosswalk aprovada apenas por estar presente.

Até que uma tabela de correspondência versionada tenha sido aprovada:
- `statusMappingApproved` deve permanecer `false`;
- o validador só aceita aprovação se a versão existir no registro de crosswalks aprovadas e contiver correspondência exata entre `sourceStatusRaw` e o código interno;
- o registro de crosswalks permanece vazio nesta versão; portanto, backups não podem autoatribuir uma aprovação nem inventar uma versão;
- `statusMappingVersion` deve permanecer `null`;
- o rótulo original `sourceStatusRaw` deve sobreviver à exportação e à importação do backup sem normalização ou substituição;
- nenhum rótulo de origem pode ser convertido automaticamente para `PAPEL_DOCUMENTADO` ou outro estado.

A fixture histórica mantém o código interno `PAPEL_DOCUMENTADO` apenas como estado legado já existente, com aprovação de mapeamento expressamente falsa; isto não autoriza sua utilização como classificação semântica do rótulo da planilha.


## Diagnóstico de divergência entre agente legado e associação explícita

A função somente de leitura `auditEvidenceAgentConflicts(data)` compara o campo legado `evidences[].agentId` (ou a chave bruta `agente_id`, quando aplicável) com os agentes presentes em `evidenceAgentLinks[]` da mesma evidência.

Quando o agente legado não aparece entre os vínculos explícitos, o diagnóstico retorna `EVIDENCE_AGENT_LINK_MISMATCH`, com o ID da evidência, o agente legado, os agentes vinculados e os IDs EVAG. A interface apresenta um aviso de revisão obrigatória.

A função não altera dados, não rejeita o backup inteiro, não elege agente, não converte papel em causalidade e não libera pontuação. A divergência deve ser resolvida documentalmente, preservando os campos originais e a trilha de decisão. A evidência EVD-2008-005 e EVD-2008-006 deve continuar em revisão; EVD-2008-007 não apresenta conflito de pertença porque o agente legado consta entre os vínculos explícitos. A fixture controlada também tem um teste de regressão com os IDs observados em v14.0/v14.1: EVD-2008-005 (AGT-2008-004 legado versus AGT-2008-006 explícito) e EVD-2008-006 (AGT-2008-003 legado versus AGT-2008-005 explícito) devem ser reportadas. EVD-2008-007 permanece sem conflito de pertença enquanto AGT-2008-005 estiver entre os três agentes explícitos; essa condição não declara um agente principal.


## Integridade do metadado de mapeamento

Quando `sourceStatusRaw` estiver presente, o backup exige também `statusMappingApproved` booleano e `statusMappingVersion` explícita:
- aprovado: versão não vazia obrigatória;
- não aprovado: versão deve ser `null`;
- metadados de aprovação sem o rótulo literal são rejeitados;
- o rótulo literal aceita texto não vazio ou `null` explícito quando a origem não tiver valor.

Ao editar um vínculo com correspondência anteriormente aprovada, qualquer alteração no código interno de status invalida automaticamente a aprovação anterior e zera a versão. O texto original permanece preservado. Isso não aprova a crosswalk nem substitui a revisão documental.
