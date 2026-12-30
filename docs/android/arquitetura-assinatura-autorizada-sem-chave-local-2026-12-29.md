# Arquitetura de assinatura autorizada sem chave privada nos dispositivos do proprietário

Data: 2026-12-29

## Decisão de segurança

O proprietário informou que não consegue gerar nem guardar com segurança a chave de assinatura nos celulares ou na conta atualmente disponíveis. Portanto, o fluxo anterior baseado em gerar um arquivo JKS localmente e copiar seu conteúdo para os segredos do GitHub **não é o procedimento operacional aprovado para este projeto**.

A assinatura Release permanece bloqueada até existir um serviço de assinatura gerenciada com proteção adequada da chave. Não criar uma chave temporária, não exportar chave privada para o chat, repositório, artefato ou logs e não usar uma chave Debug como substituta.

## Arquitetura-alvo

Adotar um serviço de assinatura com chave não exportável, protegida por HSM ou KMS gerenciado, sujeito à avaliação e contratação/configuração pelo proprietário.

1. **Provisionamento controlado:** a chave Android é criada dentro do HSM/KMS do provedor, sem disponibilizar o material privado ao usuário, ao GitHub Actions ou ao ChatGPT.
2. **Identidade de workload:** o pipeline solicita acesso por identidade federada de curta duração (por exemplo, OIDC), sem segredo estático de longa duração no repositório. O provedor precisa suportar autenticação federada e uma operação de assinatura compatível com o formato Android APK v2/v3; isso deve ser comprovado antes da escolha.
3. **Aprovação humana:** o job de Release usa ambiente protegido com aprovação obrigatória, branch/tag permitida e registro de aprovador. Nenhum disparo manual isolado deve contornar a aprovação.
4. **Escopo mínimo:** a identidade do pipeline só pode solicitar a assinatura do artefato esperado, no projeto/ambiente correto, e não administrar/exportar a chave.
5. **Assinatura verificável:** após assinar, executar apksigner verify --verbose --print-certs, registrar SHA-256 do APK e do certificado, package ID, versionCode, versionName, commit e execução do workflow.
6. **Pinagem do certificado:** comparar o fingerprint com um valor público aprovado e versionado no repositório. Qualquer divergência bloqueia o artefato.
7. **Auditoria:** manter trilha de solicitação, aprovação, identidade federada, artefato de entrada/saída, fingerprint e resultado da verificação. Nunca registrar senhas, tokens ou bytes da chave.
8. **Recuperação:** definir e testar previamente a política de backup/recuperação do provedor e as consequências de perda/indisponibilidade. Não criar uma segunda chave silenciosamente.

## Limitações e verificações antes da implementação

- Não presumir que GitHub Actions, Cloudflare Workers ou Cloudflare Pages ofereçam por si só custódia HSM e assinatura APK compatível. Cloudflare não deve receber a chave privada como variável de ambiente.
- Não escolher um provedor nem criar recursos pagos sem autorização do proprietário.
- Confirmar que o serviço oferece operação de assinatura Android APK v2/v3 (não apenas assinatura genérica de arquivos), integração suportada com Gradle/apksigner e autenticação OIDC.
- Se o provedor exigir exportar a chave privada ou armazená-la como segredo estático no GitHub, rejeitar essa arquitetura para este requisito.
- Se não houver serviço compatível e aprovado, manter o Release bloqueado. Continuar com testes Debug, auditorias e melhorias que não exijam assinatura de distribuição.

## Gates obrigatórios do Release

O pipeline deverá falhar de forma fechada quando qualquer condição não for atendida:

- aprovação humana registrada no ambiente protegido;
- origem do build vinculada a commit/branch autorizados;
- applicationId exatamente br.com.genialidadeproducoes.projetointegrado;
- versionCode maior que o da versão-alvo confirmada, nunca presumido;
- assinatura APK válida e fingerprint igual ao certificado fixado;
- build do tipo Release, sem certificado Debug;
- testes e verificações de integridade aprovados;
- SHA-256 do artefato e metadados registrados;
- artefato marcado como não distribuível até completar instalação limpa e avaliação de atualização.

## Proteção da instalação existente

É proibido desinstalar, limpar dados, substituir ou atualizar a instalação atual como parte deste fluxo. Primeiro, o Release deverá ser instalado em aparelho/emulador de teste separado. A atualização só poderá ser testada em ambiente de teste com dados de teste, após confirmar package ID, certificado idêntico e versionCode superior. Qualquer incompatibilidade interrompe o processo.

## Estado em 2026-12-29

- Chave permanente em HSM/KMS: **não provisionada**.
- Provedor e custo: **não escolhidos nem autorizados**.
- Integração OIDC e assinatura APK v2/v3: **não implementadas nem verificadas**.
- Aprovação protegida de Release: **especificada; configuração pendente**.
- APK Release assinado: **não produzido**.
- Instalação limpa e teste de atualização: **pendentes**.
- Instalação atual: **preservada; nenhuma ação executada**.
- PR #63: **Draft, não mesclada**.
- Produção: **não alterada por esta especificação**.

## Próxima sequência técnica

1. Comparar provedores de assinatura gerenciada somente após autorização para avaliar custo/conta.
2. Confirmar suporte real a APK v2/v3, OIDC e chave não exportável.
3. Implementar workflow Release em branch isolada, com ambiente protegido e bloqueios fail-closed.
4. Testar primeiro com chave/certificado de teste descartável, sem qualquer vínculo com a instalação do proprietário.
5. Só então provisionar a identidade definitiva e iniciar validações em aparelho de teste.
