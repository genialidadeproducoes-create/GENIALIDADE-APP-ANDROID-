# GENIALIDADE IA — projeto futuro e bloqueado

## Objetivo do registro

A GENIALIDADE IA é um projeto futuro dentro do mesmo aplicativo e site da GENIALIDADE PRODUÇÕES. Ela não é, nesta etapa, uma funcionalidade operacional.

## Estado atual

**BLOQUEADO — NÃO DISPONÍVEL**

- Não existe chat ativo na interface.
- Não há captura de voz, envio de mensagens ou processamento de áudio.
- O cliente de chat permanece fora do HTML, do pacote PWA e do cache do service worker.
- O Worker de prévia mantém uma trava de servidor que rejeita toda solicitação de conversa antes de ler o corpo, consultar limitadores ou chamar qualquer provedor.
- A trava continua valendo mesmo se variáveis de ativação ou uma chave de provedor forem configuradas por engano.
- Não há chamadas à Cloudflare Workers AI, OpenRouter ou outros serviços externos; nenhum crédito ou custo de inferência é gerado.

## Como o projeto aparece no aplicativo

O aplicativo mostra apenas um botão/cartão informativo com o rótulo **Projeto futuro · bloqueado**. Ao abrir, o cartão explica que a ferramenta está planejada, mas indisponível. Esse botão não inicia conversa, não envia dados e não ativa serviços.

## Condições para reavaliação futura

A retomada só poderá ser considerada quando houver:
1. orçamento e limite financeiro formalmente aprovados;
2. avaliação de custos por solicitação e por mês;
3. análise de privacidade, retenção, segurança e tratamento de dados;
4. plano de testes, autenticação e proteção contra abuso;
5. autorização expressa antes de qualquer ativação ou inferência.

Nenhuma cobrança, compra de créditos, upgrade ou implantação será automática.

## Preservações

- GENIALIDADE IA continua sendo um módulo futuro do mesmo projeto, não um produto separado.
- O ICEH, sua fórmula, pesos, dados originais e fontes não são afetados por este bloqueio.
- O Índice da Maldade permanece um projeto distinto.
- O projeto principal de indicadores, fontes e valores continua disponível e é a prioridade atual.

## Observação técnica

O arquivo de cliente e o código de referência do Worker podem permanecer versionados para preservar o histórico de desenvolvimento, mas não são carregados pela interface e o endpoint está bloqueado por uma condição fixa no código. Reativação exige alteração deliberada, revisão de segurança, testes e aprovação própria.
