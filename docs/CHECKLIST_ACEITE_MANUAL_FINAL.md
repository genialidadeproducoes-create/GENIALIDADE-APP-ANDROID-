# Checklist de aceite manual final — projeto integrado

**Escopo:** Calculadora das Consequências e Causalidade + ICEH + Painel Integrado  
**Versão funcional de referência:** interface 43  
**Estado inicial:** NÃO EXECUTADO — requer navegador e dispositivos de teste controlados  
**Regra:** não marcar caso como aprovado sem evidência reproduzível, data, ambiente, responsável e versão/commit.

## 1. Como registrar cada execução

Para cada caso, preencher:
- Estado: Não executado / Aprovado / Reprovado / Bloqueado.
- Data e hora, fuso, ambiente, dispositivo/navegador e versão.
- Commit exato da aplicação e hash do APK, quando aplicável.
- Passos executados, resultado esperado, resultado observado e evidência autorizada.
- Incidente relacionado, severidade, responsável pela correção e reteste.

Não registrar dados pessoais desnecessários. Capturas de tela devem ser autorizadas e redigidas quando contiverem informação privada.

## 2. Navegadores e interface responsiva

| ID | Caso | Resultado esperado | Evidência mínima |
|---|---|---|---|
| WEB-01 | Abrir prévia limpa em Chrome/Android e Chromium desktop | Carregamento sem erro bloqueante; versão 43 visível | Console, versão e captura sem dados pessoais |
| WEB-02 | Navegar por Calculadora, ICEH, Painel, Metodologia e GENIALIDADE SYSTEM | Abas abrem, foco e estado permanecem coerentes | Roteiro de navegação |
| WEB-03 | Testar larguras pequenas, médias e desktop | Sem corte de campos, botões ou tabela dos 11 componentes | Capturas por largura |
| WEB-04 | Atualizar página e voltar do segundo plano | Dados persistidos; sem duplicação de eventos ou comparações | IDs antes/depois |
| WEB-05 | Inserir caracteres HTML/script em campos de texto | Conteúdo é escapado; nada é executado | Teste controlado com payload inofensivo |

## 3. Calculadora quantitativa

| ID | Caso | Resultado esperado | Evidência mínima |
|---|---|---|---|
| CALC-01 | Comparar 100 → 120 na mesma unidade | Diferença +20 e variação +20%, períodos e fonte preservados | Memória de cálculo |
| CALC-02 | Linha de base zero | Diferença absoluta exibível; percentual identificado como não calculável | Resultado e estado |
| CALC-03 | Omitir unidade, período, fonte, URL, método ou limitações | Bloqueio do registro/cálculo e mensagem clara | Mensagem e dados não gravados |
| CALC-04 | Usar URL não HTTP(S) ou inválida | Rejeição; não armazenar URL insegura | Teste controlado |
| CALC-05 | Associar cálculo a acontecimento inexistente | Rejeição de vínculo | Mensagem e ausência de registro |
| CALC-06 | Alterar valor original salvo e recalcular | Resultado reproduzível a partir dos valores originais | Registro antes/depois |
| CALC-07 | Comparar unidades incompatíveis ou períodos não comparáveis | Usuário é impedido de apresentar como comparação válida; limitações explícitas | Evidência de validação/revisão |

## 4. Relações causais C1–C8 e custos/impactos

| ID | Caso | Resultado esperado | Evidência mínima |
|---|---|---|---|
| CAUS-01 | Salvar relação causal com evento identificado e agente vazio | Aceita campos mínimos sem inventar agente singular; estado apenas para revisão | Registro e estado |
| CAUS-02 | Omitir evento, ação, mecanismo, sequência, afetados, contrafactual, fatores concorrentes, método, evidência, período ou limitações | Permanece pendente; não rotula como completo | Estado e motivo |
| CAUS-03 | Registrar múltiplos participantes com evidências distintas | Não reduzir a um agente único; preservar cada papel/evidência em relações separadas, quando suportado | IDs e fontes |
| IMP-01 | Registrar dois impactos no mesmo grupo de possível sobreposição | Painel alerta; não soma automaticamente os valores | Grupo e total não agregado |
| IMP-02 | Omitir fonte, unidade, período ou método | Estado pendente | Registro e motivo |
| IMP-03 | Revisar estimativa e proxy | Classificação epistemológica permanece visível e distinta de observado | Campos e evidência |

## 5. ICEH — bloqueios e pesos

| ID | Caso | Resultado esperado | Evidência mínima |
|---|---|---|---|
| ICEH-01 | Abrir quadro dos 11 componentes | R1–R5 e F1–F6 listados com pesos oficiais | Captura do quadro |
| ICEH-02 | Conferir pesos | R1–R5 = 10% cada; F1–F6 = 1/12 cada; sem pesos U adicionais | Exportação/tabela |
| ICEH-03 | Sem regras formais ou dados completos | Score final permanece desabilitado; não exibe zero artificial | Estado de bloqueio |
| ICEH-04 | U9 / IND-F-002 | Mostra a divergência SRC-F-018 versus SRC-F-003; não marca BIS direto como validado sem exportação e comparação | Quadro e DOC-ICEH-007 |
| ICEH-05 | Tentar inserir valor parcial no motor | Exige todas as entradas obrigatórias; não redistribui peso nem completa ausências com zero | Mensagem e log |
| ICEH-06 | Abrir histórico de Ucrânia 2022 e 2008 | Valores preliminares/inventários continuam rotulados como parciais/descritivos | Identificadores e rótulos |
| ICEH-07 | Atualizar uma fonte/série em cópia controlada | Versiona origem, período, unidade, método, hash e memória de cálculo; preserva fonte original | Diff e trilha |

## 6. Painel Integrado

| ID | Caso | Resultado esperado | Evidência mínima |
|---|---|---|---|
| DASH-01 | Abrir Painel com banco vazio | Estados vazios explícitos; nenhum zero interpretado como perda/impacto | Captura |
| DASH-02 | Criar eventos, cálculos, causas e impactos de teste | Contagens refletem apenas registros existentes; não duplicam sobreposições | IDs e contagens |
| DASH-03 | Abrir prontidão dos módulos | “Completo para revisão” não aparece como “validado” | Captura |
| DASH-04 | Abrir quadro dos 11 componentes | Descritor, regra não transcrita, série candidata e bloqueio são diferenciados | Captura |
| DASH-05 | Tentar visualizar score final | Continua bloqueado até gates documentais e empíricos | Estado e log |

## 7. Backup, restauração e integridade

| ID | Caso | Resultado esperado | Evidência mínima |
|---|---|---|---|
| BAK-01 | Exportar banco com todos os tipos de registro | JSON inclui eventos, evidências, causas, impactos, assessments, estudos e calculations | Hash do arquivo |
| BAK-02 | Importar backup em ambiente limpo | Quantidades e IDs restaurados sem perda ou duplicação | Comparativo antes/depois |
| BAK-03 | Importar backup legado sem calculations | Coleção calculations fica vazia; registros antigos permanecem | Comparativo |
| BAK-04 | Importar JSON truncado/malformado | Rejeita sem substituir banco atual | Mensagem e hash do banco |
| BAK-05 | Importar valor NaN/Infinity, URL perigosa ou evento não existente | Rejeição do registro inválido | Casos e mensagens |
| BAK-06 | Excluir acontecimento com cálculo/evidência/causa/impacto vinculado | Ação é bloqueada ou exige fluxo explícito de tratamento referencial; nunca apaga silenciosamente | IDs e mensagem |
| BAK-07 | Exportar novamente após restaurar | Conteúdo semanticamente equivalente ao primeiro backup | Hash/relatório comparativo |

## 8. Offline, cache e recuperação

| ID | Caso | Resultado esperado | Evidência mínima |
|---|---|---|---|
| OFF-01 | Abrir aplicativo on-line e depois desligar rede | Shell e dados locais acessíveis sem erro | Vídeo/captura e logs |
| OFF-02 | Criar e salvar registro offline | Persistência local; sincronização não inventa sucesso remoto | Estado local e rede |
| OFF-03 | Atualizar versão/cache e reabrir | Sem tela branca, recursos obsoletos ou perda de dados | Logs do service worker |
| OFF-04 | Simular cache corrompido em ambiente de teste | Detecção/limpeza segura e recuperação; dados persistidos preservados | Log de incidente |
| OFF-05 | Reabrir após fechar o navegador/aplicativo | Registros locais permanecem íntegros | IDs e contagens |

## 9. Acessibilidade

| ID | Caso | Resultado esperado | Evidência mínima |
|---|---|---|---|
| A11Y-01 | Navegar com teclado | Ordem de foco lógica e foco visível | Gravação curta |
| A11Y-02 | Usar TalkBack (Android) ou VoiceOver | Labels, grupos, estados e mensagens lidos corretamente | Roteiro e resultado |
| A11Y-03 | Ampliar fonte/zoom 200% | Conteúdo e controles continuam utilizáveis | Capturas |
| A11Y-04 | Verificar contraste e mensagens de erro | Texto e estado não dependem só de cor | Relatório |
| A11Y-05 | Tabela ICEH em viewport estreito | Leitor identifica cabeçalhos/colunas e região rolável | Teste com leitor |

## 10. Android físico

| ID | Caso | Resultado esperado | Evidência mínima |
|---|---|---|---|
| AND-01 | Instalar APK debug em aparelho de teste autorizado | Instala sem erro; versão e pacote corretos | Modelo/Android/versionCode |
| AND-02 | Abrir, fechar e reabrir | Sem crash; armazenamento permanece | Logcat e IDs |
| AND-03 | Alternar rede e modo avião | Funcionamento esperado offline e reentrada on-line | Roteiro e logs |
| AND-04 | Rotação, teclado virtual e telas pequenas | Formulários não ficam inacessíveis | Capturas |
| AND-05 | Exportar/importar arquivo via seletor Android | Arquivo íntegro e restauração consistente | Hashes |
| AND-06 | TalkBack | Fluxos essenciais utilizáveis | Roteiro |
| AND-07 | Remover e reinstalar conforme protocolo de backup | Com backup, dados restaurados; sem backup, perda é comunicada antes da ação | Evidência de restauração |

## 11. Critérios de encerramento

O aceite final só pode ocorrer quando:
1. Todos os casos críticos e altos forem aprovados, com evidências anexadas.
2. Nenhum defeito bloqueante/crítico permanecer aberto.
3. A origem e os critérios de cada série ICEH estiverem reconciliados; os 11 componentes cumprirem seus gates individuais.
4. O score integral só for liberado após reconciliação das regras, séries, normalização e memória de cálculo.
5. O backup/restauração e o funcionamento offline forem testados em ambiente real.
6. Android físico e acessibilidade forem verificados.
7. A cadeia de PRs e alterações de infraestrutura tiverem revisão e aprovação explícitas.

**Importante:** workflows automatizados verdes, prévias Cloudflare e APK de depuração não substituem testes manuais nem aceite do responsável. Este checklist é um plano de execução, não um relatório de testes já realizados.
