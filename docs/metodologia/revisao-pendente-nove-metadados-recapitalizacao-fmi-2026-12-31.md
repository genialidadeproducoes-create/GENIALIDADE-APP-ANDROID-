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

## 3.1. Cruzamento dos períodos cadastrados com a janela de crise da Tabela A1

O cruzamento abaixo compara duas informações diferentes: o período atualmente cadastrado na ficha e a janela do episódio bancário identificada na Tabela A1. **A janela da Tabela A1 não é período de desembolso de recapitalização.** A Tabela A2 não informa datas, duração nem série anual dos desembolsos.

| País | Período cadastrado na ficha | Janela do episódio na Tabela A1 | Resultado do confronto |
|---|---|---|---|
| Áustria | 2008–2012 | 2008–2012 | coincide |
| Bélgica | 2008 | 2008–2012 | diverge |
| Dinamarca | 2008–2009 | 2008–2009 | coincide |
| Grécia | 2008–2012 | 2008–2012 | coincide |
| Islândia | 2008–2012 | 2008–2012 | coincide |
| Irlanda | 2008–2012 | 2008–2012 | coincide |
| Rússia | 2008 | 2008–2009 | diverge |
| Reino Unido | 2007–2011 | 2007–2011 | coincide |
| Estados Unidos | 2007–2011 | 2007–2011 | coincide |

**Resultado:** sete dos nove períodos cadastrados coincidem com a janela de episódio da Tabela A1; Bélgica e Rússia divergem. Essa constatação não autoriza substituir automaticamente os períodos das fichas: a Tabela A1 descreve o episódio, não o cronograma de desembolsos da Tabela A2. Para os nove registros, o período de desembolso permanece **não informado pela fonte consultada**. Qualquer decisão sobre o significado e a manutenção do campo `period` exige aprovação metodológica individual e rastreável.

**Preservação:** esta comparação é documental. Não altera os nove períodos, os valores, a unidade, as classes, as limitações, o catálogo ou o manifesto de hashes.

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

## 7. Modelo candidato para separar o valor da origem do cálculo

Para evitar que duas perguntas diferentes sejam respondidas pelo mesmo rótulo, fica registrada a seguinte proposta **para discussão e revisão independente**, sem adoção no schema nesta PR:

**Eixo A — operação realizada pelo GENIALIDADE ICEH**
- transcribed_from_source: valor copiado sem transformação de uma tabela ou campo publicado pela fonte.
- derived_by_project: valor calculado, convertido, agregado, interpolado ou transformado pelo próprio projeto.
- unresolved: não há evidência suficiente para determinar a operação.

**Eixo B — natureza declarada pela fonte**
- source_measured_or_admin: medição ou registro administrativo, conforme documentação da fonte.
- source_calculated: cálculo realizado pela instituição/autores da fonte.
- source_estimated_or_modelled: estimativa ou resultado de modelo explicitamente identificado pela fonte.
- source_proxy: proxy explicitamente identificado e justificado pela fonte ou pelo método aprovado.
- source_method_unknown: a documentação consultada não esclarece a natureza do valor.

**Eixo C — forma de extração**
- direct_table_or_dataset: transcrição de tabela, base ou campo estruturado.
- documented_transformation: transformação reproduzível realizada pelo projeto, com fórmula e insumos registrados.
- graph_reading: leitura de gráfico; deve guardar método, resolução/precisão e incerteza. Não converter em observação exata.
- unresolved_extraction: forma de extração não demonstrada.

### Exemplo de interpretação — Tabela A2 do FMI

Se o projeto transcreveu exatamente um número publicado na Tabela A2, o Eixo A pode ser transcribed_from_source, enquanto o Eixo B pode ser source_calculated porque a própria fonte informa “authors' calculations”. Isso não torna o valor uma medição direta, mas também não significa que o ICEH o calculou.

Somente quando o ICEH recalcular, converter ou transformar o valor, o Eixo A deverá indicar derived_by_project, com fórmula, insumos, versão e trilha de auditoria. A presença de cálculo na fonte não deve ser convertida automaticamente em estimate ou proxy; esses estados exigem declaração ou evidência metodológica específica.

### Condições para qualquer adoção

1. Definir formalmente os eixos, vocabulário, regras de precedência e compatibilidade com o schema existente.
2. Testar o modelo em fontes observadas, cálculos de autores, estimativas explicitamente declaradas, proxies e leituras de gráficos.
3. Demonstrar que o modelo não altera os valores, unidades, períodos, fontes nem hashes originais.
4. Submeter a proposta a revisão metodológica independente e registrar aprovação explícita antes de alterar o schema ou reclassificar qualquer ficha.

**Estado desta proposta:** candidata, não aprovada e não implementada. As nove fichas continuam PENDING_REVIEW; nenhum score ICEH é liberado por esta documentação.
