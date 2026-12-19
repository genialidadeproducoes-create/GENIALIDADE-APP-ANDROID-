# Registro de evolução — auditoria monetária PR4

## Execução inicial

A primeira execução do relatório identificou cinco indicadores com moeda explícita na unidade, mas sem código ISO declarado. Foram localizados valores em EUR, CHF e JPY no evento da crise financeira de 2008 e no evento do Japão de 2011.

## Correção do reconhecimento de USD

A revisão dos testes identificou que o padrão inicial não reconhecia corretamente o símbolo `US$`. O reconhecimento foi corrigido e passou a identificar 13 indicadores monetários no catálogo, incluindo unidades em USD.

## Segunda leitura do catálogo

A auditoria atualizada identificou 13 indicadores monetários no total:
- 5 já tinham código de moeda declarado;
- 8 estavam sem código de moeda;
- nenhuma divergência foi apontada entre códigos declarados e unidades;
- nenhuma conversão foi classificada como rastreável, pois a taxa histórica documentada não foi preenchida.

Os oito registros adicionais foram completados com códigos USD/EUR conforme a unidade explícita. Em seguida, todos os 13 registros monetários passaram a ter o campo `currencyCode` declarado. A confirmação final depende da próxima execução do relatório.

## Correção de teste

O conjunto de testes detectou uma falha na expressão de validação da data ISO. A expressão foi corrigida para aceitar datas reais no formato `YYYY-MM-DD` e continuar rejeitando datas impossíveis, como 30 de fevereiro. A compilação Android anterior foi interrompida por esse teste, não por falha do SDK ou do processo de empacotamento.

## Limites preservados

- Nenhum valor, unidade, período, fonte, método ou classificação econômica foi alterado.
- Nenhuma taxa histórica foi inventada.
- Nenhuma conversão monetária foi apresentada como concluída.
- As taxas devem ser pesquisadas e documentadas individualmente, com data, fonte e método.
- O PR4 permanece em rascunho, empilhado sobre o PR3, sem integração automática.
