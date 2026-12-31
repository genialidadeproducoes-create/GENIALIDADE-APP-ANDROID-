# Registro de fontes oficiais e preparação dos adaptadores

**Data de verificação:** 2026-12-30  
**Estado:** especificação técnica; nenhum dado foi importado por este documento.

## Princípios de ingestão

1. A fonte e a versão/vintage devem ser identificadas antes da extração.
2. Preservar código original do indicador, entidade, período, unidade, escala, observação e notas/flags da fonte.
3. Dado ausente permanece ausente. Nunca preencher com zero, interpolar ou carregar o último valor sem uma transformação explicitamente documentada.
4. Guardar URL consultada, data/hora UTC, instituição, conjunto de dados, parâmetros da consulta, página/arquivo, hash SHA-256 do conteúdo bruto e versão do adaptador.
5. Não converter moeda, unidade, denominador ou classificação sem registrar método e valor original.
6. Respostas agregadas, regiões, grupos de renda e países devem manter tipos de entidade distintos; não tratar agregados como países.
7. Importações inicialmente em staging/quarentena; validação metodológica separada de extração.
8. Nenhuma saída deste catálogo alimenta ou altera a fórmula, pesos, parâmetros, planilhas ou pontuações ICEH.

## Adaptadores e estado documental

| Instituição | Canal oficial identificado | Estratégia inicial | Limitações e controles |
|---|---|---|---|
| Banco Mundial | Indicators API v2: https://api.worldbank.org/v2/ ; documentação: https://datahelpdesk.worldbank.org/knowledgebase/articles/889392 | Adaptador HTTP JSON paginado. Solicitar explicitamente `format=json`; guardar metadados de país/indicador e observações. | A API v1 está retirada. Não usar endpoints antigos. Não ativar `gapfill` ou `mrnev` na primeira versão; preservar observações nulas e flags. Filtrar agregados e identificar grupos regionais/renda separadamente. |
| PNUD / HDRO | DataPrism: https://prism.hdrdata.org/docs/ ; centro de dados e downloads: https://hdr.undp.org/data-center/documentation-and-downloads | Primeiro adaptador deve consumir tabelas/arquivos oficiais versionados. API DataPrism fica como integração opcional após credencial autorizada e contrato de endpoints confirmado. | A documentação consultada informa chave de API no cabeçalho `X-API-Key`, limite de 100 requisições/minuto e cache de 12 horas. Não inserir chave no código, logs, commits ou cliente público. Guardar edição/vintage de cada tabela. HDI, IHDI, GDI, GII, PHDI e MPI permanecem séries distintas. |
| UNESCO / UIS | Recursos do UIS Data Browser: https://databrowser.uis.unesco.org/resources ; portal de dados: https://databrowser.uis.unesco.org/ ; BDDS disponível nos recursos oficiais | Adaptador de arquivo versionado via Bulk Data Download Service para primeira etapa; Data API como caminho programático após contrato OpenAPI/consulta ser validado. | Não usar UIS SDMX API legada: a UIS informa que está fora de serviço/atualização desde junho de 2020. O navegador UIS.Stat legado foi descontinuado em fevereiro de 2025. Registrar release, tab, metadados e arquivo exato. |
| ONU / SALB | Portal de dados: https://salb.un.org/en/data ; metodologia: https://www.un.org/geospatial/en/salb/methodology | Inspecionar os registros e links de dados/histórico por país; construir adaptador somente após identificar formato, metadados e termos aplicáveis. Preservar nível SALB, autoridade nacional contribuinte, vigência e geometria. | Cobertura e disponibilidade variam por país. SALB cobre níveis 1 e 2 abaixo do nível nacional quando publicados; não é catálogo de soberania nem autoridade para delimitação jurídica. Não presumir API/bulk download global. Nenhum dado importado. |

## Contratos por fonte

### Banco Mundial
- Endpoint-base documentado: `https://api.worldbank.org/v2/country/{country}/indicator/{indicator}`.
- Usar JSON e paginação explícita (`page`, `per_page`); armazenar cabeçalho de paginação.
- Para cada observação, preservar código ISO da economia, código do indicador, período, valor, unidade/metadados, status da observação, nota de rodapé e data de atualização quando retornada.
- Não assumir que todos os códigos de país na API representam Estados soberanos; classificar agregados e grupos conforme metadados do Banco Mundial.

### PNUD / HDRO
- A API DataPrism exige credencial; o projeto não possui chave documentada neste registro.
- Não construir URLs de endpoint presumidas. Antes de implementar chamadas, registrar a especificação OpenAPI efetivamente consultada e os endpoints/datasets autorizados.
- Para arquivos oficiais, guardar edição do HDR, nome da tabela, URL, data de publicação e hash.
- Não substituir valores ausentes entre edições sem regra documentada.

### UNESCO / UIS
- O UIS Data Browser oferece Data API e Bulk Data Download Service.
- A API legada SDMX não deve ser usada para novas extrações, pois não reflete os dados atualizados.
- A primeira integração deve usar arquivos do BDDS com release identificável e dicionário de indicadores correspondente.
- Cobertura por indicador pode variar: não inferir que cobertura de uma série vale para todas as demais.

## Sequência de implementação

1. Criar adaptadores independentes por instituição e uma interface comum de observação.
2. Implementar primeiro o leitor local de arquivos versionados e fixtures sintéticas.
3. Validar cabeçalhos, paginação, tipos, códigos, unidade, período, nulos e duplicidades.
4. Fazer uma importação piloto em staging de um indicador por instituição, sem publicar valores no painel.
5. Comparar contagens, metadados e amostras com a página/arquivo oficial.
6. Só depois da revisão registrar o estado como `reconciled` ou `validated`.

## Estado de implementação

- Banco Mundial: endpoint e formato JSON documentados; adaptador ainda não implementado.
- PNUD: documentação DataPrism e canal de downloads identificados; autenticação e contrato de endpoints ainda pendentes; adaptador ainda não implementado.
- UNESCO UIS: Data API e BDDS identificados; especificação operacional de chamada ainda pendente; adaptador ainda não implementado.
- ONU / SALB: portal de dados, metodologia e escopo de níveis administrativos identificados; adaptador ainda não implementado; disponibilidade por país, formatos/termos de cada conjunto e série histórica ainda precisam de inspeção. Nenhuma geometria ou tabela foi importada.
- Nenhum dado oficial foi baixado, importado, reconciliado ou validado por esta especificação.
- Nenhuma cobertura mundial foi declarada com base apenas na disponibilidade das fontes.

## Referências oficiais consultadas

- Banco Mundial, About the Indicators API: https://datahelpdesk.worldbank.org/knowledgebase/articles/889392
- Banco Mundial, Indicator API Queries: https://datahelpdesk.worldbank.org/knowledgebase/articles/898599-indicator-api-queries
- Banco Mundial, API Basic Call Structures: https://datahelpdesk.worldbank.org/knowledgebase/articles/898581
- PNUD/HDRO, DataPrism API: https://prism.hdrdata.org/docs/
- PNUD/HDRO, Documentation and Downloads: https://hdr.undp.org/data-center/documentation-and-downloads
- UNESCO UIS, Data Browser Resources: https://databrowser.uis.unesco.org/resources
- UNESCO UIS, API trainings: https://www.uis.unesco.org/en/webinars/api-trainings
