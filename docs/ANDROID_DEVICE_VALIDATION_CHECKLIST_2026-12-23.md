# Roteiro de validação Android por tela — 23/12/2026

**Artefato:** DOC-ANDROID-003  
**Escopo:** Beta Android do Projeto Integrado GENIALIDADE PRODUÇÕES.  
**Status:** roteiro de execução; testes físicos em aparelho ainda não realizados nesta revisão.  
**Versão-alvo:** Beta 3, identidade Android separada; manter Beta anterior instalada e preservada.

## 1. Estado de evidência atual

No commit 62b211ece9aaa149a598dbe4ffe3d0686f8d5f32 (branch feature/iceh-tabs-completas-2026-12-23) o workflow 51275501562 concluiu lint/sintaxe, testes automatizados, auditoria do catálogo, build web, sincronização Capacitor e build de APK debug. Os testes de acessibilidade e conteúdo verificam estrutura estática, rótulos, foco, links e gates do ICEH.

A etapa de assinatura persistente foi ignorada porque os secrets da chave não estavam configurados; upload do APK assinado e link público também foram ignorados. Portanto:
- build e testes automatizados estáticos: **concluídos naquele commit**;
- assinatura persistente e validação de certificado: **pendentes**;
- instalação/atualização da Beta 3 em dispositivo físico: **pendente**;
- validação manual de todas as telas Android: **pendente**.

Não marcar a validação física como concluída pela simples aprovação de CI ou pelo carregamento de um Preview web.

## 2. Inventário de navegação a validar

### Navegação principal

| ID | Aba / botão | Tela alvo | Verificação física obrigatória |
|---|---|---|---|
| NAV-01 | Início | inicio | abrir, rolar, acionar “Começar uma consulta” e “Abrir painel ICEH” |
| NAV-02 | Consultar | catalogo | carregar eventos/países, trocar seletores, abrir resultados e filtros |
| NAV-03 | ICEH | iceh | exibir 11 componentes, links documentais, pendências e bloqueio de score |
| NAV-04 | Meu painel | painel | exibir estado de registros, controles e backup |
| NAV-05 | Mais | mais | abrir menu de ferramentas e navegar para as telas internas |

### Telas internas abertas pelo menu “Mais”

| ID | Ferramenta | Tela alvo | Verificação física obrigatória |
|---|---|---|---|
| SUB-01 | Meus eventos | eventos | criar, editar e excluir registro de teste; conferir persistência e reversão |
| SUB-02 | Fontes e documentos | evidencias | registrar fonte/evidência sintética, conferir campos obrigatórios e referências |
| SUB-03 | Metodologia e análise técnica | calculadora | abrir análise, conferir fórmulas/estados documentais e manter score bloqueado |
| SUB-04 | Sobre o projeto | sobre | conferir autoria, organização, ano e identificação do projeto |

As telas internas devem manter a aba principal “Mais” ativa, ter título acessível e permitir retorno previsível sem perder o estado da navegação.

## 3. Casos de teste por fluxo

### Navegação, layout e acessibilidade
- Tocar em cada aba principal e em cada uma das quatro ferramentas internas.
- Repetir com rolagem, teclado/foco acessível quando aplicável e leitor de tela.
- Verificar que apenas a aba ativa recebe estado visual/acessível de seleção.
- Conferir títulos, botões, campos, menus, mensagens e ausência de texto cortado/controles sobrepostos.
- Repetir em orientação retrato e paisagem; testar abertura/fechamento do teclado virtual e retomada após segundo plano.

### Catálogo e consulta
- Selecionar evento e país; conferir mudança coerente dos resultados.
- Abrir detalhes, pesquisa e filtros; limpar filtros e retornar ao catálogo.
- Confirmar que fonte, unidade, período, moeda, classe do dado e limitações permanecem visíveis onde aplicável.
- Confirmar que lacunas aparecem como pendentes, nunca como zero inventado.

### ICEH e Painel
- Conferir exatamente R1–R5 e F1–F6, respectivos pesos documentados e estado de cada regra.
- Confirmar que resultados preliminares são identificados como preliminares.
- Confirmar que nenhum score final ou botão de publicação aparece quando gates metodológicos estão pendentes.
- Alterar apenas dados sintéticos numa instalação de teste e comprovar que o painel reflete a mudança, com a mesma origem e estado.
- Conferir que o Painel não transforma preenchimento de campos C1–C8 em suficiência causal.

### Persistência, backup e recuperação
- Criar um registro sintético, fechar o app pelo sistema, reabrir e verificar a persistência.
- Exportar backup, conferir que o arquivo existe e tem tamanho válido.
- Limpar somente dados de teste na instalação descartável e importar o backup; comparar registros e referências antes/depois.
- Testar arquivo inválido/corrompido: mensagem explícita, nenhuma mutação parcial e recuperação controlada.
- Repetir após reinício do aparelho e após atualização do service worker.

### Offline e sincronização
- Abrir o app conectado, aguardar cache inicial, desligar rede e navegar pelas telas suportadas.
- Confirmar que iceh.js está no cache necessário, que APKs não entram no cache offline e que uma atualização do shell é atômica.
- Distinguir registro local de sincronização remota: o app não deve alegar sincronização automática sem backend/contrato comprovado.
- Reconectar e conferir ausência de duplicação ou sobrescrita silenciosa.

## 4. Gate de assinatura e preservação das versões

Antes de qualquer distribuição da Beta 3:

1. Manter a Beta anterior instalada; não desinstalar, sobrescrever nem reutilizar sua identidade.
2. Configurar keystore persistente sob controle do responsável; credenciais apenas em secrets, nunca no repositório.
3. Assinar o artefato de release e executar apksigner verify --verbose --print-certs.
4. Registrar fingerprint SHA-256 do certificado, SHA-256 do APK, versionCode, applicationId e commit de origem.
5. Instalar a Beta 3 assinada em aparelho de teste enquanto a versão antiga continua preservada; validar conflito/isolamento de dados e os fluxos de atualização.
6. Distribuir exclusivamente o APK assinado e verificado. APK debug é artefato de CI, não release pública.
7. Confirmar link, hash e versão publicados e manter procedimento de rollback.

A PR de download de APK debug permanece em rascunho. A PR do fluxo manual de release assinado também permanece em rascunho até que os secrets e o processo sejam comprovados.

## 5. Registro de execução obrigatório

Cada caso deve registrar:
- ID do caso e identificador da execução;
- data/hora UTC e responsável;
- modelo do aparelho, versão do Android e versão do app;
- commit, applicationId, versionCode e fingerprint do certificado, quando aplicável;
- pré-condições, passos e resultado esperado;
- resultado observado: **Aprovado / Reprovado / Bloqueado / Inconclusivo**;
- evidência (captura/log/arquivo), com dados pessoais e identificadores do aparelho ocultados;
- defeito aberto, correção autorizada e reteste.

Não preencher resultado observado antes de executar o caso. Evidência ausente não equivale a aprovação.

## 6. Critérios de liberação

A validação Android só estará concluída quando:
- NAV-01 a NAV-05 e SUB-01 a SUB-04 tiverem resultado e evidência em aparelho físico;
- os fluxos de consulta, backup, importação, persistência e offline forem aprovados;
- nenhum erro crítico, perda de dados ou referência quebrada permanecer aberto;
- a integração Calculadora–ICEH–Painel tiver prova de entrada/saída, sem score não aprovado;
- assinatura persistente, fingerprint e hash do APK forem verificados independentemente;
- a Beta antiga continuar preservada após a instalação da nova versão;
- a aprovação de distribuição estiver documentada.

**Estado atual:** roteiro pronto; testes físicos e assinatura continuam pendentes. Não autoriza merge, publicação nem distribuição da Beta 3.
