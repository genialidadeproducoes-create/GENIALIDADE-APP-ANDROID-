# Contrato comum de importação XLSX → GENIALIDADE Android/PWA/Painel

**Estado:** RASCUNHO PARA REVISÃO — NÃO APROVADO  
**Versão do rascunho:** 0.1  
**Data:** 23/12/2026  
**Branch:** feat/integrated-consequences-iceh-preview  
**Objetivo:** registrar o contrato mínimo necessário para uma integração rastreável, sem executar migração, importação ou cálculo.

## 1. Salvaguardas

Este documento é uma proposta de contrato, não uma escolha de versão-base nem uma autorização de importação. Os workbooks de origem permanecem somente leitura. Não recalcular fórmulas, sobrescrever valores, converter ausências em zero, descartar linhas rejeitadas, fundir cadastros ou liberar scores ICEH. Toda conversão deve ser reversível e acompanhada do hash do arquivo de origem.

A versão candidata do extrator 1.3.0 passou em 16 testes nos eventos push e pull_request. Isso valida a suíte sintética dessa revisão, não a importação dos workbooks reais nem a semântica do mapeamento abaixo.

## 2. Envelope de origem do extrator

O JSON de extração deve preservar, sem renomear ou descartar:

- source: nome do arquivo, SHA-256, tamanho e versão do extrator;
- expected_sheets e present_sheets;
- tables: registros extraídos por aba;
- rejected_rows: linhas em quarentena, com motivo e proveniência;
- issues e complete;
- ooxml_provenance: partes XML, strings compartilhadas e estrutura de worksheets;
- em cada registro: record_id, record_id_raw, record_id_normalized, values, provenance e unmapped_cells.

O envelope deve carregar contract_version, extractor_version, source_sha256, generated_at_utc e um identificador de execução. O hash identifica os bytes de entrada; o JSON de saída deve ser serializado deterministicamente.

## 3. Mapeamento lógico proposto — sujeito a aprovação

| Aba XLSX | Destino lógico candidato | Estado |
|---|---|---|
| Acontecimentos | events | Mapeamento conceitual; conferir campos |
| Agentes | agents | Mapeamento conceitual; conferir papéis |
| Fontes | sources | Mapeamento conceitual; conferir localizadores |
| Evidencias | evidences | Mapeamento conceitual; preservar fonte_id e vínculos opcionais |
| Indicadores | indicators | Mapeamento conceitual; não converter definição em observação |
| Cadeia_Causal | relationships | Exige discriminador de tipo e preservação de relacao_id |
| Vinculos_Evidencia_Agentes | relationships | Exige relation_type=evidence_agent; preservar papel e vínculo N:N |
| Aplicacao_C1_C8_2008 | assessments ou coleção específica | NÃO DECIDIDO; não importar até aprovar mapeamento |
| ICEH_Triagem_2008 | icehInputs ou coleção específica | NÃO DECIDIDO; exige conferência contra a Versão-Mestre ICEH |

Não concatenar automaticamente relações causais e vínculos evidência–agente sem um discriminador de tipo estável. Não tratar Aplicacao_C1_C8_2008 como assessments nem ICEH_Triagem_2008 como icehInputs até conferir os cabeçalhos, granularidade e semântica campo a campo.

## 4. Divergência atual entre consumidores

No head Android inspecionado:

- integrated-core.js declara 10 coleções;
- backup-validation.js declara 14 coleções, incluindo causes, impacts, assessments, countryStudies e evidenceClaims;
- backup-format.js define envelope de backup versão 1, mas não define o mapeamento do JSON do extrator para o workspace.

A versão final do contrato deve resolver a lista canônica de coleções e o comportamento para coleções que não possuem aba correspondente no extrator. Até lá, coleções desconhecidas devem ser preservadas em área de quarentena/compatibilidade, nunca descartadas silenciosamente.

## 5. Regras obrigatórias de preservação

1. **Identidade:** manter IDs originais e criar aliases somente por regra explícita, com tabela de correspondência auditável.
2. **Proveniência:** cada campo importado deve apontar para aba, célula, linha, coluna, cabeçalho original e tipo de dado.
3. **Ausências:** null, string vazia, zero numérico, texto "0" e erro de célula são estados distintos.
4. **Fórmulas:** preservar texto da fórmula, atributos XML, cache e estado do cache; não recalcular na importação.
5. **Quarentena:** duplicidades, IDs ambíguos, cabeçalhos ausentes, células sem cabeçalho e linhas rejeitadas não podem desaparecer nem ser resolvidas por escolha silenciosa.
6. **Relacionamentos:** suportar N:N com papel, período, evidência de suporte e estado de revisão.
7. **Dados epistemológicos:** distinguir observado, derivado, proxy/estimativa, projeção, hipótese, pendente e inconclusivo; não promover estado automaticamente.
8. **ICEH:** preservar ICEH = 0,5R + 0,5F, pesos aprovados e bloqueios; ausência nunca é zero; nenhum score empírico pode ser liberado por mera importação.
9. **Idempotência:** reimportar o mesmo arquivo e contrato deve produzir o mesmo resultado, sem duplicar registros.
10. **Auditoria:** registrar hash de origem, versão do contrato, versão do extrator, mapeamento aplicado, rejeições, avisos e hashes da saída.

## 6. Gaps que bloqueiam a aprovação

- Definir o esquema canônico completo de coleções compartilhado por integrated-core.js e backup-validation.js.
- Aprovar o mapeamento das nove abas, especialmente Aplicacao_C1_C8_2008 e ICEH_Triagem_2008.
- Definir como preservar dados adicionais sem aba correspondente: causes, impacts, countryStudies, evidenceClaims e demais coleções.
- Definir discriminadores e cardinalidades para Cadeia_Causal e Vinculos_Evidencia_Agentes.
- Fixar vocabulários de estado, tipos de relação, campos obrigatórios/condicionais e regra de não aplicabilidade.
- Executar testes de contrato com os binários v14.0 e v14.1 identificados por hash, após aprovação formal de uso como fixtures.
- Comparar JSON extraído, workspace, backup restaurado e Painel por ID/campo/célula, mantendo os originais intactos.

## 7. Critérios de aprovação

O contrato só poderá sair de RASCUNHO quando:

- cada aba/campo tiver mapeamento aprovado ou motivo explícito de não importação;
- todas as coleções de ambos os consumidores estiverem reconciliadas;
- nenhum dado, vínculo, ID, fórmula, célula ou proveniência for perdido;
- os testes reais de v14.0 e v14.1 forem reproduzíveis no CI;
- exportação, importação, backup e restauração forem idempotentes;
- divergências e quarentenas forem reportadas;
- houver revisão independente registrada.

**Estado final deste rascunho:** nenhuma importação executada, nenhum workbook alterado, nenhuma versão-base escolhida, nenhum merge, nenhum deploy de produção e nenhum score ICEH liberado.
