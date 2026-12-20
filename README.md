# GENIALIDADE PRODUÇÕES — Projeto Integrado

**Aplicativo:** Calculadora das Consequências e Causalidade · ICEH · Painel Integrado  
**Versão da interface:** 43
**Lema:** “Do simples ao mágico, do mágico à própria genialidade.”  
**Autoria:** Adriano Gomes da Silva

Este repositório contém a aplicação web progressiva (PWA) e a configuração para gerar um APK Android de depuração usando Capacitor. A interface foi concebida para ser simples; isso não reduz as exigências de rastreabilidade, validação metodológica e integridade dos dados.

## Acessar e instalar

- **Aplicativo publicado:** https://genialidadeproducoes-create.github.io/GENIALIDADE-APP-ANDROID-/
- **Código-fonte:** https://github.com/genialidadeproducoes-create/GENIALIDADE-APP-ANDROID-

No Android, abra o endereço publicado no Chrome e use o menu do navegador para instalar o aplicativo ou adicioná-lo à tela inicial. A disponibilidade da opção pode variar conforme navegador e dispositivo.

## Módulos

- **Catálogo histórico:** consulta de acontecimentos e informações documentais disponíveis.
- **Calculadora das Consequências e Causalidade:** organização de acontecimentos, causas, impactos e evidências; comparação quantitativa entre linha de base e valor observado, com fonte, períodos, unidade, método e limitações obrigatórios. O agente singular é opcional quando não estiver identificado documentalmente; o vínculo com o acontecimento permanece obrigatório.
- **Fichas nacionais:** registro separado por acontecimento e país, sem presumir que o período global seja o período nacional.
- **Painel Integrado:** acompanhamento de registros, cobertura e pendências metodológicas, com matriz dos 11 componentes ICEH, pesos oficiais e estado individual das regras/séries. O Painel distingue descritor de domínio, regra formal ainda remetida ao cadastro-mestre e série candidata não aprovada para score.
- **Prontidão dos módulos:** o Painel apresenta comparações quantitativas com linha de base, completude causal para revisão, registros de custo/impacto e alertas de possível sobreposição, sem confundir prontidão com validação.
- **Backup:** exportação e importação de dados locais em JSON, incluindo comparações quantitativas, com verificações de estrutura, identificadores, metadados e vínculos entre registros.
- **GENIALIDADE SYSTEM:** arquitetura de inteligência, segurança e tecnologia em desenvolvimento, apresentada como área informativa; seus recursos operacionais ainda não estão ativos.
- **Especificação arquitetural:** [GENIALIDADE SYSTEM — arquitetura e salvaguardas](docs/GENIALIDADE-SYSTEM-ARQUITETURA.md).
- **GENIALIDADE IA:** projeto futuro identificado por um cartão informativo; permanece bloqueado, sem chat, áudio, inferência, chamadas externas ou custos.

O projeto integrado reúne a Calculadora, o ICEH e o Painel como módulos relacionados. O **Índice da Maldade** é um projeto distinto e não deve ser confundido com o ICEH.

## Publicação e resiliência

O service worker atualiza os arquivos após respostas bem-sucedidas e, quando uma navegação recebe erro HTTP ou falha de rede, tenta apresentar a cópia local do `index.html` já armazenada. Esse recurso ajuda instalações que já carregaram o aplicativo; não substitui a correção de um endereço de publicação indisponível na primeira visita.

## Recuperação documental do ICEH

A leitura e a conferência dos arquivos `tab05.xls` e `tab05.ods` da Tabela 5 do IBGE (edição 2024, referência 2010) estão concluídas e não devem ser repetidas. A Versão-Mestre ICEH 1.0 — Base Consolidada GENIALIDADE PRODUÇÕES foi adotada em 20/12/2026 por decisão do responsável e está registrada no repositório documental integrado. R1, R3 e R5 têm correspondências/resultados aprovados a preservar; R4/U4 trata de danos físicos, estoque de capital e disponibilidade operacional; U1–U5 e U6–U11 correspondem 1:1 aos blocos R/F sem peso adicional. A autoridade documental está estabelecida, mas as definições, unidades, direções, limites, escalas e normalizações individuais ainda precisam ser reconciliadas e testadas antes de qualquer score. Consulte o [mapa de recuperação e reconciliação ICEH](docs/MAPA-RECUPERACAO-DOCUMENTAL-ICEH.md).

## Metodologia e integridade

- Ausência de dado significa **desconhecido**, nunca zero.
- Não preencher lacunas com números, datas, pesos ou parâmetros inventados.
- Indicadores devem manter fonte, período, unidade, método, classificação metodológica e limitações explícitas.
- Classificações permitidas no catálogo: `observado`, `derivado`, `estimativa` e `proxy`; a classificação não substitui a análise de causalidade.
- Separar observação, cálculo derivado, estimativa/proxy, correlação, hipótese causal e atribuição.
- Comparações numéricas exigem linha de base e valor observado na mesma unidade, períodos identificados, fonte HTTP(S), método e limitações; variação aritmética não é prova de causalidade.
- Evitar dupla contagem de danos e perdas.
- Não calcular score final do ICEH enquanto as definições e regras de normalização de todos os componentes não estiverem reconciliadas, testadas e vinculadas a dados rastreáveis na Versão-Mestre 1.0.

O catálogo é um ponto de partida investigativo, não uma base exaustiva nem uma validação automática das fontes. A existência de um indicador cadastrado não comprova, por si só, sua qualidade ou completude.

## Armazenamento, privacidade e limites atuais

- Os registros criados no aplicativo ficam no armazenamento local do navegador/aparelho.
- Não há, nesta versão, sincronização em nuvem, conta de usuário, banco remoto ou controle de acesso por perfil.
- Limpar os dados do navegador ou perder o aparelho pode apagar registros locais. Exporte backups regularmente e guarde-os em local seguro.
- Ao iniciar, o aplicativo valida também os registros já armazenados localmente: formato, identificadores únicos e vínculos entre registros e acontecimentos/fichas nacionais. Se encontrar estrutura incompatível ou vínculo inválido, bloqueia novas alterações e preserva o conteúdo bruto para recuperação; quando possível, oferece exportação bruta. Isso aplica às gravações locais os mesmos controles estruturais usados na importação de backups. Se o armazenamento recusar uma gravação, os dados anteriores são restaurados em memória, a tela é redesenhada e os formulários não são limpos. Uma ficha nacional ou evento do catálogo só é apresentado como salvo quando a persistência confirma sucesso. Um backup JSON válido pode ser importado para restaurar o funcionamento.
- O backup pode conter informações inseridas pelo usuário; proteja os arquivos exportados e não inclua dados pessoais sensíveis.
- O cache offline permite recuperar parte da interface após um primeiro carregamento bem-sucedido; não garante acesso a serviços ou dados externos sem conexão.
- A compilação do APK de depuração não equivale a uma versão de produção assinada, publicada em loja ou testada em todos os aparelhos.

## Auditoria de cobertura nacional

O workflow **Auditar cobertura nacional do catálogo** examina as relações acontecimento-país, identifica registros ausentes, campos obrigatórios de metadados, rótulos genéricos que não representam países e chaves de dados nacionais sem correspondência no catálogo. O relatório também mede a cobertura nominal das sete dimensões de investigação: macroeconomia, emprego/renda, comércio, financeiro, social/humano, custos/danos e recuperação.

A classificação é estrutural e baseada em padrões nos nomes dos indicadores. Uma categoria sem correspondência significa que falta um indicador reconhecido no catálogo; não prova que o impacto não ocorreu. Do mesmo modo, uma ficha com pelo menos um indicador não deve ser interpretada como ficha completa.

Na auditoria do catálogo do commit `24bcf1ddd823d209b7c30746e5fd065b8ffbc09e` (20/12/2026; [workflow 50619241035](https://github.com/genialidadeproducoes-create/GENIALIDADE-APP-ANDROID-/actions/runs/50619241035)), foram identificados 21 eventos e 106 combinações acontecimento–país. Todas as combinações têm registro nacional; 14 são inventários explicitamente sem indicadores e 92 possuem ao menos um indicador. O catálogo contém 500 indicadores: 245 `observado`, 149 `derivado` e 106 `estimativa`; nenhum está sem classificação. A auditoria encontrou zero metadados obrigatórios ausentes, zero valores numéricos inválidos, zero URLs de fonte inválidas, zero classificações inválidas, zero chaves nacionais órfãs e zero medições duplicadas. Há 287 dimensões com indicador localizado e 455 ainda pendentes de avaliação; nove registros cobrem nominalmente as sete categorias e 97 têm lacunas. Cobertura nominal: macroeconomia 68,9% (73/106); emprego/renda 44,3% (47/106); comércio 43,4% (46/106); financeiro 34,0% (36/106); social/humano 44,3% (47/106); custos/danos 21,7% (23/106); recuperação 14,2% (15/106). Esses percentuais medem presença nominal de indicadores reconhecidos, não intensidade, causalidade, qualidade documental ou score ICEH. Ausência de correspondência permanece pendência, não prova de inexistência do impacto.

Na crise de 2008, as 33 fichas nacionais possuem indicadores de macroeconomia; 32 possuem emprego/renda e comércio; 22 possuem indicadores financeiros; 10 têm custos/danos; 23 possuem indicadores social/humanos e 4 têm indicadores de recuperação. Estados Unidos e Reino Unido cobrem nominalmente as sete dimensões. As pendências mais frequentes no evento são recuperação (29 fichas), custos/danos (23), finanças (11), social/humano (10), emprego/renda (1) e comércio (1). A nova rodada acrescentou 65 registros de leitura aproximada de figuras da OCDE: 23 variações da pobreza de renda ancorada no padrão real de 2005; cinco índices de saúde autorreferida; 21 leituras anuais de patrimônio financeiro/habitacional (índice 2007=100); e 16 observações anuais de pressão percebida dos custos habitacionais. Todos foram classificados como `estimativa`, com período, unidade, figura, fonte e limitações. Os anos-base variam para alguns países e várias observações de 2010 eram provisórias; essas séries não demonstram causalidade exclusiva da crise, nem são valores monetários nominais.

Para a crise de 2008 também foram registrados custos fiscais diretos do FMI para Áustria (19,2%), Dinamarca (5,9%), Grécia (28,7%), Islândia (37,6%), Irlanda (37,6%), Espanha (5,4%), Reino Unido (8,8%) e Estados Unidos (4,5%), como percentual do PIB e nas janelas de episódio da Tabela A1 do IMF Working Paper 2026/094. Foram adicionados separadamente nove instrumentos de recapitalização da Tabela A2, além de picos de liquidez e inadimplência bancária para nove episódios. A Letônia recebeu ficha nacional com perda de produto, custo fiscal direto, liquidez e NPL. Custos fiscais diretos, garantias anunciadas, recapitalizações, liquidez, inadimplência e perda de produto continuam em categorias distintas: não devem ser somados entre si como se fossem uma medida única.

Na crise asiática de 1997, as sete fichas estão presentes. A Coreia do Sul recebeu perda de produto em relação à tendência, custo fiscal direto, pico de liquidez e NPL da Tabela A1; Coreia, Indonésia, Malásia e Tailândia receberam recapitalizações da Tabela A2. Ainda faltam indicadores para dimensões sociais/humanas, custos/danos adicionais, recuperação, emprego/renda e comércio em várias fichas. As métricas A1/A2 do FMI são medidas de episódios bancários e instrumentos de resposta, não uma pontuação ICEH nem atribuição causal integral à crise global.

As demais lacunas permanecem explícitas: Grande Depressão, 6/18 fichas com as sete dimensões; tsunami de 2004, 15 parciais; crise do petróleo de 1973, 6 parciais; crise asiática de 1997, 7 parciais; Japão 2011, 1/1 completa; COVID-19, 6 parciais; Ucrânia 2022, 2 parciais; Turquia–Síria 2023, 2 parciais. O painel usa os mesmos sete critérios do catálogo. Não preencher ausência com zero e não classificar como “não observado” ou “não aplicável” sem evidência específica.

A auditoria monetária identifica 19 indicadores com moeda original; todos têm `currencyCode` coerente, mas as 19 conversões permanecem pendentes por falta de taxa histórica acompanhada de fonte, data e método rastreáveis. Os valores originais permanecem preservados.

## Automação do GitHub

Os workflows em `.github/workflows/` executam tarefas no GitHub Actions:

- **Publicar aplicativo GENIALIDADE:** publica a versão do repositório no GitHub Pages após alterações na branch principal.
- **Compilar e disponibilizar APK Android:** compila um APK de depuração quando arquivos relevantes do aplicativo mudam ou quando o workflow é iniciado manualmente; também publica diagnóstico de dependências npm.
- **Empacotar projeto em ZIP:** gera um arquivo ZIP do código versionado após alterações na branch principal ou execução manual.
- **Auditar cobertura nacional do catálogo:** gera um relatório detalhado de cobertura e pendências por acontecimento e país.

Consulte a aba **Actions** do repositório para verificar o resultado de cada execução e baixar os artefatos enquanto estiverem disponíveis. Um workflow concluído com sucesso confirma aquela etapa automatizada; não substitui testes de instalação, acessibilidade, segurança e uso real.

## Testes automatizados

Execute `npm run check:syntax` para verificar a sintaxe e `npm run test:unit` para executar os testes isolados de formato, importação, exportação, integridade de backup e acessibilidade. O workflow **Testes de integridade do aplicativo** roda essas verificações no GitHub Actions quando os arquivos relacionados são alterados. A compilação Android também executa a mesma suíte antes de gerar o APK, e os gatilhos incluem os módulos de formato e segurança do armazenamento, além dos arquivos de teste. Cada execução também publica um artefato TAP de fácil leitura por 30 dias, inclusive em caso de falha.

A quantidade de testes automatizados evolui com os módulos; consulte o relatório TAP de cada execução para a contagem efetiva. A suíte cobre integridade estrutural, acessibilidade, formato e ciclo de backup, persistência local, catálogo e taxonomia, rastreabilidade, Calculator/causalidade, custos e impactos, ICEH, referências de eventos e integridade da interface. Os testes de armazenamento simulam acesso bloqueado à API local, leitura bloqueada, JSON corrompido, validação rejeitada, falha de gravação e restauração do último snapshot válido sem escrever sobre a cópia original. Os testes verificam regras de software; não substituem validação documental dos dados nem demonstram causalidade real.


A suíte verifica o formato de backup (envelope, versão, serialização, compatibilidade com JSON legado e rejeição de arquivos malformados), além de requisitos de acessibilidade estática: idioma do documento, nomes e destinos da navegação, estado da página atual, regiões de status, associação de rótulos a campos, anel de foco visível, acesso por teclado ao seletor de backup e respeito à preferência por movimento reduzido. Ao mudar de seção, o foco segue para o título da área. Essas verificações são preventivas e não substituem uma avaliação com leitores de tela e testes em aparelhos reais.

## Desenvolvimento local

Requisitos usados pelo workflow Android: Node.js 22, Java 21, Capacitor 8.7.1 e Android SDK API 36 com Build Tools 36. O Capacitor Core, Android e CLI permanecem alinhados na mesma versão principal.

```bash
npm install
npm run build:web
npx cap add android
npx cap sync android
cd android
./gradlew assembleDebug
```

O comando `npx cap add android` é necessário apenas na primeira criação da plataforma Android. O APK de depuração gerado pelo Gradle fica em `android/app/build/outputs/apk/debug/app-debug.apk`.

## Próximas frentes de evolução

1. Ampliar a cobertura nacional com documentação e fontes verificáveis.
2. Declarar e validar a classificação metodológica dos indicadores.
3. Testar fluxos de backup, exclusão, recuperação e integridade referencial em cenários extremos.
4. Auditar acessibilidade, navegação por teclado, contraste e experiência em telas pequenas.
5. Testar instalação e execução em aparelhos Android reais.
6. Reconciliar e testar as regras individuais dos 11 componentes na Versão-Mestre ICEH 1.0 antes de liberar qualquer cálculo final.
7. Avaliar sincronização e autenticação apenas com projeto de segurança, privacidade e governança de dados.

---

**GENIALIDADE PRODUÇÕES**  
“Do simples ao mágico, do mágico à própria genialidade.”


## GENIALIDADE IA — projeto futuro bloqueado

A GENIALIDADE IA permanece no planejamento do Projeto Integrado GENIALIDADE PRODUÇÕES. O aplicativo exibe apenas um cartão informativo para registrar a existência do projeto e seu estado futuro.

**Estado atual:** bloqueado. A interface não oferece conversa ativa nem captura de voz. O cliente de chat não é carregado nem incluído no pacote PWA; o service worker não o pré-carrega. O endpoint de prévia responde com indisponibilidade mesmo que flags ou chaves venham a ser configuradas, sem executar inferência, consumir limites ou chamar provedores externos.

A reavaliação futura depende de orçamento aprovado, avaliação documentada de custos, privacidade e segurança, testes separados e autorização expressa. Nenhum plano pago, crédito ou serviço externo será ativado automaticamente.

O código de referência do futuro módulo é mantido isolado para eventual reavaliação; sua presença no repositório não significa que esteja disponível ou em execução.


## GENIALIDADE SYSTEM — arquitetura em desenvolvimento

**Identificação:** GENIALIDADE SYSTEM — *System of Intelligence, Security & Technology*.  
**Diretriz:** *Advanced Intelligent Security Architecture*.  
**Marca institucional:** GENIALIDADE PRODUÇÕES permanece como marca mãe e organização do aplicativo.

O aplicativo apresenta uma área informativa para registrar o trabalho em desenvolvimento. A página descreve as frentes arquiteturais abaixo, mas não ativa funcionalidades, não executa modelos, não inicia automações e não chama serviços externos.

Frentes em estudo e planejamento:
- **Machine Learning:** arquitetura, governança dos dados e critérios de validação.
- **Intelligent Data Analysis:** análise de dados, evidências, rastreabilidade e lacunas.
- **Advanced Decision-Making:** apoio à decisão com critérios transparentes e revisão humana.
- **Intelligent Automation:** mapeamento de automações futuras, sempre sujeitas a permissões e autorização.
- **Research & Innovation:** pesquisa e experimentação controlada.

Diretrizes permanentes de segurança e continuidade:
- autodiagnóstico independente, detecção de falhas e registros técnicos;
- captura de evidências somente mediante autorização, com controle de acesso e privacidade;
- classificação de incidentes e recuperação segura, sem sobrescrever dados originais;
- encaminhamento de incidentes e verificação da correção;
- preservação da continuidade do projeto e da integridade dos registros.

**Estado:** em desenvolvimento arquitetural. Recursos operacionais e serviços externos dependem de orçamento/investimento aprovado, análise de segurança e privacidade, testes e autorização expressa. Nenhum serviço pago, crédito ou execução automática será iniciado nesta etapa.

A **GENIALIDADE IA** continua como projeto futuro separado e bloqueado; não é sinônimo da arquitetura GENIALIDADE SYSTEM.
