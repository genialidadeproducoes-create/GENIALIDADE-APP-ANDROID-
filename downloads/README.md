# Download Android pelo Cloudflare Pages Preview

O botão de download fica visível, porém desativado, até que o arquivo esperado exista no Preview e responda com sucesso a uma requisição HEAD com tipo de conteúdo APK ou binário. O Service Worker não deve interceptar arquivos `.apk`.

## Estado do artefato

O artefato de referência atualmente registrado é um APK **Debug**, gerado pela execução GitHub Actions `51050820274`, artifact ID `17544400398`, arquivo original `app-debug.apk`. O SHA-256 registrado para esse artefato é:

`173bed292343f80f5a98005926a99fd6dd8af8a3289e80f23e3ce1d154be52fc`

Esse artefato não é um APK Release assinado para distribuição. A assinatura Debug não substitui uma identidade de assinatura de Release, e o teste de instalação em aparelho físico continua pendente.

## Publicação no Preview

O caminho esperado no repositório é `downloads/iceh-app-debug.apk`. O comando `npm run build:web` copia esse arquivo para `www/downloads/` somente se ele estiver presente. O binário ainda não está versionado nessa pasta; por isso o botão permanece desativado.

Antes de habilitar o download:
1. Confirmar a origem e o SHA-256 do artefato.
2. Confirmar que o APK corresponde ao commit e à execução documentados.
3. Fazer upload do binário sem convertê-lo em texto nem alterar seus bytes.
4. Conferir o arquivo publicado por HEAD e GET, tamanho e SHA-256.
5. Manter o aviso de que Debug é apenas para testes e obter validação de instalação física.

Uma versão Release exige configuração segura de assinatura e gestão de segredos fora do repositório. Não inserir chaves privadas ou senhas no código, nos logs ou em arquivos versionados.

Este PR não integra alterações à produção, não promove o APK e não libera pontuações integrais do ICEH. A publicação em Preview e a aprovação do aplicativo são etapas distintas.
