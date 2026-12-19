# Registro de evolução — auditoria monetária PR4

## Execução inicial

A primeira execução do relatório identificou cinco indicadores com moeda explícita na unidade, mas sem código ISO declarado. Foram localizados valores em EUR, CHF e JPY no evento da crise financeira de 2008 e no evento do Japão de 2011.

## Correção do reconhecimento de USD

A revisão dos testes identificou que o padrão inicial não reconhecia corretamente o símbolo `US$`. O reconhecimento foi corrigido e passou a identificar 13 indicadores monetários no catálogo, incluindo unidades em USD.

## Segunda leitura do catálogo

A auditoria atualizada identificou 13 indicadores monetários no total:
- 5 já tinham código de moeda declarado;
- 8 estavam sem código de moeda;
- nenhuma divergência foi apontada entre códigos declarados e unidades;
- nenhuma conversão foi classificada como rastreável, pois a taxa histórica documentada não foi preenchida.

Os oito registros adicionais foram completados com códigos USD/EUR conforme a unidade explícita. Em seguida, todos os 13 registros monetários passaram a ter o campo `currencyCode` declarado. A confirmação final depende da próxima execução do relatório.

## Correção de teste

O conjunto de testes detectou uma falha na expressão de validação da data ISO. A expressão foi corrigida para aceitar datas reais no formato `YYYY-MM-DD` e continuar rejeitando datas impossíveis, como 30 de fevereiro. A compilação Android anterior foi interrompida por esse teste, não por falha do SDK ou do processo de empacotamento.

## Limites preservados

- Nenhum valor, unidade, período, fonte, método ou classificação econômica foi alterado.
- Nenhuma taxa histórica foi inventada.
- Nenhuma conversão monetária foi apresentada como concluída.
- As taxas devem ser pesquisadas e documentadas individualmente, com data, fonte e método.
- O PR4 permanece em rascunho, empilhado sobre o PR3, sem integração automática.

## Revalidação após endurecimento do reconhecimento monetário

Em 18/12/2026 (horário de Brasília), a revisão passou a exigir códigos monetários isolados (USD, EUR, CHF, JPY) e termos explícitos de iene. Foram acrescentados testes para impedir falsos positivos em palavras que apenas contêm sequências semelhantes, como NEURO, e para não inferir EUR a partir de euros em texto livre.

A execução de CI do commit fc1fe6ebb433e5d8e83a68afed037052f0397b18 confirmou:
- 64 testes aprovados, 0 falhas e 0 ignorados;
- compilação Android concluída com BUILD SUCCESSFUL;
- APK de depuração publicado como artefato do GitHub Actions;
- 13 indicadores monetários com código declarado, 0 ausências e 0 divergências;
- 13 conversões ainda pendentes por falta de taxas históricas rastreáveis.

## Cobertura nominal das sete dimensões

A auditoria estrutural contabilizou 89 registros país-evento com ao menos um indicador. A correspondência nominal dos indicadores com as sete dimensões ficou assim:

| Dimensão | Registros com correspondência | Sem correspondência | Cobertura |
|---|---:|---:|---:|
| Macroeconomia | 71 | 18 | 79,8% |
| Emprego e renda | 44 | 45 | 49,4% |
| Comércio | 44 | 45 | 49,4% |
| Financeiro | 25 | 64 | 28,1% |
| Social e humano | 18 | 71 | 20,2% |
| Custos e danos | 5 | 84 | 5,6% |
| Recuperação | 5 | 84 | 5,6% |

Nenhum dos 89 registros país-evento apresentou correspondência nominal nas sete dimensões simultaneamente. Isso é uma pendência de cobertura/classificação do catálogo, não prova de que os impactos não existiram. Os nomes dos indicadores são comparados por padrões; indicadores equivalentes com nomenclatura diferente podem exigir revisão metodológica. Não preencher lacunas com zero, estimativas sem fonte ou dados fabricados.

## Pendências preservadas

1. Revisar a taxonomia e os padrões de correspondência das sete dimensões, sem alterar indicadores originais.
2. Priorizar evidências documentais para custos/danos e recuperação, atualmente com menor cobertura nominal.
3. Distinguir, quando houver evidência, não aplicável, não observado, não localizado e pendente de classificação; não confundir esses estados.
4. Pesquisar taxas históricas individualmente, mantendo data, fonte, método e moeda de origem.
5. Manter PR4 em rascunho e sem merge até autorização explícita.

## Ampliação controlada da taxonomia das sete dimensões — 19/12/2026

A taxonomia nominal compartilhada no catálogo foi ampliada para reconhecer termos adicionais de consumo e atividade econômica; horas trabalhadas e força de trabalho; termos de troca e volume comercial; reservas internacionais, spreads e inadimplência; desabrigo, desnutrição, ferimentos, saneamento e água potável; destruição, perda patrimonial e indenizações; além de reabilitação, normalização, restauração e reassentamento.

Foi removido um fragmento tipográfico inválido da expressão de saúde/social. Os dados originais, valores, unidades, períodos, fontes, classificações, pesos e fórmula do ICEH não foram modificados.

Foi criado o teste tests/catalog-taxonomy.test.js, cobrindo a presença das sete dimensões, exemplos positivos, separação entre categorias e compatibilidade de termos anteriores.

A auditoria de cobertura executada após a alteração da taxonomia terminou com sucesso. A ampliação não mudou os percentuais observados no catálogo atual: os termos adicionais ainda não aparecem nos nomes dos indicadores cadastrados. A taxonomia ampliada fica preparada para classificar novos indicadores quando forem incluídos com fonte e metadados completos. Isso evita apresentar um aumento artificial de cobertura.

No commit seguinte, a etapa de sintaxe, os testes de integridade/acessibilidade e a auditoria do catálogo concluíram com sucesso; a compilação Android ainda estava em andamento no momento deste registro. Aguardando o resultado final do APK.

## Classificação metodológica auditável por país-evento e dimensão

Foi criado o módulo `dimension-status.js` para separar seis estados, sem alterar a fórmula nem os pesos do ICEH:

- `INDICADOR_LOCALIZADO`: existe ao menos um indicador cujo nome corresponde ao padrão da dimensão.
- `NAO_APLICAVEL`: avaliação explícita concluiu que a dimensão não se aplica ao recorte, com justificativa e evidência.
- `NAO_OBSERVADO`: a dimensão foi examinada no escopo documentado e não foi observada, sem inferir inexistência absoluta.
- `NAO_LOCALIZADO`: houve busca documentada, mas a evidência/indicador não foi localizado.
- `PENDENTE_CLASSIFICACAO`: há indicador(es) na ficha, mas nenhum foi associado à dimensão pela taxonomia atual; requer revisão humana.
- `PENDENTE_AVALIACAO`: não há informação suficiente ou ficha nacional para concluir o estado.

Os quatro estados explícitos exigem `justification`, `source`, `sourceUrl` HTTP/HTTPS, `method`, `reviewedAt` em data real `YYYY-MM-DD`, `scope` e `limitations`. Registro incompleto ou inválido não é aceito como ausência confirmada: permanece `PENDENTE_AVALIACAO` e o relatório sinaliza a falha de metadados.

Exemplo de estrutura para uma avaliação documentada (modelo ilustrativo, não aplicado a nenhum país ou acontecimento):

```json
{
  "dimensionAssessments": {
    "custos_danos": {
      "status": "NAO_LOCALIZADO",
      "justification": "Busca delimitada concluída sem localizar série comparável.",
      "source": "Catálogo de fontes consultadas",
      "sourceUrl": "https://example.org/catalogo",
      "method": "Busca documental por país, evento e período",
      "reviewedAt": "2026-12-18",
      "scope": "País X, evento Y, período Z",
      "limitations": "A busca não prova inexistência do dano; fontes locais podem estar ausentes."
    }
  }
}
```

O auditor agora produz contagens e estados por combinação país-evento × dimensão, além de uma fila de revisão dos indicadores que não correspondem a nenhuma dimensão, preservando nome, valor, unidade, período, método, fonte, URL, classificação e limitações. Isso permite revisão por indicador e país sem alterar o cadastro original. A interface usa a mesma regra cruzada e valida a presença do módulo. A tela de qualidade apresenta os totais separados, mantendo a cobertura nominal anterior apenas como diagnóstico auxiliar. Nenhuma avaliação manual foi inventada ou atribuída aos 89 registros existentes; sem avaliação documentada, o sistema mantém o estado pendente.

Testes novos em `tests/dimension-status.test.js` cobrem os seis estados, exigência de trilha documental, rejeição de URL/data inválida e precedência de indicador localizado sobre marcação manual de ausência.

## Revalidação da classificação cruzada e fila por indicador — 19/12/2026

A revisão dos seis indicadores que inicialmente não correspondiam a nenhuma dimensão permitiu ampliar de forma específica os padrões: produção manufatureira e mineira; desempregados registrados; pessoas desaparecidas; perdas econômicas; e operações retomadas. Foram acrescentados testes de regressão para esses termos. Os dados dos indicadores permaneceram inalterados.

A auditoria do commit `9c14de1f0bc85ee774dada750e9dd19447d44c59` foi concluída com sucesso: 73 testes aprovados, zero falhas. A contagem dimensional resultou em 212 estados `INDICADOR_LOCALIZADO` e 411 estados `PENDENTE_AVALIACAO`, distribuídos em 623 combinações (89 registros país-evento × 7 dimensões). Os quatro estados explícitos de avaliação permaneceram em zero, pois nenhuma avaliação documentada foi cadastrada; isso é intencional e evita inventar conclusões.

A fila de revisão de indicadores sem correspondência ficou em zero após a ampliação específica da taxonomia. O relatório também passou a preservar, por país e acontecimento, nome, valor, unidade, período, método, fonte, URL, classificação e limitações de cada indicador eventualmente não classificado.

A validação automática foi concluída no workflow `50423974922`, com 73/73 testes, auditoria estrita aprovada e publicação do relatório. A compilação Android do commit mais recente está em execução separada; não declarar APK novo concluído até o workflow de build finalizar.
