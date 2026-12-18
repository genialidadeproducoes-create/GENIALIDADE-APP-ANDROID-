# Aplicativo GENIALIDADE — versão inicial Android

Esta primeira entrega é uma aplicação web progressiva (PWA), preparada para instalação pela tela inicial do Chrome no Android. Ela ainda não é um APK nativo.

## Instalação no Android
1. Publique/ative o GitHub Pages para a pasta raiz do repositório ou configure hospedagem HTTPS.
2. Abra o endereço publicado no Google Chrome do Android.
3. Abra o menu ⋮ e escolha **Instalar app** ou **Adicionar à tela inicial**.
4. Confirme. O ícone abrirá a aplicação em modo de aplicativo.

## Recursos desta versão
- Interface adaptável a telas de celular.
- Cadastro local de eventos, fontes/evidências e relações causais.
- Painel de contagens e pendências.
- Exportação e importação de backup JSON.
- Cache básico para abrir a estrutura sem conexão após o primeiro carregamento.

## Limitações conhecidas
- Os dados ficam no armazenamento local do navegador/aparelho; não há sincronização em nuvem.
- Não há ainda login, múltiplos usuários, banco de dados remoto ou permissões por perfil.
- O ICEH não calcula score final: o cadastro-mestre aprovado precisa ser recuperado e validado.
- Os campos C1–C8 ainda dependem de conferência da redação oficial.
- Esta versão inicial não substitui pesquisa documental, validação de fontes ou auditoria independente.

## Próximas etapas técnicas
1. Testes funcionais em Android e validação de acessibilidade.
2. Recuperar e reconciliar cadastro-mestre ICEH e formulários C1–C8.
3. Implementar banco estruturado, sincronização segura e trilha de auditoria.
4. Evoluir para pacote Android APK/AAB (Capacitor ou solução nativa) e distribuição controlada.

**Privacidade:** não inserir dados pessoais sensíveis. Faça backups regulares.

## Catálogo histórico e aplicativo Android

O catálogo inicial reúne acontecimentos históricos e crises para investigação: causas, cadeia de consequências, áreas de impacto, danos, reconstrução, recuperação e fontes de referência. O catálogo é ampliável. Valores quantitativos só devem ser publicados após validação de fonte, unidade, período, moeda e metodologia.

### Gerar APK

O workflow `.github/workflows/build-android.yml` compila um APK Android de depuração. No GitHub, abra **Actions → Gerar APK Android → Run workflow**. Quando a execução terminar com sucesso, abra a execução e baixe o artefato `genialidade-producoes-android-apk`. Esse APK é para instalação/teste; uma distribuição pública assinada exige configuração de chave de assinatura e versão de release.
