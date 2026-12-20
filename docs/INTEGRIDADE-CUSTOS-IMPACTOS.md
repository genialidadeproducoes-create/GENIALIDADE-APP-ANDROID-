# Integridade dos registros de custos e impactos

## Objetivo
Padronizar a triagem documental de valores associados a acontecimentos sem transformar categorias distintas em um total artificial.

## Categorias
- `DANO_FISICO_DIRETO`: dano ao estoque de ativos e infraestrutura.
- `PERDA_DE_PRODUCAO`: produção, renda ou atividade econômica não realizada no período.
- `DESPESA_DE_RESPOSTA`: gasto de resposta emergencial e assistência.
- `CUSTO_FISCAL`: obrigação ou desembolso público, identificado por natureza e estágio.
- `RECONSTRUCAO`: recursos, contratos ou execução de reconstrução; distinguir necessidade estimada, compromisso, desembolso e obra concluída.
- `TRANSFERENCIA_DE_CUSTO`: custo deslocado entre agentes, territórios ou gerações; identificar pagador, beneficiário e mecanismo na documentação.
- `OUTRO`: categoria residual que exige descrição explícita.

## Requisitos mínimos
Cada registro precisa identificar acontecimento, categoria, descrição, valor numérico não negativo, unidade, período, escopo, fonte, URL HTTP(S), método, limitações e grupo de possível sobreposição. Registros incompletos permanecem pendentes.

## Regra contra dupla contagem
O campo `overlapGroup` é uma chave documental fornecida pelo pesquisador para reunir itens que podem representar o mesmo fenômeno, ativo, período ou fluxo financeiro. O analisador apenas sinaliza grupos com mais de um registro. Ele não soma, deduplica, escolhe um valor nem declara que os itens são duplicados.

Danos físicos, perdas econômicas e necessidades de reconstrução podem ter relações temporais e conceituais, mas não são automaticamente somáveis. Despesa pública, financiamento, contrato, desembolso, juros e amortização também são estágios ou fluxos diferentes. Dívida não é classificada como perda automaticamente.

## Limites
`COMPLETO_PARA_REVISAO` significa apenas que os campos obrigatórios foram preenchidos. Não comprova autenticidade, qualidade da fonte, causalidade, comparabilidade, conversão monetária ou ausência de sobreposição. Não altera C1–C8, os pesos do ICEH nem libera cálculo do ICEH.
