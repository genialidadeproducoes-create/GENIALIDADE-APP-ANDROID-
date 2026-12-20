# Registro causal estruturado — Calculadora das Consequências

**Estado:** recurso implementado em revisão; registros completos aguardam revisão humana.  
**Escopo:** documentar relações causais investigadas, evidências e lacunas sem automatizar conclusões causais.

## Campos do registro

Cada relação é vinculada a um acontecimento salvo e registra:
1. estado da identificação do agente;
2. agente, grupo ou instituição, quando identificados;
3. papel da entidade identificada;
4. decisão ou ação;
5. mecanismo de transmissão;
6. sequência temporal e geográfica;
7. população, setor ou território afetado;
8. contrafactual;
9. fatores concorrentes;
10. método de atribuição;
11. evidência principal e URL HTTP(S);
12. período de referência;
13. limitações e incertezas.

## Estados de identificação

- **IDENTIFICADO:** pessoa/agente individual indicado pela fonte; nome e papel são obrigatórios. O estado apenas torna a identificação disponível para revisão documental, não comprova autoria ou responsabilidade.
- **GRUPO_INSTITUICAO:** grupo ou instituição identificado pela fonte, sem pessoa física individualizada; nome da entidade e papel são obrigatórios. Não equivale à atribuição individual.
- **MULTIPLOS_AGENTES:** há mais de um agente potencial ou documentado, mas os vínculos entre cada agente, papel e evidência ainda precisam ser discriminados. Exige nota explicativa; a atribuição individual continua pendente.
- **NAO_IDENTIFICADO:** as evidências disponíveis não individualizam o agente. Exige justificativa e mantém a atribuição em aberto.
- **EM_APURACAO:** a identificação está sendo investigada e ainda não está estabelecida. Exige nota explicativa.
- **NAO_APLICAVEL:** não há agente humano/institucional aplicável ao registro; exige justificativa específica, nunca inferida automaticamente.

Os estados sem entidade nomeada exigem nota e rejeitam texto contraditório nos campos de agente/papel. Registros antigos sem o novo estado permanecem pendentes de classificação manual; nenhuma migração presume autoria.

## Estados e limites de validação

- **PENDENTE:** falta um campo requerido, estado válido, justificativa ou metadado de origem.
- **COMPLETO_PARA_REVISAO:** todos os campos estruturais exigidos estão preenchidos; isso não valida evidência, mecanismo, causalidade ou responsabilidade.
- **validated: false:** permanece falso até revisão humana autorizada e documentada.
- A prontidão da identificação individual não substitui a revisão de fonte, a tabela relacional de evidência–agente, a análise dos fatores concorrentes nem o método de atribuição.

A classificação de completude é uma verificação estrutural, não um selo científico.

## Integridade e rastreabilidade

- A relação causal é vinculada a um acontecimento existente.
- A exclusão do acontecimento permanece bloqueada enquanto houver registros dependentes.
- Os dados permanecem na coleção de causas incluída no backup do projeto.
- URLs são verificadas quanto ao protocolo HTTP(S); isso não substitui a avaliação do conteúdo da fonte.
- Múltiplos nomes em um único campo não substituem vínculos individuais entre evidência, entidade, papel e período.

## Relação com C1–C8

Este formulário não redefine, renomeia nem substitui os códigos C1–C8. A estrutura serve como apoio documental. A aplicação de cada código continua condicionada às definições originais aprovadas pelo autor e à evidência específica de cada investigação.

## Próximas validações necessárias

1. Revisão de fontes primárias e independentes.
2. Verificação da sequência temporal e do mecanismo.
3. Avaliação do contrafactual e dos fatores concorrentes.
4. Avaliação da distribuição dos efeitos por grupo, país e setor.
5. Vínculos individualizados entre agente, papel e evidência quando aplicável.
6. Atribuição explícita, com grau de confiança e limitações.
7. Separação entre dano direto, perda de produção, custo fiscal, despesa de resposta, reconstrução e transferências, evitando dupla contagem.

O módulo não calcula montantes, não atribui percentuais de responsabilidade e não libera resultados finais automaticamente.
