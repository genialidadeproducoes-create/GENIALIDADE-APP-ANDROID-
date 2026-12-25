# Publicação do PWA no Cloudflare Pages

**Rechecagem de configuração:** 25/12/2026 04:02 UTC (Celular 2)  
**Escopo:** leitura da configuração do projeto Cloudflare Pages e dos deploys recentes. Nenhuma configuração de produção foi alterada nesta auditoria.

## Configuração confirmada na conta

| Campo | Estado observado em 25/12/2026 |
|---|---|
| Projeto Cloudflare Pages | `genialidade-producoes-app` — criado |
| Repositório Git conectado | `genialidadeproducoes-create/GENIALIDADE-APP-ANDROID-` |
| Framework preset | None |
| Branch configurada no campo de produção | `tests/backup-validation-isolation` |
| Build command | `npm run build:web` |
| Diretório de saída | `www` |
| Diretório raiz | raiz do repositório |
| Subdomínio do projeto | `genialidade-producoes-app.pages.dev` |

O comando de build precisa copiar todos os módulos efetivamente carregados pelo `index.html` e pelo service worker. A configuração observada usa `npm run build:web`; a verificação da candidata deve confirmar que os arquivos listados no service worker existem dentro de `www/`.

## Implantação observada na auditoria original (20/12/2026)

A implantação mais recente consultada nesta auditoria foi:

- Ambiente: **preview**.
- URL: https://9b748458.genialidade-producoes-app.pages.dev
- Branch de origem: `feat/read-only-diagnostics-first-layer-v3`.
- Commit: `6e59033d3577cc69af0b9b2988e92e80ab4637d9`.
- Etapa final: `deploy — success`.
- Momento registrado pela API: 20/12/2026 14:40:20 UTC.

Na auditoria original de 20/12/2026, a amostra recente observada era composta por previews. A rechecagem direta de 25/12/2026 abaixo agora confirma separadamente o deployment canônico de produção e o preview mais recente. Um endereço `.pages.dev` de preview não deve ser divulgado como versão de produção.

## Divergência operacional que permanece aberta

O campo da branch de produção na configuração Cloudflare está em `tests/backup-validation-isolation`, enquanto a documentação anterior previa `main` depois da revisão e integração das alterações. Isso é uma divergência real entre o plano documentado e a configuração observada.

A branch de testes não deve ser promovida silenciosamente. Alterar o campo de produção pode iniciar uma implantação pública e substituir a versão servida no endereço principal. Por segurança, esta atualização apenas registra a divergência; não altera a branch, não publica nem modifica o projeto Cloudflare.

**Critério para encerrar:** revisar e aprovar a versão candidata; confirmar a branch que deve ser a fonte de produção; alterar a configuração somente com autorização; aguardar o deploy de produção terminar com sucesso; testar a URL canônica em desktop e Android, navegação, instalação PWA, atualização do service worker, funcionamento offline após primeiro carregamento e backup/restauração.

## Sequência segura de publicação

1. Usar branches de funcionalidade e PRs para revisão.
2. Confirmar testes de sintaxe, testes unitários, auditoria de catálogo e build antes de promover uma candidata.
3. Manter deploys de branches de trabalho como preview.
4. Após revisão e aprovação, definir explicitamente a branch de produção.
5. Confirmar o ambiente `production` e o commit efetivamente publicado; não confundir sucesso de preview com publicação de produção.
6. Testar a URL pública em Android e desktop, incluindo instalação PWA, recarga, navegação offline após o primeiro carregamento, exportação/importação de backup e preservação dos dados locais.

## Limites e privacidade

- O aplicativo armazena os registros localmente no navegador/aparelho.
- Hospedar a interface no Cloudflare Pages **não** cria sincronização em nuvem, banco remoto, contas ou controle de acesso por perfil.
- Não inserir tokens, senhas, chaves privadas ou dados pessoais em arquivos versionados.
- A publicação web não equivale a validar um APK de produção nem substitui testes em aparelhos Android reais.
- A existência de um deploy bem-sucedido não certifica a integridade metodológica dos dados históricos ou libera pontuação ICEH.

## Estado

- Projeto Cloudflare Pages: **criado e conectado**.
- Build e diretório de saída: **configurados**.
- Preview atual da branch do PR EVD–AGENTE: **build e deploy concluídos com sucesso em 25/12/2026 04:09:25 UTC**, no commit `99e1532514ab7be4472498e1082fb989eb0df1e9`.
- Produção: **existe e está implantada**, mas ainda aponta para o commit antigo `d0829a19ce7e0707733d29874d0de994cb0766c4` da branch de testes.
- Produção com as mudanças recentes do Celular 2: **não publicada nem certificada**.
- Branch de produção configurada: **divergente do plano anterior; decisão pendente**.
- Mudança de configuração ou publicação de produção nesta rechecagem: **não executada**.

## Rechecagem direta da configuração e dos deployments — 25/12/2026 (Celular 2)

A API do Cloudflare foi consultada novamente em leitura, incluindo o objeto do projeto, o deployment canônico de produção e a lista de previews.

### Configuração atual confirmada
- Projeto: `genialidade-producoes-app`.
- Repositório: `genialidadeproducoes-create/GENIALIDADE-APP-ANDROID-`.
- Branch configurada para produção: `tests/backup-validation-isolation`.
- Preview: habilitado para todas as branches (`preview_branch_includes: ["*"]`).
- Build: `npm run build:web`; saída: `www`; raiz: `/`.
- Domínio registrado no projeto: `genialidade-producoes-app.pages.dev`.
- Deployments de produção e preview habilitados; comentários automáticos em PR desabilitados.

### Preview mais recente — 25/12/2026 04:09:25 UTC
- Ambiente: `preview`.
- URL: https://90a09dbe.genialidade-producoes-app.pages.dev
- Branch: `feat/evidence-agent-association-gate-v1`.
- Commit: `99e1532514ab7be4472498e1082fb989eb0df1e9`.
- Etapas `queued`, `initialize`, `clone_repo`, `build` e `deploy`: todas com status `success`.
- Deploy registrado em 25/12/2026 às 04:09:25 UTC.
- Alias da branch: https://feat-evidence-agent-associat.genialidade-producoes-app.pages.dev

O deployment anterior `822e240e` (commit `0c9b008ff97c1dba5b70172ef1e0430299fc4a15`) foi sucedido pelo deployment atual; não é mais a Preview mais recente.

### Deployment canônico de produção confirmado
- Ambiente: `production`.
- Deployment ID: `5c0479d3-dcb2-42f9-8101-72ff9891ef0b`.
- URL do deployment: https://5c0479d3.genialidade-producoes-app.pages.dev
- Branch de origem: `tests/backup-validation-isolation`.
- Commit publicado: `d0829a19ce7e0707733d29874d0de994cb0766c4`.
- Mensagem do commit: `ci: valida módulo de referência monetária no build`.
- Criado em 19/12/2026 às 00:26:53 UTC; etapa final `deploy` concluída com sucesso às 00:27:23 UTC.

### Interpretação e critério de encerramento
A produção **existe**, mas está na branch de testes e não contém as alterações recentes verificadas na Preview do Celular 2. O sucesso do deploy de produção de 19/12 não certifica os recursos ICEH atuais, os dados históricos, o APK ou os testes físicos. O Preview atual também não deve ser divulgado como versão oficial de produção.

A divergência de branch permanece aberta. Não alterei configuração, variáveis, domínio, secrets, branch de produção ou deployment. A promoção só deve ocorrer após revisão independente, integração aprovada, confirmação da branch de destino e autorização expressa; depois, ainda será necessário executar a verificação funcional em navegador e Android real.
