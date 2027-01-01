# Reconciliação do painel de pendências — 31/12/2026

## Objetivo e limite
## Identidade do projeto — princípio permanente

O **GENIALIDADE ICEH é e sempre foi um único projeto integrado**. A Calculadora das Consequências e Causalidade, o Índice de Consequências Econômicas Humanas (ICEH) e o Painel Integrado não são três projetos, produtos, repositórios ou linhas independentes. São módulos funcionais e metodológicos interdependentes do mesmo sistema.

A separação utilizada neste documento em tópicos, módulos, PRs ou critérios de validação é exclusivamente uma forma de organizar o trabalho e tornar cada alteração verificável. Ela não muda a identidade, a arquitetura conceitual nem a unidade do projeto. Nenhuma frente deve ser considerada concluída isoladamente se a integração necessária com as demais ainda não estiver demonstrada.

### Contrato de integração do projeto

- **Calculadora das Consequências e Causalidade:** organiza acontecimentos, registros causais, evidências, comparações, consequências e controles contra dupla contagem. Uma variação aritmética não constitui, sozinha, atribuição causal.
- **Índice ICEH:** consome entradas elegíveis e rastreáveis conforme a Versão-Mestre, as definições operacionais, os pesos e os portões de validação aprovados. Não recebe automaticamente toda diferença ou lançamento da Calculadora como pontuação.
- **Painel Integrado:** apresenta os dados, relações, análises, resultados autorizados e pendências do mesmo projeto. O estado exibido deve refletir a evidência de integração real, sem transformar PR aberta, teste isolado ou dado ausente em conclusão.
- **Camada comum:** identidade de eventos/casos, fontes, evidências, períodos, unidades, proveniência, histórico, validação e trilha de auditoria devem manter vínculos consistentes entre os módulos.

### Critério de conclusão integrada

O projeto somente poderá ser declarado concluído quando, em conjunto:

1. os módulos estiverem implementados e conectados no fluxo real do sistema;
2. os contratos de dados e referências entre acontecimentos, causas, consequências, evidências e componentes ICEH forem consistentes;
3. a Calculadora demonstrar comparações reproduzíveis e controles de dupla contagem sem alegar causalidade indevida;
4. o ICEH demonstrar aderência à Versão-Mestre, aos pesos e às regras metodológicas aprovadas, sem preencher lacunas por inferência;
5. o Painel apresentar o estado real e permitir acompanhar o fluxo integrado de ponta a ponta;
6. os testes automatizados e de integração cobrirem os fluxos completos, e as validações humanas/metodológicas necessárias estiverem registradas;
7. a documentação, a versão de staging e a versão publicada forem reconciliadas, com autorização explícita para qualquer promoção à produção.

Até que todos esses critérios sejam comprovados, o estado correto é **projeto integrado em desenvolvimento**, ainda que módulos específicos tenham entregas ou testes aprovados.


Este documento propõe uma camada de reconciliação entre o quadro histórico de seis frentes exibido em Meu painel e as evidências técnicas produzidas depois da data-base de 20/12/2026.

É um registro de governança e rastreabilidade. **Não altera** o catálogo de 90 fichas, os indicadores, valores, períodos, fontes primárias, fórmula ICEH, pesos, planilha original, scores, cadastro geográfico canônico ou produção. Não encerra automaticamente nenhuma pendência.

## Regra de leitura

- Entregável concluído não significa frente integrada concluída.
- CI aprovado comprova somente os testes executados no commit e evento identificados; não aprova metodologia ou dados.
- PR aberta/Draft representa trabalho proposto, não integrado à base.
- Ausência de atualização não significa conclusão nem zero.
- A data de revisão deste documento não transforma evidência antiga em estado atual; cada linha precisa de fonte, commit/PR, escopo e critério de encerramento.

## Reconciliação das seis linhas históricas

| ID | Linha exibida no painel em 20/12 | Evidência posterior identificada | Leitura segura para o painel | Critério para alterar o estado |
|---|---|---|---|---|
| PEND-001 | Autoridade da Versão-Mestre ICEH 1.0 | DOC-ICEH-005 permanece identificado como autoridade; a base documenta a fórmula e mantém o motor bloqueado enquanto regras individuais não forem reconciliadas. | Manter a conclusão histórica da adoção da autoridade, mas explicitar que isso não encerra regras dos componentes nem libera score. | Preservar a adoção documental e vincular as pendências técnicas remanescentes por componente. |
| PEND-002 | Ucrânia 2022 | Há bloqueios documentais anteriormente registrados para U9/F4, U10 e U11; os materiais citados não autorizam completar séries ou pontuar. | Estado atual não confirmado nesta reconciliação; manter pendente até revisão individual dos bloqueios e evidências. | Para cada componente: fonte primária, período, unidade, transformação, memória de cálculo e revisão independente. |
| PEND-003 | ICEH 2008 | Existe cobertura financeira bruta organizada para 2008, explicitamente separada de scores oficiais; o painel informa que não entra no cálculo. | Não confundir organização de observações com normalização, validação ou cálculo dos componentes F1–F6. | Reconciliar série, moeda, unidade, período, regra do componente e memória de cálculo; validação independente antes de qualquer score. |
| PEND-004 | Calculadora C1–C8 | A base contém módulos e registros estruturados para causas, agentes, mecanismos, contrafactuais e fatores concorrentes; os próprios módulos indicam campos e vínculos ainda pendentes. | A existência do módulo/testes não comprova completude das investigações nem atribuição causal validada. | Evidência por registro, vínculo documental, agente conforme fonte, mecanismo, contrafactual, fatores concorrentes, método e revisão. |
| PEND-005 | Dívida | A documentação histórica registra reconciliação de contratos, decisões, desembolsos, juros, amortizações e saldos por credor como trabalho necessário. | Não há base suficiente neste documento para declarar a frente concluída ou quantificar saldo consolidado. | Reconciliação por instrumento e credor, com moeda, datas, fluxo, saldo, fonte, regras de conversão e prevenção de dupla contagem. |
| PEND-006 | Ciclo histórico 1982–2000 | Há materiais e revisões de indicadores históricos em PRs de documentação; períodos de crise e períodos de desembolso/recapitalização não podem ser tratados como equivalentes sem prova. | Manter revisão pendente; não propagar automaticamente janelas de crise como períodos de desembolso. | Validar país, instituição, instrumento, período de fluxo, unidade, fonte e transformação para cada ficha/indicador. |

## Evidências de trabalho posterior — sem efeito automático de encerramento

### PR #75 — nove metadados históricos do FMI

[PR #75](https://github.com/genialidadeproducoes-create/GENIALIDADE-APP-ANDROID-/pull/75) mantém nove revisões de metadados em estado PENDING_REVIEW. A Tabela A2 do estudo do FMI informa valores de recapitalização bancária em percentual do PIB, mas não fornece datas/duração dos desembolsos nem série anual. As janelas da Tabela A1 são episódios de crise e não devem ser convertidas em períodos de desembolso. A divergência de período para Bélgica e Rússia permanece sem alteração do catálogo.

### PR #77 — fontes e classificações geográficas

[PR #77](https://github.com/genialidadeproducoes-create/GENIALIDADE-APP-ANDROID-/pull/77) separa M49, grupos de renda do Banco Mundial, IDH do PNUD e fontes UNESCO-UIS. O CI executado no commit fe95a6a31c601e0c3c8287010b552430c288162f passou, mas a captura oficial do CSV M49 e a reconciliação das entidades continuam necessárias. A aprovação do CI não equivale a importação ou validação geográfica.

### PR #78 — rastreabilidade dos 77 indicadores adicionados

[PR #78](https://github.com/genialidadeproducoes-create/GENIALIDADE-APP-ANDROID-/pull/78) permanece aberta e Draft. Os 77 registros continuam sujeitos a revisão individual. As 65 leituras de gráficos da OCDE foram comparadas com as figuras correspondentes, mas ainda aguardam revisão independente. Os oito registros do FMI, o registro Cambridge e os três registros associados ao Federal Reserve também não devem ser tratados como validação concluída. A correção de atribuição bibliográfica do Pânico de 1893 não altera valor ou período.

### PR #79 — correção do gatilho de CI

[PR #79](https://github.com/genialidadeproducoes-create/GENIALIDADE-APP-ANDROID-/pull/79) permanece aberta e Draft. As execuções de push e pull_request verificadas passaram no commit 1636a165c781ae4e67d3bec49a1cec59a704ee03. Enquanto a PR não for integrada à branch-base, isso não comprova que PRs destinadas à base recebam o gatilho corrigido.

### PR #82 — testes de ciclo de vida do Service Worker

[PR #82](https://github.com/genialidadeproducoes-create/GENIALIDADE-APP-ANDROID-/pull/82) permanece aberta e Draft. No commit inicial `da71d3adc495671ae81e6b29edb63fe7882327aa`, as execuções `push` (run 1259) e `pull_request` (run 1260) passaram; o relatório indicou 416 testes aprovados. Na revisão posterior, commit `eda4d3d064cce0074691b26711433df8df4c0d73`, retirei da PR #82 a alteração duplicada do filtro `pull_request.branches` que incluía a branch-base reconciliada. A PR #79 permanece como proposta única para esse filtro de base; a PR #82 conserva apenas a inclusão da própria branch no filtro `push`, para executar CI no branch de testes. A execução `push` 1261 passou nesse novo commit, incluindo verificação de sintaxe e testes unitários; não foi localizada execução `pull_request` vinculada ao novo SHA. Isso valida o pipeline executado, não comprova instalação, persistência/offline em aparelho físico, nem autoriza deploy. Nenhuma PR foi mesclada nesta reconciliação.

## Atualização de evidências — 31/12/2026, revisão posterior

Esta seção complementa o retrato anterior sem substituir a data-base histórica do painel.

### PR #75 — atualização verificável da revisão FMI 2008

- HEAD documental: `ad3b39df4c0940a596ae6dfb39d4dd33fbc05d04`.
- Estado consultado: aberta, Draft, não mesclada; GitHub informou mergeabilidade `true` nesta consulta.
- A comparação individual encontrou 7/9 períodos cadastrados coincidentes com a janela de episódio da Tabela A1; Bélgica e Rússia divergem.
- A Tabela A2 não informa período de desembolso. A janela de episódio não pode ser usada como substituto.
- A revisão permanece documental e candidata. Nenhum dos nove períodos, valores, classes ou fichas foi alterado.
- Não foi localizada execução de CI associada ao HEAD documental consultado.

### PR #78 — atualização da matriz de 77 indicadores

- HEAD documental: `90e3e103d355cc427ea46bafaa49d54af2707dc2`.
- Estado consultado: aberta, Draft, não mesclada; GitHub informou mergeabilidade `true` nesta consulta.
- O complemento da auditoria FMI separa a janela [T,T+3] da perda de produto coreana, o ano do PIB de referência do custo fiscal e as medidas de pico de liquidez/NPL. Também esclarece que a redação das quatro fichas A2 não prova data de desembolso.
- Os 77 indicadores continuam pendentes de revisão individual independente. Não foi localizada execução de CI para este HEAD.
- Nenhum valor, período, classificação, ficha, fórmula ou peso foi alterado.

### Leitura consolidada para o painel

A situação dessas duas frentes deve ser exibida como **trabalho documental avançado, ainda não integrado e sem aprovação metodológica final**. A mergeabilidade informada pelo GitHub não significa aprovação, integração ou autorização para mesclar. O próximo critério verificável é obter revisão independente documentada e CI correspondente ao HEAD final de cada PR, antes de qualquer proposta de integração.

## Defeito de apresentação identificado no painel

O bloco projectClosure em index.html está explicitamente datado de 20/12/2026 e corretamente se descreve como retrato histórico. Entretanto, as seis linhas são o resumo de frentes prioritárias, não um registro exaustivo nem um estado reconciliado com os trabalhos posteriores.

**Proposta de melhoria de interface, ainda não implementada:** manter o quadro histórico intacto e acrescentar um segundo bloco, separado, denominado “Atualizações posteriores em reconciliação”, com data de corte, referência de evidência, estado de integração (PR aberta/Draft/mesclada), escopo coberto, pendência residual e próximo critério verificável. Não substituir o estado histórico por inferências.

## Campos mínimos recomendados para cada atualização

1. ID estável da pendência e frente relacionada.
2. Estado histórico preservado e sua data-base.
3. Estado de trabalho atual com vocabulário controlado: NAO_REVISADO, EM_REVISAO, BLOQUEADO_POR_FONTE, AGUARDANDO_REVISAO_INDEPENDENTE, PR_ABERTA_DRAFT, INTEGRADO_VERIFICADO ou CONCLUIDO_COM_CRITERIO.
4. Evidência identificável: URL/arquivo, commit, PR, execução CI e escopo exato.
5. Critério de encerramento e evidência ainda ausente.
6. Responsável/revisor e data da revisão.
7. Efeito autorizado: documentação, staging, catálogo, metodologia ou produção — com aprovação explícita quando aplicável.

Os estados acima descrevem o fluxo de trabalho; não são pontuações e não devem alimentar a fórmula ICEH.

## Critérios de aceitação desta reconciliação

- O quadro de 20/12 permanece preservado como histórico.
- Nenhuma PR aberta/Draft é apresentada como integrada.
- Nenhum CI é apresentado como validação metodológica.
- Nenhum dado ausente é convertido em zero ou estimativa.
- Nenhum período de crise é tratado como período de desembolso sem fonte.
- O ICEH continua sem score final até evidência, regras individuais e revisão independente.
- Nenhuma alteração de catálogo, pesos, fórmula, planilha original, scores ou produção é autorizada por este documento.

**Estado deste documento:** proposta documental para revisão; não implementada no painel e não constitui encerramento de pendências.

### PR #83 — contrato integrado e rastreabilidade SRC/EVD

- HEAD consultado: `83e66ec7db507e8d591317fc31e6f9d4437d36ef`.
- Estado: aberta, Draft, não mesclada; GitHub informou mergeabilidade `true`.
- Escopo: contrato de ponta a ponta da Calculadora, causalidade, integridade de custos, componentes ICEH e Painel; auditorias de referências de eventos/evidências e qualidade documental.
- Correção adicional: registros documentais sem ID próprio são explicitamente pendentes; IDs vazios ou ausentes não podem sustentar a extração de componentes ICEH. Nenhum ID é criado automaticamente.
- CI do HEAD: push #1317 e pull_request #1318 passaram; 347 testes principais + 82 testes adicionais = 429 aprovados, zero falhas; sintaxe aprovada.
- Preview Cloudflare Pages: https://0362a8ba.genialidade-producoes-app.pages.dev, build e deploy de preview concluídos.
- A proposta SRC/EVD permanece apenas documental/staging: não divide nem migra os registros operacionais. Nenhuma fórmula, peso, score, ficha histórica, planilha original ou produção foi alterada.
- **Leitura para o painel:** avanço técnico integrado, ainda não mesclado e sem aprovação metodológica final. Testes e preview não substituem revisão humana, validação de dados ou autorização de produção.


## Atualização técnica verificável — 01/01/2027

Esta seção corrige e complementa os estados de CI registrados nas seções anteriores. Ela não altera a data-base histórica de 20/12/2026 nem encerra qualquer pendência metodológica.

### PR #82 — ciclo do Service Worker

- HEAD: `eda4d3d064cce0074691b26711433df8df4c0d73`.
- CI push #1261: concluído com sucesso.
- Não foi localizada execução `pull_request` para esse HEAD. Portanto, o CI de PR permanece não comprovado neste commit.
- Os testes são automatizados; não substituem ensaio físico de instalação, persistência e navegação offline.

### PR #83 — contrato integrado e SRC/EVD

- HEAD atual: `1de5b1b26cb7a34141e8628fde09cdff39cad6b5`.
- CI push #1330 e CI pull_request #1331: ambos concluídos com sucesso.
- O texto anterior que indicava HEAD `83e66ec7...` e execuções #1317/#1318 é histórico e não identifica o HEAD atual.
- O contrato estrutural continua sem autenticar conteúdo de fonte, validar metodologia ou provar causalidade.

### PR #84 — contrato estrutural de componentes R/F

- HEAD atual: `7a3b0d10508400e146a7e1d539e2d0211fc3fd98`.
- CI push #1332 e CI pull_request #1333: ambos concluídos com sucesso.
- A tolerância numérica de `1e-12` está restrita às asserções dos testes para comparação de ponto flutuante. Não houve arredondamento ou alteração dos pesos/fórmulas de produção.
- O teste protege consistência estrutural entre registros; não aprova regras individuais, qualidade de dados, ponderação metodológica ou score.

### Estado de integração e salvaguardas

Na consulta de 01/01/2027, as PRs #81, #82, #83 e #84 permaneciam abertas, Draft e não mescladas. As PRs #83 e #84 estavam com CI push e pull_request aprovados nos HEADs acima; a PR #82 tinha somente CI push confirmado no HEAD consultado; a PR #81 ainda requer CI do novo commit documental. Nenhuma execução de CI equivale a revisão independente ou aprovação metodológica.

Nenhuma fórmula, peso, score, ficha, catálogo, planilha original ou produção Cloudflare foi alterada por esta atualização documental.
