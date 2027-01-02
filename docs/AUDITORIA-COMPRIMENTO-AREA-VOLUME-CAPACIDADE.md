# Auditoria metrológica — comprimento, área, volume e capacidade

**Projeto:** Central de Conversões GENIALIDADE  
**Data:** 2027-01-02  
**Escopo:** auditoria documental dos fatores atualmente cadastrados em `central-conversoes.js`.  
**Estado:** revisão técnica da prévia; não é certificação metrológica nem autorização para produção.

## 1. Critério de auditoria

A auditoria separa três questões que não podem ser confundidas:

1. **Definição da unidade:** se a unidade ou relação é definida exatamente por lei, convenção ou pelo SI.
2. **Qualidade documental do fator:** se a fonte publica o fator exato ou apenas um decimal arredondado.
3. **Aritmética do programa:** o motor racional calcula exatamente em relação ao fator cadastrado, mas isso não prova que o fator cadastrado seja documentalmente exato.

Classes utilizadas:

- `EXATO_DEFINICAO`: valor fixado por definição metrológica ou legal.
- `EXATO_DERIVADO`: composição algébrica de definições exatas.
- `CONVENCIONAL_EXATO`: exato dentro da convenção identificada.
- `APROXIMADO_DOCUMENTAL`: valor publicado com arredondamento ou algarismos limitados.
- `DEPENDENTE_DE_CONTEXTO`: depende de região, variante, época ou condição.
- `NAO_VERIFICADO`: evidência insuficiente para liberar o fator como validado.

O arredondamento de exibição (atualmente 9 casas, half-away-from-zero) é uma etapa distinta da classificação metrológica do fator.

## 2. Comprimento

| Unidade no catálogo | Fator cadastrado em metros | Classe proposta | Base e observação |
|---|---:|---|---|
| mm | 0,001 | EXATO_DERIVADO | Prefixo SI decimal. |
| cm | 0,01 | EXATO_DERIVADO | Prefixo SI decimal. |
| m | 1 | EXATO_DEFINICAO | Unidade SI de comprimento. |
| km | 1 000 | EXATO_DERIVADO | Prefixo SI decimal. |
| polegada internacional (in) | 0,0254 | CONVENCIONAL_EXATO | Definição internacional: 1 in = 25,4 mm exatamente. |
| pé internacional (ft) | 0,3048 | CONVENCIONAL_EXATO | 1 ft = 12 in exatamente. Não confundir com U.S. survey foot histórico. |
| jarda (yd) | 0,9144 | EXATO_DERIVADO | 1 yd = 3 ft. |
| milha terrestre internacional | 1 609,344 | EXATO_DERIVADO | 1 mi = 5 280 ft internacionais. |
| milha náutica internacional | 1 852 | CONVENCIONAL_EXATO | Definição internacional da milha náutica. |

**Atenção ao survey foot:** o NIST informa que o U.S. survey foot foi retirado de uso a partir de 1º de janeiro de 2023, devendo ficar restrito a dados históricos e legados. O catálogo atual usa o pé internacional (0,3048 m) e não deve chamar essa unidade apenas de “pé americano” nem misturar séries geodésicas antigas. Se futuramente houver suporte histórico, deve ser uma unidade distinta, explicitamente identificada.

## 3. Área

| Unidade no catálogo | Fator cadastrado em m² | Classe proposta | Base e observação |
|---|---:|---|---|
| m² | 1 | EXATO_DEFINICAO | Unidade derivada SI. |
| are (a) | 100 | EXATO_DERIVADO | 1 a = 100 m². |
| hectare (ha) | 10 000 | EXATO_DERIVADO | 1 ha = 1 hm² = 10⁴ m². |
| acre internacional | 4 046,8564224 | EXATO_DERIVADO | 43 560 ft², usando pé internacional exato. |
| alqueire paulista | 24 200 | DEPENDENTE_DE_CONTEXTO | O IBGE registra a denominação e equivalência; não é unidade nacional uniforme. |
| alqueire mineiro/geométrico | 48 400 | DEPENDENTE_DE_CONTEXTO | O IBGE registra “alqueire geométrico” e, em material de referência, o associa ao mineiro; confirmar contexto local antes de usar em documento fundiário. |
| km² | 1 000 000 | EXATO_DERIVADO | (1 000 m)². |

A área de unidades quadradas deve ser derivada elevando ao quadrado o fator linear correspondente. Não se deve reutilizar o fator linear sem elevar à potência 2.

O NIST distingue o acre internacional (4 046,8564224 m²) do valor baseado no U.S. survey foot (aproximadamente 4 046,872609874 m²). A diferença confirma que a convenção do pé precisa acompanhar a unidade de área. A unidade do catálogo está nomeada “Acre internacional”, coerente com o primeiro valor.

**Unidades regionais brasileiras:** o IBGE registra diferentes equivalências para denominações como alqueire, litro, tarefa e quarta. Isso demonstra que “alqueire” sem qualificador é ambíguo. Os dois itens atuais devem continuar separados e acompanhados do aviso regional já existente. Não expandir automaticamente esses fatores para outros estados, municípios, registros históricos ou títulos de propriedade.

## 4. Volume e capacidade

O catálogo armazena os fatores em m³. Os valores abaixo distinguem definições exatas das apresentações arredondadas de tabelas de conversão.

| Unidade no catálogo | Fator cadastrado em m³ | Classe proposta | Base e observação |
|---|---:|---|---|
| mL | 0,000001 | EXATO_DERIVADO | 1 mL = 1 cm³ = 10⁻⁶ m³. |
| L | 0,001 | EXATO_DERIVADO | 1 L = 1 dm³ = 10⁻³ m³. |
| m³ | 1 | EXATO_DEFINICAO | Unidade SI derivada. |
| galão americano líquido (US gal) | 0,003785411784 | EXATO_DERIVADO | 231 in³; usar polegada internacional exata. Não confundir com galão seco dos EUA. |
| galão imperial (Imp gal) | 0,00454609 | CONVENCIONAL_EXATO | 4,54609 dm³ pela lei britânica. |
| onça fluida americana (US fl oz) | 0,0000295735295625 | EXATO_DERIVADO | 1/128 do galão americano líquido. |
| onça fluida imperial (Imp fl oz) | 0,0000284130625 | EXATO_DERIVADO | 1/160 do galão imperial. |
| xícara americana (US cup) | 0,0002365882365 | EXATO_DERIVADO | 1/16 do galão americano líquido na convenção adotada. |
| pinta líquida americana (US liq pt) | 0,000473176473 | EXATO_DERIVADO | 1/8 do galão americano líquido. |
| quarto líquido americano (US liq qt) | 0,000946352946 | EXATO_DERIVADO | 1/4 do galão americano líquido. |
| pinta imperial (Imp pt) | 0,00056826125 | EXATO_DERIVADO | 1/8 do galão imperial. |
| quarto imperial (Imp qt) | 0,0011365225 | EXATO_DERIVADO | 1/4 do galão imperial. |
| polegada cúbica (in³) | 0,000016387064 | EXATO_DERIVADO | (0,0254 m)³. |
| pé cúbico (ft³) | 0,028316846592 | EXATO_DERIVADO | (0,3048 m)³. |
| jarda cúbica (yd³) | 0,764554857984 | EXATO_DERIVADO | (0,9144 m)³. |

### 4.1 Galão americano: definição e arredondamento de fonte

A definição legal consultada para o galão líquido americano é 231 polegadas cúbicas. Como a polegada internacional é exatamente 0,0254 m:

`231 × (0,0254 m)³ = 0,003785411784 m³`

Portanto, o fator armazenado no catálogo pode ser tratado como derivação exata sob essa definição. O NIST SP 811 e tabelas do NIST podem apresentar 3,785412 L ou 3,785 412 × 10⁻³ m³, que é uma apresentação arredondada; não substituir o fator exato por esse decimal curto.

O galão seco americano é outra unidade. Não está implementado e não deve ser identificado pelo mesmo rótulo “US gal”.

### 4.2 Galão imperial

A lei britânica define o galão imperial como 4,54609 decímetros cúbicos. As subdivisões legais definem quart, pint e fluid ounce por frações do galão. Os fatores cadastrados para galão, quarto, pinta e onça fluida imperial são coerentes com essa cadeia.

### 4.3 Volume geométrico versus capacidade

Litro e mililitro podem ser usados para expressar capacidade, mas são unidades de volume. A interface deve manter a categoria “Volume e capacidade” e não sugerir que a capacidade de um recipiente, por si só, determine massa ou quantidade de substância. Conversão para massa exige densidade e condições de referência.

## 5. Verificações aritméticas reproduzíveis

Os seguintes valores são vetores de referência para testes:

- 1 in = 0,0254 m.
- 1 ft = 0,3048 m.
- 1 yd = 0,9144 m.
- 1 mi = 1 609,344 m.
- 1 nmi = 1 852 m.
- 1 ha = 10 000 m².
- 1 acre internacional = 4 046,8564224 m².
- 1 L = 0,001 m³.
- 1 US liquid gal = 3,785411784 L.
- 1 Imp gal = 4,54609 L.
- 1 ft³ = 28,316846592 L.
- 1 yd³ = 764,554857984 L.

O motor usa frações decimais racionais com BigInt e arredonda somente a apresentação. Os testes devem comparar o resultado exibido com precisão explicitamente declarada e, quando aplicável, verificar a fração exata anterior ao arredondamento. Não usar tolerância de ponto flutuante binário para validar fatores que podem ser comparados como racionais.

## 6. Achados e ações no código

1. **Preservar os fatores atuais** de comprimento, área e volume enquanto os testes documentais e de regressão são adicionados. Não há, nesta auditoria, justificativa para substituir fatores por valores mais curtos do NIST.
2. Manter os nomes de variantes explícitos: US liquid gallon, Imperial gallon, US liquid pint/quart/fluid ounce e milha náutica internacional.
3. Manter os alqueires paulista e mineiro/geométrico em entradas separadas, com aviso de dependência regional.
4. Considerar metadados de fonte por unidade (classe, fator canônico, URL, edição, seção/tabela, data de consulta e notas) em uma etapa própria; não inferir que o motor validou a fonte.
5. Adicionar testes automatizados para comprimento, área, volume e subdivisões de capacidade. A ausência de teste não deve ser interpretada como fator errado, mas mantém a cobertura incompleta.
6. Não converter capacidade em massa sem densidade; não converter medidas de volume seco e líquido sem indicar o sistema.

## 7. Pendências explícitas

- Conferir cada unidade e subdivisão com a versão aplicável da legislação/metrologia local antes de apresentar o catálogo como completo.
- Definir se o projeto incluirá U.S. dry measure (bushel, peck, dry quart, dry pint), acre-foot, bushel e outras unidades agrícolas.
- Decidir se haverá suporte separado para U.S. survey foot e medidas geodésicas históricas; não misturar com unidades internacionais atuais.
- Revisar o texto da interface para deixar explícito que os galões americano e imperial são variantes distintas e que o galão americano aqui é líquido.
- Executar testes no navegador e no aparelho, incluindo offline/PWA e persistência; CI verde não substitui esses testes manuais.
- Revisar o restante do catálogo (massa, força, pressão, energia, potência, viscosidade, vazão, eletricidade e magnetismo) em etapas separadas.

## 8. Fontes consultadas

1. **BIPM**, *The International System of Units (SI Brochure)*, 9ª edição, versão 4.01 (junho de 2026): https://www.bipm.org/en/publications/si-brochure
2. **NIST**, *The International System of Units (SI)*, SP 330 (2019), tabela de unidades não SI amplamente utilizadas: https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.330-2019.pdf
3. **NIST**, *Guide for the Use of the International System of Units (SI)*, SP 811 (2008), Apêndice B — fatores de conversão: https://nvlpubs.nist.gov/nistpubs/Legacy/SP/nistspecialpublication811e2008.pdf
4. **NIST**, U.S. Survey Foot — encerramento do uso prospectivo a partir de 1º de janeiro de 2023 e fatores internacionais/survey: https://www.nist.gov/pml/us-surveyfoot
5. **NIST**, Revised Unit Conversion Factors — tabela de pé internacional, survey foot, acre e acre-foot: https://www.nist.gov/pml/us-surveyfoot/revised-unit-conversion-factors
6. **NIST**, Handbook 44-2026, Appendix C — tabelas de unidades de capacidade, comprimento e massa: https://nvlpubs.nist.gov/nistpubs/hb/2026/NIST.HB.44-2026.pdf
7. **Estados Unidos**, 26 U.S.C. § 5052(b) — galão líquido de 231 polegadas cúbicas (definição no âmbito legal indicado): https://uscode.house.gov/us/usc/119-121/t26/s5052/
8. **Reino Unido**, Weights and Measures Act 1985, Schedule 1, Part IV — galão imperial de 4,54609 dm³ e subdivisões: https://www.legislation.gov.uk/ukpga/1985/72/schedule/1/part/IV/enacted
9. **IBGE**, Manual do Recenseador, Anexo 1 — unidades de superfície, incluindo alqueire paulista (24 200 m²) e alqueire geométrico (48 400 m²): https://anda.ibge.gov.br/media/com_mediaibge/arquivos/6c44aa115ea21f3d87723af72526b980.pdf
10. **IBGE**, lista de principais unidades de superfície em uso no país — demonstra a pluralidade de equivalências para “alqueire”: https://www.ibge.gov.br/biblioteca/visualizacao/instrumentos_de_coleta/doc0880.pdf

## 9. Estado da revisão

Esta auditoria documental foi adicionada como referência de trabalho. Os fatores de produção não foram alterados. Os testes adicionados verificam relações de referência do motor, não certificam a exatidão de medições reais nem substituem revisão metrológica independente. A PR permanece em Draft; nenhuma alteração foi publicada em produção.
