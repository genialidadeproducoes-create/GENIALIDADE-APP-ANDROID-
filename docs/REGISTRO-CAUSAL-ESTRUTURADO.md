# Registro causal estruturado — Calculadora das Consequências

**Estado:** recurso implementado; registros completos aguardam revisão humana.  
**Escopo:** documentar relações causais investigadas, evidências e lacunas sem automatizar conclusões causais.

## Campos do registro

Cada relação causal está vinculada a um acontecimento salvo e pode registrar:

1. Estado da identificação de agente(s): identificado, grupo/instituição, não individualizado, em investigação ou não aplicável. Esse estado é obrigatório para impedir que a ausência de identificação seja confundida com uma omissão acidental.
2. Agente(s), grupo(s) ou instituição(ões), quando a fonte os identifica. O campo é opcional para os estados “não individualizado”, “em investigação” e “não aplicável”; nomes múltiplos podem ser separados por ponto e vírgula, sem que isso crie vínculos cadastrais individuais.
3. Decisão ou ação.
4. Mecanismo de transmissão.
5. Sequência temporal e geográfica.
6. População, setor ou território afetado.
7. Contrafactual considerado.
8. Fatores concorrentes.
9. Método de atribuição.
10. Evidência principal e URL HTTP(S).
11. Período de referência.
12. Limitações e incertezas.

Os campos investigativos podem permanecer vazios e o registro pode ser salvo como pendente. A identificação do agente não é inferida a partir do evento, de um grupo afetado ou da mera existência de uma consequência.

## Estados e limites

- **PENDENTE:** falta pelo menos um campo requerido pelo verificador.
- **COMPLETO_PARA_REVISAO:** todos os campos estão preenchidos e a URL usa HTTP ou HTTPS.
- **validated: false:** permanece falso até revisão humana autorizada e documentada. O preenchimento não prova a autenticidade da fonte, não demonstra nexo causal e não estima a parcela atribuível ao evento.
- Registros antigos sem `agentIdentificationStatus` ficam pendentes de classificação manual; o sistema não presume que o texto legado represente agente individual confirmado.
- Nomes separados por ponto e vírgula são texto descritivo, não substituem a tabela relacional de vínculos evidência–agente nem validam a atribuição.

A classificação de completude é uma verificação estrutural, não um selo científico.

## Integridade e rastreabilidade

- O registro é associado ao identificador de um acontecimento existente.
- A exclusão do acontecimento continua bloqueada enquanto houver registros dependentes, preservando a rastreabilidade.
- Os dados são mantidos na coleção de causas já incluída no backup do projeto.
- URLs são verificadas quanto ao protocolo HTTP(S); isso não substitui a avaliação do conteúdo da fonte.
- O usuário deve documentar limitações e fatores concorrentes, mesmo quando a hipótese causal parecer plausível.

## Relação com C1–C8

Este formulário não redefine, renomeia nem substitui os códigos C1–C8. A estrutura serve como apoio documental. A aplicação de cada código continua condicionada às definições originais aprovadas pelo autor e à evidência específica de cada investigação.

## Próximas validações necessárias

1. Revisão de fontes primárias e independentes.
2. Verificação da sequência temporal e do mecanismo.
3. Avaliação do contrafactual e dos fatores concorrentes.
4. Análise da distribuição dos efeitos por grupo, país e setor.
5. Atribuição explícita, com grau de confiança e limitações.
6. Separação entre dano direto, perda de produção, custo fiscal, despesa de resposta, reconstrução e transferências, evitando dupla contagem.

O módulo não calcula montantes, não atribui percentuais de responsabilidade e não libera resultados finais automaticamente.
