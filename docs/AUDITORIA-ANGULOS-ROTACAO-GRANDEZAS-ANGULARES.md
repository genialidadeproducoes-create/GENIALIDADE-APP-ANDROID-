# Auditoria dimensional — ângulos, rotação e grandezas angulares

**Projeto:** Central de Conversões GENIALIDADE  
**Data:** 2027-01-02  
**Estado:** auditoria documental concluída; núcleo matemático experimental com suporte simbólico a π implementado e coberto por testes. As categorias angulares ainda não foram integradas ao catálogo nem à interface.

## 1. Regra fundamental: não confundir grandezas

A brochura do SI do BIPM distingue frequência (hertz, Hz), velocidade angular e frequência angular (radianos por segundo, rad/s), e aceleração angular (rad/s²). A fonte alerta expressamente que frequência e frequência angular têm valores numéricos diferentes por um fator de 2π. Portanto, a unidade isolada ou o rótulo genérico “frequência” não basta para identificar a grandeza.

- Frequência cíclica: número de ciclos por tempo; unidade SI Hz = s⁻¹.
- Frequência de rotação: número de revoluções por tempo; rpm e rev/s são expressões convencionais, não unidades SI.
- Velocidade angular: taxa temporal de variação do deslocamento angular; rad/s.
- Frequência angular: parâmetro angular de fenômeno periódico; rad/s.
- Aceleração angular: taxa temporal de variação da velocidade angular; rad/s².
- Ângulo plano: radiano (rad), unidade SI coerente; grau (°) e revolução são unidades não SI.

**Salvaguarda:** manter categorias separadas, ainda que algumas grandezas compartilhem dimensão ou unidade. Não converter automaticamente Hz em rad/s como se fossem valores numericamente iguais.

## 2. Relações angulares e fatores

Uma volta completa corresponde exatamente a 2π rad e 360°. Assim:

- 1 revolução = 360° = 2π rad.
- 1° = π/180 rad.
- 1 rpm = π/30 rad/s.
- 1 rev/s = 2π rad/s.
- 1 Hz de frequência cíclica corresponde a 2π rad/s de frequência angular para o mesmo fenômeno periódico.

π é irracional. As relações acima devem ser preservadas simbolicamente quando possível. Uma representação decimal de π é uma aproximação e deve trazer precisão declarada; não rotular o resultado decimal como exato. A aritmética racional do motor atual não transforma uma constante decimal truncada em valor matematicamente exato.

## 3. Distinções de cálculo

### Deslocamento angular
A conversão entre graus, revoluções e radianos deve manter o coeficiente racional de π:
- graus para radianos: valor × π/180;
- revoluções para radianos: valor × 2π.

### Velocidade angular
- ω = dθ/dt.
- Para rotação uniforme: ω = 2πn, quando n é a taxa em revoluções por segundo.
- Para rpm: ω = rpm × π/30.
- Para fenômeno periódico: ω = 2πf, em que f é frequência cíclica em Hz.

O sistema deve pedir/identificar se a entrada é Hz, rpm, rev/s, °/s ou rad/s. Não inferir que uma frequência elétrica, mecânica ou de oscilação representa rotação física de eixo.

### Aceleração angular
- α = dω/dt.
- Unidade SI: rad/s².
- Não tratar rpm como aceleração angular sem especificar o intervalo temporal (por exemplo, rpm/s) e a hipótese de variação.
- Converter °/s² para rad/s² com o fator π/180; para rev/s², com 2π.

### Torque, trabalho e potência em rotação
- Torque (momento de força): N·m; não expressar sua unidade como joule.
- Trabalho rotacional, no caso de torque constante e alinhado ao eixo do deslocamento: W = τΔθ, com Δθ em radianos; unidade J.
- No caso geral: W = ∫τ·dθ; não reduzir a τΔθ quando o torque varia ou a geometria exigir integração.
- Potência rotacional instantânea: P = τ·ω para eixo fixo e grandezas vetoriais compatíveis; unidade W.
- Não calcular trabalho ou potência a partir apenas de torque, sem ângulo ou velocidade angular, respectivamente.

## 4. Riscos e critérios de bloqueio

1. **Erro de 2π:** bloquear conversão que iguale numericamente Hz e rad/s.
2. **Unidade ambígua:** exigir rótulo da grandeza, não somente s⁻¹.
3. **π aproximado:** registrar a precisão decimal usada; preservar coeficiente simbólico de π no resultado técnico.
4. **Revolução/ciclo:** tratá-los como contagens de evento, não como unidades SI.
5. **Torque versus energia:** manter N·m para torque e J para trabalho/energia.
6. **Dados insuficientes:** não calcular trabalho sem deslocamento angular nem potência sem velocidade angular.
7. **Eixo e vetor:** não assumir alinhamento, sentido ou eixo quando não fornecidos.

## 5. Decisão de implementação

O catálogo atual já possui uma categoria de frequência com Hz, MHz, kHz e submúltiplos, mas não possui categorias independentes para ângulo plano, velocidade angular ou aceleração angular. O motor atual fornece aritmética racional exata para fatores racionais, sem representação simbólica de π.

**Não adicionar fatores decimais de π ao catálogo como se fossem exatos.** Antes da implementação, ampliar o motor com representação simbólica do coeficiente de π e uma camada de aproximação decimal explicitamente limitada e documentada. Em seguida, criar categorias separadas e testes específicos para:
- ângulo: rad, grau e revolução;
- frequência cíclica: Hz e múltiplos;
- velocidade angular: rad/s, °/s, rpm e rev/s;
- aceleração angular: rad/s², °/s² e rev/s²;
- relações físicas torque–trabalho e torque–potência, exigindo todas as entradas necessárias.

Nesta auditoria, não foram alterados fatores, fórmulas, pesos, dados originais nem a categoria de frequência existente. Não houve alteração de produção.

## 6. Referências normativas e técnicas

- BIPM, *The International System of Units (SI Brochure), 9th edition, version 4.01*, tabela de grandezas derivadas e unidades: https://www.bipm.org/documents/20126/41483022/SI-Brochure-9-EN.pdf/2d2b50bf-f2b4-9661-f402-5f9d66e4b507?version=7.0
- BIPM, *SI Brochure*, seção sobre distinção entre frequência e frequência angular e fator 2π: https://www.bipm.org/documents/20126/41483022/SI-Brochure-9.pdf/fcf090b2-04e6-88cc-1149-c3e029ad8232?download=true
- NIST, *Guide to the SI*, Chapter 4 — classes de unidades e nomes especiais: https://www.nist.gov/pml/special-publication-811/nist-guide-si-chapter-4-two-classes-si-units-and-si-prefixes

**Conclusão:** a próxima implementação deve preservar π simbolicamente, separar grandezas angulares e exigir dados físicos suficientes. Até que essa representação esteja pronta, a conversão angular não deve ser simulada com fatores decimais supostamente exatos.


## 7. Atualização de implementação — 2027-01-02

Foi acrescentada ao núcleo `central-conversoes-core.js` a função experimental `convertPiUnits`. Ela mantém separadamente:
- coeficiente racional exato;
- expoente simbólico de π (-1, 0 ou +1);
- expressão simbólica exata;
- aproximação decimal calculada com π a 50 casas e arredondada conforme a política do motor.

A função recusa expoentes não suportados e razões inválidas. Foram acrescentados testes para 180° → π rad, revolução → 2π rad, rpm → rad/s, Hz → frequência angular e conversão racional sem π.

**Limite atual:** a função ainda não foi ligada às categorias e aos controles da interface. Não representa π² nem π⁻², e a aproximação decimal não deve ser apresentada como igualdade exata. A categoria de frequência cíclica existente permanece inalterada.

### 7.1. Camada tipada de conversão angular

Foi acrescentado `convertAngularUnit`, com dimensões isoladas:
- `angle`: rad, deg, rev;
- `angularVelocity`: rad/s, deg/s, rpm, rev/s;
- `angularFrequency`: rad/s, Hz, kHz;
- `angularAcceleration`: rad/s², deg/s², rev/s².

A função recusa unidades de outra dimensão (por exemplo, Hz como unidade de velocidade angular), e cada resultado retorna a grandeza, a unidade de origem e a unidade de destino. Os testes cobrem 180° → π rad, 60 rpm → 2π rad/s, 90°/s → π/2 rad/s, 1 Hz → 2π rad/s e aceleração angular. A conversão permanece apenas no núcleo: a interface e o catálogo visível ainda não foram alterados.
