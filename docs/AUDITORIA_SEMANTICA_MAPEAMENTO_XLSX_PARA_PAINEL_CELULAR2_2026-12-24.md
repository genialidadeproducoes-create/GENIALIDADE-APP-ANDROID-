# Auditoria semântica do mapeamento XLSX → Android/PWA/Painel

**Responsável pela revisão:** Celular 2  
**Data:** 24/12/2026  
**Estado:** diagnóstico documental; não aprovado para importação  
**Branch:** `feat/integrated-consequences-iceh-preview`  
**Workbooks examinados somente para leitura:**

| Arquivo candidato | SHA-256 |
|---|---|
| `GENIALIDADE_PROJETO_INTEGRADO_v14_0_CANDIDATA_CORRIGIDA_B31_VINCULOS_2026-12-23.xlsx` | `ae3c320a8842931c15ce17db3bc67330ff0e265e7b0a9ed84d8f1813303c515e` |
| `GENIALIDADE_PROJETO_INTEGRADO_v14_1_CANDIDATA_PAINEL_DINAMICO_2026-12-23.xlsx` | `74140e2f12bff1986c1af42eb63c8bcf517a8b54a9579aaf372f7e2fc3e7abde` |

## 1. Salvaguardas e conclusão executiva

Esta auditoria não escolhe versão-base, não altera workbooks, não executa importação, não preenche cache de fórmulas, não recalcula células e não libera scores. O conteúdo original e a proveniência devem permanecer recuperáveis.

Os dois workbooks candidatos têm 59 abas e as nove tabelas principais abaixo somam 366 registros por arquivo. Os cinco registros EVAG estão presentes nas duas cópias. A estrutura de abas, isoladamente, não autoriza uma migração.

**Conclusão:** não existe ainda um mapeamento sem perda e semanticamente aprovado entre as nove tabelas XLSX e o modelo atual do app. Algumas entidades têm correspondência conceitual; outras exigem adaptador, discriminador de relação, campos auxiliares ou quarentena. Não iniciar importação até fechar os bloqueios da seção 5.

## 2. Inventário das nove tabelas principais

| Aba XLSX | Registros | Destino candidato | Situação |
|---|---:|---|---|
| `Acontecimentos` | 8 | `events` | Correspondência conceitual; preservar `evento_id`, datas/período, geografia e status. |
| `Agentes` | 7 | `agents` | Correspondência conceitual; preservar tipo, identidade e papel sem inferir responsabilidade. |
| `Fontes` | 107 | Coleção legada de fontes do backup (`evidences`) | Adaptador de nomes necessário: no backup do app, `evidences` representa o cadastro de fontes; no núcleo integrado, `sources` é a representação normalizada. Não confundir com afirmações documentais. |
| `Evidencias` | 124 | `evidenceClaims` no backup; `evidences` no workspace integrado | Correspondência conceitual condicionada à preservação de `fonte_id`, `evento_id`, localizador, afirmação, classe, vintage e limites. |
| `Indicadores` | 81 | `indicators` | Correspondência parcial. Preservar valor original, unidade, moeda-base, início/fim do período, cobertura, classificação, fonte, evidência, método, comparabilidade e status. Não reduzir o intervalo a uma data nem perder campos originais. |
| `Cadeia_Causal` | 16 | `relationships` | **Bloqueado para conversão direta.** Estrutura causal não equivale a relação genérica de duas pontas do app. |
| `Aplicacao_C1_C8_2008` | 8 | `assessments` ou entidade própria | **Não decidido.** A aba representa aplicação organizacional C1–C8 e mantém múltiplas referências a registros e evidências. |
| `ICEH_Triagem_2008` | 10 | Quarentena/coleção de triagem | **Não mapear para `icehInputs`.** A própria aba declara que não atribui componentes oficiais nem alimenta pontuação. |
| `Vinculos_Evidencia_Agentes` | 5 | `relationships` com discriminador `evidence_agent` | Relação associativa N:N separada; exige preservação de ID, papel, fundamento, limite de atribuição e status. Não concatenar à cadeia causal. |

Os campos de identificação do Dicionário são estáveis e únicos por entidade. A identidade original deve ser preservada; aliases do app só podem ser acrescentados em tabela de correspondência auditável.

## 3. Achados semânticos que impedem conversões simplificadas

### 3.1 C1–C8 não são componentes numéricos

A aba `Estrutura_C1_C8` define C1 identificar ação, C2 origem/responsabilidade, C3 mecanismo causal, C4 tempo/duração, C5 propagação, C6 consequências, C7 causalidade e alternativas e C8 retorno/colheita e atribuição. Ela declara expressamente que C1–C8 são campos organizacionais, não pesos, notas ou componentes numéricos.

A aba `Aplicacao_C1_C8_2008` tem os campos `registro_id`, `campo`, `nome_oficial`, `aplicacao_no_caso`, `registros_vinculados`, `evidencias_vinculadas`, `o_que_esta_sustentado`, `limites_e_pendencias` e `status`. Os estados observados são parciais. C6 e C8, em particular, contêm distinções entre autorização, desembolso, custo líquido, estoque máximo, retornos e instrumentos diferentes.

**Regra:** não converter C1–C8 em notas, somas ou pesos. Não descartar listas de IDs em `registros_vinculados` e `evidencias_vinculadas`. Até uma estrutura própria ser aprovada, manter o registro original integral em quarentena ou em `assessments` apenas depois de contrato campo a campo e teste de round-trip específico.

### 3.2 Triagem ICEH não é entrada oficial dos 11 componentes

A aba `ICEH_Triagem_2008` contém `triagem_id`, `indicador_id`, área candidata, componente candidato, decisão de uso, fundamento, evidência, limites e status. A nota da própria aba afirma que ela não redefine R1–R5, F1–F6 ou U1–U11.

Os dez registros analisados incluem decisões como “Não — triagem apenas”, “Não — contextual, não perda realizada”, “Não — candidato para validação” e “Não — não usar como perda real”. Os componentes oficiais permanecem “Não atribuído” em vários casos; o candidato F5/U10 é explicitamente não pontuado.

**Regra:** não transformar qualquer linha dessa aba em entrada ICEH, nem converter indicador contextual em score. Criar estrutura própria de triagem ou preservar a tabela como extensão/quarentena com todos os campos e proveniência.

### 3.3 Definições e pesos ICEH devem permanecer intactos

A estrutura recuperada mantém ICEH = 0,5R + 0,5F, com R1–R5 a 10% cada e F1–F6 a 1/12 cada. U1–U5 correspondem a R1–R5 e U6–U11 a F1–F6; U é parâmetro operacional, não peso adicional.

As descrições completas de R1, R2, R3 e R5 não estão integralmente reproduzidas na cópia de recuperação; não podem ser reescritas por conveniência. U4/R4 distingue danos físicos, estoque de capital e disponibilidade/proxy operacional. U6–U11 têm descritores recuperados de crédito, liquidez, câmbio, juros/financiamento, mercados financeiros e solvência/risco, mas não substituem o cadastro-mestre aprovado.

A aba `U_Referencia_2022` declara scores preliminares e incompletos. Sua soma parcial de 34,847 refere-se apenas às contribuições disponíveis de U4, U6, U7, U8 e U11; não é score final do ICEH da Ucrânia 2022. U9 e U10 têm lacunas explicitadas.

**Regra:** não importar essa referência como série final nem completar componentes ausentes com zero. Não alterar pesos, definições, normalização ou atribuição A.

### 3.4 Cadeia causal e EVAG são relações diferentes

A aba `Cadeia_Causal` usa `relacao_id`, `evento_id`, `acao_origem`, `agente_id`, `mecanismo`, `consequencia_destino`, `tipo_relacao`, `grau_suporte`, `evidencia_ids`, alternativas, período e status. A auditoria encontrou:
- `agente_id` legitimamente nulo em diversas linhas;
- múltiplos IDs de evidência no mesmo registro;
- explicações alternativas e grau de suporte;
- destinos e mecanismos que não são necessariamente um único indicador ou evidência.

O núcleo integrado atual exige origem e destino identificados e um único `evidenceId` de suporte por relação. A conversão direta perderia semântica, cardinalidade e/ou registros nulos legítimos.

A aba `Vinculos_Evidencia_Agentes` é uma tabela associativa separada com cinco vínculos explícitos entre evidência e agente. Os campos incluem `vinculo_id`, `evidencia_id`, `agente_id`, `papel_no_fato`, `fundamento_documental`, `limite_de_atribuicao` e `status`. Os limites impedem inferir intenção, culpa ou responsabilidade jurídica a partir da mera participação.

**Regra:** manter tipos de relação separados, por exemplo `causal_chain` e `evidence_agent`, com IDs originais e cardinalidade N:N. Não inventar agente, destino, evidência única ou causalidade para satisfazer o esquema atual. Para Cadeia_Causal, especificar suporte a `agent_id` opcional e array de evidências, além de mecanismo, consequência, alternativas, período, tipo e grau de suporte.

## 4. Implicações para o backup de 14 coleções do app

A suíte do app agora prova que as 14 coleções atuais sobrevivem ao ciclo `BackupFormat v1 → parse → validateBackupData` sem perda, inclusive campos de extensão. Isso **não** prova o mapeamento do JSON do extrator para essas coleções.

As 14 coleções do backup são: `events`, `evidences`, `causes`, `impacts`, `assessments`, `countryStudies`, `evidenceClaims`, `agents`, `relationships`, `indicators`, `consequenceCases`, `icehInputs`, `auditEvents` e `incidents`.

O núcleo integrado atual opera sobre dez coleções normalizadas. O adaptador converte `evidences` (cadastro de fontes legado) em `sources`, `evidenceClaims` em `evidences` e converte aliases U para R/F somente no workspace de validação, preservando os IDs U no backup original.

**Gap confirmado:** não há ainda coleção canônica e comportamento aprovado para triagem ICEH; a semântica de C1–C8 e cadeia causal não cabe com segurança numa transformação genérica. Campos desconhecidos e abas sem destino devem continuar preservados em envelope de compatibilidade/quarentena, com nome da aba, linha, ID original, dados brutos e proveniência.

## 5. Pendências bloqueadoras antes de qualquer importação

1. Definir um contrato versionado que cubra as 14 coleções do backup, o workspace normalizado e extensões/quarentena, sem sobreposição semântica de `evidences` (fontes) e `evidenceClaims` (afirmações).
2. Aprovar campo a campo o destino de C1–C8 e testar a preservação de seus arrays de registros/evidências.
3. Criar ou aprovar uma coleção distinta para triagem ICEH; proibir promoção automática de `ICEH_Triagem_2008` para `icehInputs`.
4. Projetar o esquema de cadeia causal com agente opcional, múltiplas evidências, mecanismo, destino, alternativas, período, tipo e suporte.
5. Preservar EVAG como associação evidência–agente com discriminador e seus limites de atribuição, sem juntar as linhas à cadeia causal.
6. Mapear todos os campos e períodos dos indicadores, inclusive moeda-base, cobertura, comparabilidade, classificação e vintage.
7. Implementar quarentena reversível para IDs duplicados/ambíguos, referências ausentes, cabeçalhos sem mapeamento e dados não reconhecidos; nenhum registro pode ser descartado silenciosamente.
8. Executar dois imports de teste em cópias somente leitura v14.0 e v14.1 após aprovação do contrato; comparar por ID, campo, célula e proveniência e provar idempotência.
9. Revalidar exportação, importação, backup e restauração em PWA/Android e registrar revisão independente.
10. Confirmar a preservação de fórmulas, texto da fórmula, cache e estado de cache. Em particular, as fórmulas sem cache em `Calculadora_ICEH!G5:G15` permanecem sem recálculo automático.

## 6. Critério de saída

Este documento é um diagnóstico técnico do Celular 2, não aprovação do contrato. A PR deve permanecer Draft até que os dez bloqueios sejam resolvidos e revisados. Nenhum score ICEH pode ser publicado por efeito da importação; toda entrada continua sujeita a fonte, evidência, unidade, período, método, classe epistemológica, normalização e aprovação formal.

**Estado ao fechar esta auditoria:** workbooks intactos; nenhuma versão-base escolhida; nenhuma importação; nenhuma alteração de fórmulas/pesos; nenhum deploy de produção; nenhum merge; nenhum score ICEH liberado.
