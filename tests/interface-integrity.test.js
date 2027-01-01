"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const packageJson = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));

function captures(pattern, source, group = 1) {
  return [...source.matchAll(pattern)].map(match => match[group]);
}


const css = fs.readFileSync(path.join(root, "style.css"), "utf8");

test("falhas ao abrir o aplicativo exibem diagnóstico útil sem alterar os dados locais", () => {
  const app = fs.readFileSync(path.join(root, "app.js"), "utf8");
  assert.match(app, /function reportRuntimeFailure\(error,kind="execução"\)/);
  assert.match(app, /addEventListener\("error",event=>/);
  assert.match(app, /addEventListener\("unhandledrejection",event=>/);
  assert.match(app, /reportRuntimeFailure\(error,"inicialização"\)/);
  assert.match(app, /O diagnóstico não altera os dados locais/);
});

test("a navegação superior oferece rolagem horizontal, foco visível e área de toque acessível", () => {
  assert.match(html, /<nav id="tabs"[^>]*aria-label="Navegação principal"/);
  assert.match(css, /nav\s*\{[^}]*overflow-x:\s*auto/s);
  assert.match(css, /nav button\s*\{[^}]*min-height:\s*44px/s);
  assert.match(css, /nav button:focus-visible\s*\{[^}]*outline:\s*3px/s);
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
});

const sectionIds = new Set(captures(/<section\b[^>]*\bid=["']([^"']+)["']/g, html));

test("cada aba principal aponta para uma seção existente", () => {
  const tabs = [...html.matchAll(/<button\b([^>]*?)data-tab=["']([^"']+)["']([^>]*)>/g)];
  assert.ok(tabs.length > 0, "a navegação principal deve declarar abas");
  for (const tab of tabs) {
    const attributes = tab[1] + " " + tab[3];
    const target = tab[2];
    const controls = attributes.match(/aria-controls=["']([^"']+)["']/);
    assert.ok(controls, "a aba " + target + " deve declarar aria-controls");
    assert.equal(controls[1], target, "data-tab e aria-controls devem apontar para o mesmo destino");
    assert.ok(sectionIds.has(target), "a aba " + target + " deve possuir uma seção correspondente");
  }
});

test("cada atalho interno aponta para uma seção existente", () => {
  const targets = captures(/data-open-view=["']([^"']+)["']/g, html);
  assert.ok(targets.length > 0, "devem existir atalhos internos");
  for (const target of targets) {
    assert.ok(sectionIds.has(target), "destino interno inexistente: " + target);
  }
});

test("todos os scripts locais referenciados no HTML são incluídos no build web", () => {
  const scripts = captures(/<script\b[^>]*\bsrc=["']\.\/([^"']+)["']/g, html);
  const build = packageJson.scripts && packageJson.scripts["build:web"];
  assert.equal(typeof build, "string", "build:web deve estar definido");
  const copyCommands = [...build.matchAll(/\bcp\s+(.+?)\s+www(?:\/[A-Za-z0-9_-]+)?\/?\s+&&/g)];
  assert.ok(copyCommands.length > 0, "build:web deve copiar explicitamente os arquivos para www/");
  const copied = new Set(copyCommands.flatMap(command =>
    command[1].trim().split(/\s+/).map(value => value.replace(/^\.\//, ""))
  ));
  for (const script of scripts) {
    assert.ok(copied.has(script), "script referenciado, mas ausente do pacote web: " + script);
    assert.ok(fs.existsSync(path.join(root, script)), "arquivo de script inexistente: " + script);
  }
});

test("módulos de integridade são carregados antes do aplicativo principal", () => {
  const scripts = captures(/<script\b[^>]*\bsrc=["']\.\/([^"']+)["']/g, html);
  const appIndex = scripts.indexOf("app.js");
  assert.ok(appIndex > 0, "app.js deve estar incluído");
  for (const dependency of ["backup-validation.js", "backup-format.js", "storage-safety.js", "dimension-status.js", "consequence-calculator.js", "causal-record.js", "impact-cost-integrity.js", "iceh-integrity.js", "event-reference.js", "diagnostics.js", "project-integration.js"]) {
    assert.ok(scripts.indexOf(dependency) >= 0, "módulo obrigatório ausente: " + dependency);
    assert.ok(scripts.indexOf(dependency) < appIndex, dependency + " deve ser carregado antes de app.js");
  }
});

test("o GENIALIDADE ICEH mantém cinco abas e a auditoria como janela secundária do mesmo app", () => {
  const tabs = [...html.matchAll(/<button\b([^>]*?)data-tab=["']([^"']+)["']([^>]*)>([\s\S]*?)<\/button>/g)];
  const actual = tabs.map(match => [
    match[2],
    match[4].replace(/<[^>]+>/g, "").trim()
  ]);
  assert.deepEqual(actual, [
    ["inicio", "Início"],
    ["catalogo", "Consultar"],
    ["calculadora", "Análise"],
    ["painel", "Meu painel"],
    ["mais", "Mais"]
  ]);
  const more = html.match(/<section\b[^>]*id=["']mais["'][\s\S]*?<\/section>/);
  assert.ok(more, "a aba Mais deve existir");
  assert.match(more[0], /data-open-view=["']auditoria-iceh["']/);
  assert.match(more[0], /Auditoria ICEH · prévia somente leitura/);
  assert.ok(sectionIds.has("auditoria-iceh"), "a auditoria deve ser uma tela secundária interna");
  assert.doesNotMatch(actual.map(row => row[0]).join(","), /auditoria-iceh/);
  assert.match(html, /<script\b[^>]*src=["']\.\/APP_ANDROID\/iceh-preview-ui\.js["']/);
  const auditUi = fs.readFileSync(path.join(root, "APP_ANDROID/iceh-preview-ui.js"), "utf8");
  assert.match(auditUi, /integrated read-only audit window/i);
  assert.doesNotMatch(auditUi, /Celular\s*[12]/i);
});

test("o quadro de pendências identifica a data-base histórica e não promete status em tempo real", () => {
  const closure = html.match(/<section\b[^>]*id=["']projectClosure["'][\s\S]*?<\/section>/);
  assert.ok(closure, "o quadro resumido de pendências deve existir");
  assert.match(closure[0], /Data-base:\s*<strong>20\/12\/2026<\/strong>/);
  assert.match(closure[0], /retrato histórico/);
  assert.match(closure[0], /não um status em tempo real/);
  assert.match(closure[0], /não devem ser tratadas isoladamente como situação atual/);
});

test("Mais apresenta snapshot da cobertura sem confundir fichas com países nem pendência com zero", () => {
  const more = html.match(/<section\b[^>]*id=["']mais["'][\s\S]*?<\/section>/);
  assert.ok(more, "aba Mais deve existir");
  assert.match(more[0], /Auditoria resumida da cobertura do catálogo/);
  assert.match(more[0], /snapshot de 31\/12\/2026/);
  assert.match(more[0], /21 acontecimentos e 106 fichas entidade geográfica–acontecimento/);
  assert.match(more[0], /não significa 106 entidades únicas/);
  assert.match(more[0], /não significa 106 entidades únicas/);
  assert.match(more[0], /92 \/ 106/);
  assert.match(more[0], /14 \/ 106/);
  assert.match(more[0], /455 ainda pendentes de avaliação/);
  assert.match(more[0], /Uma dimensão pendente não é zero/);
  assert.match(more[0], /pontuação ICEH/);
});

test("identificadores HTML estáticos são únicos", () => {
  const ids = captures(/\bid=["']([^"']+)["']/g, html);
  const duplicates = ids.filter((id, index) => ids.indexOf(id) !== index);
  assert.deepEqual([...new Set(duplicates)], [],
    "IDs duplicados podem fazer rótulos, foco e destinos de navegação apontarem para o elemento errado");
});

test("cada destino da navegação principal aparece uma única vez", () => {
  const targets = captures(/<button\b[^>]*data-tab=["']([^"']+)["']/g, html);
  assert.ok(targets.length > 0, "a navegação principal deve declarar abas");
  assert.equal(new Set(targets).size, targets.length,
    "cada destino de aba deve ter exatamente um botão principal");
});

const appSource = fs.readFileSync(path.join(root, "app.js"), "utf8");
const icehSource = fs.readFileSync(path.join(root, "iceh-integrity.js"), "utf8");
const backupSource = fs.readFileSync(path.join(root, "backup-validation.js"), "utf8");

const closureReport = fs.readFileSync(path.join(root, "docs", "RELATORIO-FECHAMENTO-CATALOGO-2026-12-20.md"), "utf8");

test("o relatório de fechamento reflete a última auditoria do catálogo e a autoridade ICEH 1.0", () => {
  assert.ok(closureReport.includes("**Commit auditado da base documental:** `24bcf1ddd823d209b7c30746e5fd065b8ffbc09e`"));
  assert.ok(closureReport.includes("**Workflow da auditoria de catálogo:** [50619241035]"));
  assert.match(closureReport, /21 eventos no catálogo e 106 combinações evento–país auditadas/);
  assert.match(closureReport, /500 indicadores: 245 observados, 149 derivados e 106 estimativas/);
  assert.match(closureReport, /14 registros estão explicitamente marcados como inventário sem indicadores/);
  assert.match(closureReport, /PEND-001 está concluída/);
  assert.match(closureReport, /PENDENTE_REGRAS_COMPONENTE/);
  assert.doesNotMatch(closureReport, /score final continua bloqueado porque o cadastro-mestre original aprovado não foi recuperado/);
});



test("a interface mantém o ICEH bloqueado até reconciliar as regras individuais dos componentes", () => {
  assert.ok(html.includes("ICEH = 0,5R + 0,5F"));
  assert.ok(html.includes("ICEH — cálculo pendente até reconciliação das regras dos componentes"));
  assert.ok(html.includes("PEND-001 · Autoridade da Versão-Mestre ICEH 1.0"));
  assert.ok(html.includes("PEND-001 consta como concluída no registro de 20/12/2026"));
  assert.ok(appSource.includes("initIcehIntegrity()"));
  assert.ok(appSource.includes("ICEHIntegrity.getTrustedMasterReference()"));
  assert.ok(appSource.includes("ICEHIntegrity.evaluate({master,components:icehComponentsForSelectedContext()}"));
  assert.ok(appSource.includes("const master=window.ICEHIntegrity.getTrustedMasterReference()"));
  assert.ok(appSource.includes("Estado do motor:"));
  assert.ok(appSource.includes("spec.masterRegistryStatus"));
  assert.ok(icehSource.includes("calculationGate"));
  assert.ok(icehSource.includes("VERSAO_MESTRE_1_0_ADOTADA"));
  assert.ok(icehSource.includes("PENDENTE_REGRAS_COMPONENTE"));
  assert.ok(icehSource.includes("score:null"));
});

test("o ICEH apresenta a cobertura financeira bruta de 2008 sem classificá-la como score",()=>{
 assert.ok(appSource.includes("Cobertura financeira bruta — caso 2008"));
 assert.ok(icehSource.includes("observationCount:238"));
 assert.ok(icehSource.includes("indicatorCount:19"));
 assert.ok(appSource.includes("Pontuações oficiais F1–F6 calculadas"));
 assert.ok(appSource.includes("Dados brutos organizados não são scores"));
 assert.ok(icehSource.includes("HISTORICAL_2008_COVERAGE"));
 assert.ok(icehSource.includes("DADOS_BRUTOS_ESTRUTURALMENTE_INVENTARIADOS_NAO_SCORE"));
});
test("o ICEH exibe resultados preliminares e lacunas por componente sem promovê-los ao score",()=>{
 assert.ok(appSource.includes("Resultados preliminares recuperados — não validados"));
 assert.ok(appSource.includes("não entram na fórmula nesta etapa"));
 assert.ok(appSource.includes("Componentes com regra/dados ainda pendentes"));
 assert.ok(icehSource.includes("PRELIMINARY_RESULTS"));
 assert.ok(icehSource.includes("PRELIMINAR_NAO_VALIDADO"));
 assert.ok(icehSource.includes("PENDING_COMPONENTS"));
 assert.match(appSource,/Estado documental:/);
 assert.match(appSource,/Próxima ação verificável:/);
 assert.match(appSource,/item\.statusLabel\|\|item\.documentaryStatus/);
 assert.ok(icehSource.includes("statusLabel:"));
 assert.match(appSource,/item\.nextAction/);
 assert.match(icehSource,/DOC-ICEH-005/);
 assert.match(icehSource,/DOC-ICEH-006/);
 assert.match(icehSource,/DOC-ICEH-009/);
});
test("a calculadora distingue causas, propagação, impactos e categorias de perdas", () => {
  assert.match(html, /Causas e relações causais documentadas/);
  assert.match(html, /Custos, danos diretos, perda de produção, despesas de resposta e reconstrução são categorias diferentes/);
  assert.match(appSource, /Como os efeitos se espalharam/);
  assert.match(appSource, /Consequências investigadas/);
});

test("o Painel apresenta as seis pendências reais de conclusão sem tratá-las como pontuação", () => {
  assert.match(html, /id="projectClosure"/);
  for (const id of ["PEND-001","PEND-002","PEND-003","PEND-004","PEND-005","PEND-006"]) {
    assert.ok(html.includes(id), "pendência ausente do roteiro do Painel: " + id);
  }
  assert.ok(html.includes("PEND-001 consta como concluída no registro de 20/12/2026"));
  assert.match(html, /Uma ficha, relatório, auditoria, teste ou compilação pode estar concluído como entregável individual sem encerrar o projeto integrado/);
  assert.match(html, /controle completo de pendências/);
  assert.match(html, /Nenhuma pendência será encerrada por estimativa sem fonte/);
});

test("a calculadora permite registrar relações causais com contrafactual e fatores concorrentes", () => {
  assert.match(html, /id="causalRecordForm"/);
  for (const field of ["agentIdentificationStatus","agent","agentRole","agentIdentificationNote","action","mechanism","sequence","affected","counterfactual","competingFactors","attributionMethod","evidence","sourceUrl","period","limitations"]) {
    assert.match(html, new RegExp('name="' + field + '"'));
  }
  assert.doesNotMatch(html, /name="agent" required/);
  assert.match(html, /não preencha um nome por suposição/);
  assert.match(html, /value="GRUPO_INSTITUICAO"/);
  assert.match(html, /value="NAO_APLICAVEL"/);
  assert.match(appSource, /Grupo\/instituição documentado/);
  assert.match(appSource, /db\.causes\.push/);
  assert.match(appSource, /validated:false/);
  assert.match(appSource, /COMPLETO_PARA_REVISAO/);
});

test("o painel apresenta diagnóstico local de leitura e não promete monitor independente", () => {
  assert.match(html, /id="diagnosticsPanel"/);
  assert.match(html, /id="diagnosticsStatus"/);
  assert.match(html, /id="diagnosticsLog"/);
  assert.match(html, /não é um log imutável nem um monitor independente/);
  assert.ok(appSource.includes("recordRuntimeFailure(error,kind)"));
  assert.match(appSource, /A verificação local falhou/);
  const diagnosticSource = fs.readFileSync(path.join(root, "diagnostics.js"), "utf8");
  assert.match(diagnosticSource, /independentMonitor:false/);
  assert.match(diagnosticSource, /immutableLog:false/);
  assert.match(diagnosticSource, /runReadOnlyChecks/);
});

test("a completude causal nunca é apresentada automaticamente como causalidade validada", () => {
  const causalSource = fs.readFileSync(path.join(root, "causal-record.js"), "utf8");
  assert.match(causalSource, /validated:false/);
  assert.match(causalSource, /não presuma autoria quando a fonte não individualizar quem atuou/);
  assert.match(causalSource, /pendingAgentAssociations/);
  assert.match(causalSource, /attributionReady/);
  assert.match(appSource, /Identificação do agente/);
  assert.match(appSource, /Vínculos individuais pendentes/);
  assert.match(appSource, /Completude não significa validação causal/);
});

test("o registro de custos e impactos exige metadados e sinaliza sobreposição sem somar", () => {
  assert.match(html, /id="impactRecordForm"/);
  for (const field of ["eventId","category","description","value","unit","period","scope","source","sourceUrl","method","limitations","overlapGroup"]) {
    assert.match(html, new RegExp('name="' + field + '"'));
  }
  assert.match(appSource, /db\.impacts\.push/);
  assert.match(appSource, /ImpactCostIntegrity\.analyzeOverlap/);
  assert.match(appSource, /nenhum total foi calculado/i);
});

test("registros causais e impactos podem referenciar acontecimentos do catálogo histórico sem duplicá-los", () => {
  const eventReferenceSource = fs.readFileSync(path.join(root, "event-reference.js"), "utf8");
  assert.match(appSource, /window\.EventReference\.findEvent/);
  assert.match(appSource, /window\.EventReference\.listEventOptions/);
  assert.match(eventReferenceSource, /origin:"Catálogo histórico"/);
  assert.match(appSource, /if\(!findEvent\(x\.eventId\)\)/);
  assert.match(appSource, /const relatedEvent=findEvent\(x\.eventId\)/);
  assert.match(appSource, /const event=findEvent\(x\.eventId\)/);
  assert.match(appSource, /function catalogPeriodFor\(eventId\)/);
});


test("o Painel exibe o estado integrado dos módulos sem liberar score ou validar registros automaticamente",()=>{
  const integration=fs.readFileSync(path.join(root,"project-integration.js"),"utf8");
  assert.ok(sectionIds.has("projectIntegration"));
  assert.ok(html.includes("Integração dos módulos do projeto"));
  assert.match(appSource,/function renderProjectIntegration\(\)/);
  assert.match(appSource,/ProjectIntegration\.build\(/);
  assert.match(appSource,/iceh\.score===null\?"não calculado":esc\(iceh\.score\)/);
  assert.match(appSource,/iceh\.masterTrusted&&iceh\.specificationMatchesMaster\?"Confirmada"/);
  assert.match(integration,/PENDENTE_REGRAS_COMPONENTE/);
  assert.match(integration,/validated:false/);
  assert.match(integration,/possibleOverlapGroupCount/);
  assert.match(css,/\.integration-grid/);
});
test("a exclusão e a gravação preservam os vínculos dos candidatos ICEH",()=>{
 assert.match(appSource,/db=validateBackupData\(db\)/);
 assert.match(appSource,/icehCandidate:"icehCandidates"/);
 assert.match(appSource,/db\.icehCandidates\|\|\[\]/);
 assert.match(appSource,/data-delete="icehCandidate"/);
 assert.match(appSource,/db\.icehCandidates\|\|\[\]\)\]\.filter\(x=>x\.eventId===b\.dataset\.id\)/);
 assert.match(appSource,/toLocaleLowerCase\("pt-BR"\)/);
});
test("o cadastro dos 11 componentes ICEH preserva candidatos pendentes e alimenta o contexto selecionado sem liberar score",()=>{
  assert.ok(html.includes('id="icehCandidateForm"'));
  assert.ok(html.includes('id="icehCandidateContext"'));
  assert.match(appSource,/icehCandidates:\[\]/);
  assert.match(appSource,/icehComponents:icehComponentsForSelectedContext\(\)/);
  assert.match(appSource,/status:"PENDENTE_RECONCILIACAO",validated:false/);
  assert.match(appSource,/normalized:false,validation:"Pendente"/);
  assert.match(appSource,/records\.length!==1/);
  assert.match(appSource,/duplicates\.push\(componentId\)/);
  assert.match(appSource,/componentes com registro único/);
  assert.match(backupSource,/Candidato ICEH não pode ser promovido/);
  assert.match(icehSource,/PENDENTE_REGRAS_COMPONENTE/);
});
test("o módulo de integração está disponível no cache offline atualizado",()=>{
  const serviceWorker=fs.readFileSync(path.join(root,"sw.js"),"utf8");
  assert.match(serviceWorker,/genialidade-app-shell-v51/);
  assert.match(serviceWorker,/"\.\/project-integration\.js"/);
  assert.match(serviceWorker,/"\.\/icon-512\.webp"/);
});

test("o novo módulo de referências de eventos é incluído no cache offline e invalida a versão anterior", () => {
  const serviceWorker = fs.readFileSync(path.join(root, "sw.js"), "utf8");
  assert.match(serviceWorker, /genialidade-app-shell-v51/);
  assert.match(serviceWorker, /"\.\/event-reference\.js"/);
});

test("períodos de relações causais e impactos recebem a janela do acontecimento selecionado", () => {
  assert.match(html, /id="causalPeriod" name="period"/);
  assert.match(html, /id="impactPeriod" name="period"/);
  assert.match(appSource, /syncEventPeriod\("causalEvent","causalPeriod"\)/);
  assert.match(appSource, /syncEventPeriod\("impactEvent","impactPeriod"\)/);
});

test("o preenchimento automático não sobrescreve um período editado manualmente", () => {
  assert.match(appSource, /const canAutofill=!input\.value\.trim\(\)\|\|\(input\.dataset\.autofilled==="true"&&input\.value===autoValue\)/);
  assert.match(appSource, /input\.addEventListener\("input",\(\)=>\{if\(input\.value!==input\.dataset\.autofilledValue\)/);
});


test("todos os scripts carregados pelo HTML fazem parte do cache offline", () => {
  const serviceWorker = fs.readFileSync(path.join(root, "sw.js"), "utf8");
  const scripts = captures(/<script\b[^>]*\bsrc=["']\.\/([^"']+)["']/g, html);
  const cached = new Set(captures(/["']\.\/([^"']+)["']/g, serviceWorker));
  for (const script of scripts) {
    assert.ok(cached.has(script), "script carregado pela interface e ausente do cache offline: " + script);
  }
  assert.match(serviceWorker, /genialidade-app-shell-v51/);
});

test("o Painel integrado mostra evidências vinculadas e candidaturas rejeitadas do ICEH",()=>{
 assert.match(appSource,/iceh\.linkedEvidenceComponentCount/);
 assert.match(appSource,/iceh\.missingComponents\.join/);
 assert.match(appSource,/iceh\.rejectedCandidates/);
 assert.match(appSource,/Candidaturas rejeitadas e motivos/);
 const integrationSource=fs.readFileSync(path.join(root,"project-integration.js"),"utf8");
 assert.match(integrationSource,/ID_EVIDENCIA_AMBIGUO/);
 assert.match(integrationSource,/icehContext/);
 assert.match(appSource,/selectedIcehIntegrationContext/);
});

test("o diagnóstico Android coleta métricas de inicialização sem persistir dados do usuário", () => {
  const smoke = fs.readFileSync(path.join(root, "scripts", "android13-smoke-test.mjs"), "utf8");
  assert.match(appSource, /window\.__ICEH_STARTUP_DIAGNOSTICS/);
  assert.match(appSource, /\.slice\(-20\)/);
  assert.match(smoke, /Runtime\.evaluate/);
  assert.doesNotMatch(smoke, /Runtime\.enable/);
  assert.match(smoke, /performanceDiagnostics/);
  assert.match(smoke, /collectStartupDiagnostics/);
  assert.match(smoke, /metricas-inicializacao-/);
});

test("o catálogo histórico apresenta resultados em lotes sem limitar os filtros ao subconjunto visível",()=>{
  assert.match(appSource,/const PAGE_SIZE=30/);
  assert.match(appSource,/const visibleRows=rows\.slice\(0,visibleLimit\)/);
  assert.match(appSource,/data-catalog-load-more/);
  assert.match(appSource,/visibleLimit\+=PAGE_SIZE/);
  assert.match(appSource,/visibleLimit=PAGE_SIZE/);
  assert.match(appSource,/EVENT_CATALOG\.filter/);
});

test("os resultados da consulta são anunciados e distinguem classificação declarada de URL cadastrada", () => {
  const result = html.match(/<div id="calcResults"[^>]*>/);
  const causes = html.match(/<div id="causeCatalogResults"[^>]*>/);
  assert.ok(result, "a região de resultados da consulta deve existir");
  assert.ok(causes, "a região de causas e consequências deve existir");
  assert.match(result[0], /aria-live="polite"/);
  assert.match(causes[0], /aria-live="polite"/);
  assert.match(appSource, /Classificação declarada:/);
  assert.match(appSource, /URL de referência cadastrada/);
  assert.match(appSource, /URL de referência não cadastrada/);
  assert.match(appSource, /a presença de URL não valida o conteúdo nem libera score ICEH/);
  assert.match(appSource, /Indicadores registrados/);
});

test("o Painel apresenta os HEADs e as execuções de CI atuais das PRs 83 e 84", () => {
  const status = html.match(/<p class="notice" id="repositoryVerificationStatus">[\s\S]*?<\/p>/);
  assert.ok(status, "o status verificado do repositório deve existir");
  assert.match(status[0], /consulta de 01\/01\/2027/);
  assert.match(status[0], /86e4338/);
  assert.match(status[0], /#1456/);
  assert.match(status[0], /#1457/);
  assert.match(status[0], /89d6fe2/);
  assert.match(status[0], /#1444/);
  assert.match(status[0], /#1445/);
  assert.match(status[0], /2e0b0b9/);
  assert.match(status[0], /#1449/);
  assert.match(status[0], /#1450/);
  assert.match(status[0], /#85/);
  assert.match(status[0], /197c4a9/);
  assert.match(status[0], /#1505/);
  assert.match(status[0], /#1506/);
  assert.match(status[0], /402 testes principais e 82 testes adicionais/);
  assert.match(status[0], /proxy_estimate/);
  assert.match(status[0], /não comprovam reconciliação documental das 90 fichas/);
  assert.match(status[0], /Nenhum merge ou deploy de produção foi realizado/);
  assert.doesNotMatch(status[0], /ab27c7b|#1321|#1322/);
});

test("o workflow de integridade cobre a branch desta melhoria e sua base de integração", () => {
  const workflow = fs.readFileSync(path.join(root, ".github", "workflows", "test-integrity.yml"), "utf8");
  assert.match(workflow, /push:[\s\S]*?branches:\s*\[[^\]]*feat\/iceh-results-tabs-a11y-and-status-2026-12-31/);
  assert.match(workflow, /pull_request:[\s\S]*?branches:\s*\[[^\]]*test\/integrated-project-end-to-end-contract-2026-12-31/);
});

test("a ficha por país ou entidade considera tanto a lista do evento quanto as chaves com dados nacionais", () => {
  assert.match(appSource, /function studyEntityNames\(event\)/);
  assert.match(appSource, /\[\.\.\.\(event\.countries\|\|\[\]\),\.\.\.Object\.keys\(event\.countryData\|\|\{\}\)\]/);
  assert.match(appSource, /studyEntityNames\(x\)\.map\(c=>/);
  assert.match(appSource, /ENTIDADES LISTADAS/);
});

test("a ficha nacional apresenta indicadores como registros de catálogo, com classificação e referência sem atestar validação", () => {
  assert.match(appSource, /Indicadores cadastrados no catálogo; cronologia da entidade não consolidada/);
  assert.match(appSource, /Classificação declarada:/);
  assert.match(appSource, /Referência cadastrada:/);
  assert.match(appSource, /não informado/);
  assert.match(appSource, /não equivale à validação documental nem libera score ICEH/);
});

test("o Painel identifica as investigações como entidades geográficas, não apenas países", () => {
  assert.match(appSource, /ENTIDADES GEOGRÁFICAS INVESTIGADAS/);
  assert.match(appSource, /Fichas de entidades geográficas com indicadores associados/);
  assert.match(html, /Investigações por acontecimento e entidade geográfica/);
});

test("o filtro geográfico do catálogo usa o cadastro unificado de entidades e respeita fichas nacionais", () => {
  assert.match(appSource, /allCountries=\[\.\.\.new Set\(WORLD_ENTITY_REGISTRY\.map\(entity=>entity\.name\)\)\]/);
  assert.match(appSource, /!countryValue\|\|studyEntityNames\(x\)\.includes\(countryValue\)/);
});

test("o painel calcula cobertura por entidades das listas e de todas as fichas nacionais", () => {
  const dashboardStart = appSource.indexOf("const catalog=window.EVENT_CATALOG||[];");
  const dashboardEnd = appSource.indexOf("const catalogIndicators", dashboardStart);
  const dashboardCoverage = appSource.slice(dashboardStart, dashboardEnd);
  assert.match(dashboardCoverage, /catalogCountries=catalog\.flatMap\(event=>/);
  assert.match(dashboardCoverage, /event\.countries\|\|\[\]/);
  assert.match(dashboardCoverage, /filter\(country=>window\.isCatalogCountryLabel\(country\)\)/);
  assert.match(dashboardCoverage, /Object\.keys\(event\.countryData\|\|\{\}\)/);
});

test("o filtro geográfico usa todo o cadastro de entidades derivado dos dados do catálogo", () => {
  assert.match(appSource, /allCountries=\[\.\.\.new Set\(WORLD_ENTITY_REGISTRY\.map\(entity=>entity\.name\)\)\]/);
});

test("a cobertura do Painel preserva todas as chaves de fichas nacionais, inclusive classificações pendentes", () => {
  assert.match(appSource, /\[\.\.\.\(event\.countries\|\|\[\]\)\.filter\(country=>window\.isCatalogCountryLabel\(country\)\),\.\.\.Object\.keys\(event\.countryData\|\|\{\}\)\]/);
});

test("o dossiê separa entidades listadas de fichas nacionais e inclui chaves de countryData na seção geográfica", () => {
  assert.match(appSource, /Países, territórios e entidades com registros no catálogo/);
  assert.match(appSource, /bullets\(studyEntityNames\(x\)\)/);
  assert.match(appSource, /ENTIDADES LISTADAS/);
});

test("o snapshot de cobertura não rotula todas as fichas como países", () => {
  const more = html.match(/<section\b[^>]*id=["']mais["'][\s\S]*?<\/section>/);
  assert.ok(more);
  assert.match(more[0], /106 fichas entidade geográfica–acontecimento/);
  assert.match(more[0], /não significa 106 entidades únicas/);
});

test("a consulta e a investigação usam rótulos inclusivos para países, territórios e entidades geográficas", () => {
  assert.match(html, /Qual país, território ou entidade você quer consultar/);
  assert.match(html, /País, território ou entidade geográfica/);
  assert.match(appSource, /Entidades geográficas já consultadas/);
  assert.match(appSource, /Selecione um país, território ou entidade geográfica envolvida/);
  assert.match(appSource, /Período da entidade:/);
});

test("o resultado principal e a ficha de investigação mantêm terminologia específica para entidades geográficas", () => {
  assert.match(appSource, /Período da entidade:/);
  assert.match(appSource, /Entidade geográfica:/);
  assert.match(appSource, /Nenhuma investigação geográfica salva/);
  assert.match(appSource, /Investigação por entidade geográfica/);
  assert.match(appSource, /Impactos a verificar nesta entidade/);
  assert.match(appSource, /Indicadores da entidade cadastrados no catálogo/);
  assert.match(appSource, /Duração, contração e recuperação específicas da entidade exigem séries próprias/);
  assert.match(appSource, /INVESTIGAÇÕES POR ENTIDADE GEOGRÁFICA/);
});

test("a ficha detalhada trata valor e unidade ausentes sem exibir null, undefined ou zero presumido", () => {
  assert.match(appSource, /function originalIndicatorValueHtml\(indicator,formatValue\)/);
  assert.match(appSource, /originalIndicatorValueHtml\(i,fmt\)/);
  assert.match(appSource, /Valor original registrado:/);
});

test("o rótulo do valor original permanece correto para números, texto, zero e valores ausentes", () => {
  const vm = require("node:vm");
  const helperMatch = appSource.match(/function originalIndicatorValueHtml\(indicator,formatValue\)\{[\s\S]*?\n\}/);
  assert.ok(helperMatch, "a função de apresentação do valor original deve existir");
  const renderValue = vm.runInNewContext(helperMatch[0] + "; originalIndicatorValueHtml", { esc: value => String(value).replace(/[&<>"']/g, char => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", "\"":"&quot;", "'":"&#39;" }[char])) });
  const format = value => "FMT(" + value + ")";
  assert.equal(renderValue({ value: 12.5, unit: "USD" }, format), '<p><b>Valor original registrado:</b> FMT(12.5) USD</p>');
  assert.equal(renderValue({ value: "texto", unit: "unidade" }, format), '<p><b>Valor original registrado:</b> texto unidade</p>');
  assert.equal(renderValue({ value: 0, unit: "" }, format), '<p><b>Valor original registrado:</b> FMT(0)</p>');
  assert.equal(renderValue({ value: null, unit: "kg" }, format), '<p><b>Valor original registrado:</b> não informado kg</p>');
  assert.equal(renderValue({ value: undefined }, format), '<p><b>Valor original registrado:</b> não informado</p>');
  assert.equal(renderValue({ value: "" }, format), '<p><b>Valor original registrado:</b> não informado</p>');
  assert.equal(renderValue({ value: "<script>" }, format), '<p><b>Valor original registrado:</b> &lt;script&gt;</p>');
});
