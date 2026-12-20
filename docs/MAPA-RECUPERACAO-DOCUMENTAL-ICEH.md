# ICEH — recuperação documental e estado de fechamento

**Projeto:** Calculadora das Consequências e Causalidade · ICEH · Painel Integrado  
**Responsável / organização:** GENIALIDADE PRODUÇÕES  
**Arquitetura:** GENIALIDADE SYSTEM  
**Data de registro:** 20/12/2026  
**Estado:** Versão-Mestre ICEH 1.0 adotada; reconciliação das regras individuais dos componentes ainda em andamento.

## 1. Fontes examinadas e hierarquia

Foram examinadas cópias auditadas do projeto integrado, incluindo GENIALIDADE_PROJETO_INTEGRADO v13.13 e v14.0, além do Relatório de Auditoria Final — Fase 2 e do relatório de leitura v12.3.

As cópias auditadas são material de recuperação e consolidação. Elas não substituem o cadastro-mestre original aprovado. A versão exata do documento-mestre anterior não está transcrita nas cópias consultadas.

## 2. Etapas já concluídas — não reabrir

| Registro | Objeto | Estado confirmado | Tratamento |
|---|---|---|---|
| DOC-IBGE-001 | `tab05.xls` — Tabela 5 do Sistema de Contas Nacionais | Leitura e conferência concluídas | Não repetir; preservar correspondências e resultados aprovados no cadastro-mestre R. |
| DOC-IBGE-002 | `tab05.ods` — Tabela 5 do Sistema de Contas Nacionais | Leitura e conferência concluídas | Não repetir; preservar correspondências e resultados aprovados no cadastro-mestre R. |
| DOC-MESTRE-001 | Correspondências e resultados R1, R3 e R5 | Aprovados — preservar | Não redefinir métricas nem refazer a leitura da Tabela 5; sincronizar redação quando a tabela-mestre original estiver disponível. |
| DOC-MESTRE-002 | Correspondência R4/U4 | Definição preservada | Danos físicos, estoque de capital e disponibilidade operacional; distinguir dano direto, estoque de capital e proxy de operação. |
| DOC-MESTRE-003 | U1–U5 ↔ R1–R5 | Correspondência estrutural 1:1 aprovada | U1–U5 são parâmetros operacionais associados ao bloco R; não recebem peso adicional. |
| DOC-MESTRE-004 | U6–U11 ↔ F1–F6 | Correspondência estrutural 1:1 aprovada | U6–U11 são parâmetros operacionais associados ao bloco F; não recebem peso adicional. |
| DOC-ICEH-001 | Ucrânia 2022 — soma parcial 34,847 | Parcial — não é score final | Preservar apenas a soma parcial conhecida; não preencher faltantes com zero nem redistribuir pesos. |

**Confirmação da Tabela 5:** edição IBGE 2024, referência 2010. Os arquivos `tab05.xls` e `tab05.ods` foram lidos e conferidos em etapa anterior. O relatório Fase 2 determina que essa etapa seja registrada como concluída; mensagens antigas da cópia V2.0 sobre células não verificadas ou binário inacessível são desatualizadas e não devem reabrir o trabalho.

## 3. Estrutura oficial preservada

A estrutura confirmada no relatório Fase 2 é:

- `ICEH = 0,5R + 0,5F`;
- bloco R: R1–R5, 10% cada, total 50%;
- bloco F: F1–F6, 1/12 exato cada (8,333…%), total 50%;
- total dos onze componentes: 100%;
- U1–U5 correspondem a R1–R5; U6–U11 correspondem a F1–F6;
- U1–U11 são parâmetros operacionais e não recebem peso adicional.

A Tabela 5 do IBGE é registrada como fonte de componentes R já definidos. A leitura e conferência dos arquivos estão concluídas; o trabalho restante é sincronizar correspondências e resultados aprovados com a redação documental recuperada, sem redefinir componentes.

## 4. Descritores recuperados

| Parâmetro | Componente | Descritor encontrado | Limite |
|---|---|---|---|
| U4 | R4 | Danos físicos, estoque de capital e disponibilidade operacional | Manter dano direto, estoque e proxy de operação separados. |
| U6 | F1 | Crédito | Não inferir unidade, direção ou normalização sem o documento-mestre. |
| U7 | F2 | Liquidez | Preservar coberturas e perímetros distintos. |
| U8 | F3 | Câmbio | Não inventar taxa ou janela de referência. |
| U9 | F4 | Juros e financiamento | O DSR de famílias está identificado; o componente corporativo e a regra final ainda precisam ser conferidos. |
| U10 | F5 | Mercados financeiros | FSI 2.0, YTM corporativo, WIG-Ukraine e volatilidade de 30 dias aparecem no mapeamento; série completa e score precisam ser conferidos. |
| U11 | F6 | Solvência e risco | Um evento de distressed debt exchange foi usado como indicador preliminar; não equivale a default geral nem insolvência permanente. |

Para R1, R2, R3 e R5, os descritores individuais completos não são reproduzidos nesta cópia. R1, R3 e R5 têm correspondências/resultados anteriores aprovados e devem ser preservados. Não inventar nomes ou definições para preencher o texto ausente.

## 5. Ucrânia 2022 — estado de recuperação

A cópia auditada registra valores preliminares para U4 = 86,88; U6 = 100; U7 = 35,5; U8 = 78,41; U11 = 100. A soma parcial de 34,847 corresponde somente às contribuições disponíveis desses cinco parâmetros.

U9 (juros e financiamento) tem DSR de famílias identificado, mas carece de série numérica ampla e componente corporativo na cópia. U10 (mercados financeiros) tem métodos/fontes identificados — FSI 2.0, YTM corporativo, WIG-Ukraine e volatilidade de 30 dias — mas a série completa e o score precisam ser conferidos no cadastro-mestre. A soma parcial não é score ICEH da Ucrânia.

## 6. Crise de 2008 — estado bruto financeiro

O mapeamento recuperado contém 19 séries e 238 observações brutas (2007–2010). As séries estão organizadas por F1–F6/U6–U11, mas ainda não estão normalizadas com as regras completas do cadastro-mestre. O motor de cálculo foi testado com entradas temporárias, removidas após o teste; não há score histórico calculado.

## 7. Próxima ação correta para concluir

1. Não repetir a leitura de `tab05.xls` nem `tab05.ods`.
2. Não redefinir R1, R3 e R5; seus resultados/correspondências anteriores estão aprovados.
3. Preservar R4/U4 e o mapeamento estrutural 1:1 de U1–U5 e U6–U11.
4. Recuperar a versão integral do cadastro-mestre original para conferir redação, direção, unidades, limites, escalas e normalização de todos os componentes.
5. Até essa reconciliação, manter qualquer valor U como preliminar e nunca liberar ICEH/ICEH* final por inferência.

**Conclusão documental:** a leitura IBGE está concluída; R1/R3/R5 estão aprovados para preservação; R4/U4 e os vínculos U↔R/F estão recuperados; descritores F1–F6 foram recuperados em nível descritivo. O cadastro-mestre integral continua necessário para a validação final dos parâmetros e dos scores.


## 8. Atualização de autoridade metodológica — 20/12/2026

A documentação principal do Projeto Integrado registra a decisão do responsável de adotar a **Versão-Mestre ICEH 1.0 — Base Consolidada GENIALIDADE PRODUÇÕES**. A decisão está em `ICEH/VERSAO_MESTRE_1_0_BASE_CONSOLIDADA.md`, no repositório `GENIALIDADE-PROJETO-INTEGRADO`, e encerra a exigência de recuperar um arquivo histórico específico como condição para avançar. Isso não significa que o arquivo antigo tenha sido recuperado.

Referência documental fixada para a implementação: Git blob SHA-1 `76b9aa0d150b81166726f8e31340f6a9c1428248`; [documento de adoção da Versão-Mestre 1.0](https://github.com/genialidadeproducoes-create/GENIALIDADE-PROJETO-INTEGRADO/blob/main/ICEH/VERSAO_MESTRE_1_0_BASE_CONSOLIDADA.md). A referência identifica o conteúdo aprovado usado nesta revisão do aplicativo. Alterações futuras no documento exigem nova revisão e atualização controlada da referência no código.

A adoção da Versão-Mestre 1.0 conclui a **PEND-001 — estabelecimento da autoridade documental**. Ela não conclui a normalização de todos os componentes. Permanecem pendentes, no mínimo, as definições individuais ainda não transcritas, as direções, unidades, limites, escalas e regras de transformação/normalização. R1, R3 e R5 devem preservar as correspondências/resultados aprovados; R4/U4 e os descritores F1–F6 permanecem com as limitações documentadas. Os valores preliminares da Ucrânia 2022 e as séries brutas de 2008 não devem ser apresentados como scores finais.

**Regra operacional atualizada:** o motor reconhece a Versão-Mestre 1.0 como autoridade documental, mas mantém `score = null` e o estado `PENDENTE_REGRAS_COMPONENTE` enquanto qualquer regra individual obrigatória não estiver reconciliada e coberta por testes reproduzíveis. Depois dessa etapa, cada entrada ainda deverá conter valor, unidade, período, fonte, URL, método, classificação, evidência, regra de normalização e limitações. Ausência nunca é zero; pesos não são redistribuídos.

**Substituição de orientação histórica:** as referências anteriores deste mapa à recuperação obrigatória do cadastro-mestre original descrevem o estado anterior à adoção da Versão-Mestre 1.0. Para o estado atual, prevalece esta atualização e o registro DOC-ICEH-005 do repositório documental integrado.
