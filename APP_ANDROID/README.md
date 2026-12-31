# GENIALIDADE ICEH — Camada de pré-visualização do intercâmbio XLSX

Contrato `genialidade.iceh.interchange`, versão `0.2.0-draft`, modo `preview-only`.

Esta pasta contém a camada de staging e validação sem perdas das nove tabelas do workbook integrado: Acontecimentos, Agentes, Fontes, Evidencias, Indicadores, Cadeia_Causal, Aplicacao_C1_C8_2008, ICEH_Triagem_2008 e Vinculos_Evidencia_Agentes.

## Salvaguardas fixas

`integrationBlocked=true`, `canCommit=false`, `canPersist=false` e `canReleaseScores=false`.

O adaptador preserva `rawRecord`, proveniência por célula, campos não mapeados e linhas rejeitadas em quarentena. Não corrige IDs, não escolhe agentes, não expande faixas de Aplicação C1–C8 e não calcula ICEH/ICEH*.

A ausência de cache em `Calculadora_ICEH!G5:G15` permanece visível e bloqueia importação e cálculo, mesmo que a prévia permita revisão humana.

## Limite de integração

Os módulos de pré-visualização permanecem isolados e testáveis, mas a tela de auditoria já está integrada à navegação do único aplicativo, acessível em **Mais → Auditoria ICEH**. Essa integração é apenas de apresentação e validação: não conecta o resultado ao armazenamento ativo, ao fluxo de importação persistente nem ao cálculo ou à publicação de pontuações. A integração de dados exige revisão e ensaio ponta a ponta com cópias controladas dos workbooks. Abrir a prévia não importa, salva ou altera registros.

## Testes

- `npm run check:syntax`: sintaxe dos módulos e testes.
- `npm run test:unit`: integridade do app e contratos das nove tabelas.
- `python scripts/validate_iceh_interchange_preview_schema.py`: valida JSON Schema Draft 2020-12, fixture positiva e controles negativos.

Nenhum workbook original é modificado por esses testes.


## Auditoria ICEH no aplicativo

A aba principal **Mais** agora oferece a janela secundária **Auditoria ICEH · prévia somente leitura**. Ela exige o workbook original, JSON de extração, relatório e complemento Reconciliacao; verifica hashes, as nove tabelas e referências auxiliares, tudo em memória local. Não grava, não importa, não envia arquivos pela rede e não libera cálculos ou resultados.


## Identidade do aplicativo único

Não existe divisão operacional entre dispositivos ou instalações. Todos os módulos pertencem ao mesmo aplicativo **GENIALIDADE ICEH**. A auditoria XLSX é uma tela secundária de inspeção, não um aplicativo separado. A identidade e o `applicationId` oficial permanecem os definidos na preparação da instalação única.
