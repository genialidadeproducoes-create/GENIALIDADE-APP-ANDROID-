# Publicação do PWA no Cloudflare Pages

**Auditoria de configuração:** 20/12/2026  
**Escopo:** leitura da configuração do projeto Cloudflare Pages e dos deploys recentes. Nenhuma configuração de produção foi alterada nesta auditoria.

## Configuração confirmada na conta

| Campo | Estado observado em 20/12/2026 |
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

## Última implantação observada

A implantação mais recente consultada nesta auditoria foi:

- Ambiente: **preview**.
- URL: https://9b748458.genialidade-producoes-app.pages.dev
- Branch de origem: `feat/read-only-diagnostics-first-layer-v3`.
- Commit: `6e59033d3577cc69af0b9b2988e92e80ab4637d9`.
- Etapa final: `deploy — success`.
- Momento registrado pela API: 20/12/2026 14:40:20 UTC.

O projeto e o preview estão confirmados. A amostra dos 20 deploys mais recentes consultada nesta auditoria contém ambientes preview; portanto, este registro **não certifica uma implantação de produção atual**. Um endereço `.pages.dev` de preview não deve ser divulgado como versão de produção.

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
- Preview recente da candidata de autodiagnóstico: **deploy concluído com sucesso**.
- Branch de produção configurada: **divergente do plano anterior; decisão pendente**.
- Produção pública: **não certificada por esta auditoria**.
- Mudança de configuração ou publicação de produção: **não executada**.
