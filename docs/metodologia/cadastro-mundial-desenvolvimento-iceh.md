# Cadastro Mundial de Desenvolvimento — GENIALIDADE ICEH

**Status:** proposta técnica inicial — pendente de implementação, fontes e validação.  
**Data de registro:** 30/12/2026.  
**Escopo:** cadastro transversal por país/área/entidade e período, integrado às cinco abas. Não altera o cálculo ICEH.

## 1. Objetivo

Registrar o desenvolvimento das sociedades em dimensões econômicas, sociais, educacionais, intelectuais, científicas, sanitárias, institucionais e ambientais. Riqueza ou PIB não serão tratados como sinônimos de desenvolvimento humano, educacional ou intelectual.

O termo **desenvolvimento intelectual** será operacionalizado por indicadores observáveis de educação, aprendizagem, alfabetização, formação, pesquisa, produção científica, inovação e acesso ao conhecimento. Não serão atribuídas notas de inteligência a populações nem inferidas capacidades individuais a partir de médias nacionais.

## 2. Dimensões do cadastro

1. **Economia e prosperidade:** renda per capita, renda nacional, produtividade, emprego, estrutura produtiva, infraestrutura e estabilidade macrofinanceira.
2. **Pobreza, privação e desigualdade:** pobreza monetária e extrema, pobreza multidimensional, desigualdade de renda e riqueza, insegurança alimentar, privação habitacional, água e saneamento.
3. **Educação, aprendizagem e capital humano:** alfabetização, anos de escolaridade, matrícula, conclusão, abandono, acesso à educação técnica/superior e resultados de aprendizagem em leitura, matemática e ciências.
4. **Conhecimento, ciência, tecnologia e inovação:** investimento em P&D, pesquisadores, publicações, patentes, formação técnica, conectividade e acesso/uso de tecnologias digitais.
5. **Saúde e bem-estar:** expectativa de vida, mortalidade materna e infantil, cobertura de serviços essenciais, vacinação, nutrição e indicadores de saúde pública.
6. **Igualdade e oportunidades:** desigualdades de gênero, disparidades territoriais e socioeconômicas, mobilidade social, proteção social e acesso equitativo a serviços.
7. **Meio ambiente e sustentabilidade:** qualidade do ar e da água, emissões, energia, biodiversidade, desmatamento, exposição a riscos e pressão sobre recursos naturais.
8. **Instituições, segurança e condições sociais:** acesso à justiça, segurança, capacidade estatística, serviços públicos, participação e proteção de direitos, sempre com definições e fontes identificadas.

Essas dimensões são categorias de organização, não uma escala de valor moral ou uma classificação automática de países.

## 3. Classificações oficiais a manter separadas

- **Grupo de renda do Banco Mundial:** baixa, média-baixa, média-alta e alta renda, segundo a edição anual e o método oficial.
- **IDH/PNUD:** muito alto, alto, médio e baixo desenvolvimento humano, com ano e edição do relatório.
- **IDH ajustado à desigualdade (IHDI), Índice de Desigualdade de Gênero (GII), Índice de Desenvolvimento de Gênero (GDI) e Índice de Pobreza Multidimensional (MPI):** manter cada índice em campo próprio.
- **Categorias especiais da ONU:** Países Menos Desenvolvidos (LDC), Pequenos Estados Insulares em Desenvolvimento (SIDS) e Países em Desenvolvimento sem Litoral (LLDC), com status e período de validade.
- **Outras classificações institucionais:** preservar instituição responsável, finalidade, universo e data de vigência.

Não criar uma dicotomia universal “desenvolvido/subdesenvolvido” nem deduzir uma classificação a partir do PIB. A ONU não estabelece uma definição universal única para essa dicotomia em seu sistema estatístico. Classificações diferentes respondem a finalidades diferentes e não devem ser fundidas.

## 4. Fontes institucionais candidatas

A integração deverá ser feita por indicador e série, verificando a disponibilidade, licença, periodicidade, cobertura histórica e metodologia de cada fonte:

- PNUD — Human Development Reports e bases de dados de desenvolvimento humano: https://hdr.undp.org/data-center
- PNUD/OPHI — Multidimensional Poverty Index: https://hdr.undp.org/content/2024-global-multidimensional-poverty-index-mpi
- Banco Mundial — World Development Indicators e Poverty and Inequality Platform: https://databank.worldbank.org/source/world-development-indicators e https://pip.worldbank.org/
- UNESCO Institute for Statistics — educação, alfabetização, ciência e P&D: https://uis.unesco.org/
- OECD — PISA e indicadores educacionais, respeitando países/participantes e anos cobertos: https://www.oecd.org/pisa/
- ILOSTAT — emprego, trabalho e mercado laboral: https://ilostat.ilo.org/
- OMS — Global Health Observatory: https://www.who.int/data/gho
- FAO — FAOSTAT e segurança alimentar: https://www.fao.org/faostat/
- WIPO — indicadores de inovação e propriedade intelectual: https://www.wipo.int/ipstats/
- UIT/ITU — conectividade e estatísticas de telecomunicações: https://www.itu.int/itu-d/sites/statistics/
- ONU — indicadores dos Objetivos de Desenvolvimento Sustentável: https://unstats.un.org/sdgs/dataportal

A lista é um roteiro de fontes candidatas, não prova de que todas as séries já foram importadas, verificadas ou estão disponíveis para todos os países e anos.

## 5. Modelo mínimo de cada observação

Cada valor deverá possuir, no mínimo:

- identificador estável do indicador e nome oficial;
- dimensão e subdimensão;
- entidade geográfica e identificador geográfico;
- valor original, unidade e escala;
- período de referência, frequência e data de publicação;
- instituição produtora, conjunto de dados, tabela/série e URL;
- data de acesso, versão/vintage e, quando possível, hash do arquivo de origem;
- definição, população/universo, cobertura e método;
- classificação do dado: observado, derivado, estimativa, proxy ou parâmetro;
- limitações, quebras de série, revisões e ressalvas de comparabilidade;
- estado documental: inventariado, fonte pendente, extraído, reconciliado, em revisão ou validado;
- motivo explícito de ausência ou indisponibilidade, quando aplicável.

Valores publicados por instituições devem ser preservados como publicados. Cálculos derivados precisam guardar fórmula, entradas e reprodução. Não substituir lacunas por zero, não interpolar silenciosamente e não comparar unidades, universos ou períodos incompatíveis.

## 6. Comparabilidade e séries históricas

- Guardar a edição/vintage da fonte; revisões posteriores não apagam a versão usada anteriormente.
- Registrar mudanças de fronteiras, população, definição, metodologia, classificação e cobertura.
- Comparar países somente após verificar unidade, universo, período, conceito e método.
- Exibir ausência, não aplicabilidade e dado não coletado como estados diferentes.
- Para avaliações educacionais como PISA, não extrapolar resultados de participantes para países não participantes nem tratar uma avaliação como medida integral de toda a educação.
- Não somar indicadores heterogêneos para criar uma nota composta sem protocolo de normalização, pesos, tratamento de dados ausentes, análise de sensibilidade e validação independente.

## 7. Integração às cinco abas

- **Início:** seleção de país/entidade e período; apresentar resumo de cobertura, sem presumir que existam dados.
- **Consultar:** pesquisa de indicadores por dimensão, instituição, série e período; mostrar fonte e limitações.
- **Análise:** comparação somente de séries compatíveis; identificar lacunas, quebras e diferenças de cobertura.
- **Meu painel:** separar entidades cadastradas, indicadores inventariados, observações extraídas, pendências e itens validados.
- **Mais:** filtros por dimensão, subdimensão, grupo de renda, classificação PNUD, categoria especial, região, período e estado documental.

## 8. Relação com o ICEH

O cadastro de desenvolvimento será um módulo contextual independente. Ele **não altera** a fórmula ICEH, os pesos 0,5R + 0,5F, os componentes U1–U11, parâmetros, planilhas originais, pontuações ou atribuição A. Não será usado para ajustar automaticamente o ICEH nem para inferir causalidade.

A análise de eventos poderá relacionar indicadores de desenvolvimento antes, durante e depois de uma crise, mas deverá separar contexto prévio, impacto observado, recuperação e atribuição causal. Correlação não será apresentada como causalidade.

## 9. Critérios de aceite antes de declarar concluído

1. Dicionário versionado de dimensões, indicadores e classificações.
2. Fontes e metadados documentados por série, sem importação presumida.
3. Testes de unicidade, unidade, período, cobertura, ausência e preservação de vintages.
4. Testes de filtros e navegação nas cinco abas.
5. Comparações bloqueadas ou sinalizadas quando os conceitos não forem compatíveis.
6. Auditoria independente de amostras e rastreabilidade até a fonte primária.
7. Relatório explícito de cobertura e pendências por país, indicador e período.

**Estado atual:** este documento registra o desenho e os critérios. Não declara dados importados, cobertura mundial completa, classificações atualizadas, testes executados ou validação concluída.
