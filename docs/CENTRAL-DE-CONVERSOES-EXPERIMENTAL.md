# Central de Conversões — protótipo experimental

## Escopo
Ferramenta independente do ICEH e do módulo GENIALIDADE IA. Não inclui calendários bíblicos, vigílias, cronologia bíblica, demarcações bíblicas ou interpretação de passagens; esses temas pertencem ao projeto da Bíblia.

## Regras metrológicas
- Não tratar mês civil como unidade de duração fixa.
- Mês médio gregoriano: 365,2425 / 12 = 30,436875 dias; é média convencional.
- Ano médio gregoriano: 365,2425 dias; um ano civil específico pode ter 365 ou 366 dias.
- Dia nesta ferramenta: convenção de 24 horas = 86.400 segundos.
- Os fatores usados são declarados no código. O cálculo usa ponto flutuante de precisão finita; a interface exibe até 9 casas decimais. Isso não substitui validação metrológica de alta precisão.
- O histórico é local ao navegador, com limite de 50 entradas; não é sincronizado nem enviado a servidores.

## Limitações da primeira etapa
- Meses civis requerem datas e calendário de referência; a interface calcula intervalos no calendário gregoriano com início incluído e fim excluído. Não há fator fixo universal para mês.
- Alqueires regionais não foram cadastrados como unidade genérica. Exigem região, definição e fonte.
- Temperatura: conversões entre Celsius, Fahrenheit e Kelvin são afins, não multiplicativas; o motor usa frações racionais e rejeita valores abaixo do zero absoluto.\n- Pressão: converter unidades não equivale a avaliar segurança de instalação ou equipamento; absoluta, manométrica e diferencial devem permanecer identificadas.
- Gases, líquidos, densidade, vazão, viscosidade, propriedades de combustíveis e cálculos térmicos ficam para etapa posterior, após documentação de fontes e validação.
- Não fornecer instruções operacionais de ignição, explosão ou manuseio perigoso.

## Salvaguardas
A implementação é isolada em branch experimental, sem merge, deploy ou publicação. A IA permanece bloqueada por padrão; o Worker existente não foi alterado. Nenhum arquivo, fórmula, peso ou dado ICEH foi modificado.