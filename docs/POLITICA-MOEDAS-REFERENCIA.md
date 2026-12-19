# Política de apresentação monetária — projeto integrado

## Padrão de leitura

O catálogo preserva a moeda original registrada na fonte (por exemplo, JPY para iene japonês). Para comparação internacional, a apresentação de referência poderá incluir:

- USD — dólar dos Estados Unidos;
- EUR — euro;
- BRL — real brasileiro.

USD e EUR são referências internacionais de comparação; BRL é incluído como referência de leitura para o público brasileiro. Nenhuma dessas moedas substitui a moeda original da fonte.

## Contrato de dados para conversão

A conversão é opcional e só ocorre quando o indicador contém, explicitamente:

- `currencyCode`: código ISO 4217 da moeda original;
- `currencyReference.rateDate`: data da taxa usada (AAAA-MM-DD);
- `currencyReference.rateSource`: instituição/documento ou URL identificável;
- `currencyReference.rateMethod`: método e natureza da taxa (diária, média, fim de período etc.);
- `currencyReference.rates`: taxas positivas numéricas, expressas como unidades da moeda de destino por uma unidade da moeda original, para USD, EUR e/ou BRL.

A função de conversão não consulta a internet, não escolhe taxa automaticamente e não arredonda o valor calculado. O arredondamento é apenas de apresentação e deve ser explicitado na interface. Sem metadados completos, nenhuma conversão é mostrada.

## Regras históricas e contábeis

1. Não usar a cotação atual para converter montantes históricos, salvo quando o objetivo for explicitamente apresentar valor convertido a preços/câmbio atuais, em coluna separada e com metodologia própria.
2. Não confundir conversão cambial com correção pela inflação, paridade do poder de compra (PPC) ou custo real de reconstrução.
3. Registrar data, fonte, método, unidade, período do indicador e classificação (observado, derivado ou estimado).
4. Preservar o valor original e sua unidade. Nunca sobrescrever a fonte.
5. Não converter percentuais, índices, quantidades físicas ou valores cuja unidade monetária não esteja explicitamente identificada.
6. Taxas ausentes ou incompletas permanecem pendentes; nunca são substituídas por zero ou por uma estimativa sem rótulo.

## Limitação da implementação

O módulo atual calcula equivalências somente a partir de taxas históricas fornecidas e rastreáveis no próprio registro. Não existe ainda serviço de cotação automática nem preenchimento retroativo em lote. A exibição de USD/EUR/BRL depende da validação das taxas para cada indicador e período.
