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
