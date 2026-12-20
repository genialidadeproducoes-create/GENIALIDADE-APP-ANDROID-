# Relatório de fechamento — catálogo e módulos de análise

**Projeto:** Calculadora das Consequências e Causalidade · ICEH · Painel Integrado  
**Organização:** GENIALIDADE PRODUÇÕES  
**Arquitetura em desenvolvimento:** GENIALIDADE SYSTEM  
**Data do retrato:** 20/12/2026  
**Commit auditado:** `324101d824ff35dc6edf3ee7ebf69cb56fdd3593`  
**Estado:** em conclusão; a cobertura estrutural e a validação dos metadados passaram, mas ainda existem lacunas substantivas documentadas.

## 1. Resultado da auditoria estrutural

- 10 eventos e 89 combinações acontecimento–país listadas.
- 89/89 fichas nacionais existentes e com pelo menos um indicador.
- 396 indicadores: 222 observados, 136 derivados e 38 estimativas.
- Zero metadados obrigatórios ausentes; zero valores não numéricos; zero URLs de fonte inválidas; zero classificações inválidas.
- Zero fichas com lista de indicadores vazia; zero coleções malformadas; zero países duplicados; zero medições duplicadas; zero chaves nacionais órfãs.
- Zero indicadores sem classificação.
- 247 dimensões com indicador localizado; 376 dimensões permanecem pendentes de avaliação.
- 7/89 fichas cobrem nominalmente as sete dimensões; 82/89 ainda têm lacuna em uma ou mais dimensões.

A auditoria mede consistência estrutural e correspondência nominal dos nomes dos indicadores. Não comprova que uma fonte foi validada cientificamente e não transforma uma ficha parcial em ficha completa.

## 2. Cobertura nominal das sete dimensões

| Dimensão | Fichas com indicador reconhecido | Cobertura |
|---|---:|---:|
| Macroeconomia | 71/89 | 79,8% |
| Emprego e renda | 46/89 | 51,7% |
| Comércio | 46/89 | 51,7% |
| Financeiro | 29/89 | 32,6% |
| Social e humano | 24/89 | 27,0% |
| Custos e danos | 20/89 | 22,5% |
| Recuperação | 11/89 | 12,4% |

Um indicador pode ser útil para mais de uma leitura descritiva, mas não deve ser contado duas vezes no cálculo econômico. A correspondência por nome serve para localizar pendências; não mede intensidade ou causalidade.

## 3. Entrega adicional documentada — crise de 2008

Foram incorporados oito custos fiscais diretos de reestruturação bancária, reportados na Tabela A1 do FMI:

| País | Episódio do FMI | Custo fiscal direto |
|---|---|---:|
| Áustria | 2008–2012 | 19,2% do PIB |
| Dinamarca | 2008–2009 | 5,9% do PIB |
| Grécia | 2008–2012 | 28,7% do PIB |
| Islândia | 2008–2012 | 37,6% do PIB |
| Irlanda | 2008–2012 | 37,6% do PIB |
| Espanha | 2008–2012 | 5,4% do PIB |
| Reino Unido | 2007–2011 | 8,8% do PIB |
| Estados Unidos | 2007–2011 | 4,5% do PIB |

**Fonte:** Luc Laeven e Fabian Valencia, *Systemic Banking Crises Database: 1970–2025*, IMF Working Paper 2026/094, Tabela A1, publicado em 15/05/2026: https://www.imf.org/-/media/files/publications/wp/2026/english/wpiea2026094-source-pdf.pdf

**Interpretação e limites:** são saídas fiscais diretamente relacionadas à reestruturação do setor financeiro, normalizadas pelo PIB nominal do ano de desembolso. Não representam o custo total da crise econômica nem a perda de produto. Excluem garantias apenas anunciadas e assistência emergencial de liquidez. Não somar aos compromissos brutos anunciados já registrados, pois compromisso contingente e desembolso realizado são medidas distintas. O episódio bancário nacional e sua janela temporal não isolam toda a contribuição causal da crise financeira global.

### Recapitalizações bancárias registradas separadamente (Tabela A2)

| País | Instrumento | Valor informado |
|---|---|---:|
| Bélgica | Recapitalização bancária | 5,80% do PIB |
| Rússia | Recapitalização bancária | 2,30% do PIB |

Esses valores descrevem instrumentos de resposta de política. Não são custos fiscais diretos totais da Tabela A1 e não devem ser somados a eles.

**Fonte:** mesma publicação do FMI, Tabela A2, https://www.imf.org/-/media/files/publications/wp/2026/english/wpiea2026094-source-pdf.pdf.

Situação do evento crise-2008 após a inclusão: 32/32 fichas possuem macroeconomia, emprego/renda e comércio; 20/32 possuem indicadores financeiros; 8/32 possuem custos fiscais diretos e duas fichas adicionais contêm recapitalização bancária da Tabela A2; nenhuma ficha possui ainda correspondência nominal para social/humano e recuperação.

## 4. Lacunas por acontecimento

| Acontecimento | Fichas | Fichas com as 7 dimensões |
|---|---:|---:|
| Grande Depressão / 1929 | 18 | 6 |
| Crise financeira / 2008 | 32 | 0 |
| Tsunami / 2004 | 15 | 0 |
| Crise do petróleo / 1973 | 6 | 0 |
| Crise asiática / 1997 | 7 | 0 |
| Japão / 2011 | 1 | 1 |
| COVID-19 | 6 | 0 |
| Ucrânia / 2022 | 2 | 0 |
| Turquia–Síria / 2023 | 2 | 0 |
| Crises atuais | 0 | 0 |

A ausência de uma categoria na ficha permanece como pendência de avaliação até que haja pesquisa suficiente para documentar indicador, escopo e fonte ou para justificar formalmente um estado explícito. Não preencher com zero e não declarar “não aplicável” ou “não observado” sem evidência.

## 5. Índices e bloqueios metodológicos — ICEH

A estrutura oficial preservada é:

- `ICEH = 0,5R + 0,5F`;
- R1–R5: 10% cada;
- F1–F6: 1/12 cada;
- U1–U5 correspondem a R1–R5;
- U6–U11 correspondem a F1–F6.

O score final continua bloqueado porque não foi recuperado o cadastro-mestre original aprovado com as definições individuais completas, unidades, direções, limites, escalas e regras de normalização. Uma cópia de recuperação não substitui o documento aprovado. A fórmula, pesos e vínculos não devem ser reconstruídos por inferência.

### Ucrânia 2022

Os valores preliminares recuperados permanecem preservados. A soma parcial de 34,847 não é score final; U9 e U10 ainda não estão completos e os demais componentes precisam ser conferidos contra o cadastro-mestre.

### Crise financeira de 2008

Existem 19 séries financeiras e 238 observações brutas no período 2007–2010. Elas estão mapeadas descritivamente, mas não normalizadas segundo as regras completas do cadastro-mestre. Não há pontuação ICEH liberada.

### Calculadora C1–C8 e reconciliação de dívida

A estrutura de oito campos causais existe e foi aplicada ao piloto de 2008, mas a decomposição de agentes, mecanismos, contrafactuais, distribuição e atribuição ainda exige evidência individualizada. A reconciliação de operações de dívida também precisa distinguir contratos, decisões, desembolsos, juros, amortizações e saldos por credor.

## 6. Regra de conclusão do trabalho

O projeto poderá ser marcado como concluído quando, para cada ficha acontecimento–país e cada uma das sete dimensões:

1. houver indicador verificável com fonte, período, unidade, método, classificação e limitações; ou
2. houver estado explícito devidamente justificado, com fonte, URL, método, data de revisão, escopo e limitações; ou
3. a pendência residual estiver individualizada, com responsável/ação e critério de encerramento — sem ser apresentada como resultado.

O fechamento do ICEH exige ainda a recuperação e reconciliação do cadastro-mestre original e a validação dos 11 componentes. O fechamento da Calculadora e do módulo de dívida exige a conclusão dos registros causais e contratuais correspondentes. A evolução visual ou estrutural não substitui essas condições.

**Estado deste retrato:** integridade estrutural aprovada; oito custos fiscais diretos (Tabela A1) e duas recapitalizações bancárias (Tabela A2) de 2008 adicionados separadamente; cobertura substantiva ainda incompleta; ICEH final não calculado; nenhum valor ausente convertido em zero.
