# GENIALIDADE PRODUÇÕES — Projeto Integrado

**Aplicativo:** Calculadora das Consequências e Causalidade · ICEH · Painel Integrado  
**Versão da interface:** 35  
**Lema:** “Do simples ao mágico, do mágico à própria genialidade.”  
**Autoria:** Adriano Gomes da Silva

Este repositório contém a aplicação web progressiva (PWA) e a configuração para gerar um APK Android de depuração usando Capacitor. A interface foi concebida para ser simples; isso não reduz as exigências de rastreabilidade, validação metodológica e integridade dos dados.

## Acessar e instalar

- **Aplicativo publicado:** https://genialidadeproducoes-create.github.io/GENIALIDADE-APP-ANDROID-/
- **Código-fonte:** https://github.com/genialidadeproducoes-create/GENIALIDADE-APP-ANDROID-

No Android, abra o endereço publicado no Chrome e use o menu do navegador para instalar o aplicativo ou adicioná-lo à tela inicial. A disponibilidade da opção pode variar conforme navegador e dispositivo.

## Módulos

- **Catálogo histórico:** consulta de acontecimentos e informações documentais disponíveis.
- **Calculadora das Consequências e Causalidade:** organização de eventos, causas, impactos, avaliações e evidências.
- **Fichas nacionais:** registro separado por acontecimento e país, sem presumir que o período global seja o período nacional.
- **Catálogo histórico e fichas nacionais:** investigação por acontecimento e país, preservando períodos e contextos próprios.
- **Registro estruturado de evidências:** afirmações documentais vinculadas a fontes e localizadores verificáveis.
- **Casos de consequências:** classificação de acontecimentos humanos, naturais e mistos, com campos para danos, perdas, custos, distribuição e incertezas.
- **Grafo causal:** cadastro de agentes e relações muitos-para-muitos com papel explícito e evidência de suporte.
- **Indicadores rastreáveis:** valor, unidade, período, método, fonte e evidência vinculada.
- **Integridade operacional:** registro local de incidentes e trilha de alterações, com limites de auditoria declarados.
- **Entradas candidatas ICEH:** cadastro separado dos 11 componentes, sempre pendentes até validação formal.
- **Painel Integrado:** acompanhamento de registros, cobertura e pendências metodológicas; bloqueia pontuação quando faltam evidências ou aprovações.
- **Backup:** exportação e importação de dados locais em JSON, com verificações de estrutura, identificadores e vínculos entre registros.

O projeto integrado reúne a Calculadora, o ICEH e o Painel como módulos relacionados. O **Índice da Maldade** é um projeto distinto e não deve ser confundido com o ICEH.

## Publicação e resiliência

O service worker atualiza os arquivos após respostas bem-sucedidas e, quando uma navegação recebe erro HTTP ou falha de rede, tenta apresentar a cópia local do `index.html` já armazenada. Esse recurso ajuda instalações que já carregaram o aplicativo; não substitui a correção de um endereço de publicação indisponível na primeira visita.

## Metodologia e integridade

- Ausência de dado significa **desconhecido**, nunca zero.
- Não preencher lacunas com números, datas, pesos ou parâmetros inventados.
- Indicadores devem manter fonte, período, unidade, método, classificação metodológica e limitações explícitas.
- Moedas de referência globais: USD e EUR; BRL é exibido como referência complementar. A moeda original (JPY, HKD e demais moedas locais) nunca é apagada.
- Conversão monetária exige taxa compatível com a data/período, fonte e método registrados. Não usar câmbio atual para converter danos históricos nem converter orçamento plurianual por uma taxa de um único trimestre.
- Classificações permitidas no catálogo: `observado`, `derivado`, `estimativa` e `proxy`; a classificação não substitui a análise de causalidade.
- Separar observação, cálculo derivado, estimativa/proxy, correlação, hipótese causal e atribuição.
- Evitar dupla contagem de danos e perdas.
- Não calcular o score final do ICEH antes da recuperação e reconciliação da tabela-mestre oficial.
- Cada afirmação documental deve apontar para uma fonte e um localizador. Cada entrada ICEH exige fonte, evidência, unidade, período, método e versão de normalização.
- As entradas novas dos 11 componentes começam como pendentes; a interface não concede aprovação metodológica nem altera pesos.
- O registro de auditoria desta versão é local ao aparelho; não é imutável e não equivale a autenticação multiusuário.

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

Na auditoria estrita do catálogo no commit `015b4109934c3bf1f61a2796d679484134758539` (18/12/2026), foram identificadas 89 combinações acontecimento-país com ao menos um indicador, sem fichas nacionais ausentes. O catálogo continha 347 indicadores: 192 `observado`, 121 `derivado` e 34 `estimativa`. A auditoria encontrou zero metadados obrigatórios ausentes, zero valores não numéricos, zero URLs de fonte inválidas, zero classificações inválidas, zero chaves nacionais órfãs, zero fichas sem indicadores, zero coleções malformadas, zero países duplicados e zero medições duplicadas segundo a assinatura nome/unidade/período/fonte/URL. As 89 fichas ainda têm lacunas em uma ou mais das sete dimensões; nenhuma ficha cobria todas as dimensões detectadas. Cobertura nominal detectada: macroeconomia 79,8% (71/89); emprego/renda 49,4% (44/89); comércio 49,4% (44/89); financeiro 28,1% (25/89); social/humano 20,2% (18/89); custos/danos 5,6% (5/89); recuperação 5,6% (5/89). A classificação por dimensão é heurística, baseada em padrões nos nomes dos indicadores; ausência de correspondência significa pendência de classificação/registro, não ausência comprovada do impacto. Esses percentuais medem presença nominal de indicadores, não intensidade do dano, e não representam um ICEH calculado. Na crise de 2008, 31 das 32 economias têm pares anuais WDI completos de exportações e importações de bens e serviços em 2009; para a China, os valores anuais não estão disponíveis na tabela consultada, permanecendo a observação interanual de exportações de maio de 2009. Os indicadores de recuperação incluem no Japão orçamento de reconstrução em duas fases, moradias públicas concluídas, estradas abertas, instalações pesqueiras em operação, fluxo de visitantes de Fukushima, restrições de importação remanescentes e área ainda sob ordens de evacuação; para a Turquia incluem unidades independentes entregues e sua discriminação em residenciais, rurais e comerciais. Contagens e subcomponentes não devem ser somados duas vezes; orçamentos, entregas físicas e dano direto são categorias distintas. As medidas de resgate anunciadas em 2008 permanecem na dimensão financeira como compromissos, não como custos realizados. O Painel e a auditoria usam os mesmos critérios das sete dimensões, definidos uma vez no catálogo. Esses percentuais mostram presença de indicadores reconhecidos, não intensidade do dano, e não representam um ICEH calculado. Ausência de correspondência significa pendência de classificação/registro, não ausência comprovada de impacto.

## Automação do GitHub

Os workflows em `.github/workflows/` executam tarefas no GitHub Actions:

- **Publicar aplicativo GENIALIDADE:** publica a versão do repositório no GitHub Pages após alterações na branch principal.
- **Compilar e disponibilizar APK Android:** compila um APK de depuração quando arquivos relevantes do aplicativo mudam ou quando o workflow é iniciado manualmente; também publica diagnóstico de dependências npm.
- **Empacotar projeto em ZIP:** gera um arquivo ZIP do código versionado após alterações na branch principal ou execução manual.
- **Auditar cobertura nacional do catálogo:** gera um relatório detalhado de cobertura e pendências por acontecimento e país.

Consulte a aba **Actions** do repositório para verificar o resultado de cada execução e baixar os artefatos enquanto estiverem disponíveis. Um workflow concluído com sucesso confirma aquela etapa automatizada; não substitui testes de instalação, acessibilidade, segurança e uso real.

## Testes automatizados

Execute `npm run check:syntax` para verificar a sintaxe e `npm run test:unit` para executar os testes isolados de formato, importação, exportação, integridade de backup e acessibilidade. O workflow **Testes de integridade do aplicativo** roda essas verificações no GitHub Actions quando os arquivos relacionados são alterados. A compilação Android também executa a mesma suíte antes de gerar o APK, e os gatilhos incluem os módulos de formato e segurança do armazenamento, além dos arquivos de teste. Cada execução também publica um artefato TAP de fácil leitura por 30 dias, inclusive em caso de falha.

A suíte contém 51 testes automatizados: 11 de integridade estrutural, 16 de formato, ciclo JSON e integração de backup, 13 de persistência local e 11 de acessibilidade. Os testes de integridade cobrem coleções, identificadores únicos, relações com acontecimentos, vínculos das fichas nacionais ao catálogo e preservação do objeto de entrada. Os testes de armazenamento simulam acesso bloqueado à API local, leitura bloqueada, JSON corrompido, validação rejeitada, falha de gravação e restauração do último snapshot válido sem escrever sobre a cópia original. Eles não calculam o ICEH nem substituem a validação documental da tabela-mestre.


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
6. Recuperar e reconciliar a tabela-mestre ICEH antes de qualquer cálculo final.
7. Avaliar sincronização e autenticação apenas com projeto de segurança, privacidade e governança de dados.

---

**GENIALIDADE PRODUÇÕES**  
“Do simples ao mágico, do mágico à própria genialidade.”
