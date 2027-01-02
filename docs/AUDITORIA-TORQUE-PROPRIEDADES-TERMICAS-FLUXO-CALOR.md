# Auditoria metrológica — torque, propriedades térmicas e fluxo de calor

**Projeto:** Central de Conversões GENIALIDADE  
**Data:** 2027-01-02  
**Estado:** auditoria documental e dimensional; catálogo original preservado.

## 1. Distinção entre dimensão e grandeza

O NIST Guide to the SI, Chapter 4, lista o momento de força em newton metro (N·m), mas recomenda expressamente N·m em vez de joule (J), embora as expressões em unidades de base sejam iguais. A mesma fonte alerta que o nome da unidade não basta para identificar a grandeza: J/K, por exemplo, pode ser capacidade térmica ou entropia.

**Regra de projeto:** não oferecer conversão direta entre torque e energia/trabalho apenas porque N·m e J compartilham a mesma dimensão. Torque é momento de força; trabalho é energia transferida. Só uma operação física explicitamente definida (por exemplo, torque constante ao longo de deslocamento angular, com ângulo em radianos) pode relacioná-los.

## 2. Torque / momento de força

Unidade SI coerente: N·m.

A família de unidades deve manter a distinção de torque e não usar “J” como unidade de saída. A conversão de libra-força-pé (lbf·ft) para N·m deve ser derivada da libra-força internacional e do pé internacional:

1 lbf = 4,4482216152605 N  
1 ft = 0,3048 m  
1 lbf·ft = 1,3558179483314004 N·m

O valor é exato em relação às definições internacionais da libra-força e do pé. NIST SP 811 Appendix B.9 publica o fator com menos algarismos (1,355818), portanto o valor tabelado não deve ser confundido com a cadeia derivada completa.

A unidade lbf·in equivale a 1/12 lbf·ft:

1 lbf·in = 0,1129848290276167 N·m

**Riscos:**
- Não confundir torque com energia em joules.
- Não confundir lbf·ft de torque com ft·lbf de trabalho/energia; a expressão algébrica das unidades é a mesma, mas o contexto físico difere.
- Não confundir kgf·m com kg·m (massa × distância).
- Não converter torque em potência sem velocidade angular: P = τω, com τ em N·m e ω em rad/s.
- O sentido/direção do torque depende do sistema vetorial e não é representado por conversor escalar simples.

## 3. Capacidade térmica e calor específico

Unidades SI:
- Capacidade térmica: J/K.
- Capacidade térmica específica: J/(kg·K).
- Capacidade térmica molar: J/(mol·K).

O NIST SP 330 Table 6 registra J/K para capacidade térmica e J/(kg·K) para capacidade térmica específica. O NIST SP 811 Appendix B.9 apresenta fatores distintos para caloria IT e termoquímica e para BTU IT e termoquímica.

| Unidade | Fator de referência | Classe / cautela |
|---|---:|---|
| J/K | 1 | EXATO_DEFINICAO |
| kJ/K | 1 000 | EXATO_DERIVADO |
| J/(kg·K) | 1 | EXATO_DEFINICAO |
| kJ/(kg·K) | 1 000 | EXATO_DERIVADO |
| cal_IT/(g·°C) | 4 186,8 J/(kg·K) | CONVENCIONAL_EXATO |
| cal_th/(g·°C) | 4 184 J/(kg·K) | CONVENCIONAL_EXATO |
| Btu_IT/(lb·°F) | NIST publica 4 186,8 J/(kg·K) | fator documental arredondado na tabela |
| Btu_th/(lb·°F) | NIST publica 4 184 J/(kg·K) | fator documental arredondado na tabela |

**Cautela:** diferença de temperatura de 1 °C tem o mesmo tamanho que 1 K; isso não torna valores de temperatura absoluta intercambiáveis com intervalos térmicos. Não reutilizar a transformação afim °C↔°F para intervalos de temperatura sem separar a grandeza “intervalo”.

A capacidade térmica depende do corpo/sistema; o calor específico depende da massa e pode variar com temperatura, pressão, fase e composição. A conversão de unidades não modela a dependência física.

## 4. Condutividade térmica, resistência e difusividade

| Grandeza | Unidade SI | Relação |
|---|---|---|
| Condutividade térmica | W/(m·K) | propriedade de transporte do material |
| Resistência térmica | K/W | diferença de temperatura por taxa de transferência de calor |
| Resistividade térmica | m·K/W | inverso da condutividade térmica |
| Difusividade térmica | m²/s | α = k/(ρ·cₚ), em condições definidas |
| Coeficiente de transferência de calor | W/(m²·K) | relaciona fluxo térmico e diferença de temperatura sob modelo de transferência |
| Fluxo de calor por área | W/m² | potência térmica por área |
| Taxa de transferência de calor | W | energia por unidade de tempo |

O NIST SP 811 Appendix B.9 contém tabelas separadas para coeficiente de transferência, capacidade térmica, condutividade, difusividade, resistência e resistividade térmicas. Não agrupar essas grandezas sob uma categoria genérica “calor”.

### 4.1 Conversões com unidades não SI

O NIST lista fatores para variantes IT e termoquímica de BTU em condutividade térmica, resistência térmica, resistividade térmica e difusividade. A fonte publica esses fatores com precisão limitada. Não armazenar os valores de tabela como fatores exatos sem derivação integral e validação da convenção.

Exemplo documental: Btu_IT·in/(s·ft²·°F) e Btu_th·in/(s·ft²·°F) têm fatores distintos para W/(m·K). Isso demonstra que o sufixo IT/th não pode ser descartado.

## 5. Achados e ações

| Prioridade | Achado | Ação |
|---|---|---|
| Alta | Torque e energia têm mesma dimensão, mas são grandezas distintas | Manter categorias e conversões separadas; N·m para torque, J para energia. |
| Alta | Capacidade térmica, calor específico e capacidade molar são grandezas diferentes | Separar categorias e dimensões de referência. |
| Alta | Temperatura absoluta e intervalo térmico exigem tratamentos diferentes | Criar/confirmar conversor dedicado para intervalos, sem offset. |
| Média | Fatores BTU/IT/th variam entre tabelas térmicas | Manter sufixos e proveniência em cada unidade. |
| Média | Difusividade depende de k, ρ e cₚ | Não inferir a partir de um único fator; cálculo composto exigirá dados e condições. |
| Média | Conversão de torque para potência depende de velocidade angular | Oferecer apenas como cálculo físico contextual, não conversão simples. |

## 6. Testes de regressão recomendados

1. 1 lbf·ft = 1,3558179483314004 N·m.
2. 12 lbf·in = 1 lbf·ft, com arredondamento documentado.
3. Impedir conversão direta torque ↔ energia.
4. Impedir conversão direta torque ↔ potência sem velocidade angular.
5. 1 kJ/K = 1 000 J/K.
6. 1 kJ/(kg·K) = 1 000 J/(kg·K).
7. Preservar diferença entre cal_IT/(g·°C) e cal_th/(g·°C).
8. Distinguir temperatura absoluta de intervalo de temperatura.
9. Não converter condutividade térmica diretamente em resistência térmica sem geometria do componente.
10. Não converter difusividade sem densidade e capacidade térmica específica, quando derivada de propriedades.

## 7. Fontes primárias

1. **NIST Guide to the SI, Chapter 4** — unidades derivadas coerentes; recomenda N·m para momento de força em vez de J e explica que unidade não identifica sozinha a grandeza: https://www.nist.gov/pml/special-publication-811/nist-guide-si-chapter-4-two-classes-si-units-and-si-prefixes
2. **NIST SP 330, Table 6** — unidades SI para momento de força, capacidade térmica, calor específico e condutividade térmica: https://www.nist.gov/pml/special-publication-330/sp-330-section-2
3. **NIST SP 811, Appendix B.9** — torque, trabalho, calor, capacidade térmica, condutividade, difusividade e resistência térmica, com variantes IT/th: https://www.nist.gov/pml/special-publication-811/nist-guide-si-appendix-b-conversion-factors/nist-guide-si-appendix-b9
4. **NIST SP 811, Appendix B** — explica organização e limitações dos fatores publicados: https://www.nist.gov/pml/special-publication-811/nist-guide-si-appendix-b-conversion-factors

## 8. Estado e limites

- Nenhum fator do catálogo foi alterado.
- Os fatores derivados para lbf·ft e lbf·in são documentação de referência; não foram inseridas novas unidades no motor.
- Não foram criadas fórmulas de transferência térmica nem modelos de material.
- A auditoria não substitui medição, caracterização de materiais, avaliação de incerteza ou especificação de engenharia.
- A cobertura do catálogo continua em revisão; esta auditoria não declara completude.
