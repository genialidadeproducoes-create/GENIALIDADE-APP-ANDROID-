# Auditoria de consistência monetária do catálogo

## Objetivo

A auditoria identifica indicadores cujo campo de unidade contém uma moeda explicitamente reconhecível e verifica se o registro declara o mesmo código monetário. Ela complementa a auditoria estrutural; não altera registros, valores ou unidades.

## Reconhecimento conservador

A primeira versão reconhece somente códigos e símbolos inequívocos já encontrados no catálogo:
- USD: `US$` ou `USD`;
- EUR: `EUR`;
- CHF: `CHF`;
- JPY: `JPY` ou `iene`.

Unidades percentuais, quantidades físicas e unidades sem identificação inequívoca não recebem código por inferência. Uma unidade que contenha mais de um código reconhecível também não é classificada automaticamente.

## Estados e interpretação

- `MOEDA_ORIGINAL_NAO_DECLARADA`: a unidade identifica a moeda, mas falta `currencyCode`.
- `MOEDA_DECLARADA_DIVERGE_DA_UNIDADE`: o código informado não corresponde à unidade.
- `CONVERSAO_PENDENTE`: moeda original consistente, mas faltam data válida, fonte, método ou taxa positiva de referência.
- `CONVERSAO_RASTREAVEL`: há ao menos uma taxa de referência válida, com data real, fonte e método documentados.

A ausência de taxa não invalida o valor original e não o converte em zero. A pendência de conversão é informativa e não bloqueia a auditoria estrutural estrita. Divergências e lacunas devem ser corrigidas a partir da fonte primária, sem adivinhar códigos ou taxas.

## Limites

A lista de reconhecimento é intencionalmente limitada aos padrões observados no catálogo atual. Ela não é uma lista completa de moedas ISO 4217 e não tenta interpretar textos livres ambíguos. Novos códigos só devem ser adicionados com unidades e evidências documentais claras.

A auditoria é executada por `scripts/audit-catalog.js` e seus resultados ficam em `reports/auditoria-catalogo.json`, dentro do campo `currencyAudit`. Testes unitários cobrem reconhecimento, divergência, ausência de metadados e validação de datas.
