# Download Android pelo Cloudflare Pages Preview

A interface apresenta o botão de download somente quando `/downloads/iceh-app-debug.apk` responder com sucesso e tipo de conteúdo de APK/binário. O Service Worker não intercepta arquivos `.apk`.

## Publicação do arquivo

O artefato Android atual é Debug, execução GitHub Actions `51050820274`, artifact ID `17544400398`, arquivo `app-debug.apk`. Antes de publicar, validar hash e proveniência; colocar a versão aprovada tecnicamente em `downloads/iceh-app-debug.apk`. O comando `npm run build:web` copia o arquivo para `www/downloads/` se ele estiver presente.

Este PR não integra a alteração à produção, não promove o APK e não libera score ICEH. Enquanto o APK não for incluído no pacote de Preview, a interface informa indisponibilidade e mantém o botão oculto.
