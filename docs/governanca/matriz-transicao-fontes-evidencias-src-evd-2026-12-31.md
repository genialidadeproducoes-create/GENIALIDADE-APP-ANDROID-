# Matriz de transição — fontes e evidências (SRC/EVD)

**Projeto:** GENIALIDADE ICEH — sistema único integrado  
**Data:** 31/12/2026  
**Estado:** proposta de compatibilidade e governança; não autoriza migração, importação ou promoção de dados.

## 1. Objetivo e limite

O aplicativo atual mantém registros documentais na coleção `evidences`. Esses registros contêm campos bibliográficos e de evidência no mesmo objeto (por exemplo: `title`, `author`, `period`, `url`, `notes`, `kind`, `eventId` e `catalogId`). O contrato de intercâmbio XLSX 0.2.0-draft já separa as tabelas `Fontes` e `Evidencias`, com referências tipadas e proveniência por célula.

Esta matriz descreve como reconciliar os dois modelos sem presumir equivalência. Não cria identificadores SRC/EVD para registros existentes, não divide registros automaticamente e não altera o banco atual.

## 2. Três conceitos que não podem ser confundidos

| Conceito | Identidade | Função |
|---|---|---|
| Artefato de extração (`sources[]` no envelope) | `sourceId` do pacote | Identifica o arquivo/extração recebida: esquema, versão do extrator, nome do arquivo, SHA-256 e metadados brutos. Não é a instituição citada nem uma evidência individual. |
| Fonte bibliográfica (`Fontes`) | `fonte_id`, referenciada por `sourceRef` | Identifica a publicação, base de dados, instituição ou recurso consultado, com os metadados próprios da fonte. |
| Evidência documental (`Evidencias`) | `evidencia_id`, referenciada por `evidenceRef` | Identifica o documento, observação, tabela, trecho, registro ou item probatório efetivamente usado para sustentar uma afirmação. |

A presença de um arquivo no envelope não cria uma fonte bibliográfica. A existência de uma fonte bibliográfica não prova que um documento específico foi consultado. A existência de uma evidência não valida, por si só, o conteúdo ou a interpretação.

## 3. Campos do modelo operacional atual

O objeto operacional `evidences[]` usa `id` como identificador do registro e reúne, conforme a origem do cadastro:

- `title`, `author`, `period`, `url`, `notes`, `kind`;
- `eventId` e, em registros oriundos do catálogo, `catalogId`;
- `createdAt`.

A coleção pode conter registros legados com campos incompletos ou classificação genérica `Registro / evidência`. A auditoria estrutural agora expõe essas pendências, mas não as corrige nem decide a natureza documental.

## 4. Crosswalk conservador proposto

| Campo operacional | Destino candidato | Regra |
|---|---|---|
| `evidences[].id` | `Evidencias.evidencia_id` | Preservar como candidato a ID de evidência, sujeito a unicidade e conferência do registro original. Nunca reutilizar automaticamente como `fonte_id`. |
| `title`, `author`, `period`, `url`, `notes`, `kind` | `Evidencias.rawRecord` e/ou `Fontes.rawRecord` | Preservar os valores brutos. A alocação entre fonte bibliográfica e evidência só ocorre após revisão semântica registro a registro. Não duplicar os mesmos campos em duas entidades sem justificativa. |
| `eventId` | referência tipada para `Acontecimentos` | Criar `eventRef` apenas se o ID resolver para um único evento no escopo e a relação for confirmada. |
| `catalogId` | referência ao catálogo histórico | Manter como referência/campo legado separado; não converter em `eventRef` sem demonstrar equivalência de identidade. |
| `createdAt` | metadado operacional de captura | Preservar como data de registro no sistema; não confundir com data de publicação, ocorrência, vigência ou consulta da fonte. |

**Regra crítica:** um único objeto operacional não pode ser dividido em dois registros só porque o contrato de intercâmbio possui duas tabelas. Se a distinção entre publicação e item documental não estiver demonstrada, manter o registro em staging/quarentena como não reconciliado.

## 5. Referências tipadas no contrato 0.2.0-draft

- `sources[]`: manifesto dos artefatos de extração, com hash e versão.
- `Fontes`: destino de `sourceRef` em relações bibliográficas.
- `Evidencias`: destino de `evidenceRef`.
- `Evidencias` pode apontar para `Fontes` por `fonte_id` + `references.sourceRef`, e para `Acontecimentos` por `evento_id` + `references.eventRef`.
- `Indicadores` pode referenciar fonte, evento e evidência.
- `Cadeia_Causal` pode referenciar evento, agente e uma lista explícita de evidências.
- `ICEH_Triagem_2008` pode referenciar evidência e indicador.
- `Vinculos_Evidencia_Agentes` mantém vínculo documental explícito entre evidência e agente.

Cada referência composta por `sourceId` + `recordId` deve resolver para exatamente um registro da tabela de destino. IDs iguais em arquivos distintos não são a mesma identidade. Referências ausentes, órfãs, ambíguas ou divergentes ficam pendentes; não se resolvem por semelhança textual.

## 6. Estados de reconciliação

1. `LEGACY_UNCLASSIFIED`: registro operacional preservado, sem decisão sobre sua decomposição em fonte/evidência.
2. `CANDIDATE_EVIDENCE`: há elementos para tratar o registro como evidência, mas falta revisão.
3. `CANDIDATE_SOURCE`: há elementos para tratar o registro como fonte bibliográfica, mas falta revisão.
4. `CANDIDATE_SOURCE_AND_EVIDENCE`: possível relação entre duas entidades, ainda sem promoção automática.
5. `RECONCILED`: identidade e relações conferidas com proveniência e revisão documentadas.
6. `QUARANTINED`: conflito, ausência ou ambiguidade impede a reconciliação.

Esses estados são proposta de staging; não são valores gravados na coleção operacional atual nem aprovação metodológica.

## 7. Critérios mínimos antes de qualquer migração

- Cópia de origem preservada e hash conferido.
- Inventário e contagem dos registros operacionais antes/depois.
- IDs originais preservados e duplicidades explicitamente resolvidas por revisão, sem fusão automática.
- Separação demonstrável entre publicação/fonte e documento/evidência.
- Referências tipadas resolvidas por `sourceId` + `recordId`.
- Proveniência por campo/célula mantida quando a origem for XLSX.
- Campos ausentes mantidos como ausentes; nunca preenchidos com zero, texto presumido ou proxy.
- Teste de round-trip sem perda do conteúdo bruto.
- Relatório de diferenças e aprovação humana independente.
- Plano de rollback e autorização específica antes de qualquer gravação no cadastro operacional.

## 8. Não objetivos e salvaguardas

Esta proposta não:

- altera o esquema operacional nem o XLSX original;
- cria, renomeia, funde ou exclui registros SRC/EVD;
- atribui automaticamente uma fonte a uma evidência;
- altera indicadores, períodos, unidades, fórmulas, pesos, parâmetros, scores ou gates;
- valida autenticidade, causalidade, responsabilidade ou qualidade metodológica;
- autoriza importação, merge, deploy ou publicação em produção.

O contrato `genialidade.iceh.interchange` 0.2.0 permanece `preview-only`. A Calculadora, o Índice ICEH e o Painel continuam módulos do mesmo projeto integrado.

## 9. Contrato de reconciliação e relatório por ficha/indicador

A reconciliação executável usa as tabelas tipadas do pacote de staging em **srcEvdRegistry.tables.Fontes** e **srcEvdRegistry.tables.Evidencias**. O manifesto **sources[]** do pacote continua reservado aos artefatos de extração; ele não é a tabela de fontes bibliográficas.

### 9.1 Identidade e vínculo tipado

Cada registro tipado mantém **sourceId + recordId**, **rawRecord**, **provenance** e, no caso de uma evidência, **references.sourceRef**. A chave composta é obrigatória: um **recordId** isolado não identifica univocamente um registro entre arquivos/pacotes.

- **Fontes**: **recordId** deve coincidir com **rawRecord.fonte_id**.
- **Evidencias**: **recordId** deve coincidir com **rawRecord.evidencia_id**.
- **Evidencias.references.sourceRef** deve resolver para exatamente uma linha de **Fontes** e seu **recordId** deve coincidir exatamente com **Evidencias.rawRecord.fonte_id**; uma referência tipada divergente, ausente ou órfã bloqueia a reconciliação.
- O indicador deve referenciar a evidência por **evidenceRef** composto. **evidenceId** legado, isolado, não é suficiente.
- Se o indicador também informar **sourceRef**, ele deve coincidir com a fonte vinculada à evidência.
- Não se estabelece vínculo por título parecido, nome de instituição, URL aproximada ou coincidência de período.

### 9.2 Classificação e revisão explícitas

A tabela de destino distingue a natureza do registro: **Fontes** é referência bibliográfica; **Evidencias** é documento/observação/trecho efetivamente usado. Para que qualquer um dos dois possa alimentar extração ICEH, a linha deve apresentar:

- **rawRecord.reconciliation_status = "RECONCILED"**;
- **rawRecord.reconciliation_reviewer**, **rawRecord.reconciliation_date** e **rawRecord.reconciliation_reference**;
- **provenance.fields** deve conter, para cada campo bruto utilizado na identidade, classificação, referência ou metadado obrigatório, uma localização de origem com **sheet** e **cell** não vazios; um objeto de proveniência meramente não vazio não basta;
- Fonte bibliográfica: título, autor/instituição, período/ano de publicação, tipo de fonte não genérico e URL HTTP(S) ou DOI válido, cada qual com proveniência de célula;
- Evidência documental: título do documento, tipo documental não genérico e localizador específico (**page**, **table**, **row**, **sheet**, **section**, **paragraph**, **figure**, **item**, **record** ou equivalente), com proveniência de célula para esses campos e para **evidencia_id**, **fonte_id** e referências de evento/catálogo presentes.

O estado **RECONCILED** só deve ser aplicado depois de conferência humana e registro da referência de revisão. A presença de campos, sozinha, não autentica documento nem aprova metodologia.

### 9.3 Duplicidades e referências compartilhadas

A auditoria diferencia:
- IDs compostos duplicados dentro da mesma tabela/pacote — bloqueadores;
- fontes com DOI exato repetido — possíveis duplicidades a revisar; URL normalizada repetida só gera candidatura quando também coincide o título bibliográfico e o período/ano de publicação; URL institucional genérica compartilhada por publicações distintas não é duplicidade automática;
- evidências com mesma fonte, título documental e localizador — possíveis duplicidades a revisar, sem fusão automática;
- mesma referência usada por mais de uma ficha — referência compartilhada, exibida com todas as fichas/indicadores, sem tratá-la automaticamente como erro ou como duplicação de conteúdo.

A normalização de URL remove fragmentos e parâmetros comuns de rastreamento apenas para localizar coincidências exatas. Ela não substitui validação bibliográfica, comparação documental ou decisão humana.

### 9.4 Relatório por ficha e indicador

O Painel Integrado apresenta, por ficha, país, período, identificador da ficha, quantidade de indicadores, indicadores elegíveis e bloqueados, além dos códigos objetivos de cada pendência. As referências compartilhadas são listadas separadamente, com o identificador composto, quantidade de usos e fichas/indicadores vinculados.

Os registros operacionais anteriores em **evidences[]** continuam identificados como **LEGACY_UNCLASSIFIED** nesta etapa. São preservados integralmente; não recebem classificação automática nem são divididos em duas entidades. A ausência de **srcEvdRegistry** produz bloqueio fechado para extração, não um preenchimento presumido.

### 9.5 Gate de extração

A extração de R1–R5 e F1–F6 só aceita indicador cujo vínculo completo evidência → fonte bibliográfica esteja reconciliado e sem ambiguidades ou possíveis duplicidades exatas. Candidaturas manuais passam pelo mesmo gate. Registro legado, referência ausente, referência composta não resolvida, ID duplicado, classificação genérica, revisão ausente, proveniência ausente, localizador documental ausente ou fonte bibliográfica incompleta resultam em pendência e não entram nos componentes extraídos.

Esse gate não altera fórmula, peso, normalização, score ou regra metodológica. Apenas impede que entradas documentais ainda não reconciliadas cheguem à etapa de avaliação ICEH.

### 9.6 Escopo do relatório e referências legadas

O relatório integrado inclui duas populações, sem as fundir:
- todas as fichas atualmente presentes em `catalog[].countryData`, identificadas no relatório como `CATALOGO_ATUAL`;
- fichas operacionais registradas em `countryStudies`.

A etiqueta `CATALOGO_90_FICHAS` não deve ser usada para descrever todo o catálogo atual. O arquivo `tests/fixtures/catalog-ficha-baseline-90.json` é um comparador histórico específico de 90 pares país–acontecimento, extraído do snapshot de 20/12/2026; ele não define a quantidade total de fichas existentes hoje. A auditoria estrutural registrada em 31/12/2026 às 06:22 UTC contabilizou 106 fichas país–acontecimento no catálogo vigente, número que deve ser atualizado pela próxima execução da auditoria, não presumido como constante. A preservação do conjunto histórico de 90 pares e a cobertura do catálogo vigente são verificações distintas.

A leitura do catálogo é somente diagnóstica. Ela não cria uma ficha operacional, não converte automaticamente `source`, `url` ou `evidenceId` em referências tipadas e não altera o catálogo. Indicadores do catálogo sem `evidenceRef` tipada são reportados como pendentes.

Para ajudar a localizar relações que já existiam antes da estrutura tipada, o relatório também detecta `evidenceId` legado repetido e URL de fonte legada exatamente igual entre fichas. Essas ocorrências são apresentadas como referências compartilhadas não reconciliadas; não provam identidade documental, não substituem a chave composta e não autorizam fusão.

### 9.7 Persistência e preservação

O formato de backup local preserva srcEvdRegistry.tables.Fontes e srcEvdRegistry.tables.Evidencias. A validação do backup verifica somente o contêiner e a presença estrutural das duas tabelas. Os registros internos são mantidos sem coerção, preenchimento ou reclassificação automática, inclusive quando faltam identidade composta, proveniência, classificação, localizador ou dados de revisão.

A auditoria separa:
- registro ainda não revisado ou com tipo genérico;
- problema estrutural (por exemplo, identidade composta, rawRecord ou proveniência ausentes);
- referência compartilhada entre fichas;
- identidade composta duplicada;
- possível duplicidade bibliográfica ou documental por coincidência exata.

Essa separação evita que uma lacuna de cadastro seja confundida com uma duplicidade confirmada. Todos os sinais permanecem visíveis para conferência humana.

### 9.8 Estado atual e limite de conclusão

A implementação, o gate, o relatório e os testes automatizados não significam que os registros reais já foram individualmente reconciliados. A conclusão material da curadoria depende de examinar a documentação original de cada registro, confirmar a natureza bibliográfica/documental, conferir fonte e localizador, preencher proveniência e registrar quem revisou, quando e com qual referência.

Enquanto essa revisão não estiver documentada, o estado correto é pendente e o registro não alimenta a extração ICEH. Não se substitui a revisão por inferência de título, URL, autor, país, período ou proximidade entre linhas.


### 9.9 Verificação de registros tipados não vinculados

A auditoria de qualidade também percorre todas as linhas das tabelas Fontes e Evidencias, mesmo quando nenhuma ficha ou indicador as referencia. Assim, um registro não fica invisível apenas por ainda não ter sido associado a um indicador. O relatório aponta metadados de revisão ausentes, tipo genérico, título bibliográfico/documental, autoria/instituição, período de publicação, URL/DOI ou localizador documental ausentes.

Essas pendências não convertem o registro em evidência elegível. A linha permanece preservada no staging e só poderá mudar de estado após a revisão documental correspondente.

Para registros EVD, a ausência de associação explícita a um acontecimento aparece no inventário global como `EVENT_REFERENCE_UNCLASSIFIED`, mesmo que ainda não exista indicador consumidor, exceto quando a linha declara um escopo não-eventual revisado. Para preservar evidências legítimas sem evento único, o contrato aceita `event_scope_status` igual a `GENERAL_METHODOLOGY`, `REGIONAL_CONTEXT` ou `MULTI_EVENT_CONTEXT`, acompanhado de `event_scope_reason` e dos quatro campos completos de revisão (`reconciliation_status=RECONCILED`, revisor, data e referência). Sem esses elementos, a linha permanece pendente. Mesmo com escopo regional/metodológico aprovado, a evidência não pode ser usada em extração específica de um evento sem `evento_id` correspondente.


### 9.10 Inventário estrutural da candidata v14.1 — leitura de 31/12/2026

Foi inspecionada em modo somente leitura a candidata `GENIALIDADE_PROJETO_INTEGRADO_v14_1_CANDIDATA_CORRIGIDA_STATUS_2026-12-31.xlsx`. Ela permanece identificada como candidata não aprovada; este inventário não a promove a base-mestre nem substitui a autoridade metodológica ICEH 1.0.

A leitura das abas canônicas encontrou:
- 107 registros SRC, com 107 IDs `fonte_id` distintos;
- 124 registros EVD, com 124 IDs `evidencia_id` distintos;
- 91 IDs SRC distintos referenciados por EVD; nenhum EVD aponta para `fonte_id` inexistente;
- 16 registros SRC ainda sem vínculo a EVD;
- 4 EVD sem `evento_id`: `EVD-HIST-058`, `EVD-HIST-059`, `EVD-HIST-062` e `EVD-HIST-065`;
- 3 EVD sem data de publicação registrada: `EVD-HIST-048`, `EVD-HIST-049` e `EVD-HIST-050`;
- 2 SRC sem data de publicação registrada: `SRC-HIST-041` e `SRC-HIST-042`;
- 67 EVD com status textual exatamente `Em verificação`.

A ausência de `evento_id` não é preenchida em lote. A primeira conferência da fonte original `SRC-HIST-050` identificou dois subgrupos: `EVD-HIST-058` é metodologia geral do World Bank DRS e deve permanecer sem evento único; `EVD-HIST-062` reproduz fluxos para mercados emergentes e regiões, com linha Ásia sem decomposição por país, exigindo classificação regional/multievento em vez de atribuição automática a um país ou crise específica. Para `EVD-HIST-059` e `EVD-HIST-065`, há referência cruzada explícita na aba `Reconciliacao`: `REC-HIST-040` a `REC-HIST-045` vinculam a primeira à `EVT-1997-001`, e `REC-HIST-055` a `REC-HIST-060` vinculam a segunda ao mesmo acontecimento. Isso constitui proposta de associação rastreável — não revisão humana final: o campo `evento_id` das duas linhas EVD segue vazio, e o período observado (1990, 1995 e 2000) ultrapassa a janela do evento (1997–1999), devendo ser descrito como contexto histórico, não como data de ocorrência da crise. Manter o bloqueio até um revisor confirmar a finalidade dessa associação e registrar a decisão.

Os 16 SRC sem EVD vinculada são: `SRC-ICEH-001`; `SRC-F-001` a `SRC-F-011`; `SRC-F-021`; `SRC-HIST-021`; `SRC-HIST-025`; e `SRC-HIST-038`. A condição significa “fonte cadastrada sem evidência apontando para ela”, não “fonte inválida”. Manter cada registro; determinar se é documentação metodológica, apoio contextual, referência superada, fonte sem extração ou vínculo pendente. Não excluir nem associar automaticamente.

Foram encontrados dois pares de URLs exatamente iguais:
- `SRC-2008-007` e `SRC-2008-011`, ambos apontando para a página Treasury “AIG Program Status”;
- `SRC-HIST-010` e `SRC-HIST-038`, ambos apontando para o comunicado IMF Press Release 98/59 sobre o Brasil.

São possíveis duplicidades bibliográficas, não duplicidades documentais confirmadas. Preservar os quatro IDs até comparar título, versão, conteúdo, escopo e referências de uso; qualquer futura consolidação deverá registrar o ID canônico, o alias e a decisão de revisão, sem apagar o histórico.

Os campos `data_publicacao` vazios não devem receber a data de acesso, a data do acontecimento ou uma data inferida. Conferir a página/documento original e, se a publicação não declarar uma data, registrar explicitamente “não indicada na fonte” segundo a convenção aprovada, preservando a distinção entre data de publicação, data do documento, data de consulta e data do evento.

A aba `Auditoria_Integridade` ainda apresenta snapshot de 56 abas e 121 evidências; a candidata lida contém 59 abas e 124 EVD. É uma defasagem de três abas e três evidências no resumo. Atualizar as métricas a partir das tabelas-base e reexecutar a conferência antes de aprovar a candidata. A aba `Vinculos_Evidencia_Agentes` contém cinco relações EVAG; são vínculos associativos e não devem ser somados à contagem de EVD. A aba `Fontes_ICEH_11` contém 16 códigos locais S01–S16; eles não são IDs SRC e não devem ser promovidos automaticamente à tabela `Fontes`.

A coluna `status_verificacao` contém 67 linhas com o rótulo `Em verificação`, além de vários textos livres como “conferido” ou “transcrição incorporada”. O rótulo textual não comprova, isoladamente, revisão humana completa. A planilha não apresenta nas tabelas canônicas um conjunto uniforme de campos por linha que registre revisor, data e referência da revisão. A auditoria ficha a ficha deve manter esses dados em registro de revisão rastreável, sem transformar o texto de status em prova de conferência.

Por fim, o catálogo operacional do aplicativo e esta candidata de planilha não devem ser fundidos só porque ambos contêm país, evento, fonte ou período. O catálogo do aplicativo foi auditado separadamente; esta candidata contém seu próprio conjunto de acontecimentos/indicadores. Até existir uma tabela de correspondência verificável entre cada ficha país–acontecimento do catálogo e os IDs SRC/EVD efetivamente relacionados, a cobertura das fichas e a cobertura documental desta planilha são denominadores separados.

Este inventário é estrutural e bibliográfico preliminar. Não comprova que as 90 fichas históricas, as fichas atuais do catálogo ou os 124 registros EVD tenham sido individualmente conferidos nos documentos originais. Todas as linhas sem revisão humana registrada permanecem pendentes e impedidas de alimentar a extração ICEH.
### 9.11 Conferência inicial da fonte World Bank — SRC-HIST-050

A URL cadastrada para `SRC-HIST-050` foi aberta e cotejada com o PDF oficial do Banco Mundial, *Global Development Finance 2009: Summary and Country Tables*, © 2009, ISBN 978-0-8213-7842-7, disponível em:
`https://documents1.worldbank.org/curated/en/624521468160182106/pdf/493170PUB0v20G101Official0Use0Only1.pdf`

Resultado da conferência de localizador e escopo:
- `EVD-HIST-059`: a tabela da Indonésia, seção 1 — *Summary external debt data*, está na página impressa 130; a seção 7 — *Long-term external debt*, está na página impressa 131. O localizador atual “páginas impressas 129–130” está deslocado em uma página e deve ser corrigido para “páginas impressas 130–131”. A página impressa 129 pertence à Dominica, não à Indonésia.
- `EVD-HIST-065`: o localizador da seção 7 na página impressa 131 está correto. Foram cotejadas as categorias de dívida PPG, credores multilaterais/bilaterais, credores privados, bancos comerciais e dívida privada não garantida com os valores transcritos para 1990, 1995 e 2000.
- `EVD-HIST-058`: a seção metodológica do documento distingue dívida pública e publicamente garantida reportada em base loan-by-loan (com exceções para informações de alguns credores multilaterais) de dívida privada não garantida, que é publicada em agregados anuais e pode conter estimativas quando não há reporte. Essa limitação deve permanecer ligada ao indicador e à evidência; não converter o agregado privado em observação por empréstimo.

A conferência foi documental/técnica do arquivo publicado e dos localizadores; não substitui a revisão humana independente exigida pelo protocolo. Não foram alteradas as linhas da planilha candidata, os valores transcritos, o identificador do evento ou qualquer pontuação. As correções propostas — ajuste do localizador de `EVD-HIST-059` e decisão explícita sobre a associação temática de `EVD-HIST-059`/`065` — devem ser lançadas na candidata apenas após o revisor autorizado registrar nome, data e referência da revisão.
### 9.12 Conferência da fonte RBA — SRC-HIST-051 / EVD-HIST-062

A URL oficial da Reserve Bank of Australia para *Capital Flows to East Asia: The Facts*, de Gordon de Brouwer (RBA Annual Conference, 1999), foi aberta e cotejada com a descrição e o quadro da evidência:
`https://www.rba.gov.au/publications/confs/1999/de-brouwer.html`

A página confirma que a Tabela 1, *Net Private Capital Flows to Emerging Markets*, apresenta duas classificações distintas: fluxos por instrumento para o conjunto dos mercados emergentes (FDI, carteira, empréstimos bancários e outros) e fluxos por região (Ásia, América Latina e outras regiões). As colunas cobrem médias para 1977–1982, 1983–1989 e 1990–1994, seguidas de valores anuais para 1995, 1996, 1997 e 1998. A linha Ásia é agregada regional; não é uma decomposição por Indonésia, Coreia ou Tailândia.

O texto introdutório também informa que a discussão de fluxos asiáticos considera cinco economias afetadas — Indonésia, Coreia, Malásia, Filipinas e Tailândia — enquanto a definição atual de `EVT-1997-001` lista três casos centrais (Tailândia, Indonésia e Coreia do Sul). Portanto, a evidência apoia o contexto regional e a reversão de fluxos, mas não deve ser tratada como observação individual de um desses três países nem atribuída automaticamente a um único evento nacional.

Tratamento proposto: manter `EVD-HIST-062` sem `evento_id` até que a revisão humana registre `event_scope_status=REGIONAL_CONTEXT`, uma justificativa explícita e a referência de revisão. O período e os cortes por instrumento/região devem permanecer distintos; não somar as duas classificações. A fonte e a tabela foram localizadas, mas a classificação formal e a aprovação metodológica continuam pendentes.
### 9.13 Conferência dos snapshots administrativos do FMI — SRC-HIST-039, 041 e 042

Os três endpoints oficiais do FMI foram cotejados como páginas de posição histórica (snapshots), e não como publicações bibliográficas com data editorial:

- `SRC-HIST-039` — *History of Lending Commitments: Russian Federation*, as of 31 October 1998. A fonte oficial apresenta o EFF com SDR 13.206.570 mil acordados, SDR 5.779.714 mil sacados e SDR 5.779.714 mil em aberto; o subcomponente SRF é SDR 3.992.470 mil acordados, SDR 675.020 mil sacados e SDR 675.020 mil em aberto. O stand-by de 11/04/1995 aparece com SDR 4.313.100 mil acordados e sacados e SDR 4.043.531 mil em aberto em 31/10/1998. A linha sustenta `EVD-HIST-046` e `EVD-HIST-050`; o SRF é subcomponente do EFF, não uma operação a somar novamente.
- `SRC-HIST-041` — *History of Lending Commitments: Russian Federation*, as of 30 September 2026. A página confirma que o stand-by de 28/07/1999 tinha SDR 3.300.000 mil acordados, SDR 471.429 mil sacados cumulativamente e saldo zero na data de corte. Isso confirma `EVD-HIST-048`, mas não informa juros, amortizações parcela a parcela ou custo líquido.
- `SRC-HIST-042` — *Russian Federation: Outstanding Purchases and Loans*, as of 31 December 2000. O total oficial é SDR 8.912.785.032, composto por modalidades distintas (stand-by/credit tranche/emergency, EFF, FCL/precautionary-liquidity e outras). Isso confirma `EVD-HIST-049` como posição agregada; não é saldo exclusivo de um acordo russo nem custo líquido de um programa.

**Semântica de datas a corrigir no cadastro:** nas páginas do FMI, “as of [data]” designa a data de referência/corte do snapshot. Não é, por si só, data de publicação. Portanto, a ausência de `data_publicacao` em `SRC-HIST-041`, `SRC-HIST-042`, `EVD-HIST-048`, `EVD-HIST-049` e `EVD-HIST-050` não deve ser preenchida com 30/09/2026, 31/12/2000 ou 31/10/1998. Preservar esses valores nos campos de data de referência/posição, quando existentes; manter publicação como não indicada na página.

Há duas ocorrências adicionais de possível desvio semântico no cadastro que requerem revisão: `SRC-HIST-039.data_publicacao` contém 1998-10-31, que é a data do snapshot; e `SRC-HIST-040.data_publicacao` contém 1998-12-31 e 1999-12-31, que são datas das posições anuais exibidas, não uma data bibliográfica única. Não substituir ou limpar em lote. Propor a migração dos valores para um campo explícito `data_referencia_snapshot`/`datas_referencia_observadas`, mantendo a trilha do valor anterior e anotando publicação não indicada, depois de validação da convenção pelo revisor.

A conferência confirmou os valores e a natureza das tabelas, mas não equivale à revisão humana independente nem demonstra a quitação, o serviço completo da dívida ou o custo líquido. Os campos de juros e amortização permanecem pendentes. Nenhum valor, data, vínculo ou status foi alterado na planilha candidata.
### 9.14 Comparação documental dos pares de URLs repetidas

Os dois pares de URL exata foram cotejados com as páginas originais. A ocorrência de URL repetida confirma duplicidade do cadastro de fonte, mas não implica duplicidade das evidências que utilizam a publicação.

**Treasury — `SRC-2008-007` e `SRC-2008-011`.** Os dois registros têm a mesma instituição, título *AIG Program Status* e URL. A página oficial apresenta uma única tabela com o compromisso máximo combinado de US$182,3 bilhões, a coluna agregada de US$205,0 bilhões de repayments/canceled or reduced commitments/interest/fees/gains e retorno positivo de US$22,7 bilhões; logo abaixo, discrimina Federal Reserve (112,5; 130,2; 17,7) e Treasury (69,8; 74,8; 5,0), em US$ bilhões. `EVD-2008-007` utiliza os totais combinados e `EVD-2008-011` utiliza a discriminação por entidade. São evidências distintas e complementares do mesmo documento; não fundir EVD, nem somar subcomponentes novamente aos totais. Proposta: manter `SRC-2008-007` como identificador canônico da página, registrar `SRC-2008-011` como alias histórico e migrar as referências SRC de EVD/REC somente após revisão e aprovação. A página não apresenta, no conteúdo consultado, uma data editorial inequívoca; a linha do tempo chega a março de 2013, mas isso não deve ser tomado automaticamente como data de publicação.

**IMF Press Release 98/59 — `SRC-HIST-010` e `SRC-HIST-038`.** Os dois registros apontam para a mesma URL canônica e a página oficial identifica o título *IMF Approves SDR 13 Billion Stand-By Credit for Brazil; Activates NAB*, publicada em 2 December 1998. `SRC-HIST-010` é utilizado por `EVD-HIST-011`/`REC-HIST-013`; `SRC-HIST-038` não tem EVD apontando para ele no inventário consultado. Proposta: manter `SRC-HIST-010` como canônico, classificar `SRC-HIST-038` como alias duplicado não utilizado, preservando o registro e seu histórico até a aprovação da revisão.

**Ação controlada de consolidação:** não apagar IDs nem atualizar referências na candidata por semelhança de URL. Depois da aprovação humana, registrar `canonical_source_id`, `alias_source_id`, justificativa, escopo documental, revisor, data e referência; atualizar em lote controlado todas as relações EVD/REC dependentes, conferir que os registros de evidência continuam distintos e comparar o antes/depois dos vínculos. Até lá, os dois pares continuam contados como possíveis duplicidades de fonte, sem fusão automática.
### 9.15 Matriz de correspondência entre catálogo e SRC/EVD

Foi executada comparação estrutural sem escrita entre `catalogo.js` no HEAD desta branch e as 107 linhas SRC da candidata v14.1. A leitura integral da estrutura identificou 21 eventos, 106 fichas país–acontecimento, das quais 92 têm indicadores e 14 estão com pendência de séries, e **500 entradas de indicador** (133 rótulos de indicador normalizados distintos). Todas as 500 entradas têm preenchidos `name`, `value`, `unit`, `period`, `method`, `source`, `url`, `classification` e `limitations`; isso é completude estrutural, não prova de fonte primária conferida. A distribuição de `classification` é 245 `observado`, 149 `derivado` e 106 `estimativa`. O total integral de 500 diverge do snapshot de continuidade anterior (496); diferença de quatro entradas a explicar comparando a evolução do catálogo, sem presumir que sejam novas adições aprovadas.

O catálogo contém 500 ocorrências de `url` (94 valores distintos) e 500 ocorrências de `source` (116 rótulos distintos). A candidata contém 107 IDs SRC únicos e 105 URLs distintas, considerando os dois pares de URL repetida. Resultado do teste de correspondência estrita: nenhuma das 500 URLs do catálogo coincide exatamente com uma URL de `Fontes.url_fonte`, após remoção apenas de espaços externos e barras finais; nenhum dos 500 rótulos `source` coincide exatamente, após normalização de caixa e pontuação, com `referencia_bibliografica` ou `titulo_documento` dos registros SRC. Portanto, os 94 valores distintos de URL e 116 rótulos de fonte do catálogo seguem sem ligação canônica identificada por chave textual exata.

Esse resultado não demonstra ausência de relação bibliográfica: URLs redirecionadas, versões, traduções, títulos abreviados e variações de citação podem representar o mesmo documento. Demonstra apenas que não existe correspondência exata automatizável com os campos atuais. Não promover vínculos por instituição genérica (FMI/Banco Mundial/OCDE), país, evento, ano ou similaridade de título sem localizar o documento e confirmar seu conteúdo/localizador.

Foi criada na branch desta PR a matriz candidata [`matriz-candidata-catalogo-src-evd-2026-12-31.csv`](https://github.com/genialidadeproducoes-create/GENIALIDADE-APP-ANDROID-/blob/test/integrated-project-end-to-end-contract-2026-12-31/docs/governanca/matriz-candidata-catalogo-src-evd-2026-12-31.csv), com 514 linhas e 27 colunas: 500 linhas de indicador e 14 linhas de ficha sem série/indicador. Cada linha contém a chave de ficha derivada `CATALOGO_ATUAL|event_id|país`, posição do indicador dentro da ficha, evento, país, valor/unidade/período/método, classificação, fonte e URL legadas, limitações, campos vazios para `candidate_source_ids`, `candidate_evidence_ids`, título/localizador documental validado, tipo/escopo da evidência e dados de revisão humana. A chave composta e a posição são identificadores operacionais da matriz, não novos IDs oficiais do catálogo. Todos os 500 indicadores tinham os nove campos estruturais básicos preenchidos; isso não os torna documentalmente reconciliados. Nenhum vínculo candidato SRC/EVD foi preenchido automaticamente e todas as linhas permanecem pendentes/bloqueadas. Para as 14 fichas sem indicador, a matriz registra `PENDENTE_SERIES_INDICADORES` e gate separado `BLOCKED_NO_INDICATOR_SERIES`.

Regras de decisão para essa matriz: (1) nenhuma associação SRC/EVD é aprovada por URL isolada; (2) uma fonte bibliográfica só comprova a existência/publicação de uma obra e não substitui a evidência documental que sustenta um valor; (3) a evidência deve apontar para o documento original e localizador que contém a observação; (4) referências compartilhadas permanecem relações muitos-para-muitos, sem duplicar documento ou somar valores; (5) indicadores sem correspondência verificada continuam pendentes e bloqueados para extração ICEH; (6) as 90 fichas do baseline histórico e as 106 fichas atuais permanecem populações separadas até a reconciliação ficha a ficha.

Esta é uma auditoria de correspondência estrita, não uma revisão humana nem uma avaliação semântica completa das 94 URLs e 116 rótulos. O inventário não altera `catalogo.js`, a candidata v14.1, o DOC-ICEH-005 Versão-Mestre ICEH 1.0, as fórmulas, os pesos ou as pontuações.
