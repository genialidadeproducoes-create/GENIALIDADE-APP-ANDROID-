# Núcleo integrado ICEH — fonte incorporada para leitura da Tabela-Mestre

- Repositório de origem: `genialidadeproducoes-create/GENIALIDADE-PROJETO-INTEGRADO`
- Arquivo de origem: `APP_ANDROID/integrated-core.js`
- Commit imutável de origem: `3a5f3546d1fa63af233d56e3b30688529893aa5b`
- Blob SHA reportado pelo GitHub: `09883a250dad33bf6958aa4fc247b92af0770e05`
- PR de origem: #16, ainda em rascunho e não integrada à branch principal.
- Cópia local: `project-integrated-core.js`

## Escopo desta incorporação

O núcleo foi copiado sem alterações para permitir que o app apresente a Tabela-Mestre de 11 componentes no painel. O app chama o núcleo com workspace vazio, modo `empirical_candidate`, metodologia explicitamente não aprovada e especificações individuais ainda não preenchidas. Assim, a tabela apresenta pesos estruturais, preliminares separados e estado de bloqueio; não calcula nem publica ICEH/ICEH*.

A cópia é um snapshot da PR #16, não uma declaração de integração concluída entre os repositórios. Mudanças posteriores no núcleo exigem atualização explícita do commit pinado e nova validação. O app não deve importar código de branch remota em tempo de execução.

## Limites

- Não altera fórmulas, pesos, arquivos XLSX ou evidências originais.
- Não inventa valores preliminares nem especificações U1–U11.
- Não usa valores preliminares como resultado validado.
- Não grava dados nem pontuações; o workspace passado ao núcleo é vazio e somente de leitura.
- A incorporação continua candidata até revisão das PRs empilhadas e validação independente.
