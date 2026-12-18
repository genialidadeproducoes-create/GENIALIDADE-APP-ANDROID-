# Publicação do PWA no Cloudflare Pages

Este documento registra a configuração de implantação do aplicativo web. **A existência desta configuração não significa que um projeto Cloudflare Pages já tenha sido criado ou publicado.**

## Configuração de build

| Campo no Cloudflare Pages | Valor |
|---|---|
| Tipo de projeto | Pages |
| Integração | GitHub |
| Repositório | `genialidadeproducoes-create/GENIALIDADE-APP-ANDROID-` |
| Framework preset | None |
| Production branch (após integração do PR #3) | `main` |
| Build command | `npm run build:web` |
| Build output directory | `www` |
| Root directory | raiz do repositório (vazio) |

O comando copia os arquivos web necessários para `www/`, incluindo os módulos de validação de backup, formato e segurança do armazenamento. Não usar o comando antigo de build que omite esses três módulos.

## Sequência segura de publicação

1. Antes da integração do PR #3, usar `tests/backup-validation-isolation` apenas como **preview**, se for necessário validar a versão candidata.
2. Não promover essa branch a produção enquanto o PR #3 estiver aberto e em revisão.
3. Após revisão e integração autorizada do PR #3, configurar `main` como branch de produção.
4. Confirmar que o deploy terminou com sucesso e testar a URL pública em Android e desktop.
5. Testar instalação PWA, recarga, navegação offline após o primeiro carregamento, exportação/importação de backup e preservação dos dados locais.

## Limites e privacidade

- O aplicativo atual armazena os registros localmente no navegador/aparelho.
- Hospedar a interface no Cloudflare Pages **não** cria sincronização em nuvem, banco remoto, contas ou controle de acesso por perfil.
- Não inserir tokens, senhas, chaves privadas ou dados pessoais em arquivos versionados.
- O ICEH não deve produzir pontuação oficial enquanto a tabela-mestre não estiver reconciliada e aprovada.
- A publicação web não substitui a validação do APK em aparelhos Android reais.

## Estado registrado

- Build configurado no código: `npm run build:web` → `www`.
- Branch candidata: `tests/backup-validation-isolation`.
- PR #3: aberto, em rascunho, ainda não integrado.
- Projeto Cloudflare Pages e URL de produção: **pendentes de criação/validação na conta Cloudflare**.
