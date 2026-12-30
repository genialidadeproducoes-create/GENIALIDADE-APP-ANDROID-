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

O inventário inicial de fontes está estruturado em `data/geographic-source-registry.json`, versão `0.1.0-draft`. O arquivo é um registro de proveniência e escopo; **nenhuma lista de países, áreas, códigos ou subdivisões foi importada ou validada por essa etapa**.

| Fonte | Uso autorizado no cadastro | Limite explícito |
|---|---|---|
| ONU Statistics Division / M49 — https://unstats.un.org/unsd/methodology/M49 | Países ou áreas para fins estatísticos, códigos numéricos M49 e composição de regiões/sub-regiões. | A própria ONU informa que a atribuição a agrupamentos é por conveniência estatística e não implica afiliação política; M49 não é prova de soberania ou reconhecimento. |
| ISO 3166 — https://www.iso.org/iso-3166-country-codes.html | Crosswalk de nomes e códigos alpha-2, alpha-3 e numéricos, com alterações mantidas pela Maintenance Agency. | Código normalizado não resolve soberania, membro da ONU ou disputa territorial. A edição ISO 3166-1:2020 foi confirmada em 2025 como versão ainda vigente na consulta registrada. |
| Banco Mundial Country API V2 — https://datahelpdesk.worldbank.org/knowledgebase/articles/898590-country-api-queries | Metadados das unidades econômicas da própria base, incluindo ISO-2/ISO-3 quando disponíveis, região, renda, tipo de financiamento, capital e coordenadas. | O endpoint pode refletir economias e unidades estatísticas; não deve ser tratado como lista jurídica universal de Estados ou territórios. |
| Banco Mundial Aggregate API — https://datahelpdesk.worldbank.org/knowledgebase/articles/898614-aggregate-api-queries | Códigos de agregados por região, renda e tipo de financiamento. | Agregados devem permanecer separados de entidades nacionais ou economias individuais. |

A reconciliação deve usar o âmbito documentado por cada instituição. M49, ISO e Banco Mundial não serão fundidos por semelhança de nome. Divergências serão preservadas como afirmações distintas, com emissor, data, edição e vigência. Fontes oficiais nacionais serão necessárias para subdivisões administrativas; órgãos competentes serão necessários para afirmações de status político ou administrativo. Uma fonte só terá autoridade sobre os campos que efetivamente publica.

A consulta de referência foi registrada em 30/12/2026. O arquivo de fontes não contém cópias importadas, hashes de datasets ou resultados de reconciliação; esses campos permanecem pendentes até que um snapshot oficial seja obtido e revisado.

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
