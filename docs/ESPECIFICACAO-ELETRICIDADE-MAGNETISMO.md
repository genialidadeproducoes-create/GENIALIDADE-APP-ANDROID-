# Especificação — Eletricidade e magnetismo

**Projeto:** Central de Conversões GENIALIDADE  
**Estado:** especificação técnica em revisão; ainda não representa implementação nem validação do conversor.  
**Escopo:** grandezas elétricas e magnéticas, suas unidades e relações dimensionais. Esta especificação não inclui calendários bíblicos, vigílias, cronologia bíblica ou demarcações bíblicas.

## 1. Princípios de modelagem

1. Identificar a grandeza física antes de permitir uma conversão.
2. Separar conversão de unidades de cálculo de circuito. Fórmulas como (P=VI) dependem das condições do circuito e não são fatores universais de conversão.
3. Distinguir unidades SI, múltiplos e submúltiplos decimais, unidades não SI aceitas para uso e unidades de outros sistemas.
4. Preservar fatores e relações exatos internamente; arredondar somente a apresentação.
5. Registrar unidade de origem, unidade de destino, fórmula, fator, convenção, precisão de entrada, precisão exibida e regra de arredondamento.
6. Não inferir propriedades físicas ausentes, como fator de potência, forma de onda, frequência, fase ou condições de medição.
7. Não tratar a igualdade de símbolos dimensionais como prova de que duas grandezas físicas são intercambiáveis.

## 2. Catálogo de grandezas e unidades

| Grandeza | Unidade SI | Símbolo | Relação dimensional |
|---|---|---:|---|
| Corrente elétrica | ampere | A | unidade de base SI |
| Carga elétrica | coulomb | C | A·s |
| Tensão elétrica / diferença de potencial | volt | V | W/A |
| Resistência elétrica | ohm | Ω | V/A |
| Condutância elétrica | siemens | S | A/V |
| Capacitância | farad | F | C/V |
| Frequência | hertz | Hz | s⁻¹ |
| Potência | watt | W | J/s |
| Energia / trabalho | joule | J | N·m |
| Fluxo magnético | weber | Wb | V·s |
| Densidade de fluxo magnético | tesla | T | Wb/m² |
| Campo magnético | ampere por metro | A/m | A/m |
| Indutância | henry | H | Wb/A |

A unidade de uma grandeza não determina, sozinha, o contexto físico. Em particular, torque e energia podem ser expressos dimensionalmente em N·m, mas são grandezas distintas; do mesmo modo, resistência e impedância usam ohm, mas não são conceitos equivalentes.

## 3. Conversões por prefixos SI

O catálogo deve oferecer, conforme aplicável:

- Corrente: A, kA, mA, µA e nA.
- Carga: C, kC, mC, µC, Ah e mAh.
- Tensão: V, kV, mV e µV.
- Resistência: Ω, kΩ, MΩ e GΩ.
- Condutância: S, mS, µS e nS.
- Capacitância: F, mF, µF, nF e pF.
- Frequência: Hz, kHz, MHz e GHz.
- Potência: W, kW, MW e mW.
- Energia: J, kJ, MJ, Wh e kWh.
- Magnetismo: Wb, mWb, µWb; T, mT, µT; A/m; H, mH e µH.

Os prefixos decimais SI são potências de dez. O motor deve armazenar esses fatores sem arredondamento.

## 4. Relações exatas entre unidades

As seguintes relações decorrem das definições das unidades:

- 1 C = 1 A·s.
- 1 V = 1 W/A.
- 1 Ω = 1 V/A.
- 1 S = 1 A/V = 1/Ω.
- 1 F = 1 C/V.
- 1 Hz = 1 s⁻¹.
- 1 W = 1 J/s.
- 1 Wb = 1 V·s.
- 1 T = 1 Wb/m².
- 1 H = 1 Wb/A.
- 1 Ah = 3.600 C.
- 1 Wh = 3.600 J.
- 1 kWh = 3.600.000 J.

A equivalência entre Ah e C é de carga elétrica; não converte capacidade nominal de bateria em energia sem uma tensão aplicável. Para estimar energia de uma bateria, tensão, corrente, capacidade, regime de descarga e condições reais precisam ser explicitados.

## 5. Corrente contínua (CC)

Em regime contínuo e para valores constantes, a potência elétrica transferida pode ser calculada por:

[
P = V I
]

Para um elemento resistivo ideal, também se aplicam:

[
P = I^2 R = rac{V^2}{R}
]

Essas fórmulas são cálculos de circuito, não conversões de unidade. O sistema deve solicitar as grandezas necessárias e identificar as premissas. Não deve inferir resistência, potência ou corrente quando faltarem dados.

## 6. Corrente alternada (CA)

O conversor deve separar:

- Valores instantâneos.
- Valores de pico.
- Valores de pico a pico.
- Valores eficazes (RMS).
- Potência ativa (W).
- Potência aparente (VA).
- Potência reativa (var).
- Fator de potência (FP).

Para um sistema monofásico, a potência aparente é (S=V_{RMS}I_{RMS}). A potência ativa pode ser expressa como (P=S\,FP), quando o fator de potência representa a razão entre potência ativa e aparente para a forma de onda e o regime considerados. Em regime senoidal com carga linear, (FP=\cos\varphi). Não presumir que FP seja igual a coseno de fase em formas de onda não senoidais ou cargas não lineares.

A relação (P=V_{RMS}I_{RMS}) isoladamente fornece potência aparente, não necessariamente potência ativa. A potência reativa não deve ser deduzida sem declarar o modelo e as condições aplicáveis.

Para uma onda senoidal pura:

- (V_{pico}=\sqrt{2}\,V_{RMS}).
- (V_{pp}=2V_{pico}), para uma onda simétrica em torno de zero.

Essas relações não devem ser aplicadas automaticamente a ondas quadradas, pulsadas, distorcidas, assimétricas ou a sinais com componente contínua.

## 7. Resistência, impedância e capacitância

- Resistência: oposição resistiva, medida em Ω.
- Impedância: oposição complexa em CA, também expressa em Ω; depende da frequência e do circuito.
- Reatância: componente associada a capacitância e indutância, expressa em Ω.
- Capacitância: propriedade medida em F; sua reatância depende da frequência.
- Indutância: propriedade medida em H; sua reatância depende da frequência.

Não converter resistência em impedância nem capacitância em reatância sem frequência e modelo de circuito. Não confundir condutância (S) com condutividade elétrica, que é uma propriedade de material e tem unidade SI S/m.

## 8. Magnetismo

O módulo deve distinguir:

- Fluxo magnético, em Wb.
- Densidade de fluxo magnético, em T.
- Intensidade de campo magnético, em A/m.
- Indutância, em H.

Não converter diretamente Wb em T sem área e condições geométricas. Não converter A/m em T sem informação sobre o meio material e a relação constitutiva aplicável. A relação entre campo magnético e densidade de fluxo depende das propriedades do meio; não assumir vácuo ou material linear sem declarar a hipótese.

Unidades de outros sistemas, como gauss, maxwell e oersted, poderão ser adicionadas em uma camada posterior, cada uma com sistema, definição, fator e fonte documental próprios. Não usar rótulos genéricos que ocultem o sistema de unidades.

## 9. Casos de teste de referência

Os casos abaixo são vetores de teste especificados; não afirmam que o código já os executa.

| Entrada | Operação | Resultado esperado |
|---|---|---|
| 2 A durante 3 s | Q = I·t | 6 C |
| 1 Ah | conversão para C | 3.600 C |
| 1 Wh | conversão para J | 3.600 J |
| 1 kWh | conversão para J | 3.600.000 J |
| 12 V e 4 A em CC | P = V·I | 48 W |
| 12 V e 4 A, sem FP em CA | S = V_RMS·I_RMS | 48 VA; potência ativa indeterminada |
| 50 Hz | T = 1/f | 0,02 s |
| 1 T | expressão SI | 1 Wb/m² |
| 1 H | expressão SI | 1 Wb/A |

## 10. Bloqueios e validações obrigatórias

1. Rejeitar conversões entre grandezas incompatíveis.
2. Não transformar Ah em Wh sem tensão ou perfil energético explicitado.
3. Não transformar VA em W sem fator de potência.
4. Não transformar W em Wh sem duração.
5. Não transformar Wb em T sem área.
6. Não transformar A/m em T sem modelo do meio.
7. Não transformar resistência em impedância sem frequência e circuito.
8. Não usar relações de onda senoidal para formas de onda arbitrárias.
9. Não presumir corrente contínua ou alternada quando o usuário não informou.
10. Não esconder arredondamento, incerteza de medição ou condição de referência.

## 11. Histórico e rastreabilidade

Cada cálculo futuro deverá registrar:

- Identificador e versão da regra.
- Data e hora do cálculo.
- Grandeza física e modo (CC, CA ou magnetismo, quando aplicável).
- Valores e unidades de entrada e saída.
- Fórmula e fatores usados.
- Parâmetros adicionais fornecidos pelo usuário.
- Precisão de entrada e casas exibidas.
- Regra de arredondamento.
- Classificação do resultado: exato, derivado sob hipóteses ou aproximado.
- Limitações e avisos exibidos.

O histórico local não deve ser descrito como sincronizado ou permanente sem implementação específica e testes.

## 12. Referências normativas para conferência

- BIPM, *The International System of Units (SI Brochure)*: https://www.bipm.org/en/publications/si-brochure
- NIST, *Guide for the Use of the International System of Units (SI)*, Special Publication 811: https://www.nist.gov/pml/special-publication-811
- NIST, *The International System of Units (SI)*, Special Publication 330: https://www.nist.gov/pml/special-publication-330

Antes de liberar fatores de unidades não SI ou unidades de sistemas históricos, registrar a edição consultada, a definição exata e a página/tabela aplicável.

## 13. Estado desta entrega

Esta entrega registra o escopo, o catálogo, as relações dimensionais, as salvaguardas e os vetores de teste para eletricidade e magnetismo. **Não altera ainda o motor de cálculo nem a interface.** A implementação deverá ocorrer em etapa separada, com testes automatizados, revisão de compatibilidade com o catálogo existente e validação da apresentação dos avisos. Nenhuma publicação em produção é autorizada por este documento.
