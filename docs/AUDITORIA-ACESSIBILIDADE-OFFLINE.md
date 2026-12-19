# Auditoria técnica — acessibilidade e funcionamento offline

**Projeto:** GENIALIDADE PRODUÇÕES — Calculadora das Consequências e Causalidade · ICEH · Painel Integrado  
**Data:** 18/12/2026  
**Base examinada:** branch `tests/backup-validation-isolation`, commit `6803ca3d771f843621886f073289bcba06c39365`  
**Escopo:** inspeção estática de `index.html`, `app.js`, `style.css`, `sw.js`, `manifest.webmanifest`, `tests/accessibility.test.js` e `README.md`; conferência do GitHub Actions.

## 1. Resultado verificável da automação

A execução GitHub Actions **#68** (run ID `50412663429`) terminou com sucesso no commit examinado. O job `integrity` concluiu as etapas de verificação de sintaxe e testes isolados. Resultado do TAP: **51 testes, 51 aprovados, 0 falhas, 0 ignorados**.

Isso comprova as verificações automatizadas executadas nesse commit. Não comprova, por si só, compatibilidade universal, experiência visual em aparelho real, conformidade WCAG completa ou operação offline em todos os cenários.

## 2. Acessibilidade — pontos já implementados

- Documento declara `lang="pt-BR"`.
- Navegação principal tem nome acessível, associações `aria-controls` e estado `aria-current`.
- Mudança de seção atualiza o estado da navegação e move o foco para o título da seção.
- Campos estáticos estão associados a rótulos ou nomes ARIA.
- Há regiões de status para mensagens do aplicativo e do backup.
- Há estilos de foco visível para botões, links e campos.
- O seletor de arquivo mantém acesso por teclado e foco visível.
- A interface respeita `prefers-reduced-motion`.

## 3. Acessibilidade — validações ainda pendentes

1. Executar avaliação manual com TalkBack no Android e pelo menos um leitor de tela em desktop.
2. Percorrer todos os fluxos apenas com teclado: navegação, filtros, detalhes, formulários, backup e ações dinâmicas.
3. Medir contraste real de textos, estados, bordas e controles segundo WCAG 2.2 AA; atenção especial a textos pequenos e tons secundários.
4. Verificar ampliação/reflow, orientação, zoom, alvos de toque e telas estreitas em aparelhos reais.
5. Conferir anúncios de conteúdo dinâmico, mensagens de erro, confirmação de exclusão e retorno de foco após abrir/fechar detalhes.
6. Adicionar testes automatizados com ferramenta de auditoria DOM quando houver ambiente de navegador adequado. Os testes atuais são verificações estáticas por padrões de código e não substituem essa etapa.

**Status:** acessibilidade parcialmente coberta por testes estáticos; auditoria assistiva e validação em dispositivos ainda não concluídas.

## 4. Funcionamento offline — comportamento identificado

O manifesto declara a aplicação como PWA, com escopo relativo e modo standalone. O service worker:

- pré-armazena o shell da aplicação durante a instalação, usando `cache.addAll`;
- ativa a nova versão e solicita controle das páginas abertas;
- tenta buscar primeiro navegações e recursos HTML/JS/CSS/manifest;
- atualiza o cache quando recebe resposta bem-sucedida;
- tenta servir cópia em cache quando ocorre falha de rede;
- utiliza cache para outros recursos GET da mesma origem.

O comportamento é compatível com recuperação offline **depois de uma instalação e de um carregamento inicial bem-sucedidos**, desde que os recursos necessários tenham sido armazenados. O armazenamento dos registros permanece local no navegador/aparelho.

## 5. Offline — limites e testes necessários

- A primeira visita exige conexão; o cache não pode ser presumido antes da instalação bem-sucedida do service worker.
- `cache.addAll` faz a instalação depender do êxito dos recursos listados. Testar falha parcial de rede durante a instalação e recuperação na próxima tentativa.
- Testar modo avião após abrir online, recarregar, navegar por todas as seções, abrir detalhes do catálogo, criar/editar registros e exportar backup.
- Testar atualização de versão com cache antigo, atualização interrompida e recuperação após fechar/reabrir o navegador.
- Confirmar que falhas de rede e respostas HTTP não bem-sucedidas produzem mensagens compreensíveis, sem tela vazia ou perda de registros.
- Confirmar comportamento em armazenamento cheio, limpeza de dados do navegador e reinstalação. A limpeza dos dados locais pode apagar registros; exportar backup continua necessário.
- Não há sincronização em nuvem nesta versão. Um registro salvo em um aparelho não aparece automaticamente em outro.

**Status:** estratégia de cache implementada por inspeção de código; teste de rede real/offline e inspeção visual independente ainda pendentes.

## 6. ICEH — preservação metodológica

Esta auditoria não altera catálogo, planilhas, dados originais, parâmetros, fórmulas ou pesos. A estrutura apresentada no aplicativo continua sendo:

`ICEH = 0,5R + 0,5F`

A pontuação final permanece bloqueada até recuperação e reconciliação da tabela-mestre oficial. Dados ausentes não são convertidos em zero. O ICEH permanece distinto do projeto Índice da Maldade. Qualquer futura alteração metodológica exige documentação, evidência, revisão e aprovação próprias.

## 7. Ordem recomendada de continuidade

1. Criar testes automatizados específicos do service worker (instalação, atualização, cache, fallback e falhas).
2. Fazer teste offline real em Android e navegador desktop.
3. Fazer avaliação manual com TalkBack e teclado.
4. Medir contraste e corrigir somente após registrar as medições e preservar a identidade visual.
5. Registrar resultados, evidências, limitações e pendências por versão.
6. Só então considerar a revisão pronta para aprovação.

## 8. Decisão desta revisão

A revisão permanece isolada na branch e no pull request existentes. **Não fazer merge para `main` nem declarar validação final** até concluir os testes reais e a conferência adequada. Esta documentação registra o estado observado e não substitui a inspeção visual no celular.
