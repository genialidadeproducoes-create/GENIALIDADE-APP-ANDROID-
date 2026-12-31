# Cadastro geográfico mundial e hierarquia de entidades — GENIALIDADE ICEH

**Estado:** especificação proposta; não representa cadastro completo nem dados oficiais importados.  
**Escopo:** países, territórios, áreas, subdivisões administrativas e entidades estatísticas, com histórico temporal e proveniência.  
**Regra central:** uma entidade geográfica não deve ser presumida soberana, nem um código estatístico deve ser tratado como reconhecimento político.

## 1. Objetivo e princípio de modelagem

Manter um cadastro mestre capaz de representar mais de 200 países e áreas quando as fontes oficiais os distinguirem, além de subdivisões e agregados. O total de registros depende do universo, da fonte e do nível administrativo selecionado; não se deve anunciar um número fechado antes da reconciliação.

Separar três conceitos:
- **Entidade geográfica:** unidade espacial identificável (país, território, região, subdivisão, área estatística).
- **Status político/administrativo:** condição documentada por fonte e período (soberano, dependente, autônomo, disputado, parcialmente reconhecido etc.).
- **Unidade estatística da fonte:** economia, território, agregado regional, grupo de renda ou outra unidade usada para publicar uma série.

Nenhum desses campos, isoladamente, resolve os outros dois.

## 2. Classes de entidade

Usar enumeração versionada e extensível, com no mínimo:
- `sovereign_state`: Estado soberano conforme a fonte jurídica/institucional escolhida;
- `un_member_state`: Estado membro da ONU;
- `un_observer_state`: Estado observador não membro;
- `territory_dependency`: território ou dependência;
- `autonomous_area`: área autônoma ou com estatuto especial;
- `disputed_area`: área com disputa territorial documentada;
- `partially_recognized_state`: entidade com reconhecimento internacional parcial;
- `statistical_economy`: unidade estatística/economia usada por uma base;
- `regional_aggregate`: região, grupo ou agregado estatístico;
- `administrative_subdivision`: subdivisão administrativa de qualquer nível;
- `historical_entity`: entidade histórica, extinta ou com fronteiras de outra época.

Uma entidade pode ter mais de uma classificação institucional, cada qual com fonte, escopo e vigência próprios. Não transformar automaticamente um agregado em país, nem inferir soberania a partir da presença em uma API.

## 3. Identificadores e códigos

- Guardar identificador interno estável e imutável, por exemplo `GEO-<UUID>`; nunca usar nome traduzido como chave.
- Guardar códigos externos em uma coleção de identificadores: esquema (ISO 3166-1, ISO 3166-2, UN M49 ou código da fonte), código literal, entidade emissora, início/fim de validade e fonte.
- Não inventar nem completar códigos ISO/M49 ausentes.
- Um código M49 pode representar país ou área e deve ser interpretado com os metadados da ONU; não prova soberania.
- Códigos de subdivisão precisam indicar o país/entidade-pai e a edição do padrão.
- Códigos descontinuados ou alterados permanecem no histórico, com sucessor/predecessor quando a fonte documentar essa relação.
- Quando não houver código oficial aplicável, usar apenas ID interno e registrar a ausência; não criar um código com aparência oficial.

## 4. Hierarquia administrativa

Representar relações pai-filho sem presumir que todos os países usam a mesma estrutura:
- nível 0: mundo;
- nível 1: país/área/unidade estatística;
- níveis seguintes: subdivisões conforme a nomenclatura oficial local (estado, província, região, departamento, distrito, município etc.);
- níveis adicionais: localidades ou unidades estatísticas, apenas quando houver fonte e necessidade documentadas.

Cada nó deve guardar o rótulo original da fonte, idioma, tipo administrativo local, nível na hierarquia, pai, período de validade e fonte. Não converter automaticamente “província” de um país em equivalente jurídico de “província” de outro. A hierarquia deve permitir múltiplos esquemas e versões temporais quando necessário.

## 5. Campos mínimos do cadastro mestre

| Campo | Regra |
|---|---|
| entity_id | ID interno estável e único |
| canonical_name | Nome canônico com idioma declarado |
| names | Nomes alternativos, endônimos, exônimos, transliterações e idiomas |
| entity_class | Classe de entidade versionada |
| identifiers | Códigos externos com esquema, emissor, valor e vigência |
| parent_entity_id | Pai hierárquico, quando aplicável |
| administrative_level | Nível e rótulo local; não presumir equivalência global |
| status_claims | Status político/administrativo com fonte e vigência |
| valid_from / valid_to | Intervalo temporal da entidade/registro |
| geometry_reference | Referência à geometria e versão, se disponível |
| source | Instituição, dataset, URL, data de acesso, versão e hash quando aplicável |
| review_status | Inventariado, fonte pendente, reconciliado, em revisão, validado ou rejeitado |
| limitations | Limites, controvérsias, cobertura e observações |

A geometria detalhada deve ficar em camada própria, com licença, escala, sistema de coordenadas, versão e proveniência; não copiar limites cartográficos sem verificar direitos e adequação.

## 6. Relações temporais e mudanças territoriais

Não sobrescrever silenciosamente fronteiras ou nomes históricos. Modelar eventos de sucessão, divisão, fusão, secessão, transferência, renomeação e alteração de estatuto com:
- tipo de evento;
- entidades predecessoras e sucessoras;
- data efetiva e, se diferente, data de publicação;
- fonte primária e grau de certeza;
- observações sobre continuidade estatística.

Não presumir equivalência perfeita entre séries antes e depois de uma mudança territorial. Uma série histórica pode exigir notas de quebra, agregação ou impossibilidade de comparação.

## 7. Fontes e reconciliação

Fontes candidatas por domínio:
- ONU Statistics Division / M49 para regiões e áreas estatísticas;
- ISO para códigos normalizados, respeitando acesso e licença;
- Banco Mundial para economias/unidades estatísticas usadas em suas séries;
- fontes oficiais nacionais para subdivisões administrativas;
- órgãos internacionais competentes para status e classificações institucionais.

Cada fonte terá autoridade apenas para o campo que efetivamente documenta. Divergências serão preservadas como afirmações de fontes diferentes, não resolvidas por inferência automática. Registrar data de consulta, versão, URL, hash e método de reconciliação.

### 7.1 SALB — unidades administrativas e limites subnacionais

O programa **Second Administrative Level Boundaries (SALB)** da ONU deve ser mantido como fonte geoespacial distinta de M49 e ISO. O portal SALB reúne, quando publicados, nomes e estruturas de unidades administrativas, dados geoespaciais dos níveis subnacionais 1 e 2 e tabelas históricas de alterações. Na convenção SALB, o nível 0 é nacional; os níveis 1 e 2 ficam abaixo do nível nacional.

A metodologia informa que os dados são fornecidos por autoridades nacionais de informação geoespacial, processados/padronizados pelo programa e disponibilizados após validação pela autoridade nacional competente. A cobertura e a disponibilidade de geometrias e tabelas históricas variam por país; o cadastro não deve presumir disponibilidade uniforme nem criar unidades ausentes.

**Separação de autoridade:**
- M49: organização estatística de países/áreas e agregados; não define fronteiras administrativas subnacionais.
- ISO 3166: códigos de identificação; não determina soberania ou status político.
- SALB: nomes, estrutura e dados geoespaciais administrativos subnacionais, conforme a cobertura publicada; não decide soberania, reconhecimento político nem delimitação jurídica final de disputas.
- Autoridades nacionais: fonte primária para níveis administrativos não cobertos pelo SALB, alterações recentes e detalhes locais, sujeita a registro de vigência e proveniência.

A inexistência de um dado no portal SALB significa apenas que ele não foi localizado naquela fonte/edição. Não prova inexistência da unidade administrativa nem autoriza completar a hierarquia por inferência. Cada download futuro deverá preservar o país, nível SALB, autoridade nacional contribuinte, versão/vigência, licença/termos, URL, data de acesso e hash do arquivo bruto antes de qualquer associação ao cadastro canônico.

**Referências oficiais:** [portal de dados SALB](https://salb.un.org/en/data), [objetivos e escopo do programa](https://www.un.org/geospatial/en/salb) e [metodologia SALB](https://www.un.org/geospatial/en/salb/methodology). Nenhum dado SALB foi importado por esta especificação.

## 8. Testes e controles obrigatórios

1. Unicidade de `entity_id` e de identificadores externos dentro do respectivo esquema e período.
2. Integridade referencial: todo pai e sucessor/predecessor deve existir.
3. Ausência de ciclos na hierarquia pai-filho.
4. Intervalos temporais válidos e relações temporais consistentes.
5. Não aceitar códigos ISO/M49 inventados ou não confirmados pela fonte.
6. Agregados regionais e grupos de renda não podem ser classificados como Estado soberano por padrão.
7. Mudanças de nomes não criam entidades duplicadas automaticamente.
8. Subdivisões devem apontar para entidade-pai e fonte.
9. Status disputados ou múltiplos devem manter as fontes e não receber decisão automática.
10. Cobertura deve ser reportada por fonte, classe, nível administrativo e período; ausência nunca significa inexistência.

## 9. Relação com indicadores e abas

O cadastro geográfico fornece a chave `entity_id` para observações de desenvolvimento e ICEH, mas não cria nem calcula indicadores. As cinco abas poderão filtrar por entidade, classe, hierarquia, região, fonte e período. Comparações só serão liberadas quando universo, unidade, período e metodologia forem compatíveis.

Este cadastro é contextual e não altera fórmulas, pesos, parâmetros, componentes U1–U11, planilhas originais ou pontuações ICEH.

## 10. Critérios para declarar concluído

- dicionário de classes e identificadores versionado;
- universo de países/áreas reconciliado com M49 e fontes institucionais, sem alegar que todos são Estados soberanos;
- subdivisões importadas de fontes nacionais verificáveis;
- histórico de códigos, nomes, fronteiras e estatutos preservado;
- testes automatizados de integridade referencial, hierarquia e vigência;
- relatório de cobertura e lacunas por nível, fonte e período;
- amostra auditada manualmente antes de qualquer publicação geral.

**Estado atual:** documento de especificação. Nenhum cadastro mundial completo, conjunto de subdivisões, mapa ou cobertura universal é declarado como implementado ou validado.


## 11. Classificações de desenvolvimento — camada separada do cadastro geográfico

O cadastro geográfico não deve produzir, por si só, uma classificação de desenvolvimento. A ONU informa que não existe uma definição de países desenvolvidos e em desenvolvimento no sistema ONU e que os agrupamentos regionais “Developed regions” e “Developing regions” foram removidos do M49 em dezembro de 2021. Portanto, M49 serve para unidades e agrupamentos estatísticos, não para decidir se uma entidade é desenvolvida ou subdesenvolvida.

A camada de desenvolvimento deverá preservar classificações distintas, com fonte, período, edição e unidade próprios:

| Fonte | O que pode informar | O que não deve ser inferido |
|---|---|---|
| Banco Mundial — grupos de renda | Low, lower-middle, upper-middle e high income, baseados em GNI per capita pelo método Atlas e exercício fiscal | Não equivale automaticamente a desenvolvimento humano, soberania ou classe binária desenvolvido/subdesenvolvido |
| PNUD — HDI | Valor e categoria do Índice de Desenvolvimento Humano, com ano e edição | Não cobre sozinho desigualdade, pobreza, segurança humana, empoderamento e todas as dimensões do desenvolvimento |
| UNESCO-UIS | Indicadores temáticos de educação, ciência, cultura e demografia, com suas desagregações e metadados | Um indicador isolado não constitui classificação geral de desenvolvimento |
| M49 | Códigos de país/área, regiões e sub-regiões estatísticas | Não classifica estágio de desenvolvimento e não decide soberania |

### 11.1 Regra de integração

- Manter cada classificação em seu campo e namespace de origem; não substituir categoria oficial por rótulo interpretativo do ICEH.
- Registrar exercício fiscal/ano de referência, versão, unidade estatística, limiares, cobertura, notas e URL.
- Não converter automaticamente “high income” em “desenvolvido”, nem “low income” em “subdesenvolvido”.
- Se o produto vier a apresentar uma síntese visual “desenvolvimento”, ela deverá ser uma camada analítica independente, com regra explícita, fontes compatíveis, tratamento de territórios/áreas e aprovação metodológica. A tela também deve permitir consultar as classificações originais lado a lado.
- Dados ausentes, unidades não cobertas e divergências entre fontes permanecem explícitos; não preencher por inferência.
- Nenhuma dessas classificações altera fórmula, pesos, componentes ou pontuação ICEH.

**Estado:** fontes registradas como candidatas no inventário; nenhum conjunto foi importado nem validado por esta atualização.

**Referências oficiais consultadas em 31/12/2026:** [ONU M49](https://unstats.un.org/unsd/methodology/m49/overview/), [Banco Mundial — grupos de renda](https://datahelpdesk.worldbank.org/knowledgebase/articles/906519-world-bank-country-and-lending-groups-), [PNUD — HDI](https://hdr.undp.org/data-center/human-development-index) e [UNESCO-UIS Data Browser](https://databrowser.uis.unesco.org/).
