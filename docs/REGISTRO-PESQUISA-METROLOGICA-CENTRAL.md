# Registro de pesquisa metrológica — Central de Conversões

**Data da revisão:** 2027-01-02  
**Estado:** pesquisa documental inicial; não é certificação metrológica nem aprovação para produção.

## 1. Hierarquia documental adotada

1. **BIPM — SI Brochure, 9ª edição, versão 4.01 (junho de 2026):** referência internacional primária para definições, unidades, símbolos e relações do SI. A versão 4.01 atualiza a descrição da relação entre unidades não SI amplamente utilizadas e o SI.
2. **NIST SP 811 — Guide for the Use of the International System of Units:** orientação prática complementar para uso, conversões, arredondamento e apresentação de fatores.
3. **NIST SP 330 — The International System of Units (SI):** referência complementar para a apresentação do SI.
4. Para unidades não SI específicas, usar a definição legal/normativa ou técnica da unidade, com edição, seção, tabela e contexto explicitados.

## 2. Achados confirmados nas fontes

### 2.1 Definições do SI

O BIPM informa que o SI é definido por sete constantes definidoras, cujos valores numéricos são fixados exatamente e, portanto, não possuem incerteza. As unidades SI são derivadas dessas constantes.

Consequência para o software: distinguir a exatidão da definição da unidade da incerteza de uma medição. Uma conversão entre unidades definidas exatamente pode preservar o valor matemático exato, mas um valor de entrada obtido por medição continua sujeito à incerteza do instrumento e do método.

### 2.2 Fatores de conversão do NIST

O NIST SP 811, Apêndice B, explica que fatores em negrito são exatos; os demais são arredondados aos algarismos significativos indicados. Os fatores devem ser interpretados conforme a grandeza e as unidades de origem/destino. Fatores de unidades derivadas podem ser obtidos a partir dos fatores correspondentes das unidades componentes.

Consequência para o software: não classificar todo fator decimal armazenado como exato só porque o motor usa frações racionais. A aritmética pode ser exata em relação ao número cadastrado, enquanto o fator cadastrado pode ser uma aproximação documental.

## 3. Classificação obrigatória de cada fator

Cada unidade/fator do catálogo deve receber uma das classes:

- **EXATO_DEFINICAO:** decorre de definição legal ou metrológica exata, com fonte e trecho identificados.
- **EXATO_DERIVADO:** calculado por composição de definições exatas; registrar a cadeia de derivação.
- **CONVENCIONAL_EXATO:** valor exato por convenção adotada, sem sugerir que represente necessariamente uma medição local.
- **APROXIMADO_DOCUMENTAL:** fonte fornece valor arredondado ou limitado a algarismos significativos.
- **DEPENDENTE_DE_CONTEXTO:** requer região, temperatura, pressão, meio, geometria, frequência, forma de onda ou outra condição.
- **NAO_VERIFICADO:** fonte suficiente ainda não conferida; não liberar como fator validado.

Não substituir a classe documental pela classificação técnica interna do motor (exact-rational ou rounded-display). Esta última descreve somente o resultado aritmético em relação ao fator cadastrado.

## 4. Amostras verificadas nesta pesquisa

| Item | Resultado documental | Tratamento recomendado |
|---|---|---|
| Sete constantes definidoras do SI | Valores numéricos fixados exatamente pelo BIPM | Marcar como base exata da definição SI |
| Prefixos SI decimais | Potências de dez definidas pelo SI | Exatos, registrar potência |
| Atmosfera padrão | 1 atm = 101 325 Pa exatamente, conforme exemplo do NIST SP 811 | Convencional exato; não confundir com pressão atmosférica local |
| Pé cúbico por segundo | NIST apresenta 0,028 316 85 m³/s no exemplo; fator exibido é arredondado | Não promover esse decimal isolado a exato; usar definição da unidade e derivação se necessário |
| Unidades regionais | Dependem de região/definição local | Dependente de contexto; bloquear fator genérico |
| Horsepower mecânico | A cadeia 550 ft·lbf/s, com pé internacional e libra avoirdupois internacional e gravidade padrão convencional, resulta em 745,69987158227022 W | Exato somente sob as definições e convenções declaradas; não generalizar para outras variantes |

## 5. Auditoria de implementação: distinção crítica

O motor usa frações decimais racionais e mantém a fração antes do arredondamento de exibição. Isso evita erro binário de ponto flutuante para os fatores cadastrados.

Entretanto, a fração exata retornada pelo motor não prova que a fonte do fator é exata. Um fator documental arredondado pode ser armazenado como decimal finito e multiplicado sem erro adicional do motor; o resultado continua limitado pela aproximação original.

A interface e o histórico devem, em etapa própria, distinguir:
1. exatidão da definição da unidade;
2. exatidão/qualidade documental do fator;
3. exatidão matemática da operação;
4. resolução e incerteza da entrada medida;
5. arredondamento da saída.

## 6. Lacunas da revisão

Esta pesquisa inicial não valida individualmente todo o catálogo. Permanecem para revisão por grandeza e unidade:
- comprimento, área, volume e capacidade;
- massa e força, incluindo variantes de libra e tonelada;
- velocidade, aceleração e unidades náuticas;
- pressão absoluta, manométrica e diferencial;
- energia, potência e variantes de horsepower;
- viscosidade, densidade e vazão;
- medidas regionais, agrícolas e históricas;
- eletricidade e magnetismo, incluindo variantes de sistemas CGS.

Para cada fator, registrar: identificador da unidade, grandeza, sistema, definição, fator SI, classe, fonte, edição/versão, seção/página/tabela, data de consulta, fórmula de derivação, hipóteses, incerteza/limite e testes de ida e volta.

## 7. Referências

- BIPM. The International System of Units (SI Brochure), 9th edition, version 4.01, June 2026. https://www.bipm.org/en/publications/si-brochure
- BIPM. SI — Defining constants. https://www.bipm.org/en/measurement-units/si-defining-constants
- NIST. Guide for the Use of the International System of Units (SI), SP 811, Appendix B — Conversion Factors. https://www.nist.gov/pml/special-publication-811/nist-guide-si-appendix-b-conversion-factors
- NIST. Guide for the Use of the International System of Units (SI), SP 811. https://www.nist.gov/publications/guide-use-international-system-units-si
- NIST. The International System of Units (SI), SP 330. https://www.nist.gov/programs-projects/international-system-units-si

## 8. Salvaguardas

Este documento registra pesquisa e critérios de auditoria. Não altera fatores do catálogo, fórmulas, pesos, dados originais ou resultados publicados. Não autoriza merge nem publicação em produção. A implementação de metadados de proveniência e a revisão completa do catálogo são etapas futuras e devem ter testes próprios.
