# Governança do cadastro geográfico mundial — M49 e SALB

**Data da revisão:** 31/12/2026  
**Estado:** especificação de governança; não constitui importação nem validação de entidades.

## 1. Separação das fontes e dos domínios

### UNSD M49 — identificação estatística de países ou áreas

Fonte oficial: [UN Statistics Division — M49](https://unstats.un.org/unsd/methodology/M49).

O M49 fornece nomes de uso estatístico, código numérico de três dígitos, código ISO alpha-3 e agrupamentos geográficos. A página declara explicitamente que a atribuição de países ou áreas a agrupamentos é para conveniência estatística e não implica filiação política ou outra afiliação; também não expressa opinião da Secretaria da ONU sobre status jurídico, autoridades ou delimitação de fronteiras.

**Regras internas:**

1. Tratar cada linha como unidade publicada “Country or Area” para o uso estatístico da fonte, nunca como prova suficiente de Estado soberano, reconhecimento, jurisdição ou fronteira.
2. Preservar M49 como texto de exatamente três dígitos, inclusive zeros à esquerda; preservar os nomes originais e os códigos ISO conforme publicados.
3. Não transformar cabeçalhos de região, sub-região, região intermediária, mundo ou agrupamentos estatísticos em entidades nacionais. As categorias geográficas e códigos de agrupamento devem ser mantidos em campos de classificação próprios.
4. Não fundir registros por nome. Vinculação ao identificador geográfico canônico exige código de origem, tipo de entidade, datas de vigência e reconciliação humana.
5. Não inferir classificação “desenvolvido”, “subdesenvolvido” ou nível de desenvolvimento a partir de região M49, nem atribuir automaticamente renda ou condição de desenvolvimento. A própria UNSD esclarece que não existe definição universal de países/áreas desenvolvidos e em desenvolvimento no sistema ONU e que essa distinção foi removida do M49 em dezembro de 2021.
6. A página consultada apresenta uma tabela HTML e links de visualização completa. Não foi confirmado nesta revisão um endpoint/arquivo CSV oficial direto para o quadro completo. Por isso, o importador registra o arquivo CSV como **fornecido pelo operador**, não como captura automática ou download validado pela ferramenta. O operador deve arquivar o arquivo original, a URL, a data de acesso, o hash e a forma de extração.

## 2. UN Second Administrative Level Boundaries — SALB

Fonte oficial: [SALB — United Nations](https://salb.un.org/).

O programa SALB, em colaboração com Estados-membros, visa manter um repositório global de informação autoritativa e dados geoespaciais sobre unidades administrativas, até o segundo nível subnacional e ao longo do tempo. A carta/termos de contribuição de 9 de julho de 2026 solicita aos Estados-membros dados geoespaciais de unidades e limites administrativos de primeiro e segundo nível e tabelas de mudanças históricas. Os termos indicam que os dados são contribuídos pelas autoridades pertinentes dos Estados-membros; a atribuição da origem deve ser preservada.

**Regras internas:**

1. SALB é fonte para unidades administrativas subnacionais e mudanças históricas; não substitui M49 para o código estatístico nacional nem resolve sozinho o status político.
2. Só admitir dados cuja página/arquivo SALB identifique o país contribuinte, a autoridade de origem, o nível administrativo, a versão, as datas de vigência e os metadados de origem.
3. Preservar o arquivo de origem e seu hash. Não simplificar, deslocar, recortar, fundir, renomear ou alterar geometrias no estágio de ingestão. Qualquer transformação cartográfica futura deve ter autorização/licença verificada, trilha de transformação, comparação com o original e reprodutibilidade.
4. Os termos de contribuição publicados em julho de 2026 estabelecem acesso sem custo para usuários e condicionam a utilização, reprodução, distribuição, publicação e disseminação sem custo a fins não comerciais. Antes de incluir ou redistribuir dados SALB no aplicativo, confirmar documentalmente que o uso planejado se enquadra nos termos aplicáveis; caso contrário, obter permissão específica ou não incorporar o dado.
5. Preservar o nome completo da autoridade contribuinte e o país no registro de proveniência; não substituir a fonte nacional por uma menção genérica “ONU”.
6. Cobertura SALB ausente não significa que a unidade inexista. Marcar como não disponível/não validada e manter a pendência explícita.

## 3. Modelo mínimo de proveniência esperado

Cada artefato geográfico importado deve trazer, quando aplicável:

- `source_ref`, URL oficial e nome do conjunto;
- `source_version` ou declaração explícita de versão não publicada;
- `accessed_on`, método de aquisição e nome do arquivo original;
- SHA-256 do arquivo original;
- código M49 e ISO publicados como texto, com emissor/esquema;
- autoridade contribuinte (SALB), país e nível administrativo;
- datas `valid_from` / `valid_to`;
- hash do arquivo geométrico e formato, se houver geometria;
- estado de ligação ao cadastro canônico (`UNRECONCILED` até revisão);
- limitações, condições de uso e resultado da revisão.

## 4. Estados de processamento obrigatórios

| Estado | Significado |
|---|---|
| `SOURCE_CAPTURED` | Arquivo de origem preservado e hash calculado. |
| `PENDING_REVIEW` | Aguardando conferência da fonte, licença, códigos e entidade. |
| `UNRECONCILED` | Sem vínculo ao registro geográfico canônico. |
| `APPROVED_FOR_LINK` | Revisão documental concluída; permite propor vínculo, não mesclagem automática. |
| `REJECTED_SOURCE` | Origem, licença, integridade ou classificação insuficiente. |

Nenhuma dessas etapas atualiza automaticamente o catálogo geográfico canônico, os dados de países, as cinco abas do produto ou as pontuações ICEH.

## 5. Limites da presente implementação

O importador M49 atual recebe um CSV fornecido pelo operador, valida cabeçalho, sintaxe, códigos, duplicidade e marcadores LDC/LLDC/SIDS, e gera somente um documento de staging com hash. Não faz requisição à internet, não atribui identificador GEO, não faz fusão e não altera o cadastro canônico.

**Ainda não foi realizada importação em lote do M49 nem do SALB.** A tabela M49 online é a referência de consulta; o procedimento de exportação/extração precisa ser guardado como evidência para cada snapshot. A incorporação de geometrias SALB depende da avaliação dos termos de uso e da proveniência de cada país.

## Referências oficiais

- UNSD, [Standard country or area codes for statistical use (M49)](https://unstats.un.org/unsd/methodology/M49).
- UNSD, [Full view do M49](https://unstats.un.org/unsd/methodology/m49/overview/).
- United Nations, [SALB — Terms for the contribution of data, 9 July 2026](https://salb.un.org/sites/default/files/2026-08/26-0292nve_annex_salb_eng_2026_final.pdf).
