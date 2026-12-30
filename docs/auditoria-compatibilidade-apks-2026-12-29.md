# Auditoria de compatibilidade dos APKs — 2026-12-29

## Escopo e preservação

Auditoria somente de leitura dos APKs arquivados na Biblioteca e do APK produzido pelo workflow Android do PR #63. Nenhum APK foi instalado, removido ou substituído. Nenhum dado, fórmula, peso, planilha ou score do ICEH foi alterado.

Identificador Android que deve permanecer fixo:

`br.com.genialidadeproducoes.projetointegrado`

Nome exibido pretendido: `GENIALIDADE ICEH`.

## Resultados verificáveis

| Arquivo | SHA-256 do APK | applicationId | versionCode / versionName | SHA-256 do certificado |
|---|---|---|---|---|
| APK atual do PR #63 (`app-debug.apk`) | `f17b847799558ba821f1274a20e35390a9082348e913162bd481d12253fcb41d` | `br.com.genialidadeproducoes.projetointegrado` | 1 / 1.0 | `e912a55a608f046b96291c699a48de51cf48e01ecd032d51720a37239f64f2f7` |
| `Genialidade-Producoes-ICEH-Celular2-debug.apk` | `1a544680088db6059875c91227a8908ef685b1bb8fb4a8bedfce0558a9127e2d` | `br.com.genialidadeproducoes.projetointegrado` | 1 / 1.0 | `5c784aa2dc85046f4d4348c7d6184acdef94c4c6f20b99b42613c7d2ae9a1167` |
| `app-debug(1).apk` e `app-debug(2).apk` | `28b7268087cf4c765cc695908c7b7e6919623bc9d201ac2a5c34b1f90bf36a62` | `br.com.genialidadeproducoes.projetointegrado` | 1 / 1.0 | `85f52002eb6d3168e8763afc28024bd3f15bb2ebee88bd9052dbbf0785cb6781` |
| `GENIALIDADE-PRODUCOES-ICEH-PREVIEW-2026-12-23.apk` | `d4bd33eded87d4ebcf87a7fd6c0feeaf8178c3f61b62ec9cce031cc38f5ad0c5` | `br.com.genialidadeproducoes.projetointegrado.preview` | 1 / 1.0 | `d69587b8ab8070eb9c817abcda3e08a29d214d23720a644f7e98210d3c1437ed` |
| `GENIALIDADE-preview-793f9f8.apk` | `3190e338bb26f88fa558458eeaa1b2121c3d908560fb4b8c6b622ef1f28abd8c` | `br.com.genialidadeproducoes.projetointegrado.preview` | 1 / 1.0 | `e0c925551cdf0188a23a943931a73fb21ca21b5e832da64b417fe7f72914205c` |

Os dois arquivos `app-debug(1).apk` e `app-debug(2).apk` são byte a byte idênticos (mesmo SHA-256). Os outros certificados listados são diferentes; todos são certificados Android Debug, não uma identidade Release permanente.

## Consequências para instalação e atualização

1. O sufixo `.preview` muda o identificador do pacote. Esses APKs de prévia são aplicativos distintos e não podem ser usados como atualização do pacote principal.
2. Mesmo com o mesmo `applicationId`, o Android exige assinatura compatível para atualização sobre uma instalação existente. Os fingerprints diferentes comprovam que os APKs de desenvolvimento listados não compartilham a mesma identidade de assinatura.
3. Os APKs comparados usam `versionCode=1` e `versionName=1.0`. Não há base segura para declarar uma sequência de atualização. A numeração de Release deve ser definida após a política de versão e o estado de instalação serem confirmados; não incrementar arbitrariamente.
4. O APK do PR #63 é Debug e não é candidato à distribuição como atualização oficial.

## Bloqueios antes do teste de instalação final

- Criar e guardar uma chave Release permanente sob controle do proprietário, com cópia de segurança offline. Não enviar keystore, alias ou senhas no chat.
- Configurar os segredos de assinatura no GitHub Actions; o workflow deve falhar de forma fechada se a assinatura Release não estiver configurada.
- Fixar uma política monotônica de `versionCode` e validar a versão gerada no APK final.
- Produzir APK Release assinado e verificar package ID, versão, certificado e hash por `aapt`/`apksigner`.
- Testar instalação limpa em aparelho de teste. Teste de atualização sobre instalação existente só é válido se o certificado for idêntico ao da instalação-alvo e o `versionCode` for superior.
- Não desinstalar versões do aparelho do proprietário nem apagar dados sem backup verificado e autorização explícita.

## Estado do PR

PR #63 permanece em rascunho. Esta auditoria não autoriza merge, publicação em produção, substituição da instalação existente ou distribuição do APK Debug.
