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
