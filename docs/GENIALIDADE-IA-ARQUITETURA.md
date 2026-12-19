# GENIALIDADE IA — arquitetura e etapas

## Objetivo

Integrar uma assistente de uso dentro do mesmo Projeto Integrado GENIALIDADE PRODUÇÕES, disponível na PWA/site e no APK Android. Não é um segundo aplicativo nem substitui a Calculadora, o ICEH ou o Painel.

## Primeira entrega

- Área de conversa integrada à navegação do aplicativo.
- Atalhos para tarefas comuns: consulta por acontecimento/país, explicação dos módulos, backup e interpretação de pendências.
- API no Cloudflare Workers AI, isolada do frontend.
- Modelo inicial: `@cf/zai-org/glm-4.7-flash`.
- Limite de 1.200 caracteres por mensagem, até 8 mensagens de contexto e limite de frequência por IP.
- Histórico mantido somente em memória na sessão do navegador; não é gravado no armazenamento local do aplicativo.
- O cliente envia somente as mensagens digitadas na conversa. Não envia backups nem registros locais automaticamente.
- Sem ferramentas de escrita: a IA não pode criar, editar ou excluir registros.

## Salvaguardas metodológicas

- ICEH permanece com a fórmula oficial `ICEH_t = 0,5R_t + 0,5F_t`.
- Não apresentar pontuação final enquanto a tabela-mestre e suas regras individuais não estiverem recuperadas e reconciliadas.
- Ausência de dado significa desconhecido, nunca zero; não redistribuir pesos.
- Não inventar valores, fontes, períodos, unidades, pesos ou parâmetros.
- O Índice da Maldade continua sendo projeto separado.

## Infraestrutura

- `workers/genialidade-ia/worker.mjs`: API stateless de conversa.
- Binding `AI`: inferência por Cloudflare Workers AI.
- Binding `IA_RATE_LIMITER`: limite aproximado de 12 chamadas por minuto por IP e localidade Cloudflare.
- CORS restrito aos domínios do projeto e à origem local do Capacitor.
- Respostas com `Cache-Control: no-store`; prompts não são escritos em logs pela aplicação.
- A API de prévia deve ser validada antes de qualquer endpoint de produção.

## Próximas etapas

1. Validar compilação, testes e prévia do site.
2. Implantar e verificar a API de prévia, sem alterar o Worker de produção existente.
3. Testar a conversa em navegador e no APK Android.
4. Adicionar acesso somente de leitura ao catálogo, enviando apenas o recorte necessário à pergunta.
5. Planejar autenticação, preferências e eventuais ações com confirmação explícita antes de ampliar permissões.
6. Promover para produção somente após revisão, validação de custos/limites e aprovação.

## Estado

A interface e a API estão em desenvolvimento isolado. A publicação de produção e os dados do ICEH não são alterados por esta etapa.

## Atualização Android e assinatura

- O workflow atual gera um APK de depuração a partir de um projeto Android criado durante a execução. O identificador do pacote está definido em `capacitor.config.json`, mas isso, isoladamente, não garante atualização sobre uma instalação existente.
- APKs de depuração gerados em ambientes CI diferentes podem receber certificados diferentes. O Android exige que uma atualização use certificado compatível com o aplicativo instalado; caso contrário, a instalação é recusada.
- O workflow registra agora a identidade do pacote e a impressão digital SHA-256 do certificado em `android-signing.txt`, junto ao diagnóstico de build.
- Uma versão de distribuição atualizável exige uma chave de assinatura persistente, protegida em segredo do repositório/ambiente e mantida sob controle do proprietário. Não armazenar keystore ou senhas no código-fonte.
- Não remover a instalação antiga nem afirmar compatibilidade até comparar a assinatura da versão instalada com a nova. Se a chave original não estiver disponível, será necessário planejar uma migração segura; a simples troca de assinatura não permite atualização direta.


## Provedor alternativo gratuito — OpenRouter (fallback opcional)

- O Worker mantém Cloudflare Workers AI como provedor principal.
- Foi preparado um fallback para o modelo roteador gratuito `openrouter/free`, usando a API compatível com Chat Completions.
- O fallback só é tentado quando o provedor principal falha e **todas** estas condições são verdadeiras: `IA_ENABLED=true`, `IA_FALLBACK_ENABLED=true` e o secret `OPENROUTER_API_KEY` está configurado.
- Por padrão, `IA_ENABLED` e `IA_FALLBACK_ENABLED` permanecem desativados. Ausência de configuração não ativa chamadas externas; nenhuma inferência é executada em testes.
- A chave deve ser cadastrada somente como secret protegido no ambiente Cloudflare do Worker de prévia. Nunca colocar chave em arquivo, código, commit, interface pública ou conversa.
- O plano gratuito do OpenRouter informa limite de 50 solicitações por dia e 20 por minuto para variantes gratuitas, sujeito às regras e disponibilidade dos provedores. Não comprar créditos, não habilitar cobrança e não migrar para modelo pago.
- A rota gratuita pode selecionar provedores diferentes. Antes de enviar dados reais, avaliar as políticas de retenção/uso de dados do modelo e do provedor efetivamente selecionado. Não enviar informações pessoais, segredos ou dados confidenciais do ICEH.
- O fallback usa o mesmo prompt, validações, limite por IP e limites de conteúdo do Worker. O frontend continua sem persistência local e sem retries automáticos.
- A chave e o fallback ainda não foram configurados nem ativados; o teste automatizado usa apenas uma resposta simulada e não acessa a internet.
- Se a cota gratuita estiver indisponível, a IA deve informar indisponibilidade e permanecer sem cobrança. Não há upgrade ou compra automática.
