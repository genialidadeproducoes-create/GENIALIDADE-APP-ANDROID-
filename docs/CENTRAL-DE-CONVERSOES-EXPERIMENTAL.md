# Central de Conversões — protótipo experimental

## Escopo
Ferramenta independente do ICEH e do módulo GENIALIDADE IA. Não inclui calendários bíblicos, vigílias, cronologia bíblica, demarcações bíblicas ou interpretação de passagens; esses temas pertencem ao projeto da Bíblia.

## Regras metrológicas
- Não tratar mês civil como unidade de duração fixa.
- Mês médio gregoriano: 365,2425 / 12 = 30,436875 dias; é média convencional.
- Ano médio gregoriano: 365,2425 dias; um ano civil específico pode ter 365 ou 366 dias.
- Dia nesta ferramenta: convenção de 24 horas = 86.400 segundos.
- Os fatores são declarados no código; o motor representa entradas e fatores como frações racionais decimais ou razões inteiras, evitando ponto flutuante binário no cálculo. A interface exibe até 9 casas decimais, com arredondamento half-away-from-zero; a fração exata anterior ao arredondamento fica disponível no resultado.
- O histórico é local ao navegador, com limite de 50 entradas; não é sincronizado nem enviado a servidores.

## Cobertura atual e limitações
- Meses civis requerem datas e calendário de referência; a interface calcula intervalos no calendário gregoriano com início incluído e fim excluído. Não há fator fixo universal para mês.
- Alqueires paulista (24.200 m²) e mineiro (48.400 m²) aparecem como referências regionais separadas; não são intercambiáveis nem universais. Exigem confirmação da região e da definição documental antes do uso em transações ou medições legais.
- Temperatura: conversões entre Celsius, Fahrenheit e Kelvin são afins, não multiplicativas; o motor usa frações racionais e rejeita valores abaixo do zero absoluto.
- Pressão: conversão entre absoluta e manométrica usa uma pressão ambiente de referência explicitada (o padrão da interface é 101325 Pa, atmosfera padrão, não uma medição local). Pressão diferencial só é convertida entre unidades diferenciais; relacioná-la à absoluta exige uma pressão-base. Nenhuma conversão avalia segurança operacional.
- Tempo agora inclui microssegundo; área inclui alqueires paulista e mineiro como referências regionais separadas. Força inclui quilograma-força e energia inclui erg. Massa, velocidade, aceleração, força, energia e potência foram acrescentadas. Os fatores são strings decimais ou razões racionais, sem passagem por ponto flutuante binário durante o cálculo. km/h e nós usam razões exatas; unidades convencionais como hp, cv e BTU IT mantêm suas definições identificadas.
- A biblioteca de fatores ainda exige uma etapa formal de conferência bibliográfica, especialmente para unidades convencionais e fatores que dependem de condições de referência. Os fatores de unidades estão armazenados como strings decimais ou razões; nenhuma definição de fator de conversão depende de literal numérico de ponto flutuante.
- Volume foi ampliado para distinguir galão americano e imperial, onça fluida americana e imperial, xícara americana, pintas e quartos líquidos americanos, pinta e quarto imperiais, polegada cúbica, pé cúbico e jarda cúbica. As unidades US e Imperial têm fatores diferentes e nunca compartilham rótulo genérico. Os fatores do galão americano derivam da definição de 231 in³ e da polegada internacional exata; o galão imperial usa 4,54609 L. Referências: NIST SP 811, Appendix B.9, e NIST Handbook 44, Appendix C.\n- Densidade, vazão volumétrica, viscosidade dinâmica e viscosidade cinemática têm conversores de unidades separados. Os conversores não estimam propriedades de gases, líquidos ou combustíveis: densidade e viscosidade dependem de substância, composição e condições, incluindo temperatura e pressão. Não se deve inferir viscosidade cinemática a partir da dinâmica sem densidade nas mesmas condições.
- Não fornecer instruções operacionais de ignição, explosão ou manuseio perigoso.

## Salvaguardas
A implementação é isolada em branch experimental, sem merge, deploy ou publicação. A IA permanece bloqueada por padrão; o Worker existente não foi alterado. Nenhum arquivo, fórmula, peso ou dado ICEH foi modificado.\n\n## Referências metrológicas consultadas\n- NIST, *Guide to the SI*, SP 811, Appendix B.9 — fatores de conversão para volume, incluindo galão americano, galão imperial, onças fluidas US/Imperial, pintas e quartos. https://www.nist.gov/pml/special-publication-811/nist-guide-si-appendix-b-conversion-factors/nist-guide-si-appendix-b9\n- NIST, *Handbook 44 — 2026*, Appendix C — tabelas gerais de unidades de capacidade e volume; registra 231 in³ para galão americano e 128 onças fluidas US, e a distinção do galão imperial. https://nvlpubs.nist.gov/nistpubs/hb/2026/NIST.HB.44-2026.pdf\n- BIPM, *The International System of Units (SI Brochure)* — litro como 1 dm³ e dia convencional como 86.400 s. https://www.bipm.org/documents/20126/41483022/si_brochure_6.pdf\n