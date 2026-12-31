# Revisão técnica pendente — nove metadados de recapitalização bancária (crise de 2008)

**Data:** 31/12/2026  
**Estado:** análise documental preliminar; **não aprovada**  
**Evento:** `crise-2008`  
**Indicador:** `Montante de recapitalização dos bancos`  
**Fonte registrada:** Laeven e Valencia, *Systemic Banking Crises Database: 1970–2025*, IMF Working Paper 2026/094, Tabela A2, publicado em 15/05/2026.  
**Fonte primária:** https://www.imf.org/-/media/files/publications/wp/2026/english/wpiea2026094-source-pdf.pdf

## 1. Escopo e preservação

Esta revisão trata exclusivamente das nove substituições de metadados listadas em `tests/fixtures/catalog-ficha-content-baseline-90.json`. Não altera o catálogo, valores, unidades, períodos, fonte, fórmula ICEH, pesos, planilhas ou pontuações.

O manifesto de preservação registra as nove como `PENDING_REVIEW`, sem `approval_reference`. Esse estado deve permanecer até decisão formal e rastreável.

## 2. O que a fonte primária permite afirmar

A Tabela A2 é intitulada **Banking Crisis Policy Responses** e contém uma coluna de recapitalização bancária em percentual do PIB. A nota de fonte informa: “Laeven and Valencia (2020), and authors' calculations”. A nota 1 esclarece que a tabela contém apenas um subconjunto dos episódios da Tabela A1, em razão da disponibilidade de detalhes sobre as respostas de política.

Consequências para a interpretação:

- A variável representa uma resposta/instrumento de política, não o custo fiscal direto agregado da Tabela A1.
- O valor publicado na Tabela A2 não deve ser somado automaticamente ao custo fiscal da Tabela A1 nem a compromissos brutos de outras fontes.
- A fonte explicita participação de cálculos dos autores; isso é evidência relevante para a classificação, mas não resolve sozinho a regra taxonômica do catálogo.
- A classificação do catálogo precisa distinguir valor transcrito diretamente de uma tabela publicada e valor calculado/transformado pelo próprio projeto. A documentação atual do schema enumera `observed` e `derived`, mas não define suficientemente a fronteira entre essas duas situações.

## 3. Inventário das nove revisões

| País | Valor | Unidade | Período | Classificação original | Classificação atual candidata | Alteração |
|---|---:|---|---|---|---|---|
| Rússia | 2,30 | % do PIB | 2008 | derived | derived | limitations |
| Estados Unidos | 3,60 | % do PIB | 2007–2011 | observed | derived | classification, limitations |
| Reino Unido | 5,00 | % do PIB | 2007–2011 | observed | derived | classification, limitations |
| Islândia | 24,30 | % do PIB | 2008–2012 | observed | derived | classification, limitations |
| Irlanda | 37,13 | % do PIB | 2008–2012 | observed | derived | classification, limitations |
| Grécia | 25,40 | % do PIB | 2008–2012 | observed | derived | classification, limitations |
| Bélgica | 5,80 | % do PIB | 2008 | derived | derived | limitations |
| Áustria | 3,96 | % do PIB | 2008–2012 | observed | derived | classification, limitations |
| Dinamarca | 2,80 | % do PIB | 2008–2009 | observed | derived | classification, limitations |

Os nove registros mantêm valor, unidade, período e fonte segundo o manifesto de hashes. Esta revisão não reexecuta nem altera esses números.

## 4. Decisão que falta antes de aprovar

É necessário aprovar uma regra geral de classificação aplicável a todas as fontes, não apenas a este lote. A regra deve responder, de modo explícito:

1. `observed` significa que o valor foi diretamente publicado pela fonte consultada, ainda que a fonte o tenha calculado?
2. `derived` significa apenas transformação executada pelo GENIALIDADE ICEH, ou também cálculo/estimativa produzido pelo autor da fonte?
3. Quando a fonte publica um valor calculado por seus autores, mas o projeto apenas o transcreve, qual classe deve ser usada e como registrar a origem do cálculo?
4. Como diferenciar um valor calculado pela fonte de uma estimativa aproximada extraída de gráfico ou de um proxy?

Até a aprovação dessa taxonomia, a mudança de `observed` para `derived` nos sete registros deve ser tratada como **candidata**, não como correção metodológica concluída. Os dois registros já classificados como `derived` também permanecem sob revisão das limitações.

## 5. Proposta de fluxo de aprovação

- **Etapa A — regra taxonômica:** registrar definição, exemplos, autoridade, versão e aprovadores para `observed`, `derived`, `estimate` e `proxy`.
- **Etapa B — fonte:** arquivar a Tabela A2, página/trecho, data de acesso e hash do arquivo utilizado.
- **Etapa C — registro individual:** para cada país, justificar a classe com base na regra aprovada e explicar a limitação específica sem converter resposta de política em custo fiscal total.
- **Etapa D — revisão independente:** aprovar ou rejeitar cada revisão individualmente, com referência, responsável e data.
- **Etapa E — atualização controlada:** somente após aprovação, atualizar o manifesto e o catálogo em commit rastreável; preservar os hashes originais e o histórico.

## 6. Estado final desta revisão

- Nove registros identificados: **sim**.
- Valor, unidade, período e fonte preservados no manifesto: **sim**.
- Distinção entre resposta de política (Tabela A2) e custo fiscal direto (Tabela A1) documentada: **sim**.
- Definição institucional da fronteira `observed` / `derived`: **pendente**.
- Aprovação das nove revisões: **não**.
- Liberação de score ICEH: **não**.

**Regra de integridade:** não promover revisão candidata a aprovada por inferência, nem tratar a aprovação documental da fonte como aprovação metodológica do indicador.
