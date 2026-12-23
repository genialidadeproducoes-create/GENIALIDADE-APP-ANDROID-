# Gate de reprodutibilidade do build Android

Data da evidência: 23/12/2026  
Base técnica: execução GitHub Actions #51228364029, PR #44.

## Evidência reproduzida

- Node.js: 22.24.0
- npm: 10.9.9
- lockfileVersion: 3
- SHA-256 do `package-lock.json` candidato: `19d4e8639871bb3967e9793a830faeb9e3c08abed0cacee44d2f0743aa0b8f1f`
- SHA-256 da árvore de dependências: `9a4f29bdcc1d33d3d2ff01f0414c45f88a1870b4c7e27d0462704e6aa0c2865e`
- Duas instalações `npm ci` consecutivas por runner; dois runners independentes; lockfile e árvore idênticos.
- Sintaxe, testes unitários, auditoria estrita do catálogo e build web passaram nos dois runners.

## Bloqueio de segurança

O lockfile candidato resolve `plist@3.1.1` e `simple-plist@1.3.1`, mantendo cinco alertas HIGH na árvore completa de desenvolvimento/build. A auditoria de produção reportou zero vulnerabilidades, mas isso não elimina o risco na cadeia de ferramentas que gera o APK.

Não promover este lockfile isoladamente para distribuição. Não aplicar `npm audit fix`, override global de `plist` nem migração major do Capacitor como correção automática. A verificação dos manifestos oficiais de Capacitor 8.7.1 e 9.2.0 mostrou que ambos ainda declaram `plist: ^3.1.0`; a versão 9 também exige Node >=24.

## Critérios para promoção

1. Resolver a cadeia vulnerável por atualização upstream compatível ou substituição validada.
2. Regerar lockfile em Node/npm fixados e conferir o manifesto raiz.
3. Executar `npm ci` em dois runners independentes e comparar hashes.
4. Exigir auditoria completa sem HIGH/CRITICAL não aceitos formalmente.
5. Executar `cap --version`, `cap doctor`, `cap sync android`, build Android e testes de instalação.
6. Gerar APK Release assinado; validar assinatura, hash, instalação e inicialização em dispositivo físico.
7. Revisão humana antes de merge ou publicação.

## Salvaguardas

Este documento não altera manifesto, lockfile do produto, fórmulas, pesos, dados, históricos ou planilhas ICEH. O candidato permanece evidência técnica, não release. APK Debug não é substituto de APK Release assinado. Nenhuma pontuação ICEH incompleta deve ser publicada.
