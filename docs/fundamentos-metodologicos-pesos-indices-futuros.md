# Fundamentos metodológicos dos pesos dos índices futuros

**Versão:** 0.1.0-draft  
**Estado:** proposta para revisão; não é metodologia aprovada e não atribui coeficientes.

## 1. Limite de autoridade

Este procedimento é destinado aos índices futuros do GENIALIDADE ICEH. Não reabre a Versão-Mestre ICEH 1.0, não altera a fórmula oficial e não transfere seus pesos a outros índices.

A autoridade do ICEH continua sendo o DOC-ICEH-005: **ICEH = 0,5R + 0,5F; R1–R5 = 10% cada; F1–F6 = 1/12 cada**. Esses pesos pertencem exclusivamente ao ICEH.

Nenhum peso de pobreza, educação, saúde, moradia, calamidade, desenvolvimento intelectual, meio ambiente, instituições ou janela de oportunidades é definido aqui.

## 2. Sequência obrigatória antes de ponderar

1. **Finalidade e construto:** definir fenômeno, unidade de análise, universo territorial e populacional, período, usos pretendidos e usos proibidos.
2. **Modelo conceitual:** decompor o construto em dimensões; distinguir causas, condições, resultados, impactos e contexto; identificar sobreposição e dupla contagem.
3. **Indicadores e evidências:** exigir definição operacional, fonte, universo, unidade, período, método, cobertura, comparabilidade, limitações e proveniência.
4. **Direção e transformação:** fixar direção, escala, normalização, extremos, quebras de série e regras de ausência antes de comparar resultados.
5. **Alternativas de ponderação:** comparar famílias de métodos sem assumir uma como padrão universal.
6. **Sensibilidade e robustez:** testar alterações plausíveis, dados ausentes, correlações, redundância, estabilidade temporal e efeitos distributivos/territoriais.
7. **Revisão independente:** registrar parecer técnico e metodológico, conflitos, dissensos, autoridade, data e versão.
8. **Liberação controlada:** somente liberar cálculo após aprovação, com memória reproduzível, fontes, hashes, versão e gates de publicação.

## 3. Famílias que podem ser avaliadas

| Família | Uso possível | Salvaguarda |
|---|---|---|
| Pesos iguais | Cenário de referência comparativo | Não tratar como neutro nem padrão automático. |
| Elicitação estruturada de especialistas | Julgamentos documentados | Declarar composição, critérios, incerteza, conflitos e dissensos. |
| Métodos estatísticos/empíricos | Evidências sobre estrutura dos dados | Variância e correlação não significam, por si, importância social ou normativa. |
| Prioridades normativas/políticas | Objetivos e valores explicitamente assumidos | Declarar quem é afetado, justificativa e consequências distributivas. |
| Híbrida | Combinação transparente de fundamentos | Permitir auditoria separada de cada contribuição e pressuposto. |

A seleção exige justificativa própria para cada índice. Qualquer família escolhida deverá ser comparada às alternativas elegíveis e submetida à análise de sensibilidade. Não existe ponderação universal para todos os índices.

## 4. Testes mínimos

Investigar correlações e redundância; dupla contagem; efeito de indicadores de baixa cobertura; padrões de ausência; resultados por período e território; mudanças de classificação; inversões de ordenação; incerteza e sensibilidade a alternativas.

Ausência de dado permanece como ausência ou pendência. Não vira zero e não provoca redistribuição automática de pesos. A ponderação não corrige fonte fraca, medida inválida ou indicador conceitualmente incompatível.

## 5. Registro obrigatório da decisão

A aprovação futura deverá registrar ID e versão do índice, definição do construto, universo, conjunto de indicadores, fontes e evidências, transformações, família e justificativa dos pesos, análise de sensibilidade/robustez, revisão independente, autoridade, aprovadores, conflitos, data e memória de cálculo reproduzível.

Qualquer alteração posterior no construto, universo, indicador, fonte, transformação ou pesos exige avaliação de impacto e nova versão metodológica.

## 6. Estado atual

As cinco famílias são **candidatas para estudo**, não escolhas aprovadas. A família selecionada permanece nula; os pesos aprovados permanecem nulos; os índices futuros continuam sem fórmula composta, sem pesos e sem score.

Arquivos estruturados: `data/future-index-methodology-framework.json` e `schemas/future-index-methodology-framework.schema.json`.
