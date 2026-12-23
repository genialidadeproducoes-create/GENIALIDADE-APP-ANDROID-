# Auditoria de reprodutibilidade das dependências — 22/12/2026

## Escopo e base observada
Auditoria somente leitura da branch `audit/iceh-reproducible-builds-2026-12-22`.
Arquivo examinado: `package.json` (blob SHA `e0fdbdf4cd4b6ba810a9ab7338620a9e5a662e72`).

## Achados verificáveis
1. `package.json` declara intervalos semver com caret para:
   - `@capacitor/android: ^8.7.1`
   - `@capacitor/core: ^8.7.1`
   - `@capacitor/cli: ^8.7.1`
2. Não foi localizado `package-lock.json`, `pnpm-lock.yaml` ou `yarn.lock` na raiz dessa branch.
3. Sem lockfile versionado, a resolução transitiva pode variar entre execuções; os intervalos caret também permitem atualizações compatíveis dentro do major. Assim, o manifesto isolado não fixa uma árvore de dependências reproduzível.
4. Não foi possível confirmar, nesta auditoria, a execução identificada pelo usuário como #974 nem inspecionar os comandos efetivos do workflow. Esse ponto permanece explicitamente não verificado; não atribuir causa à execução #974 sem seus logs e metadados.

## Próximas verificações obrigatórias
- Identificar o run ID/URL correspondente à execução #974 e capturar status, commit, workflow, tentativa, jobs, steps e logs.
- Inspecionar todos os workflows que instalam dependências e confirmar se usam `npm ci` ou instalação não bloqueada.
- Verificar versão do Node/npm e configuração de cache; evitar cache que substitua a autoridade do lockfile.
- Gerar/validar lockfile com a versão de npm definida pelo projeto, revisar o diff da árvore resolvida e confirmar integridade/ausência de dependências inesperadas.
- Em branch isolada, executar instalação limpa com `npm ci`, testes, auditorias e builds; repetir em ambiente limpo para comparar os resultados e hashes dos artefatos.
- Só considerar a correção reprodutível depois de duas execuções limpas equivalentes e revisão do diff.

## Salvaguardas
- Nenhum arquivo de dependência foi alterado nesta auditoria.
- Nenhuma instalação, build, alteração de código de produto ou atualização automática foi executada.
- Nenhum XLSX original, fórmula, peso, dado histórico ou score ICEH foi alterado/liberado.
- Nenhuma PR foi mesclada; nenhuma implantação Cloudflare de produção foi realizada.
- APK Debug não deve ser distribuído publicamente nem apresentado como Release assinado.
