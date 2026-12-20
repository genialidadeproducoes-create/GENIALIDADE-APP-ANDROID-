# Relatório de fechamento — catálogo e módulos de análise

**Projeto:** Calculadora das Consequências e Causalidade · ICEH · Painel Integrado  
**Organização:** GENIALIDADE PRODUÇÕES  
**Arquitetura em desenvolvimento:** GENIALIDADE SYSTEM  
**Data do retrato:** 20/12/2026  
**Commit auditado da base documental:** `24bcf1ddd823d209b7c30746e5fd065b8ffbc09e`  
**Workflow da auditoria de catálogo:** [50619241035](https://github.com/genialidadeproducoes-create/GENIALIDADE-APP-ANDROID-/actions/runs/50619241035) · execução concluída com sucesso em 20/12/2026.  
**Estado:** validação estrutural aprovada; cobertura substantiva avançou, mas ainda não é conclusão final.

## 1. Resultado da auditoria estrutural

- 21 eventos no catálogo e 106 combinações evento–país auditadas.
- 106/106 combinações possuem registro nacional; 14 registros estão explicitamente marcados como inventário sem indicadores, portanto 92/106 têm ao menos um indicador.
- 500 indicadores: 245 observados, 149 derivados e 106 estimativas; nenhum proxy foi declarado nesta fotografia.
- Zero metadados obrigatórios ausentes; zero valores numéricos inválidos; zero URLs de fonte inválidas; zero classificações inválidas.
- Zero coleções inválidas; zero rótulos nacionais duplicados; zero medições duplicadas; zero chaves nacionais órfãs; zero avaliações de dimensão inválidas.
- Zero indicadores sem classificação e fila de revisão de classificação vazia.
- 287 dimensões com indicador localizado; 455 dimensões pendentes de avaliação; nenhum estado explícito de ausência foi usado para preencher lacunas.
- 9/106 registros cobrem nominalmente todas as categorias detectadas; 97/106 ainda têm lacunas de categoria.

A auditoria mede consistência estrutural e correspondência nominal. Não comprova autenticidade, qualidade científica ou completude de cada fonte, nem transforma ficha parcial em ficha completa.

## 2. Cobertura nominal das sete dimensões

| Dimensão | Fichas com indicador reconhecido | Cobertura |
|---|---:|---:|
| Macroeconomia | 73/106 | 68,9% |
| Emprego e renda | 47/106 | 44,3% |
| Comércio | 46/106 | 43,4% |
| Financeiro | 36/106 | 34,0% |
| Social e humano | 47/106 | 44,3% |
| Custos e danos | 23/106 | 21,7% |
| Recuperação | 15/106 | 14,2% |

A auditoria mais recente registrou 106 combinações evento–país e 500 indicadores no commit indicado no cabeçalho. O relatório JSON do workflow é o artefato de referência para a fotografia completa. A correspondência nominal serve para localizar pendências; não mede intensidade, causalidade ou valor monetário. Um mesmo indicador pode aparecer em mais de uma leitura, mas não deve ser duplicado no cálculo econômico.

## 3. Avanço documentado — crise financeira global de 2008

### 3.1 Situação da cobertura por evento

Das 33 fichas nacionais do evento:
- 33 possuem indicadores macroeconômicos;
- 32 possuem emprego/renda;
- 32 possuem comércio;
- 22 possuem finanças;
- 23 possuem indicadores social/humanos;
- 10 possuem custos/danos;
- 4 possuem recuperação;
- Estados Unidos e Reino Unido cobrem nominalmente as sete dimensões.

Pendências remanescentes: recuperação em 29 fichas; custos/danos em 23; finanças em 11; social/humano em 10; emprego/renda em 1; comércio em 1. A diferença entre cobertura de indicador e ficha completa permanece explícita.

### 3.2 Indicadores sociais e de recuperação adicionados

Foram acrescentados 65 registros com leitura aproximada de figuras publicadas pela OCDE em *How’s Life? 2013*:
- 23 variações da pobreza de renda ancorada no padrão real de 2005, expressas em pontos percentuais;
- 5 índices de saúde autorreferida ruim (2007=100), para Grécia, Itália, França, Portugal e Irlanda;
- 21 leituras anuais de patrimônio financeiro líquido ou patrimônio habitacional, índice 2007=100, para Estados Unidos, Japão, Reino Unido e Países Baixos;
- 16 observações anuais da população que considera os custos totais de habitação um forte encargo, para Grécia, Espanha, Irlanda e Itália.

**Fontes:** OCDE, *How’s Life? 2013: Measuring Well-being*, Figuras 3.4 (p. 77), 3.5 (p. 78), 3.6 (p. 79) e 3.14 (p. 87): https://www.oecd.org/content/dam/oecd/en/publications/reports/2013/11/how-s-life-2013_g1g2efb0/9789264201392-en.pdf.

**Limitações:** os valores são estimativas de leitura de gráfico, não transcrição de microdados. A série de pobreza ancorada tem ano-base diferente em alguns países (por exemplo, o dado apresentado como 2007 corresponde a 2008 em Estados Unidos, Alemanha, França, Itália, Finlândia, Austrália, Noruega e Suécia; no Japão, 2007 corresponde a 2006 e 2010 corresponde a 2009). Algumas observações europeias de 2010 eram provisórias. Saúde autorreferida não é diagnóstico clínico. Patrimônio financeiro e habitacional são medidas distintas. A percepção de custo habitacional não equivale à sobrecarga objetiva calculada por renda disponível. Não somar essas séries a custos fiscais nem atribuir todas as variações exclusivamente à crise.

### 3.3 Custos fiscais e instrumentos bancários do FMI

A Tabela A1 de Laeven e Valencia, *Systemic Banking Crises Database: 1970–2025*, IMF Working Paper 2026/094 (publicado em 15/05/2026), fundamenta os seguintes custos fiscais diretos de reestruturação bancária:

| País | Episódio | Custo fiscal direto |
|---|---|---:|
| Áustria | 2008–2012 | 19,2% do PIB |
| Dinamarca | 2008–2009 | 5,9% do PIB |
| Grécia | 2008–2012 | 28,7% do PIB |
| Islândia | 2008–2012 | 37,6% do PIB |
| Irlanda | 2008–2012 | 37,6% do PIB |
| Espanha | 2008–2012 | 5,4% do PIB |
| Reino Unido | 2007–2011 | 8,8% do PIB |
| Estados Unidos | 2007–2011 | 4,5% do PIB |

A Tabela A2 registra recapitalizações bancárias como instrumentos de resposta, separadas dos custos fiscais diretos da Tabela A1: Áustria 3,96%; Bélgica 5,80%; Dinamarca 2,80%; Grécia 25,40%; Islândia 24,30%; Irlanda 37,13%; Rússia 2,30%; Reino Unido 5,00%; Estados Unidos 3,60% do PIB.

Também foram adicionados picos de liquidez e de inadimplência bancária para nove episódios da Tabela A1, além de uma ficha da Letônia com perda de produto, custo fiscal direto, liquidez e NPL.

**Fonte:** FMI — Laeven e Valencia, IMF Working Paper 2026/094, Tabelas A1 e A2: https://www.imf.org/-/media/files/publications/wp/2026/english/wpiea2026094-source-pdf.pdf.

**Limites:** a perda de produto é calculada em relação à tendência; custos fiscais diretos excluem garantias sem desembolso e assistência emergencial de liquidez; picos de liquidez e NPL não são custos fiscais; recapitalização é instrumento de resposta. Não somar essas medidas entre si como se fossem uma única perda ou custo total.

## 4. Avanço documentado — crise asiática de 1997

As sete fichas nacionais existem. A Coreia do Sul recebeu perda de produto em relação à tendência, custo fiscal direto, pico de liquidez e NPL da Tabela A1; Coreia, Indonésia, Malásia e Tailândia receberam recapitalizações separadas da Tabela A2.

Ainda faltam indicadores de emprego/renda, comércio, social/humano e recuperação em várias fichas, além de custos/danos nas fichas sem medida fiscal direta documentada.

**Fonte e limites:** mesma publicação do FMI, Tabelas A1/A2. As medidas descrevem episódios bancários e instrumentos de resposta; não equivalem à atribuição causal integral à crise asiática nem a um score ICEH.

## 5. Lacunas por acontecimento

| Acontecimento | Fichas | Fichas com as 7 dimensões |
|---|---:|---:|
| Grande Depressão / 1929 | 18 | 6 |
| Crise financeira / 2008 | 33 | 2 |
| Tsunami / 2004 | 15 | 0 |
| Crise do petróleo / 1973 | 6 | 0 |
| Crise asiática / 1997 | 7 | 0 |
| Japão / 2011 | 1 | 1 |
| COVID-19 | 6 | 0 |
| Ucrânia / 2022 | 2 | 0 |
| Turquia–Síria / 2023 | 2 | 0 |

A ausência de correspondência continua como pendência de avaliação. Não preencher com zero nem declarar “não aplicável” ou “não observado” sem evidência específica, fonte, método, escopo, data de revisão e limitações.

## 6. Recuperação documental ICEH — etapas concluídas

- `tab05.xls` e `tab05.ods`, Tabela 5 do IBGE (edição 2024, referência 2010): leitura e conferência concluídas em etapa anterior; não repetir.
- R1, R3 e R5: correspondências e resultados aprovados no cadastro-mestre anterior; preservar sem redefinir métricas.
- R4/U4: danos físicos, estoque de capital e disponibilidade operacional; separar dano direto, estoque e proxy.
- U1–U5 ↔ R1–R5 e U6–U11 ↔ F1–F6: correspondências estruturais 1:1 aprovadas; U não adiciona peso.
- U6–U11: descritores recuperados em nível descritivo: crédito, liquidez, câmbio, juros/financiamento, mercados financeiros, solvência/risco.
- A auditoria Fase 2 foi aprovada para consolidação final do acervo com preservação integral das decisões e resultados anteriores.

O mapa detalhado está em `docs/MAPA-RECUPERACAO-DOCUMENTAL-ICEH.md`. A autoridade metodológica vigente é a **Versão-Mestre ICEH 1.0 — Base Consolidada GENIALIDADE PRODUÇÕES**, adotada em 20/12/2026 no documento `ICEH/VERSAO_MESTRE_1_0_BASE_CONSOLIDADA.md` do repositório integrado (`genialidadeproducoes-create/GENIALIDADE-PROJETO-INTEGRADO`, blob SHA-1 `76b9aa0d150b81166726f8e31340f6a9c1428248`). A decisão não afirma que o arquivo histórico antigo foi recuperado: estabelece uma base consolidada com preservação dos artefatos e do histórico. A pendência de autoridade documental PEND-001 está concluída. As lacunas dos componentes passam a ser tratadas como pendências técnicas individualizadas, sem reabrir a busca pelo arquivo antigo como bloqueio geral.

## 7A. Calculadora quantitativa — evolução da interface 40
- Auditoria estrutural do catálogo no commit `24bcf1ddd823d209b7c30746e5fd065b8ffbc09e`: nenhum dos 500 indicadores possui `baselineValue`/`baselinePeriod` explicitamente cadastrados no catálogo. Isto é ausência de linha de base cadastrada, não um valor econômico igual a zero.
- Foi acrescentado à aba Calculadora um formulário manual de comparação entre valor de referência e valor observado. O formulário exige acontecimento, indicador, unidade comum, períodos dos dois valores, fonte HTTP(S), método e limitações; somente calcula quando os dados e metadados mínimos estão presentes.
- O sistema calcula variação absoluta e percentual a partir dos valores originais; se a linha de base for zero, o percentual é indicado como não calculável. O resultado é aritmético e não comprova causalidade, atribuição ou comparabilidade econômica por si só.
- As comparações são armazenadas em coleção própria, associadas ao acontecimento, preservadas no backup JSON, validadas na importação e protegidas contra exclusão do acontecimento vinculado. Backups antigos sem essa coleção continuam compatíveis e recebem uma lista vazia.
- O Painel distingue comparações automáticas deriváveis do catálogo de comparações manuais salvas, e apresenta completude de campos causais/impactos para revisão sem converter isso em validação automática.

## 7. Índices e bloqueios metodológicos — ICEH

A estrutura oficial preservada é:
- `ICEH = 0,5R + 0,5F`;
- R1–R5: 10% cada;
- F1–F6: 1/12 cada;
- U1–U5 correspondem a R1–R5; U6–U11 correspondem a F1–F6.

A autoridade documental da Versão-Mestre 1.0 está adotada e versionada. O score final continua bloqueado, mas por um motivo técnico específico: as regras individuais dos 11 componentes ainda não foram reconciliadas e testadas contra essa base. Para cada R1–R5 e F1–F6 devem ser verificadas, com origem rastreável, a definição operacional, unidade, direção, limites, escala, transformação e regra de normalização. A implementação mantém `RECONCILED_COMPONENT_RULES` vazio e retorna `PENDENTE_REGRAS_COMPONENTE`, sem score, enquanto qualquer regra obrigatória continuar pendente. Não reconstruir parâmetros por inferência nem substituir ausência por zero.

### Ucrânia 2022
Os valores preliminares permanecem preservados. A soma parcial de 34,847 não é score final; U9 e U10 continuam incompletos e todos os componentes devem ser conferidos contra o cadastro-mestre.

### Crise de 2008
Existem 19 séries financeiras e 238 observações brutas para 2007–2010. Estão mapeadas descritivamente, mas não normalizadas pelas regras completas do cadastro-mestre; nenhum score ICEH foi liberado.

### Moedas
Os 19 indicadores monetários possuem `currencyCode` consistente. As 19 conversões permanecem pendentes porque ainda não há taxa histórica acompanhada simultaneamente de fonte, data e método rastreáveis. Valores originais preservados.

### Calculadora C1–C8 e dívida
A estrutura causal de oito campos existe, mas agentes, mecanismos, contrafactuais, distribuição e atribuição ainda exigem evidência individualizada. A reconciliação de dívida precisa distinguir contratos, decisões, desembolsos, juros, amortizações e saldos por credor.

## 7B. Atualização de implementação e validação — interface 41 (20/12/2026)
- O registro causal exige um acontecimento identificado (`eventId`), mas permite campo de agente singular vazio quando a documentação não identifica um agente específico. Isso impede atribuição presumida; os demais campos causais e evidências continuam necessários.
- Testes de integridade no commit `3af82e678f6af7bc243dcd5313ad9729ae2892c2`: workflow `50621402438`, **171 testes aprovados, zero falhas**.
- Build Android no mesmo commit: workflow `50621402414`, conclusão **success**; todas as etapas, inclusive `assembleDebug`, diagnóstico de identidade/assinatura e upload do artefato concluídas. Artefato de APK de depuração: `genialidade-producoes-android-apk`, ID `17364810176`, SHA-256 `d77364fb7ecaed8e483d363c6874d7903c9305d31cb7adf834bde2c63eeec2bb`. Não é APK de distribuição assinado e não foi instalado ou validado em aparelho físico.
- Checks do commit `3af82e6`: Cloudflare Pages **success** (prévia `https://e485599c.genialidade-producoes-app.pages.dev`) e Workers Builds **success** (prévia da branch `feat/genialidade-system-in-development`, build ID `259adf84-ed0d-490e-9c43-25e76df71c5d`). Nenhuma publicação de produção foi executada.
- PR #16 permanece draft/aberta, sem merge. A validação da prévia e o APK de depuração não equivalem a aceite final nem autorizam instalação.

## 7C. Reconciliação documental dos onze componentes ICEH — DOC-ICEH-006
- No repositório integrado foi criado `ICEH/REGISTRO_RECONCILIACAO_COMPONENTES_1_0.md` (DOC-ICEH-006), referenciado pela especificação `ICEH/ESPECIFICACAO.md`.
- A matriz separa correspondência estrutural, descritor recuperado, regra operacional completa e validação empírica; preserva R1–R5 a 10% cada e F1–F6 a 1/12 exato cada.
- U1, U2, U3 e U5 continuam sem definição individual integral transcrita nas cópias examinadas; U4 tem descritor recuperado, mas precisa da regra de agregação; U6–U11 têm domínios identificados com pendências individuais de série, escala, normalização, proveniência e escopo.
- U9/IND-F-002 mantém divergência documentada entre fonte principal secundária SRC-F-018 e série direta BIS SRC-F-003; os 16 valores precisam ser conferidos por período, unidade e vintage antes de alterar papéis das fontes.
- U10 tem sinais/métodos candidatos (FSI 2.0, YTM corporativo, WIG-Ukraine e volatilidade de 30 dias), mas não uma série/fórmula completa aprovada.
- A matriz não cria parâmetros nem pontuações; o ICEH integral continua bloqueado até cumprir os gates individuais e os dados necessários. Os resultados preliminares Ucrânia 2022 e o inventário descritivo de 2008 permanecem como tais.

## 7D. Validação da interface 42 — matriz dos 11 componentes ICEH (20/12/2026)
- Commit de código: `6f50bda7f31920b043ddc585e9d5babfeb59d4a5`.
- Workflow de integridade `50622107809`: **success**, 175 testes aprovados, 0 falhas; relatório de testes artefato `17364870774`.
- Workflow Android `50622107806`: **success**. Sintaxe, testes de integridade/acessibilidade, auditoria de catálogo, sincronização Capacitor e `assembleDebug` passaram; diagnóstico de identidade/assinatura e upload também concluídos.
- APK de depuração: artefato GitHub `genialidade-producoes-android-apk`, ID `17364497802`, pacote de artefato SHA-256 `aa2ae266047f5308ff3fc6d3b2f9f9344ccb4c88e84a732c1912c04e0ef0ab43`. Esse digest é do pacote/artefato carregado pelo workflow, não foi apresentado como hash isolado do APK.
- Certificado do APK: `Android Debug`; SHA-256 do certificado do assinante `1f10b4ecfd25801fb7e4cfaf5e7045bcca171bad3c679b7d1360968ea4607268`. Não é assinatura de distribuição. APK não foi instalado nem testado em dispositivo físico.
- Cloudflare Pages: check **success**, prévia `https://1318399f.genialidade-producoes-app.pages.dev`; branch preview `https://feat-genialidade-system-in-d.genialidade-producoes-app.pages.dev`.
- Cloudflare Workers Builds: build `1ba7f71c-1928-4fc5-9f94-8ce367449555`, `status=stopped`, `build_outcome=success`, branch `feat/genialidade-system-in-development`, commit correspondente `6f50bda7f31920b043ddc585e9d5babfeb59d4a5`, comando de deploy configurado/executado `npx wrangler preview`. O resultado da API não forneceu `preview_url`; por isso não se afirma URL pública nem implantação de produção do Worker.
- A matriz no Painel apresenta os 11 componentes, os pesos oficiais e os estados documentais. A regra `finalScoreEnabled=false` permanece; U1/U2/U3/U5 têm definição individual pendente, U4 precisa de regra de agregação e U6–U11 têm pendências específicas de escala, séries, normalização ou proveniência.
- PR #16 continua draft/aberta e sem merge. Nenhuma instalação, alteração de permissões ou publicação em produção foi realizada.

## 7E. U9 — inconsistência de proveniência do IND-F-002 (DOC-ICEH-007)
- Na cópia de auditoria v14.0, `EVD-F-002` e `Validacao_F_Series` apontam para `SRC-F-018` (visualizador secundário), enquanto as 16 observações `OBS-F-0017`–`OBS-F-0032` apontam para `SRC-F-003` (página BIS `Q.US.P`). A divergência está documentada em `ICEH/REGISTRO_RECONCILIACAO_U9_IND_F_002.md` (DOC-ICEH-007).
- Os valores trimestrais da planilha coincidem com os valores exibidos pelo visualizador secundário para 2007-Q1 a 2010-Q4; isso confirma coerência de transcrição com a página secundária, mas não prova extração direta da base BIS nem confirma o vintage do arquivo.
- O registro `OK` na tabela de validação confirma vínculo estrutural de identificadores, não validade econômica ou metodológica. O cadastro `SRC-F-003` também exige extração e validação dos dados históricos antes de pontuar.
- A série oficial BIS `Q.US.P` é trimestral, em percentual, e o portal atualmente exibe cobertura 1999-Q1 a 2026-Q2. A página secundária mostra histórico 2000-Q1 a 2026-Q2. O perímetro é setor privado não financeiro agregado, não apenas famílias ou apenas empresas.
- DSR mede serviço da dívida (juros + amortizações) em proporção da renda; depende de hipóteses simplificadoras de maturidade média. É mais adequado comparar a evolução dentro da mesma economia do que níveis absolutos entre países. U9 permanece parcial até exportação direta BIS, comparação 1:1 de 16 períodos, reconciliação dos metadados e aprovação da normalização.
- Referências: BIS série `Q.US.P`; BIS FAQ e documentação DSR; visualizador secundário preservado apenas como conferência. Nenhum valor, vínculo histórico ou status foi silenciosamente sobrescrito.

## 7F. Estado integrado após DOC-ICEH-007 — commit e32e8c5 (20/12/2026)
- Código atual da branch: `e32e8c5a95fed0fbbf5bf714c021430ada51e5d9`; interface 42 inclui o detalhe específico de proveniência em U9 no quadro de 11 componentes.
- Integridade: workflow `50622943864`, **175 testes aprovados, zero falhas**. O teste do quadro confere U9, SRC-F-018 e SRC-F-003.
- Cloudflare Pages preview: **success**, URL `https://4fe1b8cd.genialidade-producoes-app.pages.dev`; branch preview `https://feat-genialidade-system-in-d.genialidade-producoes-app.pages.dev`.
- Cloudflare Workers Builds: **success**, preview build `7e96441f-b342-4d86-a8b1-99a9aa304181`, associado à branch de desenvolvimento. O check aponta para a página de build no painel Cloudflare; não foi recebida URL pública independente do Worker.
- Android workflow `50622943787`: **success** no commit `e32e8c5`. Sintaxe, 175 testes, auditoria do catálogo, sincronização Capacitor, `assembleDebug`, diagnóstico de assinatura e upload concluídos. APK de depuração disponível em [artifact 17365001892](https://github.com/genialidadeproducoes-create/GENIALIDADE-APP-ANDROID-/actions/runs/50622943787/artifacts/17365001892), 3.912.574 bytes; digest SHA-256 do pacote do artefato `4ecd332dd6e2a8f00a2c3a5a033d1c3b2b551891f89e6f6ddf2aa720c9bae51d`. Certificado `Android Debug`, SHA-256 `9994f2e835c52a67fc45c8337fe5792d64a1eebcb17ea9187210e3b4e0b07ea3`. O digest refere-se ao ZIP/artefato, não ao APK isolado; não é distribuição assinada e não foi instalado/testado em aparelho físico.
- DOC-ICEH-007 identifica uma inconsistência de metadados em IND-F-002: EVD-F-002/Validacao_F_Series referenciam SRC-F-018; as 16 observações individuais referenciam SRC-F-003. O status `OK` é apenas estrutural. Os 16 valores permanecem preservados e U9 permanece parcial até exportação BIS com vintage e comparação 1:1.
- O relatório de referência U9 está no repositório integrado em `ICEH/REGISTRO_RECONCILIACAO_U9_IND_F_002.md`; matriz e pendência PEND-027 foram atualizadas.
- Não houve instalação, merge, mudança de permissões ou publicação de produção.

## 7G. Precisão da matriz de componentes a partir da aba Calculadora_ICEH v14.0 (interface 43)
- A aba `Calculadora_ICEH` confirma que U1/U2 têm definição aprovada no cadastro-mestre, mas a descrição individual não está reproduzida na cópia acessível; U3/U5 têm definição e correspondência aprovadas a preservar do cadastro-mestre.
- Para U6–U11, a mesma aba informa que a definição formal completa permanece no cadastro-mestre. As séries candidatas da aba `Cobertura_F_2008` são explicitamente não aprovadas para score. U4/U4-R4 exige separar danos físicos, estoque de capital e disponibilidade operacional, ainda sem regra de agregação comprovada.
- O painel foi ajustado para distinguir “domínio identificado” de “regra formal transcrita/validada”; não apresenta séries candidatas como parâmetros aprovados. A contagem de estados continua 4 definições pendentes de transcrição, 5 regras/definições parciais e 2 séries/proveniências parciais.
- Motor da planilha permanece com 11 entradas obrigatórias e estado BLOQUEADO; o aplicativo também mantém `finalScoreEnabled=false`. Nenhum peso, valor ou normalização foi alterado.
- Evidência: workbook de auditoria v14.0, aba `Calculadora_ICEH` e aba `Cobertura_F_2008`; documento DOC-ICEH-006 atualizado no repositório integrado.

## 8. Critérios objetivos de conclusão

O projeto poderá ser marcado como concluído quando cada ficha acontecimento–país e cada uma das sete dimensões tiver:
1. indicador verificável com fonte, período, unidade, método, classificação e limitações; ou
2. estado explícito justificado, com fonte, URL, método, data de revisão, escopo e limitações; ou
3. pendência residual individualizada, com ação e critério de encerramento, sem ser apresentada como resultado.

O fechamento do ICEH requer reconciliar e testar as regras individuais dos 11 componentes sob a autoridade da Versão-Mestre 1.0 adotada; recuperar o arquivo histórico antigo não é pré-requisito geral. O fechamento da Calculadora e do módulo de dívida requer concluir os registros causais e contratuais correspondentes, mantendo evidência, escopo, contrafactual, fatores concorrentes, método de atribuição e controle de sobreposição.

**Estado da auditoria automatizada mais recente (commit `24bcf1ddd823d209b7c30746e5fd065b8ffbc09e`, workflow `50619241035`):** 21 eventos; 106 combinações evento–país; 500 indicadores; 14 registros de inventário sem indicadores; 92 combinações com ao menos um indicador; zero falhas estruturais listadas acima. O catálogo continua incompleto por dimensão: 97 registros têm lacunas de categoria e 455 dimensões permanecem pendentes de avaliação. O ICEH final não foi calculado; nenhuma ausência foi convertida em zero. Os detalhes por evento devem ser lidos no artefato JSON vinculado ao workflow.
