# GENIALIDADE ICEH — Camada de pré-visualização do intercâmbio XLSX

Contrato `genialidade.iceh.interchange`, versão `0.2.0-draft`, modo `preview-only`.

Esta pasta contém a camada de staging e validação sem perdas das nove tabelas do workbook integrado: Acontecimentos, Agentes, Fontes, Evidencias, Indicadores, Cadeia_Causal, Aplicacao_C1_C8_2008, ICEH_Triagem_2008 e Vinculos_Evidencia_Agentes.

## Salvaguardas fixas

`integrationBlocked=true`, `canCommit=false`, `canPersist=false` e `canReleaseScores=false`.

O adaptador preserva `rawRecord`, proveniência por célula, campos não mapeados e linhas rejeitadas em quarentena. Não corrige IDs, não escolhe agentes, não expande faixas de Aplicação C1–C8 e não calcula ICEH/ICEH*.

A ausência de cache em `Calculadora_ICEH!G5:G15` permanece visível e bloqueia importação e cálculo, mesmo que a prévia permita revisão humana.

## Limite de integração

Os módulos estão no repositório do aplicativo como camada isolada e testável. Ainda não estão conectados ao armazenamento, ao fluxo de importação, à tela ativa ou à navegação de produção. A conexão exige revisão e ensaio ponta a ponta com cópias controladas dos workbooks. Não ocorre por abrir uma prévia.

## Testes

- `npm run check:syntax`: sintaxe dos módulos e testes.
- `npm run test:unit`: integridade do app e contratos das nove tabelas.
- `python scripts/validate_iceh_interchange_preview_schema.py`: valida JSON Schema Draft 2020-12, fixture positiva e controles negativos.

Nenhum workbook original é modificado por esses testes.


## Auditoria ICEH no aplicativo

A aba principal **Mais** agora oferece a janela secundária **Auditoria ICEH · prévia somente leitura**. Ela exige o workbook original, JSON de extração, relatório e complemento Reconciliacao; verifica hashes, as nove tabelas e referências auxiliares, tudo em memória local. Não grava, não importa, não envia arquivos pela rede e não libera cálculos ou resultados.
