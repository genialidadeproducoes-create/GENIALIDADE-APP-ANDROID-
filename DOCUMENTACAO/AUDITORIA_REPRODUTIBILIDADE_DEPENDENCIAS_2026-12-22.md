# Auditoria de reprodutibilidade das dependências — 22/12/2026

## Escopo e base observada
Auditoria somente leitura da branch `audit/iceh-reproducible-builds-2026-12-22`.
Arquivo examinado: `package.json` (blob SHA `e0fdbdf4cd4b6ba810a9ab7338620a9e5a662e72`).

## Achados verificáveis do manifesto
1. `package.json` declara intervalos semver com caret para:
   - `@capacitor/android: ^8.7.1`
   - `@capacitor/core: ^8.7.1`
   - `@capacitor/cli: ^8.7.1`
2. Não foi localizado lockfile versionado na raiz da branch auditada.
3. Sem lockfile versionado e instalação baseada em `npm install`, a resolução transitiva pode variar entre execuções. O manifesto isolado não fixa uma árvore de dependências reproduzível.

## Execução #974 — identificada e inspecionada
- Run ID: `51223661800`
- URL: https://github.com/genialidadeproducoes-create/GENIALIDADE-APP-ANDROID-/actions/runs/51223661800
- Workflow: `.github/workflows/build-android.yml` (workflow ID `458656069`)
- Evento: `pull_request`, PR #42.
- Branch: `feat/iceh-pages-apk-download-2026-12-22`.
- Commit de merge efetivamente compilado: `45671efdc885cd26dbc2ab1f22974a358f8310e3` (merge do HEAD `ed8ec11d8b2b890f2eb1144bb3f7407271596beb` com a base `ab5208e3446e234d3e9891cbb9106d4bd5bf243d`).
- Job `build-apk`, ID `158219599247`: concluído com sucesso; todos os steps listados concluíram com sucesso.
- Ambiente observado: Node `v22.24.0`, npm `10.9.9`, Java Temurin `21.0.13+2`.
- O workflow executa `npm install`, não `npm ci`.
- O log de instalação registra 92 pacotes adicionados e **5 vulnerabilidades de severidade alta** no resultado resumido do npm. Os relatórios detalhados de auditoria foram enviados no artefato `diagnostico-dependencias-npm`; os nomes, faixas afetadas e possibilidade de correção não foram confirmados nesta leitura de logs e não devem ser presumidos.
- O workflow executa testes de sintaxe, testes unitários de integridade/acessibilidade e auditoria do catálogo; esses steps terminaram com sucesso. Isso não substitui auditoria independente nem validação metodológica do ICEH.
- O build Android executou `assembleDebug` e terminou com `BUILD SUCCESSFUL`.
- O diagnóstico de assinatura confirma pacote `br.com.genialidadeproducoes.projetointegrado`, versão `1.0`, certificado `CN=Android Debug`; portanto, o artefato é **APK Debug**, não Release assinado para distribuição.
- O APK foi enviado como artefato Actions `genialidade-producoes-android-apk` (artifact ID `17617236371`, SHA-256 do arquivo compactado do artefato: `7c700940e3b2d6e9ff7fa6d2e8aa5dc0dd8685707f25e12f899500ca6a127916`). Isso não significa que esteja incorporado à pasta de downloads do site.
- O step de diagnóstico de dependências incluiu `package-lock.json` entre os arquivos enviados ao artefato. Isso evidencia a geração/uso de lockfile no workspace da execução, mas não sua inclusão versionada na branch. O artefato precisa ser inspecionado para confirmar o conteúdo e a proveniência exatos do lockfile.
- Artefatos Actions expiram em 30 dias, conforme metadados da execução.

## Conclusão técnica limitada
A execução #974 foi identificada e o pipeline concluiu com sucesso, mas não demonstrou instalação reproduzível: a etapa usa `npm install`, o lockfile não foi confirmado como versionado na branch, e o resumo do npm registrou cinco vulnerabilidades altas. Não atribuir essas vulnerabilidades a pacotes específicos sem ler o relatório detalhado. O sucesso de build comprova somente que o APK Debug foi produzido nessa execução.

## Próximas verificações obrigatórias
1. Inspecionar os artefatos `diagnostico-dependencias-npm` e `diagnostico-identidade-assinatura-android`; extrair o lockfile e os relatórios JSON para análise, sem publicar artefatos Debug como distribuição.
2. Mapear os workflows que instalam dependências e definir explicitamente versões de Node e npm compatíveis com o projeto.
3. Em branch isolada, revisar e versionar um lockfile apropriado; não atualizar versões transitivas ou corrigir vulnerabilidades automaticamente sem analisar impacto, compatibilidade e origem.
4. Substituir instalação não bloqueada por `npm ci` somente após o lockfile estar revisado e coerente com o manifesto.
5. Executar instalação limpa, testes, auditorias e builds em pelo menos duas execuções independentes; comparar versões resolvidas e hashes dos artefatos.
6. Preparar pipeline Release separado, com assinatura segura via segredos protegidos, sem expor chaves; validar APK Release em aparelho Android físico antes de qualquer distribuição.
7. Manter a PR #42 em Draft até que o binário esteja presente no Preview, verificado por hash e claramente identificado como Debug ou Release.

## Salvaguardas
- Nenhum arquivo de dependência foi alterado nesta atualização documental.
- Nenhuma instalação, build novo, atualização automática ou alteração de código de produto foi executada nesta atualização.
- Nenhum XLSX original, fórmula, peso, dado histórico ou score ICEH foi alterado/liberado.
- Nenhuma PR foi mesclada; nenhuma implantação Cloudflare de produção foi realizada.
- APK Debug não deve ser distribuído publicamente nem apresentado como Release assinado.


## Detalhamento do relatório npm audit da execução #974
A saída JSON resumida presente nos logs confirma:
- Auditoria completa da árvore instalada: 5 altas, 0 críticas, 0 moderadas e 0 baixas.
- Pacotes listados: `@capacitor/cli`, `native-run`, `plist`, `simple-plist` e `xcode`.
- Para `plist`, o relatório identifica GHSA-rwwr-mcmf-whxp (recursão não controlada no parser de binary property-list) e faixa afetada `<5.0.1`.
- A auditoria de dependências de produção (`npm audit --omit=dev`) registrou 0 vulnerabilidades.
- O npm indicou que a correção sugerida para os cinco itens passaria por alteração major de `@capacitor/cli`; isso não foi aplicado. Não executar `npm audit fix --force` sem análise de compatibilidade, testes e revisão do impacto no Capacitor.
- A classificação do relatório completo não deve ser confundida com exposição em runtime: a verificação `--omit=dev` foi limpa nesta execução, mas isso não substitui revisão de cadeia de build, proveniência e lockfile.



## Inspeção direta dos artefatos da execução #974
Os artefatos foram baixados e inspecionados, não apenas inferidos pelos logs.

### Lockfile temporário gerado no runner
- Arquivo: `package-lock.json`, presente no artefato `diagnostico-dependencias-npm`, mas não versionado na branch.
- SHA-256: `19d4e8639871bb3967e9793a830faeb9e3c08abed0cacee44d2f0743aa0b8f1f`.
- Tamanho: 40.130 bytes; `lockfileVersion: 3`.
- A seção raiz corresponde ao `package.json` examinado: nome `genialidade-projeto-integrado`, versão `1.0.1`, dependências diretas Capacitor Android/Core `^8.7.1` e CLI `^8.7.1`.
- Resolução observada no runner: `@capacitor/android 8.7.2`, `@capacitor/core 8.7.2`, `@capacitor/cli 8.7.2`.
- O arquivo demonstra uma resolução concreta daquela execução, mas não deve ser considerado lockfile aprovado até revisão do diff, proveniência, compatibilidade com a branch-base e execução independente com `npm ci`.

### Árvore de dependências e auditoria
- `plist 3.1.1`, `simple-plist 1.3.1`, `xcode 4.0.0` e `native-run 2.1.0` aparecem como dependências de desenvolvimento na árvore observada.
- `tar 8.1.12` aparece sob `@capacitor/cli 8.7.2`; o relatório de auditoria não o lista entre os cinco pacotes vulneráveis.
- O JSON de auditoria confirma 5 altas, 0 críticas, 0 moderadas e 0 baixas no conjunto completo. A vulnerabilidade diretamente descrita é GHSA-rwwr-mcmf-whxp em `plist` (<5.0.1), CVSS 7.5 no relatório npm.
- `npm audit --omit=dev` confirma 0 vulnerabilidades na árvore de produção desta execução.
- `npm audit fix --dry-run` propôs mudanças em `simple-plist` e dependências relacionadas, mas manteve as cinco vulnerabilidades no relatório simulado e indicou que a correção geral sugerida envolveria atualização major de `@capacitor/cli`. Nenhuma dessas mudanças foi aplicada.

### Identidade do APK
O artefato `diagnostico-identidade-assinatura-android` confirma:
- applicationId: `br.com.genialidadeproducoes.projetointegrado`;
- versionCode `1`, versionName `1.0`, compileSdk `36`;
- certificado `CN=Android Debug`, SHA-256 `21f010d4dd1e1fee6e4af403fcb9cfc742af77745dcafe3ca398fd14900c439a`.
Portanto, não é APK Release assinado para distribuição.

### Decisão de engenharia
O próximo PR de implementação deve adicionar um lockfile revisado, fixar a versão do Node/npm usada para gerá-lo e substituir `npm install` por `npm ci` em branch isolada. A auditoria de cinco vulnerabilidades de desenvolvimento deve ser tratada separadamente, sem `npm audit fix --force` ou salto major automático. Só depois de confirmar compatibilidade e obter duas execuções limpas equivalentes, considerar a instalação reproduzível comprovada.


## Aditivo de verificação do candidato de lockfile — 23/12/2026 UTC

### Execução isolada da PR #44
- PR: https://github.com/genialidadeproducoes-create/GENIALIDADE-APP-ANDROID-/pull/44
- Branch: `audit/lockfile-candidate-node22-npm10`.
- Workflow run: https://github.com/genialidadeproducoes-create/GENIALIDADE-APP-ANDROID-/actions/runs/51227167433
- Run ID: `51227167433`; job `lockfile-candidate`, ID `158231301462`; conclusão `success`.
- Node `v22.24.0`; npm `10.9.9`.
- Candidato gerado sem alterar `package.json`; lockfileVersion 3.
- SHA-256 do candidato: `19d4e8639871bb3967e9793a830faeb9e3c08abed0cacee44d2f0743aa0b8f1f`, idêntico ao lockfile temporário inspecionado no artefato da execução #974.
- SHA-256 da árvore após a primeira instalação limpa: `9a4f29bdcc1d33d3d2ff01f0414c45f88a1870b4c7e27d0462704e6aa0c2865e`.
- SHA-256 da árvore após remover `node_modules` e executar a segunda instalação limpa: `9a4f29bdcc1d33d3d2ff01f0414c45f88a1870b4c7e27d0462704e6aa0c2865e`.
- A comparação `diff` entre os hashes terminou com sucesso. Isso confirma duas instalações limpas equivalentes dentro desta execução e deste ambiente fixado; não equivale ainda a prova entre runners independentes nem à adoção do lockfile pelo workflow Android.
- O artefato de auditoria `candidato-lockfile-node22-npm10`, ID `17618382150`, SHA-256 do ZIP `7564aba2f2520609bec3895d02f2852a8669fe5ec7107169cf44e856e1a3f263`, foi baixado e inspecionado. Inclui lockfile, duas árvores JSON, hashes, relatórios npm e relatório de catálogo.
- Auditoria completa: 5 altas, 0 críticas, 0 moderadas, 0 baixas. Auditoria `--omit=dev`: 0 vulnerabilidades.
- Os cinco itens continuam na árvore de desenvolvimento: `@capacitor/cli`, `native-run`, `plist`, `simple-plist` e `xcode`. O relatório aponta correção geral sugerida com alteração major de `@capacitor/cli`; nenhuma correção foi aplicada.
- Sintaxe, testes unitários, auditoria estrita do catálogo e build web passaram nesta execução.

### Decisão atualizada
1. O candidato é reproduzível no escopo limitado das duas instalações limpas no mesmo job, e seu hash coincide com o lockfile observado na execução #974.
2. O candidato ainda não foi aprovado para versionamento. Antes disso, revisar o diff completo do lockfile, compatibilidade com os manifests e resultado em runner/execução independente.
3. Não trocar `npm install` por `npm ci` nos workflows do aplicativo até que a revisão independente aprove a adoção do lockfile em PR própria.
4. Tratar os cinco avisos HIGH de desenvolvimento em trilha separada, sem `npm audit fix --force`, sem salto major automático e sem ocultar os resultados.
5. APK Release assinado, instalação em aparelho físico, hospedagem do binário no Preview e publicação em produção permanecem pendentes/bloqueados conforme seus gates próprios.

### Integridade e limites
- PR #44 permanece Draft e isolada; seu workflow tem permissão `contents: read`.
- Nenhum arquivo de dependência foi gravado no branch de aplicação por esta auditoria.
- Nenhum XLSX original, fórmula, peso, dado histórico ou score ICEH foi alterado.
- Nenhuma PR foi integrada; nenhuma publicação de produção foi autorizada ou executada.


## Aditivo — reprodução entre runners independentes e triagem do advisory — 23/12/2026 UTC

### 1. Reprodução independente concluída
A PR #44 foi aperfeiçoada para gerar e testar o candidato em dois runners GitHub Actions independentes, com duas instalações limpas consecutivas em cada runner e uma etapa agregadora que compara lockfile, árvores de dependências e toolchain.

- Workflow: https://github.com/genialidadeproducoes-create/GENIALIDADE-APP-ANDROID-/actions/runs/51228364029
- Run ID: `51228364029`; conclusão geral: `success`; três jobs concluídos com sucesso.
- Node.js: `v22.24.0`; npm: `10.9.9`.
- SHA-256 do `package-lock.json` em ambos os runners: `19d4e8639871bb3967e9793a830faeb9e3c08abed0cacee44d2f0743aa0b8f1f`.
- SHA-256 da árvore de dependências em ambos os runners e nas duas instalações de cada runner: `9a4f29bdcc1d33d3d2ff01f0414c45f88a1870b4c7e27d0462704e6aa0c2865e`.
- SHA-256 do manifesto `package.json`, idêntico nos dois runners: `c85b1c39a29678effb5286958b4e22ddab3a3352331dd1d3588bb3697479d645`.
- O comparador confirmou `result=IDENTICAL`.
- Sintaxe, testes unitários, auditoria estrita do catálogo e build web passaram nos dois runners.
- Auditoria completa em cada runner: 5 HIGH, 0 CRITICAL, 0 MODERATE, 0 LOW. Auditoria de produção em cada runner: 0 vulnerabilidades.

Artefato consolidado para revisão: https://github.com/genialidadeproducoes-create/GENIALIDADE-APP-ANDROID-/actions/runs/51228364029/artifacts/17618809112  
SHA-256 do ZIP: `555ea69be61a5effc4190b32f93e19f57c7ff9c5ccb3c3b737aaa07341ba3a05`.

A evidência foi baixada e inspecionada; o relatório `independent-comparison.txt` contém os dois hashes de árvore idênticos e o hash do lockfile. Isso resolve a lacuna anterior de não haver comparação entre runners independentes, mas não aprova automaticamente a adoção do lockfile pelo aplicativo.

### 2. Triagem técnica do advisory
A árvore candidata identifica os seguintes pacotes de desenvolvimento:
- `@capacitor/cli@8.7.2`;
- `native-run@2.1.0`;
- `plist@3.1.1`;
- `simple-plist@1.3.1`;
- `xcode@4.0.0`.

A auditoria npm agrupa cinco entradas de pacote HIGH associadas à cadeia transitiva. O advisory técnico identificado é **GHSA-rwwr-mcmf-whxp / CVE-2026-124078**, relativo à recursão não controlada no parser de binary property lists em `plist` antes de `5.0.1`. A versão corrigida indicada pelo advisory é `5.0.1`: https://github.com/advisories/GHSA-rwwr-mcmf-whxp.

A inspeção do lockfile confirma as restrições de dependência:
- `@capacitor/cli@8.7.2` declara `plist ^3.1.0`, `native-run ^2.1.0` e `xcode ^4.0.0`;
- `native-run@2.1.0` declara `plist ^3.1.0`;
- `xcode@4.0.0` depende de `simple-plist ^1.3.1`;
- `simple-plist@1.3.1` declara `plist ^3.0.5`.

Esses intervalos não aceitam `plist@5.0.1` por atualização semver ordinária. A correção automática sugerida pelo npm aponta para mudança major de `@capacitor/cli`; a atualização de versão major não foi executada. O código-fonte atual do CLI consultado ainda declara `plist ^3.1.0` e `xcode ^4.0.0`: https://github.com/ionic-team/capacitor/blob/main/cli/package.json. Um relato upstream do ecossistema Expo descreve a mesma cadeia `xcode → simple-plist → plist@3` sem caminho de atualização compatível disponível: https://github.com/expo/expo/issues/55922.

### 3. Decisão de segurança e mitigação
1. **Não aplicar override para `plist@5`** enquanto os consumidores que declaram `^3` não forem compatíveis e testados; forçar uma versão major pode quebrar o tooling.
2. **Não executar `npm audit fix --force`** nem migrar Capacitor 8 para 9 como correção automática.
3. Manter o alerta visível e classificado como risco de ferramenta de desenvolvimento/CI; a árvore de produção permanece com zero vulnerabilidades nesta auditoria. Isso reduz a exposição do artefato publicado, mas não elimina o risco durante operações de build.
4. Restringir o uso do tooling a runners efêmeros e confiáveis; não processar arquivos plist/binários não confiáveis em tarefas de build; manter tokens e segredos fora de processos que não precisem deles.
5. Acompanhar releases de `plist`, `native-run`, `simple-plist`, `xcode` e `@capacitor/cli`. Reabrir a correção somente quando houver cadeia compatível ou patch upstream, seguida de testes de integração Android.

**Estado da vulnerabilidade:** identificada e triada; sem correção segura compatível demonstrada nesta execução. Não marcar como resolvida.

### 4. Estado de adoção do lockfile
A reprodução em dois runners independentes foi comprovada. O candidato ainda permanece fora do manifesto e do branch principal; nenhuma adoção de `npm ci` foi realizada. A revisão do diff e a decisão técnica independente continuam necessárias antes de uma PR separada de adoção.

### 5. Salvaguardas preservadas
Nenhuma dependência do manifesto, fórmula, peso, dado histórico, XLSX original, APK ou configuração de produção foi alterada. PR #44 permanece Draft; nenhuma PR foi integrada e nenhuma publicação de produção foi executada.
