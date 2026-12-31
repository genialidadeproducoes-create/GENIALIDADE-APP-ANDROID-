# Adaptação da instalação PWA — GENIALIDADE ICEH

## Objetivo

Reutilizar o padrão de instalação web/PWA observado no GENIALIDADE-PRATA, mantendo o ICEH como aplicação independente, com identidade, repositório, dados, cinco abas e identificador Android próprios.

## Estado de partida verificado

- O ICEH já possui `manifest.webmanifest`, `sw.js` e cache offline.
- O service worker já é registrado por `app.js`.
- O manifesto já declara `GENIALIDADE ICEH` e modo `standalone`.
- A interface não apresentava um fluxo próprio e explícito para solicitar a instalação PWA.
- O aplicativo Android nativo/Capacitor continua sendo uma trilha distinta; PWA não é APK e não substitui o identificador `br.com.genialidadeproducoes.projetointegrado`.

## Adaptação proposta nesta branch

1. Adicionar botão acessível “Instalar GENIALIDADE ICEH”.
2. Usar `beforeinstallprompt` quando o navegador disponibilizar o prompt nativo.
3. Tratar aceitação, recusa e evento `appinstalled` sem declarar instalação antes da confirmação do navegador.
4. Oferecer instruções manuais para Chrome/Android e Safari/iOS quando o prompt programático não estiver disponível.
5. Ocultar a ação de instalação quando o app já estiver em modo standalone.
6. Incluir o módulo e os ícones no build web e no cache offline, com nova chave de cache.\n7. Restringir a limpeza de caches antigos ao prefixo exclusivo do ICEH, preservando caches de outros aplicativos no mesmo domínio.
7. Manter HTTPS como requisito de hospedagem e não alterar a configuração Cloudflare nesta etapa.

## Testes automatizados adicionados\n\n- Contrato do manifesto, identidade e ícones gerados.\n- Presença do módulo no HTML, build e cache offline.\n- Simulação do fallback manual, prompt nativo aceito e evento de instalação concluída.\n- Verificação de que a limpeza do service worker não remove caches de outros aplicativos.\n\n## Limitações e condições

- O botão não força o navegador a instalar. A disponibilidade do prompt depende do navegador, da plataforma e dos critérios de instalação PWA.
- A instalação PWA não gera APK, não assina pacote Android e não prova compatibilidade de atualização nativa.
- Ícones, manifesto, escopo, MIME types, HTTPS e service worker precisam ser conferidos no deployment de preview.
- Os dados locais continuam sujeitos às regras de armazenamento existentes; PWA não cria sincronização ou backup automático.
- Não houve publicação, alteração de produção, mudança de domínio ou mudança de configuração Cloudflare.

## Validação obrigatória

- CI: sintaxe, testes de integridade e conferência do build web.
- Navegador: Chrome Android, instalação por prompt quando disponível e fallback pelo menu.
- iOS/Safari: instrução manual “Adicionar à Tela de Início”.
- Pós-instalação: abrir em standalone, navegar pelas cinco abas e confirmar que o app não cria uma segunda identidade.
- Persistência: criar dados de teste, fechar/reabrir e confirmar armazenamento local.
- Offline: carregar uma vez online, ativar modo avião e conferir shell e recursos locais.
- Atualização: validar troca de cache sem apagar os dados locais.
- Separadamente, continuar os testes Android 13/Capacitor e a trilha de APK Release assinada.

Cada cenário deve ser registrado como aprovado, reprovado, bloqueado ou não executado. Não executado não é aprovado.

## Matriz de validação

| Verificação | Estado |
|---|---|
| Contrato do manifesto e identidade ICEH | Coberto por teste automatizado; CI final pendente |
| Fallback de instrução manual | Coberto por simulação automatizada; CI final pendente |
| Prompt nativo e resposta de aceite | Coberto por simulação automatizada; CI final pendente |
| Evento de instalação concluída | Coberto por simulação automatizada; CI final pendente |
| Isolamento dos caches de outros aplicativos | Coberto por teste de contrato; CI final pendente |
| Build web e integridade dos ativos | CI final pendente |
| Preview HTTPS publicado | Não executado |
| Instalação em Android 13 físico | Não executado |
| Navegação nas cinco abas após instalar | Não executado |
| Persistência após reinício | Não executado |
| Funcionamento offline em modo instalado | Não executado |
| Atualização do cache sem perda de dados | Não executado |

Nenhum item marcado como “não executado” deve ser interpretado como aprovado.
