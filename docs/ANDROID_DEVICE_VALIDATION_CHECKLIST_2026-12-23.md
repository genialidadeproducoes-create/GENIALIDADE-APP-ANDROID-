# Roteiro de validação Android por tela — revisão 25/12/2026

**Artefato:** DOC-ANDROID-003  
**Escopo:** Beta Android do Projeto Integrado GENIALIDADE PRODUÇÕES.  
**Status:** roteiro atualizado; testes físicos em aparelho continuam pendentes e não foram declarados como executados.  
**Versão-alvo:** Beta 3, identidade Android separada; manter Beta anterior instalada e preservada.

## 1. Estado de evidência atual

Na revisão de 25/12/2026, o commit da frente EVD–AGENTE `0c9b008ff97c1dba5b70172ef1e0430299fc4a15` passou nos testes automatizados do aplicativo: workflow **51721196663**, com 293/293 testes, 0 falhas. O workflow de build Android **51721196652** também executou 293/293 testes e gerou o projeto web/Capacitor, mas parou de propósito na assinatura permanente porque os cinco secrets de distribuição continuam ausentes. O diagnóstico foi publicado como artefato: https://github.com/genialidadeproducoes-create/GENIALIDADE-APP-ANDROID-/actions/runs/51721196652/artifacts/17823387616.

O Pages Preview da mesma branch concluiu build e deploy em 25/12/2026 04:01:59 UTC: https://822e240e.genialidade-producoes-app.pages.dev. Esse resultado valida o build e a implantação web Preview, não a instalação física nem um APK de distribuição.

Portanto:
- testes automatizados de integridade: **concluídos no commit citado**;
- build Android até o gate de assinatura: **concluído**;
- assinatura persistente/fingerprint/artefato distribuível: **bloqueados por secrets ausentes**;
- instalação/atualização da Beta 3 em dispositivo físico: **pendente**;
- navegação manual e testes de cada tela Android: **pendentes**.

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

## 2A. Vínculos EVD–AGENTE e preservação do status literal

Os casos seguintes devem ser executados somente em instalação de teste, com registros sintéticos. Não alterar a planilha original nem importar uma correspondência semântica presumida.

| ID | Cenário físico | Resultado esperado | Estado |
|---|---|---|---|
| EVAG-01 | Criar vínculo entre uma EVD íntegra e um agente único | Salvar vínculo documental sem criar atribuição causal/jurídica | **Pendente** |
| EVAG-02 | Abrir vínculo proveniente de backup controlado | Exibir código interno, rótulo literal `sourceStatusRaw` e estado “crosswalk não aprovada” separadamente | **Pendente** |
| EVAG-03 | Tentar aprovar rótulo literal com versão de crosswalk inexistente | Importação/validação do backup recusada, sem mutação parcial | **Pendente** |
| EVAG-04 | Editar vínculo e alterar o código interno depois de existir aprovação de teste | Invalidar a aprovação anterior e limpar a versão correspondente | **Pendente** |
| EVAG-05 | Apontar vínculo para EVD/agente ausente, ID duplicado ou conflito | Bloquear gravação e preservar os registros de origem | **Pendente** |
| EVAG-06 | Exportar e reimportar backup sintético com os cinco rótulos históricos | Preservar texto original, código interno e metadados de aprovação sem autoaprovar crosswalk | **Pendente** |
| EVAG-07 | Excluir EVD ou agente ainda referenciado | Bloquear exclusão ou exigir reassociação explícita; nunca deixar referência quebrada | **Pendente** |
| EVAG-08 | Conferir tela ICEH após os vínculos | Não exibir score final nem transformar vínculo documental em autoria causal ou responsabilidade jurídica | **Pendente** |

**Regra vigente:** a lista de crosswalks aprovadas está vazia. Os rótulos históricos `Vínculo documental`, `Vínculo documental — escopo delimitado`, `Vínculo documental — apoio conjunto` e `Vínculo documental — beneficiária` permanecem literais e sem equivalência semântica aprovada. Um Preview web não substitui estes testes físicos.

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
2. Configurar keystore persistente sob controle do responsável; credenciais apenas em secrets, nunca no repositório. Na revisão de 25/12/2026 continuam ausentes os secrets `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD` e `ANDROID_SIGNING_CERT_SHA256`; não substituir por assinatura Debug.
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
- EVAG-01 a EVAG-08 tiverem resultado e evidência em aparelho físico;
- os fluxos de consulta, backup, importação, persistência e offline forem aprovados;
- nenhum erro crítico, perda de dados ou referência quebrada permanecer aberto;
- a integração Calculadora–ICEH–Painel tiver prova de entrada/saída, sem score não aprovado;
- assinatura persistente, fingerprint e hash do APK forem verificados independentemente;
- a Beta antiga continuar preservada após a instalação da nova versão;
- a aprovação de distribuição estiver documentada.

**Estado atual em 25/12/2026:** CI automatizada aprovada, Preview web publicado, porém assinatura permanente e todos os testes físicos (NAV/SUB/EVAG) continuam pendentes. Não autoriza merge, publicação de produção nem distribuição da Beta 3.
