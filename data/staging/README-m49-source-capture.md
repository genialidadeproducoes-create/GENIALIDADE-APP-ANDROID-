# Captura e preparação do snapshot oficial UNSD M49

**Estado:** procedimento de aquisição; nenhum snapshot CSV foi incorporado por este documento.  
**Fonte primária:** United Nations Statistics Division (UNSD), *Standard country or area codes for statistical use (M49) — Overview*.  
**URL:** https://unstats.un.org/unsd/methodology/m49/overview/  
**Data de inspeção da página:** 2026-12-31  
**Destino permitido:** staging; nunca o cadastro geográfico canônico diretamente.

## 1. Resultado da inspeção da fonte

A página oficial apresenta uma tabela por idioma. A versão inglesa contém os seguintes 15 campos, nesta ordem:

1. Global Code
2. Global Name
3. Region Code
4. Region Name
5. Sub-region Code
6. Sub-region Name
7. Intermediate Region Code
8. Intermediate Region Name
9. Country or Area
10. M49 Code
11. ISO-alpha2 Code
12. ISO-alpha3 Code
13. Least Developed Countries (LDC)
14. Land Locked Developing Countries (LLDC)
15. Small Island Developing States (SIDS)

A tabela é uma classificação estatística de países ou áreas. Não determina soberania, reconhecimento político ou estatuto jurídico. Os agrupamentos geográficos não são entidades equivalentes a países/áreas e não devem ser importados como se fossem linhas de país/área.

Na inspeção realizada, a página HTML oficial foi confirmada, mas não foi identificado um endpoint estático oficial de CSV que possa ser chamado com segurança por automação. Portanto, não se deve substituir o arquivo oficial por cópia de terceiros, reconstrução manual de linhas ou recortes de resultados de busca.

## 2. Aquisição controlada do arquivo bruto

1. Abrir a URL oficial acima e selecionar explicitamente a versão **English**.
2. Usar a exportação CSV disponibilizada pela própria página, se funcional no navegador.
3. Preservar o arquivo baixado sem edição em `data/staging/raw/`, com nome que inclua fonte e data de captura, por exemplo `unsd-m49-overview-en-2026-12-31.csv`.
4. Registrar tamanho em bytes, SHA-256, data/hora UTC da captura, URL, idioma e método de exportação.
5. Não converter a planilha em valores localizados nem remover zeros à esquerda dos códigos. Todos os códigos devem permanecer como texto.
6. Se a exportação nativa não funcionar, interromper a captura e registrar a falha. Não montar manualmente um CSV parcial.

## 3. Validação e geração de staging

Executar o importador existente:

```sh
node scripts/import-m49-overview.js \
  --input data/staging/raw/unsd-m49-overview-en-2026-12-31.csv \
  --output data/staging/unsd-m49-overview-2026-12-31.json \
  --accessed-on 2026-12-31
```

O importador deve rejeitar o arquivo inteiro se houver cabeçalho incompleto, quantidade de colunas inconsistente, código M49 inválido/duplicado, colisão entre código de entidade e código de agrupamento, identificador ISO malformado ou marcador LDC/LLDC/SIDS diferente de vazio ou `x`.

Campo vazio em LDC/LLDC/SIDS significa desconhecido/não informado no snapshot e permanece `null`; somente `x` significa `true`. Não converter ausência em `false`.

## 4. Revisão antes de qualquer integração

- Comparar número de linhas do CSV bruto com o número de registros de staging.
- Conferir unicidade de M49 e integridade dos códigos ISO quando presentes.
- Conferir amostras de cada região e todos os registros sinalizados pelo importador.
- Verificar os códigos com zero à esquerda.
- Preservar o hash do arquivo bruto e associá-lo ao documento de staging.
- Manter `canonical_registry_updated: false`, `staging_status: PENDING_REVIEW`, `entity_link_status: UNRECONCILED` e `canonical_entity_id: null`.
- Não classificar entidade como Estado soberano nem atribuir estatuto político a partir de M49.
- Só propor reconciliação após comparação independente com ISO, Banco Mundial e, quando pertinente, fontes institucionais competentes.

## 5. Limites explícitos

Este procedimento não cria dados, não estima registros ausentes, não resolve disputas territoriais e não importa subdivisões SALB. A ausência de uma linha na edição consultada não prova inexistência da entidade. O arquivo bruto, quando obtido, será um snapshot da fonte e data indicadas, não uma afirmação de cobertura universal permanente.

**Proteções:** sem alteração de fórmulas, pesos, planilhas originais, histórico, pontuações ICEH, cadastro canônico, publicação, merge ou ambiente Cloudflare de produção.
