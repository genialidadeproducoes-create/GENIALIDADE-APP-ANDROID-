# Auditoria da cadeia de dependências ICEH — 22/12/2026

## Escopo e salvaguardas

Revisão de leitura dos repositórios `GENIALIDADE-PROJETO-INTEGRADO` e `GENIALIDADE-APP-ANDROID-`, PRs #17, #39 e #40, diffs, commits-base, workflows, resultados CI, comentários de revisão, artefatos e estado do Pages.

Esta revisão não aprova metodologia, não libera score e não autoriza merge, release ou publicação de produção. Nenhum XLSX original, fórmula, dado histórico ou peso foi editado nesta auditoria.

## Relação correta das PRs

- **#17 — documentação/metodologia**, no repositório `GENIALIDADE-PROJETO-INTEGRADO`. É uma dependência documental e de critérios; não é uma base Git das PRs de aplicativo.
- **#39 — integração transacional**, no repositório `GENIALIDADE-APP-ANDROID-`. Sua base é a branch `feat/iceh-candidate-evidence-integration-v1` (PR #36). Head verificado: `463e6152fe1c23a1ddab288bc3a9befd5fc1f248`.
- **#40 — Tabela-Mestre no aplicativo**, no mesmo repositório Android. Sua descrição indica base sobre a branch da #39. A base SHA gravada na PR (#40) é anterior ao head atual da #39, mas a comparação de commits confirma que o head #40 contém o head #39 como ancestral: #39 → #40 está correto no grafo Git. A divergência de sete commits é a defasagem do SHA de base registrado na PR, não uma perda do histórico da #39.

A #17 deve ser reconciliada com o contrato metodológico consumido pelo app, mas não deve ser mesclada como se fosse uma dependência de código da #39/#40.

## Evidências automatizadas verificadas

Para o HEAD da #39:
- Integridade: run 50965021235 — sucesso.
- Concorrência real em Chromium/duas abas: run 50965021154 — sucesso.
- APK Debug: run 50965021286 — sucesso.

Para o HEAD da #40 (`87926ca82b3401371b4921444670375c1facabce`):
- Integridade: run 51050820332 — sucesso.
- Concorrência real em Chromium/duas abas: run 51050820344 — sucesso.
- APK Debug: run 51050820274 — sucesso.
- O fluxo Playwright executou o teste de navegador em duas páginas reais; isso não substitui instalação em Android físico.

## Achados técnicos que bloqueiam reprodutibilidade completa

1. **Lockfile ausente do repositório.** Não há `package-lock.json` versionado no HEAD #40. O workflow executa `npm install` e o lockfile resultante aparece apenas no artefato de diagnóstico. Assim, futuras execuções podem resolver dependências transitivas diferentes.
2. **Playwright sem versão travada.** O workflow de concorrência executa `npm install --no-save --no-package-lock playwright`; a versão da ferramenta de teste não está fixada no manifesto/lockfile.
3. **Ambiente parcialmente flutuante.** Node está especificado como major 22 e o runner como `ubuntu-latest`; essas referências não fixam uma imagem/patch imutável.
4. **Toolchain Android.** Os logs registram avisos de depreciação de `sdkmanager`, indicando migração para a Android CLI como tarefa separada.
5. **Auditoria npm.** Na execução verificada, a árvore completa reportou cinco vulnerabilidades HIGH, todas na árvore de desenvolvimento/build; `npm audit --omit=dev` reportou zero vulnerabilidades. A correção automática simulada não justifica um upgrade major forçado de Capacitor. Issue #41 acompanha esse hardening.

**Conclusão:** os builds e testes observados passaram, mas a construção ainda não é reproduzível de ponta a ponta. Não declarar o problema de dependências resolvido até versionar um lockfile auditado, trocar para `npm ci`, fixar a ferramenta Playwright e repetir build/testes no novo HEAD.

## Achados metodológicos e integridade do score

- O núcleo mantém R1–R5 com peso total de 10% por componente e F1–F6 com peso total exato de 1/12 por componente.
- A fórmula continua `ICEH = 0,5R + 0,5F`.
- A Tabela-Mestre mantém valores candidatos e resultados históricos preliminares separados; os agregados R, F e ICEH permanecem `null` quando os gates não estão satisfeitos.
- A documentação associada à PR #17 registra a matriz dos onze componentes e fontes primárias, mas G1–G6 seguem incompletos. Para vários componentes ainda faltam decisões explícitas de definição, unidade, período, direção, limites, transformação/normalização e aprovação individual. Evidência externa recuperada não equivale a regra ICEH aprovada.
- Os requisitos do aplicativo de proveniência canônica por fonte/evidência permanecem bloqueadores quando IDs canônicos não estão vinculados e validados. Não preencher lacunas com identificadores aproximados ou valores sintéticos.

**Conclusão metodológica:** pontuação integral/ICEH* deve continuar bloqueada. A revisão feita nesta branch é técnica e metodológica assistida; não substitui a revisão independente por pessoa revisora sem participação na implementação e decisão formal do responsável metodológico.

## APK e validação humana

O artefato do run 51050820274 é `app-debug.apk`, pacote `br.com.genialidadeproducoes.projetointegrado`, versão 1.0, compileSdk 36, assinado com certificado Android Debug. SHA-256 do APK: `173bed292343f80f5a98005926a99fd6dd8af8a3289e80f23e3ce1d154be52fc`.

Compilação bem-sucedida não comprova instalação, abertura, persistência, acessibilidade, retomada offline ou execução no aparelho físico. Esses testes continuam pendentes, com registro do modelo do aparelho, versão Android, passos, logs e evidências sem dados pessoais.

## Cloudflare — estado consultado por API

Pages project `genialidade-producoes-app`:
- `production_branch`: `tests/backup-validation-isolation`.
- Production mais recente: deployment `5c0479d3-dcb2-42f9-8101-72ff9891ef0b`, commit `d0829a19ce7e0707733d29874d0de994cb0766c4`, sucesso.
- Preview do HEAD #40: `https://f4ee6371.genialidade-producoes-app.pages.dev`, sucesso.
- A branch isolada desta auditoria também gerou Preview `https://fb944e04.genialidade-producoes-app.pages.dev` para o mesmo commit-base. Nenhum deployment de produção foi solicitado ou executado nesta revisão.

## Decisão e próximos gates

- Manter PR #17, #39 e #40 abertas/em Draft; sem merge.
- Manter R1–R5, F1–F6, fórmula e históricos preservados; XLSX originais intactos.
- Não liberar pontuação integral e não promover Preview/Debug para produção/release.
- Resolver lockfile + `npm ci`, travar Playwright e fixar ambiente de build; auditar advisories e migrar SDK CLI separadamente.
- Reexecutar integridade, teste de concorrência, build web, APK, inspeção de artefatos e Preview no novo HEAD.
- Obter revisão técnica/metodológica independente e evidência de instalação/testes em Android físico antes de avaliar aprovação das PRs.
