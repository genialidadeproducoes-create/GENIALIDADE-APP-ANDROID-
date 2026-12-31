# Reconciliação entre o Painel Integrado e as pendências de governança

**Data de referência:** 31/12/2026  
**Base examinada:** `docs/iceh-reconciled-90-fichas-2026-12-30`  
**Estado:** proposta documental para revisão; não altera dados nem comportamento do aplicativo.

## 1. Problema de reconciliação

O painel existente reúne métricas de uso local, cobertura nominal do catálogo, qualidade de metadados e leitura de integração. Esses números são úteis, mas não representam, por si só, o estado completo da governança do projeto.

A implementação atual em `app.js` calcula, entre outros:

- acontecimentos, países investigados, evidências e relações causais a partir do armazenamento local do usuário;
- pendências de investigações nacionais a partir de registros cujo estado não é exatamente `Validado`;
- presença de indicadores por combinação acontecimento–país, usando o catálogo carregado;
- classificação declarada dos indicadores e correspondência nominal com dimensões;
- estados metodológicos de dimensão por combinação acontecimento–país.

Essas métricas não consultam automaticamente o estado das PRs, execuções de CI, revisões independentes ou captura de fontes externas. Portanto, não devem ser interpretadas como um inventário completo das pendências institucionais do ICEH.

## 2. Duas camadas que não devem ser confundidas

### Camada A — operação local e cobertura do catálogo

Exibe o que existe no armazenamento local e no catálogo carregado naquele aparelho/versão. Deve preservar as ressalvas atuais:

- cobertura nominal não mede intensidade, causalidade ou qualidade;
- ausência de indicador não equivale a zero nem comprova ausência de impacto;
- metadados preenchidos não comprovam autenticidade ou validade da fonte;
- investigação local e ficha do catálogo são objetos distintos;
- um estado explícito de ausência só é aceito com trilha documental completa.

### Camada B — governança, validação e integração

Registra o estado verificável de cada frente de trabalho, com fonte, referência, responsável/revisor, data e critério de encerramento. Deve incluir separadamente:

1. revisão individual dos 77 indicadores adicionados;
2. revisão das nove fichas de metadados FMI de 2008;
3. captura e validação do CSV oficial M49, ainda não importado;
4. revisão metodológica e decisão sobre períodos que as fontes não informam;
5. revisão independente dos registros históricos;
6. CI e integração das PRs, sem presumir que CI aprovado equivale a aprovação metodológica;
7. decisões de arquitetura do painel e das cinco abas.

O estado desta camada deve ser obtido de registros versionados e verificáveis. Até existir uma integração automatizada, qualquer resumo exibido no aplicativo deve ser identificado como **snapshot documental com data de referência**, nunca como estado GitHub/Cloudflare em tempo real.

## 3. Fotografia documental em 31/12/2026

| Frente | Estado documentado | Critério para encerrar |
|---|---|---|
| 77 indicadores adicionados — PR #78 | Draft; todos pendentes de validação individual | Evidência primária localizada, valor/unidade/período conferidos, natureza da fonte e extração justificadas, revisão independente registrada |
| 9 metadados FMI de 2008 — PR #75 | Draft; nove casos pendentes | Regra de classificação aprovada e aplicada individualmente, sem inferir desembolsos a partir da janela do episódio |
| Cadastro geográfico M49 — PR #77 | Dados oficiais ainda não capturados/importados; staging pendente | CSV oficial preservado, hash e metadados de captura registrados, importação testada e reconciliação de entidades revisada |
| Filtro de CI — PR #79 | Draft; duas execuções anteriormente verificadas com sucesso | Integração aprovada separadamente; CI verde não autoriza merge por si só |
| Produção Cloudflare | Sem alteração nesta etapa | Qualquer mudança exige autorização e validação específica |
| Fórmula, pesos, planilha-mestre e scores | Preservados; sem alteração | Qualquer mudança depende de governança metodológica explícita e aprovação independente |

A fotografia acima é histórica e deve ser atualizada por nova verificação antes de ser apresentada como estado corrente.

## 4. Regras para o painel não induzir conclusões falsas

- Nunca somar pendências de camadas diferentes sem definir unidade de contagem.
- Não chamar combinação país–evento de “país” sem explicitar o denominador.
- Não tratar cobertura nominal como cobertura substantiva.
- Não misturar pendência de fonte, pendência metodológica, pendência de revisão, pendência de CI e pendência de implantação em um único número sem decomposição.
- Exibir numerador, denominador, data de referência, origem e regra de cálculo para cada indicador do painel.
- Preservar o histórico de snapshots; atualização não deve apagar a fotografia anterior.
- Quando a fonte ou o estado não puder ser verificado, exibir “não verificado” ou “pendente”, nunca inferir conclusão.
- Não calcular, estimar ou exibir score ICEH/ICEH* enquanto os requisitos de evidência e revisão independente não estiverem satisfeitos.

## 5. Especificação mínima para a próxima evolução visual

Cada item de governança deve ter, no mínimo:

- identificador estável;
- frente de trabalho e objeto afetado;
- estado controlado (`PENDENTE`, `EM_REVISAO`, `BLOQUEADO_POR_FONTE`, `VALIDADO_INDEPENDENTEMENTE`, `CONCLUIDO`);
- descrição objetiva do bloqueio;
- fonte primária e localizador;
- referência versionada (commit, PR ou documento);
- data da última verificação;
- critério de aceite;
- registro da revisão independente, quando aplicável.

O painel deve separar visualmente **estado operacional local**, **estado da evidência/metodologia** e **estado de integração técnica**. Um item só pode aparecer como concluído quando o seu próprio critério de aceite estiver demonstrado.

## 6. Salvaguardas

Esta proposta é documental. Não modifica o catálogo, as 90 fichas originais, os 77 acréscimos, as nove revisões FMI, o cadastro geográfico canônico, fórmulas, pesos, planilha-mestre, scores, dados locais, aplicativo em produção ou configuração Cloudflare. Não autoriza merge, deploy ou Release.

**Princípio:** a verdade dos dados precede a conclusão. O painel deve tornar as pendências legíveis, não escondê-las em um número agregado.
