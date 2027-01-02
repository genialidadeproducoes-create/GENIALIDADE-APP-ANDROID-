# Auditoria metrológica — energia, potência, densidade, vazão e viscosidade

**Projeto:** Central de Conversões GENIALIDADE  
**Data:** 2027-01-02  
**Estado:** revisão documental e dimensional; fatores originais preservados.

## 1. Método

O NIST SP 811, Appendix B.9, organiza fatores por grandeza e adverte que fatores em negrito são exatos; valores tabelados não devem ser interpretados como exatos apenas porque o motor consegue calculá-los com aritmética racional. O catálogo deve distinguir definição exata, convenção exata, derivação exata e valor publicado arredondado.

O NIST também reforça que o nome de uma unidade não basta para definir a grandeza: expressões dimensionais iguais podem representar grandezas diferentes (por exemplo, energia por volume e pressão compartilham dimensão SI, mas não necessariamente o mesmo contexto de uso). Não liberar conversões entre grandezas diferentes apenas porque unidades têm dimensões formalmente relacionadas sem uma regra de domínio explícita.

## 2. Energia

| Unidade cadastrada | Fator para J | Classe proposta | Observação |
|---|---:|---|---|
| J | 1 | EXATO_DEFINICAO | Unidade derivada SI. |
| kJ | 1 000 | EXATO_DERIVADO | Prefixo SI. |
| cal termoquímica | 4,184 | CONVENCIONAL_EXATO | Definição termoquímica convencional; manter o qualificador. |
| cal IT | 4,1868 | CONVENCIONAL_EXATO | International Table calorie; não confundir com cal termoquímica. |
| Wh | 3 600 | EXATO_DERIVADO | W × 3 600 s. |
| kWh | 3 600 000 | EXATO_DERIVADO | 1 000 Wh. |
| eV | 1,602176634 × 10⁻¹⁹ | EXATO_DEFINICAO | Decorre da carga elementar, cujo valor numérico em SI é exato. |
| erg | 10⁻⁷ | EXATO_DERIVADO | 1 erg = 1 g·cm²/s². |
| BTU IT | 1 055,05585262 | CONVENCIONAL_EXATO_PENDENTE_DE_FONTE_PRIMÁRIA | O sufixo IT é essencial. Preservar o fator, mas anexar fonte normativa específica para o valor integral antes de declarar a classificação como confirmada. |

**Risco:** “caloria” e “BTU” sem qualificador podem representar definições diferentes. Não substituir a caloria IT pela termoquímica nem generalizar um único BTU para variantes mean, thermochemical, 39 °F, 59 °F ou 60 °F. O NIST SP 811 lista diversas variantes e fornece fatores tabulados com precisão limitada; o catálogo atual escolhe duas calorias explicitamente qualificadas.

## 3. Potência

| Unidade cadastrada | Fator para W | Classe proposta | Observação |
|---|---:|---|---|
| W | 1 | EXATO_DEFINICAO | J/s. |
| kW | 1 000 | EXATO_DERIVADO | Prefixo SI. |
| MW | 1 000 000 | EXATO_DERIVADO | Prefixo SI. |
| hp mecânico | 745,69987158227022 | EXATO_DERIVADO | Corresponde a 550 ft·lbf/s, com pé e libra-força internacionais; cadeia produz exatamente o decimal apresentado. |
| cv métrico | 735,49875 | CONVENCIONAL_EXATO | 75 kgf·m/s com g₀ = 9,80665 m/s². Não é o horsepower mecânico. |

A expressão “cavalo-vapor” é ambígua. Preservar os qualificadores “mecânico (hp)” e “métrico (cv)”. O NIST publica horsepower mecânico e métrico em tabela com arredondamento; os fatores do catálogo podem ser mais extensos por derivação, mas isso precisa permanecer ligado à cadeia documental.

## 4. Densidade de massa

| Unidade cadastrada | Fator para kg/m³ | Classe proposta | Observação |
|---|---:|---|---|
| kg/m³ | 1 | EXATO_DEFINICAO | Unidade SI coerente. |
| g/cm³ | 1 000 | EXATO_DERIVADO | Prefixos e conversão de comprimento cúbica. |
| g/mL | 1 000 | EXATO_DERIVADO | 1 mL = 1 cm³. |
| kg/L | 1 000 | EXATO_DERIVADO | 1 L = 10⁻³ m³. |
| lb/ft³ | 16,01846337396 | APROXIMADO_DOCUMENTAL | Cadeia internacional produz 16,01846337396013957965… kg/m³; o fator cadastrado está truncado. |

**Achado de precisão:** lb/ft³ não deve ser classificado como exato com o decimal atualmente armazenado. A correção futura pode usar fração racional explícita construída a partir de 0,45359237 kg e (0,3048 m)³. Nenhum fator foi alterado nesta rodada.

## 5. Vazão volumétrica

| Unidade cadastrada | Fator para m³/s | Classe proposta | Observação |
|---|---:|---|---|
| m³/s | 1 | EXATO_DEFINICAO | Unidade SI coerente. |
| m³/h | 1/3 600 | EXATO_DERIVADO | Hora convencional de 3 600 s. |
| L/s | 1/1 000 | EXATO_DERIVADO | Litro = 10⁻³ m³. |
| L/min | 1/60 000 | EXATO_DERIVADO | Minuto = 60 s. |
| US gal/min | 0,003785411784/60 | EXATO_DERIVADO | Galão líquido americano internacional por 60 s; manter explícito US liquid gallon. |

O catálogo usa razão numerador/denominador para vazões, o que evita a necessidade de aproximar o fator por minuto. Não confundir US gpm com imperial gpm, nem vazão volumétrica com vazão mássica. A conversão entre m³/s e kg/s exige densidade do fluido e condições correspondentes; não deve ocorrer como conversão simples sem esse dado.

## 6. Viscosidade dinâmica e cinemática

| Unidade cadastrada | Fator para unidade SI | Classe proposta |
|---|---:|---|
| Pa·s | 1 | EXATO_DEFINICAO |
| mPa·s | 0,001 Pa·s | EXATO_DERIVADO |
| cP | 0,001 Pa·s | CONVENCIONAL_EXATO |
| P | 0,1 Pa·s | CONVENCIONAL_EXATO |
| m²/s | 1 | EXATO_DEFINICAO |
| St | 0,0001 m²/s | CONVENCIONAL_EXATO |
| cSt | 0,000001 m²/s | CONVENCIONAL_EXATO |

O NIST SP 811, Chapter 8, identifica Pa·s como unidade SI de viscosidade dinâmica e m²/s para viscosidade cinemática; registra poise e stokes como unidades CGS não recomendadas para uso NIST, embora sejam encontradas em aplicações. O Appendix B.9 fornece 1 cP = 10⁻³ Pa·s, 1 P = 10⁻¹ Pa·s, 1 cSt = 10⁻⁶ m²/s e 1 St = 10⁻⁴ m²/s.

**Salvaguarda dimensional:** viscosidade dinâmica e cinemática não são conversíveis uma na outra sem densidade do fluido e condições de referência. Relação: ν = μ/ρ. Temperatura e composição podem alterar os valores medidos da viscosidade; a conversão de unidades não corrige nem modela essas variações.

## 7. Achados e ações

| Prioridade | Achado | Ação |
|---|---|---|
| Alta | lb/ft³ contém decimal truncado | Modelar fator como razão racional exata antes de corrigir o cadastro. |
| Alta | BTU IT possui fator longo sem vínculo normativo específico na ficha | Anexar fonte primária que estabeleça a definição integral antes de confirmar classe. |
| Média | hp e cv são variantes distintas | Preservar nomes completos e não agrupar em um “cavalo” genérico. |
| Média | Calorias têm definições distintas | Manter IT e termoquímica separadas. |
| Média | Vazão volumétrica e mássica podem ser confundidas | Exigir densidade para conversão entre elas. |
| Média | Viscosidade dinâmica e cinemática são grandezas diferentes | Exigir densidade para relacioná-las; não habilitar conversão direta simples. |
| Média | Valores de catálogo podem parecer certificados | Exibir classe de fator, fonte, arredondamento e condições no detalhe de cada unidade. |

## 8. Testes de regressão recomendados

1. 1 Wh = 3 600 J e 1 kWh = 3 600 000 J.
2. 1 eV = 1,602176634 × 10⁻¹⁹ J sem arredondamento prematuro do fator.
3. 1 cal termoquímica = 4,184 J; 1 cal IT = 4,1868 J; os valores não podem ser colapsados.
4. 1 hp mecânico = 745,69987158227022 W; 1 cv = 735,49875 W.
5. 1 g/cm³ = 1 000 kg/m³; 1 kg/L = 1 000 kg/m³.
6. Comparar lb/ft³ cadastrado com a razão derivada completa e registrar a diferença de truncamento.
7. 60 L/min = 0,001 m³/s; 1 US gpm deve usar galão americano líquido.
8. 1 cP = 1 mPa·s = 0,001 Pa·s.
9. 1 cSt = 10⁻⁶ m²/s; 1 St = 10⁻⁴ m²/s.
10. Não permitir conversão de vazão volumétrica para mássica ou de viscosidade cinemática para dinâmica sem densidade explicitamente fornecida.

## 9. Fontes

1. **NIST SP 811, Appendix B.9** — seções Energy, Power, Mass Divided by Volume, Volume Divided by Time, Dynamic Viscosity e Kinematic Viscosity. A página informa que fatores em negrito são exatos e apresenta variantes de energia, massa específica, potência, fluxo e viscosidade: https://www.nist.gov/pml/special-publication-811/nist-guide-si-appendix-b-conversion-factors/nist-guide-si-appendix-b9
2. **NIST Guide to the SI, Chapter 8, §8.8** — unidades SI de viscosidade dinâmica e cinemática e relações poise/stokes: https://www.nist.gov/pml/special-publication-811/nist-guide-si-chapter-8
3. **NIST SP 330, 2019 Edition**, Table 6 — unidades derivadas coerentes SI, incluindo Pa·s, J/m³ e demais grandezas compostas: https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.330-2019.pdf
4. **NIST Unit Conversion** — orientações sobre fator, algarismos significativos, arredondamento e análise dimensional: https://www.nist.gov/pml/owm/metric-si/unit-conversion

## 10. Estado e limites

- Nenhum fator foi alterado.
- lb/ft³ permanece pendente de representação racional integral.
- BTU IT permanece com confirmação documental primária pendente para a cadeia integral do fator.
- Não foi feita validação experimental de propriedades de fluidos, motores ou equipamentos.
- A auditoria não certifica a completude do catálogo.
