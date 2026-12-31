# Auditoria de preservação do conteúdo das 90 fichas históricas

**Data da auditoria:** 31/12/2026  
**Referência histórica:** commit `99b6786217bdb687da60e3a07eae06d2d7ca62c4`, `catalogo.js` blob `235b2f1766fdc2b3d9a8b4d5e751e60c7a8ecee9`, snapshot de 20/12/2026.  
**Escopo:** comparação não destrutiva dos 90 pares `event_id + entity_name` e dos objetos de indicadores originais, com JSON canônico e SHA-256.

## Resultado

- Os **90 pares país–acontecimento** do snapshot histórico continuam presentes.
- Os campos de cada ficha fora de `indicators` permanecem idênticos nos 90 registros comparados.
- O snapshot histórico contém **423 objetos de indicadores** nas 90 fichas.
- **414 indicadores** permanecem idênticos ao conteúdo da referência.
- **9 indicadores** foram substituídos por versões de metadados revistas. Em todos os nove, valor, unidade, período e fonte foram mantidos; o campo `limitations` foi reescrito. Em sete casos, `classification` também mudou de `observado` para `derivado`.
- Há **73 indicadores novos** que não existiam no snapshot histórico. Considerando as nove versões revistas, são 82 objetos atuais não idênticos aos objetos originais.
- As listas de indicadores mudaram em 29 das 90 fichas; isso inclui os acréscimos e as nove revisões acima.

## Revisões históricas registradas — pendentes de aprovação

| Acontecimento | País | Classificação anterior | Classificação atual | Campos revistos |
|---|---|---|---|---|
| Crise de 2008 | Rússia | derivado | derivado | limitações |
| Crise de 2008 | Estados Unidos | observado | derivado | classificação, limitações |
| Crise de 2008 | Reino Unido | observado | derivado | classificação, limitações |
| Crise de 2008 | Islândia | observado | derivado | classificação, limitações |
| Crise de 2008 | Irlanda | observado | derivado | classificação, limitações |
| Crise de 2008 | Grécia | observado | derivado | classificação, limitações |
| Crise de 2008 | Bélgica | derivado | derivado | limitações |
| Crise de 2008 | Áustria | observado | derivado | classificação, limitações |
| Crise de 2008 | Dinamarca | observado | derivado | classificação, limitações |

**Estado das nove revisões:** `PENDING_REVIEW`; nenhuma possui referência de aprovação. A classificação derivado/observado deve ser justificada contra a metodologia da fonte e a natureza de transformação do indicador. A redação de limitações também precisa de revisão documental. Até essa revisão, o manifesto não declara as alterações aprovadas.

## Proteções automatizadas acrescentadas

O arquivo `tests/fixtures/catalog-ficha-content-baseline-90.json` registra hash SHA-256 de cada indicador original e hash dos demais campos de cada ficha. O teste:

1. exige que cada um dos 423 indicadores originais permaneça idêntico ou tenha revisão explicitamente registrada;
2. verifica que as nove revisões continuem marcadas como pendentes e sem referência de aprovação;
3. exige a presença da versão revisada declarada no catálogo;
4. impede alteração silenciosa dos campos da ficha fora de `indicators`;
5. impede que o manifesto inclua revisões sem correspondência real.

As 73 adições não são automaticamente validadas por essa comparação; continuam sujeitas às regras normais de fonte, evidência, unidade, período, método, classificação e revisão. A auditoria não aprova pontuação ICEH, não modifica fórmulas ou pesos e não altera planilhas originais.

## Limite da conclusão

A presença e a integridade estrutural do conteúdo histórico são verificadas em relação ao snapshot de referência. A aprovação substantiva das nove revisões e a validação das 73 adições permanecem etapas separadas. Não se deve interpretar “90 fichas preservadas” como “conteúdo histórico integralmente inalterado” sem consultar este relatório e o manifesto de hashes.


## Auditoria estrutural do catálogo — execução 31/12/2026 06:22 UTC

O artefato `auditoria-catalogo.json` da execução automatizada registra:

- 21 acontecimentos e 106 fichas país–acontecimento listadas; 106 com ficha vinculada, 0 sem ficha e 0 rótulos nacionais duplicados. Esses 106 são vínculos por acontecimento, não 106 entidades únicas nem cobertura mundial.
- 92 fichas com ao menos um indicador e 14 registros explicitamente `PENDENTE_DE_SERIES`; nenhum registro com lista vazia sem justificativa.
- 0 metadados obrigatórios ausentes; 0 valores numéricos inválidos; 0 URLs inválidas; 0 classificações inválidas; 0 coleções inválidas; 0 medições duplicadas.
- 9 de 106 fichas cobrem todas as sete categorias detectadas; 97 têm lacunas de categoria. Foram contabilizados 287 estados `INDICADOR_LOCALIZADO` e 455 estados `PENDENTE_AVALIACAO` nas sete dimensões.

| Dimensão | Fichas com indicador correspondente | Cobertura nominal |
|---|---:|---:|
| Macroeconomia | 73/106 | 68,9% |
| Emprego e renda | 47/106 | 44,3% |
| Comércio | 46/106 | 43,4% |
| Social e humano | 47/106 | 44,3% |
| Financeiro | 36/106 | 34,0% |
| Custos e danos | 23/106 | 21,7% |
| Recuperação | 15/106 | 14,2% |

Estes percentuais medem presença nominal de indicadores por ficha, não qualidade, comparabilidade, causalidade ou pontuação ICEH. O sucesso da auditoria significa que as regras estruturais executadas passaram; as dimensões ainda pendentes continuam explícitas e não são tratadas como zero.

## Conferência das fontes primárias — OCDE e FMI

### OCDE, *How's Life? 2013*

A Figura 3.4 apresenta variações em pontos percentuais de pobreza relativa e pobreza ancorada para a janela-base 2007–2010. A nota da própria figura esclarece que, para alguns países, os dados identificados como 2007 correspondem a 2008, e que alguns valores de 2010 são provisórios. A reconciliação corrigiu três períodos nas fichas da crise de 2008: Austrália passou a `2008–2010` sem qualificador de provisório; Nova Zelândia e México passaram a `2008–2010`. Os 23 valores aproximados foram conferidos contra a figura e estão protegidos por teste que verifica país, valor, unidade, período, provisório e classificação.

As Figuras 3.5, 3.6 e 3.14 também foram verificadas como leituras aproximadas dos gráficos:
- Figura 3.5: 21 observações anuais de patrimônio financeiro/habitacional, com base 2007=100.
- Figura 3.6: 16 observações de pressão de custos de habitação, nos anos 2007–2010.
- Figura 3.14: cinco leituras do índice de saúde autorreferida (2007=100), no período 2007–2011.

Essas leituras permanecem classificadas como estimativas extraídas de gráficos, com limitações registradas; não se convertem automaticamente em medidas observadas de custo econômico causal da crise.

### FMI, Laeven e Valencia, *Systemic Banking Crises Database: 1970–2025*, WP/26/94 (maio de 2026)

A Tabela A2 confirma os valores de recapitalização bancária que foram introduzidos para os episódios asiáticos: Tailândia 18,80% do PIB, Indonésia 37,30%, Malásia 16,40% e Coreia 19,31%. O quadro é de instrumentos de resposta de política, com uma coluna específica “Bank Recapitalization (in percent of GDP)”; portanto, esses números não devem ser confundidos nem somados automaticamente aos custos fiscais diretos agregados reportados separadamente na Tabela A1.

A Tabela A1 também confirma para a Coreia (crise iniciada em 1997) a perda de produto acumulada em relação à tendência (57,6), o custo fiscal direto (31,2% do PIB), o pico de suporte de liquidez (27,4) e o pico de NPLs (17,7%). A ficha mantém cada dimensão e unidade separadas, sem somá-las em um valor único.

**Limite:** a conferência documental confirma a correspondência dos valores e das tabelas de origem. Ela não aprova a classificação das nove revisões históricas, não prova causalidade exclusiva e não libera pontuação ICEH. O FMI identifica o documento como *Working Paper*, pesquisa em andamento, e ressalva que as opiniões são dos autores, não necessariamente do FMI, de sua Diretoria ou Administração.

### FMI — crise financeira asiática de 1997

A comparação com a Tabela A2 do WP/26/94 confirmou os quatro registros de recapitalização bancária: Tailândia **18,80% do PIB**, Indonésia **37,30%**, Coreia do Sul **19,31%** e Malásia **16,40%**. A unidade e o período associado ao episódio foram preservados no catálogo. A Tabela A2 é um quadro de instrumentos de política e não deve ser confundida com o custo fiscal direto da Tabela A1.

Para a Coreia do Sul, a Tabela A1 confirma:
- perda acumulada do produto em relação à tendência: **57,6% do PIB tendencial acumulado em quatro anos**, na janela 1997–2000 associada ao episódio bancário 1997–1998;
- custo fiscal direto de reestruturação: **31,2% do PIB**;
- pico de suporte de liquidez: **27,4% dos depósitos e passivos com não residentes**;
- pico de NPLs: **17,7% do total de empréstimos**.

Teste de regressão adicionado: oito entradas verificam valor, unidade, período, país e referência explícita à Tabela A1 ou A2. A separação entre os dois quadros é requisito de interpretação, para evitar dupla contagem entre custo fiscal e instrumentos de recapitalização.

### Federal Reserve History — Pânico de 1893

A página *Banking Panics of the Gilded Age* registra estimativas atribuídas a Andrew Jalil e Charles Hoffman: queda de **15,3%** na produção industrial entre 1892 e 1894, e desemprego na faixa de **17% a 19%**. O catálogo mantém os dois limites como indicadores separados, e a variação industrial não é rotulada como queda do PIB nem como perda monetária.

### Cambridge University Press — Bolha do Mar do Sul

O resumo editorial do capítulo 2 de Stuart Banner, *The South Sea Bubble and English Law, 1720–1722*, descreve uma elevação de oito vezes no valor das ações durante a primeira metade de 1720. O catálogo registra isso como múltiplo reportado, sem converter para preço nominal, riqueza criada ou perda agregada. O teste de regressão verifica o valor, a unidade e a janela histórica.

**Limite comum:** estas verificações confirmam correspondência documental com as fontes citadas, não causalidade exclusiva, cobertura completa do episódio ou aprovação final de métricas e pontuações ICEH.
