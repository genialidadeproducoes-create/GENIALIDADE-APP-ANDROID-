# Auditoria metrológica — massa, força e pressão

**Projeto:** Central de Conversões GENIALIDADE  
**Data:** 2027-01-02  
**Estado:** auditoria documental e de consistência; fatores existentes preservados.

## 1. Princípio de interpretação

O motor decimal racional evita erros de ponto flutuante binário e calcula exatamente em relação aos fatores fornecidos. Isso não transforma automaticamente um fator decimal truncado em constante exata. A interface e a documentação devem distinguir exatidão da aritmética interna, exatidão da definição da unidade, arredondamento da fonte e incerteza/condições de uma medição real.

O NIST SP 811, Apêndice B, declara que fatores em negrito são exatos e ilustra que 1 atm = 101 325 Pa exatamente, enquanto fatores publicados com algarismos limitados são arredondados. O NIST Handbook 44-2026, Apêndice C, identifica explicitamente os algarismos exatos em suas tabelas de pressão.

## 2. Massa

| Unidade cadastrada | Fator para kg | Classe proposta | Fundamentação |
|---|---:|---|---|
| mg | 0,000001 | EXATO_DERIVADO | Prefixo SI decimal aplicado ao grama. |
| g | 0,001 | EXATO_DERIVADO | 1 g = 10⁻³ kg. |
| kg | 1 | EXATO_DEFINICAO | Unidade de base SI. |
| tonelada métrica (t) | 1 000 | EXATO_DERIVADO | 1 t = 1 000 kg. |
| onça avoirdupois (oz) | 0,028349523125 | EXATO_DERIVADO | 1 oz = 1/16 lb avoirdupois. |
| libra avoirdupois (lb) | 0,45359237 | CONVENCIONAL_EXATO | Libra internacional definida exatamente como 0,45359237 kg. |

**Risco de nomenclatura:** “tonelada” sem qualificador pode designar tonelada métrica, short ton ou long ton. A interface já especifica “tonelada métrica”; preservar esse qualificador. “Onça” e “libra” devem conservar “avoirdupois”, pois não representam automaticamente unidades troy.

## 3. Força

| Unidade cadastrada | Fator para N | Classe proposta | Fundamentação |
|---|---:|---|---|
| N | 1 | EXATO_DEFINICAO | Unidade derivada SI. |
| kN | 1 000 | EXATO_DERIVADO | Prefixo SI. |
| dina (dyn) | 0,00001 | EXATO_DERIVADO | 1 dyn = 1 g·cm/s² = 10⁻⁵ N. |
| quilograma-força (kgf) | 9,80665 | CONVENCIONAL_EXATO | 1 kg × gravidade padrão g₀ = 9,80665 m/s². |
| libra-força (lbf) | 4,4482216152605 | EXATO_DERIVADO | Libra avoirdupois internacional × gravidade padrão: 0,45359237 kg × 9,80665 m/s². |

A aceleração padrão g₀ é uma constante convencional, não a aceleração gravitacional local. Portanto, kgf e lbf não devem ser apresentados como força exercida por uma massa em qualquer local sem essa convenção. O NIST SP 811 lista kgf e lbf com fatores de tabela arredondados; os fatores mais extensos do catálogo decorrem da cadeia de definições exatas/convencionais indicada acima.

## 4. Pressão

| Unidade cadastrada | Fator para Pa | Classe proposta | Fundamentação e ressalva |
|---|---:|---|---|
| Pa | 1 | EXATO_DEFINICAO | Unidade derivada SI. |
| kPa | 1 000 | EXATO_DERIVADO | Prefixo SI. |
| MPa | 1 000 000 | EXATO_DERIVADO | Prefixo SI. |
| bar | 100 000 | CONVENCIONAL_EXATO | 1 bar = 10⁵ Pa exatamente. |
| atmosfera padrão (atm) | 101 325 | CONVENCIONAL_EXATO | Definição da atmosfera padrão. Não é a pressão atmosférica local. |
| psi (lbf/in²) | 6 894,757293168 | APROXIMADO_DOCUMENTAL | Fator cadastrado truncado. A cadeia com lbf e polegada internacionais produz 6 894,7572931683613367… Pa/psi; o catálogo não guarda a fração completa. |
| mmHg | 133,322387415 | DEPENDENTE_DE_CONVENÇÃO | Corresponde ao modelo de coluna de Hg com densidade convencional 13 595,1 kg/m³ e g₀ = 9,80665 m/s². Não é o Torr exato e não deve ser confundido com uma coluna real sem correções. |

### 4.1 PSI: truncamento detectado

O fator atual do PSI é 6894.757293168. A cadeia de derivação baseada em libra avoirdupois internacional e polegada internacional é:

1 lbf = 0,45359237 kg × 9,80665 m/s² = 4,4482216152605 N

1 in² = (0,0254 m)² = 0,00064516 m²

1 psi = 4,4482216152605 / 0,00064516 Pa = 6894,7572931683613367… Pa

O valor armazenado no catálogo é truncado antes do fim da expansão decimal. O erro é pequeno, mas a política do projeto proíbe chamar fator truncado de exato. **Não foi alterado nesta etapa**, pois a correção robusta requer representar a unidade como fração racional explícita e adaptar o caminho de conversão de pressão para consumir numerador/denominador, sem perder as transformações absoluta/manométrica/diferencial.

O NIST Handbook 44-2026, Appendix C, publica 6 894,757 Pa por psi na tabela de pressão; esse valor de tabela é apresentado com precisão limitada e não deve ser confundido com a cadeia exata mais extensa.

### 4.2 Milímetro de mercúrio, Torr e coluna física

O fator cadastrado 133.322387415 Pa é compatível com a cadeia convencional:

13 595,1 kg/m³ × 9,80665 m/s² × 0,001 m = 133,322387415 Pa

O NIST Monograph 8 explica que a pressão de uma coluna depende de densidade, temperatura e gravidade; indica a densidade do mercúrio a 0 °C e que correções são necessárias quando as condições reais diferem das condições convencionais. O NIST Handbook 44-2026 publica mm Hg (0 °C) como 133.3224 Pa, arredondado na tabela.

O Torr é uma unidade distinta, definida como 1/760 da atmosfera padrão:

1 Torr = 101325/760 Pa = 133,3223684210526315… Pa

Assim, mmHg com a convenção de densidade/gravitacional e Torr não devem ser tratados como rigorosamente idênticos em uma ferramenta que promete precisão. O rótulo genérico atual “Milímetro de mercúrio (mmHg)” precisa ser desambiguado antes de ampliar o catálogo. Não substituir o fator nem adicionar Torr nesta etapa.

### 4.3 Pressão absoluta, manométrica e diferencial

A transformação absoluta/manométrica usa:

p_abs = p_gauge + p_ambiente

A pressão ambiente precisa ser informada ou explicitamente assumida. O valor inicial de 101 325 Pa é atmosfera padrão, não leitura meteorológica local. A pressão diferencial é a diferença entre duas pressões e não possui, por si só, uma referência absoluta. Não converter diferencial em absoluta/manométrica sem fornecer uma pressão-base adequada.

O núcleo atual bloqueia a conversão direta diferencial ↔ absoluta/manométrica, e aceita diferencial ↔ diferencial. Essa salvaguarda deve ser mantida.

## 5. Achados e prioridade de correção

| Prioridade | Achado | Ação necessária |
|---|---|---|
| Alta | PSI cadastrado com decimal truncado, embora a cadeia exata possa ser representada racionalmente | Planejar alteração de modelo para fatores como numerador/denominador; só então trocar o fator. |
| Alta | mmHg sem identificação da convenção usada | Renomear explicitamente ou manter bloqueada a equivalência com Torr; documentar densidade e g₀. |
| Alta | Resultado exato do motor pode ser interpretado como exatidão metrológica | Exibir aviso global: resultado exato em relação aos fatores cadastrados; a classificação documental do fator é separada. |
| Média | Nomes genéricos “onça”, “libra” e “tonelada” podem induzir variante errada | Manter “avoirdupois” e “métrica” na interface. |
| Média | A pressão ambiente inicial pode ser confundida com medição local | Manter aviso explícito e campo editável. |
| Média | Cobertura automatizada verifica motor, mas nem todos os fatores cadastrados contra a tabela documental | Adicionar testes de catálogo e revisão independente fonte a fonte. |

## 6. Testes recomendados

1. Verificar 1 kg = 1 000 g e 1 t = 1 000 kg.
2. Verificar 1 lb = 0,45359237 kg e 1 oz avoirdupois = 0,028349523125 kg.
3. Verificar 1 kgf = 9,80665 N e 1 lbf = 4,4482216152605 N.
4. Verificar 1 bar = 100 000 Pa e 1 atm = 101 325 Pa.
5. Comparar PSI cadastrado com a fração exata derivada e registrar explicitamente a diferença de truncamento.
6. Comparar mmHg convencional e Torr como valores distintos; não exigir igualdade.
7. Testar conversões absoluta/manométrica com pressão ambiente fornecida, negativa/zero inválida e pressão absoluta negativa bloqueada.
8. Testar diferencial para diferencial em unidades diferentes; bloquear diferencial para absoluta/manométrica sem pressão-base.
9. Verificar que mudança de rótulo não altera o fator, a ordem das unidades nem a seleção inicial da interface.

## 7. Fontes primárias

1. **NIST SP 811**, Appendix B — conversion factors; a introdução explica que fatores em negrito são exatos e demonstra 1 atm = 101 325 Pa exatamente: https://www.nist.gov/pml/special-publication-811/nist-guide-si-appendix-b-conversion-factors
2. **NIST SP 811**, Appendix B.9 — força, potência e pressão, incluindo kgf, lbf, bar, atmosfera padrão, mmHg convencional e psi: https://www.nist.gov/pml/special-publication-811/nist-guide-si-appendix-b-conversion-factors/nist-guide-si-appendix-b9
3. **NIST Handbook 44-2026**, Appendix C, C-20 — tabela de pressão e nota “All underlined figures are exact”: https://www.nist.gov/system/files/documents/2025/12/30/appc-26-HB44-20251222.pdf#page=20
4. **NIST**, Pressure and Gas Flow Unit Conversions — valores de tabela e aviso de condições padrão para unidades de vazão de gás: https://www.nist.gov/pml/owm/metric-si/unit-conversion/pressure-and-gas-flow-unit-conversions
5. **NIST Monograph 8**, Mercury Barometers and Manometers, seções 3.2, 3.3 e 4.1 — densidade do mercúrio, gravidade padrão e correções de temperatura/gravidade: https://nvlpubs.nist.gov/nistpubs/Legacy/MONO/nbsmonograph8.pdf
6. **OIML V 2-200:2010**, International Vocabulary of Metrology, verbete 2.12 — valor convencional de grandeza e exemplo gₙ = 9,80665 m/s²: https://www.oiml.org/en/files/pdf_v/v002-200-e10.pdf

## 8. Estado e limites

- Nenhum fator foi alterado.
- O PSI continua marcado como pendência de precisão documental.
- O fator de mmHg não foi renomeado nesta etapa; a mudança de rótulo deve ser acompanhada por teste visual e revisão da convenção.
- Não foi feita certificação de instrumento, avaliação de incerteza de medição ou validação de leituras reais.
- O catálogo não deve ser anunciado como metrologicamente completo enquanto houver fatores sem fonte e convenção explícitas.
