# Procedimento seguro — assinatura Release do GENIALIDADE ICEH

Data: 2026-12-29

## Objetivo e limites

Preparar uma identidade de assinatura Android permanente, controlada pelo proprietário, para permitir atualizações futuras do mesmo aplicativo.

O identificador Android permanece **br.com.genialidadeproducoes.projetointegrado**. Não alterar o applicationId, não desinstalar a instalação atual, não substituir dados locais, não mesclar PR nem publicar produção durante esta etapa.

A chave privada e suas senhas não devem ser enviadas por chat, commit, issue, log, artefato público ou arquivo do repositório.

## 1. Gerar a chave no computador do proprietário

Use uma instalação confiável do JDK (por exemplo, o JDK usado pelo Android Studio). Em terminal local, execute:

```bash
keytool -genkeypair -v \
  -keystore genialidade-iceh-release.jks \
  -alias genialidade-iceh-release \
  -keyalg RSA -keysize 4096 -validity 10000
```

O keytool solicitará senhas e dados do certificado. Defina senhas fortes e exclusivas. Guarde-as em um gerenciador de senhas. Não as reutilize em outros serviços. O nome/organização do certificado deve identificar o proprietário ou a empresa, sem incluir dados pessoais desnecessários.

Confirme o conteúdo do certificado localmente:

```bash
keytool -list -v -keystore genialidade-iceh-release.jks -alias genialidade-iceh-release
```

Registre a impressão digital SHA-256 apresentada. Ela será a referência pública para conferir a assinatura dos APKs futuros.

## 2. Fazer cópias de segurança

- Mantenha o arquivo .jks em pelo menos duas cópias offline, em locais físicos distintos e protegidos.
- Guarde as senhas separadamente do arquivo.
- Restrinja o acesso. Não coloque a chave em pastas sincronizadas publicamente.
- Nunca regenere outra chave para “corrigir” uma assinatura. Perder a chave pode impedir atualizações sobre instalações já assinadas por ela.

## 3. Configurar os segredos no GitHub

No repositório, abra **Settings → Secrets and variables → Actions → New repository secret** e crie estes quatro segredos:

- `ANDROID_KEYSTORE_BASE64`: conteúdo Base64 do arquivo JKS, sem quebras de linha.
- `ANDROID_KEYSTORE_PASSWORD`: senha do keystore.
- `ANDROID_KEY_ALIAS`: `genialidade-iceh-release` (se este foi o alias escolhido).
- `ANDROID_KEY_PASSWORD`: senha da chave.

Para gerar o Base64 localmente:

Linux:
```bash
base64 -w 0 genialidade-iceh-release.jks
```

macOS:
```bash
base64 < genialidade-iceh-release.jks | tr -d '\n'
```

PowerShell:
```powershell
[Convert]::ToBase64String([IO.File]::ReadAllBytes("genialidade-iceh-release.jks"))
```

Copie o resultado diretamente para o campo do segredo no GitHub. Não o cole nesta conversa nem em arquivos do projeto. Feche o terminal depois e limpe a área de transferência quando possível.

## 4. Critérios obrigatórios antes de produzir um APK Release

A automação de Release deve falhar de forma explícita se qualquer segredo estiver ausente. É proibido recorrer silenciosamente a uma chave Debug ou gerar um APK apresentado como Release sem assinatura de produção.

A validação deverá confirmar:

1. `applicationId = br.com.genialidadeproducoes.projetointegrado` (sem sufixo `.preview`);
2. `versionCode` superior ao da instalação-alvo, após leitura/verificação dessa versão;
3. `versionName` coerente com a versão aprovada;
4. assinatura válida com `apksigner verify --verbose --print-certs`;
5. SHA-256 do certificado igual ao certificado recém-criado e registrado pelo proprietário;
6. tipo de build Release e ausência de certificado Debug;
7. testes automatizados e inspeção do APK concluídos, com hashes registrados.

O valor atual conhecido dos APKs de desenvolvimento é versionCode 1 / versionName 1.0; isso não comprova a versão da instalação atualmente presente no telefone. Não escolher um novo versionCode por suposição.

## 5. Teste de instalação limpa

Instalar o Release primeiro em aparelho de teste separado ou emulador limpo. Confirmar abertura, navegação, armazenamento, operações essenciais e logs. Registrar modelo/versão Android, APK SHA-256, package ID, versionCode, versionName e certificado.

Não usar o telefone com a instalação atual como primeiro alvo. Não apagar dados nem desinstalar nada.

## 6. Avaliar atualização preservando dados

Só depois do teste limpo:

- Obter, sem desinstalar, os metadados da instalação existente: package ID, versionCode, versionName e certificado de assinatura.
- Comparar o certificado da instalação com o novo certificado Release.
- Confirmar que o novo versionCode é maior.
- Fazer backup verificável dos dados do aplicativo, quando tecnicamente possível.
- Se certificado e package ID coincidirem e a versão for elegível, testar atualização em aparelho de teste com dados de teste previamente criados.
- Se o certificado divergir, interromper: Android normalmente rejeita a atualização no mesmo package ID. Não desinstalar a instalação original como tentativa de contorno.

A instalação existente só poderá ser alterada após validação, backup e autorização expressa do proprietário.

## Estado

- Chave Release: **aguardando geração pelo proprietário**.
- Segredos GitHub: **não configurados/verificados**.
- APK Release assinado: **não produzido**.
- Instalação limpa em aparelho de teste: **pendente**.
- Compatibilidade de atualização e preservação de dados: **pendente**.
- Instalação atual, PR e produção: **não alterados por este procedimento**.


## ADENDO — decisão operacional de 29/12/2026

O procedimento local descrito acima é uma referência técnica, **não uma instrução para execução pelo proprietário neste momento**. O proprietário informou que não dispõe de ambiente seguro para gerar e guardar a chave nos celulares ou na conta atualmente disponíveis.

Prevalece a arquitetura documentada em `docs/android/arquitetura-assinatura-autorizada-sem-chave-local-2026-12-29.md`: avaliar assinatura gerenciada com chave não exportável em HSM/KMS, autenticação federada, aprovação humana e verificação de APK v2/v3. Não criar JKS neste ambiente, não colocar chave privada em segredos estáticos do GitHub e não provisionar serviços pagos sem autorização.

Até essa arquitetura ser avaliada e aprovada, Release permanece bloqueado. Desenvolvimento, auditorias e testes Debug isolados podem continuar. A instalação atual e produção devem permanecer intactas.
