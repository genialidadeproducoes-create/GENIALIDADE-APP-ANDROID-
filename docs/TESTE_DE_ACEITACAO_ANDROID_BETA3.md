# Teste de aceitação no aparelho — GENIALIDADE PRODUÇÕES Beta 3

**Finalidade:** registrar testes reais no Android antes de considerar a Beta 3 apta para distribuição.
**Estado inicial:** NÃO EXECUTADO — depende de APK assinado pela chave persistente e instalação no aparelho.
**Versão/identidade esperada:** `br.com.genialidadeproducoes.projetointegrado.beta3` — `GENIALIDADE PRODUÇÕES Beta 3`.
**Regra de integridade:** não limpar dados do app, não desinstalar a versão anterior e não substituir a chave de assinatura durante este teste.

## 1. Pré-condições de liberação

- [ ] Os quatro secrets de assinatura foram configurados pelo proprietário nas configurações privadas do repositório.
- [ ] Workflow da Beta 3 concluiu com sucesso.
- [ ] Artefato APK assinado foi publicado no GitHub Actions.
- [ ] `apksigner verify --verbose --print-certs` confirmou a assinatura.
- [ ] SHA-256 do certificado foi comparado com a identidade de assinatura previamente aprovada.
- [ ] `applicationId` e `versionName` foram conferidos no APK.
- [ ] APK instalado sem substituir a Beta anterior nem alterar seus dados.
- [ ] Modelo do aparelho, versão do Android, commit do GitHub e hash do APK foram registrados.

**Bloqueio atual:** os secrets `ANDROID_SIGNING_KEYSTORE_BASE64`, `ANDROID_SIGNING_KEYSTORE_PASSWORD`, `ANDROID_SIGNING_KEY_ALIAS` e `ANDROID_SIGNING_KEY_PASSWORD` ainda precisam ser fornecidos pelo proprietário diretamente em GitHub Settings → Secrets and variables → Actions. Não inserir valores destes secrets neste documento, em issues ou no chat.

## 2. Navegação — todas as áreas

Testar cada item no aparelho, confirmar que a tela abre, o título corresponde, o conteúdo cabe na tela, a rolagem funciona, os botões respondem e o retorno à aba anterior não perde o estado visual.

| Área | Identificador | Resultado |
|---|---|---|
| Início | `inicio` | NÃO EXECUTADO |
| Consultar / Catálogo | `catalogo` | NÃO EXECUTADO |
| ICEH | `iceh` | NÃO EXECUTADO |
| Meu painel | `painel` | NÃO EXECUTADO |
| Mais | `mais` | NÃO EXECUTADO |
| Meus eventos (a partir de Mais) | `eventos` | NÃO EXECUTADO |
| Fontes e documentos (a partir de Mais) | `evidencias` | NÃO EXECUTADO |
| Metodologia e análise técnica (a partir de Mais) | `calculadora` | NÃO EXECUTADO |
| Sobre o projeto (a partir de Mais) | `sobre` | NÃO EXECUTADO |

Além das nove áreas, abrir ao menos um acontecimento do catálogo, conferir detalhes, país, indicadores e retorno ao catálogo. Não alterar números ou fichas originais durante o teste.

## 3. Persistência no aparelho

Usar somente registros fictícios identificados como teste. Antes de começar, exportar e guardar backup dos dados que já existirem no aparelho.

1. [ ] Criar um evento de teste com identificador único, por exemplo `TESTE-BETA3-AAAA-MM-DD`.
2. [ ] Salvar uma evidência fictícia vinculada ao evento e registrar título, fonte de teste e período.
3. [ ] Confirmar que evento e evidência aparecem no Meu painel e nas áreas correspondentes.
4. [ ] Navegar pelas cinco abas principais e quatro áreas secundárias; confirmar que os registros continuam presentes.
5. [ ] Fechar o aplicativo pelo seletor de aplicativos recentes e abri-lo novamente; confirmar que os registros continuam presentes.
6. [ ] Encerrar o processo do aplicativo pelas configurações do Android (sem limpar armazenamento) e reabrir; confirmar os registros.
7. [ ] Reiniciar o aparelho e reabrir; confirmar os registros novamente.
8. [ ] Exportar backup pelo próprio aplicativo; verificar que o arquivo existe e tem conteúdo JSON legível.
9. [ ] Em ambiente de teste isolado, importar um backup válido e confirmar que a restauração preserva estrutura e vínculos.
10. [ ] Confirmar que nenhuma operação de navegação, fechamento ou reabertura cria duplicatas ou remove registros.

## 4. Proteção e recuperação

- [ ] Verificar que dados locais existentes aparecem após atualização/instalação da Beta 3.
- [ ] Verificar que falha de gravação não destrói o último snapshot válido (usar ambiente isolado; nunca provocar falha com dados importantes).
- [ ] Verificar que JSON inválido não é sobrescrito automaticamente e que a recuperação bruta é oferecida quando disponível (somente em ambiente isolado).
- [ ] Confirmar que o backup exportado pode ser importado sem criar registros duplicados.
- [ ] Confirmar que nenhum dado do catálogo ou histórico original foi alterado pelo teste.

## 5. Acessibilidade e estabilidade de uso

- [ ] Navegar usando toque e voltar do Android.
- [ ] Verificar foco/realce de botões e campos com teclado externo, se disponível.
- [ ] Verificar rolagem, redimensionamento, teclado virtual e campos de formulário em orientação retrato.
- [ ] Confirmar que mensagens de sucesso/erro são legíveis e não ficam escondidas pelo teclado ou pela barra do sistema.
- [ ] Repetir a navegação após retorno de segundo plano e após rotação, caso o aparelho permita.

## 6. Evidências obrigatórias para aprovar

Registrar, sem expor dados pessoais:
- modelo do aparelho e versão do Android;
- versão Beta, `applicationId`, commit de origem e SHA-256 do APK;
- SHA-256 do certificado de assinatura;
- resultado individual de cada linha das seções 2–5;
- capturas de tela das nove áreas e do registro antes/depois da reabertura;
- nome, tamanho e hash do backup de teste;
- erros, logs e passos exatos para reproduzir qualquer falha.

## 7. Critério de conclusão

A Beta 3 só pode ser marcada como aprovada no aparelho quando todas as áreas forem abertas e verificadas, a persistência sobreviver a fechamento/reabertura e reinício, exportação/importação de backup for confirmada em ambiente isolado e a assinatura corresponder à chave aprovada. Qualquer item sem evidência permanece **PENDENTE**.

**Resultado atual: PENDENTE.** Os 73 testes Node.js e a compilação Android de depuração não substituem este teste de aceitação física.
