# Modelo de eventos territoriais — GENIALIDADE ICEH

**Estado:** modelo técnico e validador inicial; ainda não contém uma cronologia mundial importada ou validada.

## Finalidade

Registrar mudanças territoriais sem apagar a entidade anterior, inventar continuidade estatística ou inferir reconhecimento político. Cada evento referencia entidades já existentes no cadastro geográfico e uma fonte rastreável.

## Tipos controlados

- `succession`: sucessão entre entidades;
- `division`: divisão de uma entidade em duas ou mais;
- `merger`: fusão de entidades;
- `secession`: secessão;
- `transfer`: transferência territorial;
- `renaming`: mudança de nome sem presumir criação de nova entidade;
- `status_change`: alteração documentada de status;
- `boundary_change`: alteração de limites documentada.

## Campos e regras

Cada evento deve conter ID próprio, tipo, data efetiva, listas de predecessoras e sucessoras e referência de fonte. A data de publicação é opcional e distinta da data efetiva. A relação deve apontar para IDs do cadastro mestre; nomes livres não substituem IDs.

Renomeação, alteração de status e alteração de limites referem-se a uma única entidade afetada e não devem produzir sucessão fictícia. Eventos de sucessão, divisão, fusão, secessão e transferência exigem ao menos uma entidade em cada lado. O validador verifica estrutura e referências; não decide se a alegação histórica é verdadeira.

## Controles

- datas reais em formato ISO 8601 `YYYY-MM-DD`;
- IDs de evento únicos;
- tipo dentro da enumeração controlada;
- fonte obrigatória;
- IDs de entidades existentes, sem duplicação dentro de cada lado;
- sem evento sem entidade relacionada;
- divergências, incerteza e continuidade estatística registradas em campos próprios.

## Limites e pendências

O modelo não substitui revisão histórica/jurídica, não decide disputas, não define soberania, não presume equivalência entre séries econômicas e não cria geometria cartográfica. Ainda faltam importadores oficiais, reconciliação de fontes, revisão humana de eventos e relatório de cobertura por período.
