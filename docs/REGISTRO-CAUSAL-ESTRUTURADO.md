# Registro causal estruturado — Calculadora das Consequências

**Estado:** recurso implementado; registros completos aguardam revisão humana.  
**Escopo:** documentar relações causais investigadas, evidências e lacunas sem automatizar conclusões causais.

## Campos do registro

Cada relação causal está vinculada a um acontecimento salvo e pode registrar:

1. Estado da identificação de agente(s): identificado, grupo/instituição, não individualizado, em investigação ou não aplicável.
2. Agente(s), grupo(s) ou instituição(ões), quando a fonte os identifica; o campo é opcional conforme o estado declarado.
3. Decisão ou ação.
3. Mecanismo de transmissão.
4. Sequência temporal e geográfica.
5. População, setor ou território afetado.
6. Contrafactual considerado.
7. Fatores concorrentes.
8. Método de atribuição.
9. Evidência principal e URL HTTP(S).
10. Período de referência.
11. Limitações e incertezas.

Os campos podem permanecer vazios durante a investigação. O registro deve ser salvo como pendente, em vez de impedir o pesquisador de documentar uma hipótese incompleta.

## Estados e limites

- **PENDENTE:** falta pelo menos um campo requerido pelo verificador.
- **COMPLETO_PARA_REVISAO:** todos os campos estão preenchidos e a URL usa HTTP ou HTTPS.
- **validated: false:** permanece falso até revisão externa explícita. O preenchimento não prova a autenticidade da fonte, não demonstra nexo causal e não estima a parcela atribuível ao evento.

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
