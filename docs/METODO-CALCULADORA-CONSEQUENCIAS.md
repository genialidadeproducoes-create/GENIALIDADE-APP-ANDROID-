# Calculadora das Consequências e Causalidade — regra de comparação

**Estado:** motor aritmético implementado e em validação automatizada.  
**Escopo:** comparação entre uma linha de base e um valor observado, sem inferir causalidade.

## Cálculos permitidos

Para valores comparáveis, na mesma unidade e com períodos explicitamente identificados:

- Variação absoluta: observado − linha de base.
- Variação percentual: (observado − linha de base) ÷ linha de base × 100.

A variação percentual não é calculada quando a linha de base é zero. O sistema apresenta essa condição explicitamente, sem divisão por zero.

## Requisitos para calcular

Cada comparação precisa de:
- valor numérico da linha de base e valor numérico observado;
- unidade comum;
- período da linha de base e período observado;
- fonte e URL HTTP(S);
- método de comparação;
- limitações declaradas.

Se algum requisito estiver ausente ou inválido, o resultado fica pendente. O motor não substitui campos ausentes por zero e não inventa dados.

## Limites de interpretação

Uma diferença entre dois períodos não demonstra, sozinha, que o acontecimento investigado causou a diferença. Também não representa automaticamente dano, custo fiscal, perda de produção ou custo total.

Antes de atribuir um efeito ao acontecimento, a investigação ainda precisa documentar, conforme o caso:
- agente, decisão e ação;
- mecanismo de transmissão;
- sequência temporal e geográfica;
- grupo, país ou setor afetado;
- contrafactual e fatores concorrentes;
- distribuição dos efeitos;
- método e grau de atribuição;
- fonte primária, limitações e incerteza.

## C1–C8

A implementação não atribui definições novas aos códigos C1–C8. As definições aprovadas pelo autor devem ser preservadas; onde não estiverem integralmente disponíveis, a etapa permanece pendente. O motor de variação é uma ferramenta auxiliar e não substitui a metodologia causal C1–C8.

## Relação com o ICEH

Este motor não calcula o ICEH, não altera os pesos de R1–R5 ou F1–F6 e não libera pontuação ICEH. O ICEH permanece sujeito ao cadastro-mestre oficial e às regras próprias de normalização e validação.
