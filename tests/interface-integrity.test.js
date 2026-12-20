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
  const copyCommand = build.match(/\bcp\s+(.+?)\s+www\//);
  assert.ok(copyCommand, "build:web deve copiar explicitamente os arquivos para www/");
  const copied = new Set(copyCommand[1].trim().split(/\s+/).map(value => value.replace(/^\.\//, "")));
  for (const script of scripts) {
    assert.ok(copied.has(script), "script referenciado, mas ausente do pacote web: " + script);
    assert.ok(fs.existsSync(path.join(root, script)), "arquivo de script inexistente: " + script);
  }
});

test("módulos de integridade são carregados antes do aplicativo principal", () => {
  const scripts = captures(/<script\b[^>]*\bsrc=["']\.\/([^"']+)["']/g, html);
  const appIndex = scripts.indexOf("app.js");
  assert.ok(appIndex > 0, "app.js deve estar incluído");
  for (const dependency of ["backup-validation.js", "backup-format.js", "storage-safety.js", "dimension-status.js", "consequence-calculator.js", "causal-record.js", "impact-cost-integrity.js", "project-readiness.js", "iceh-integrity.js", "event-reference.js"]) {
    assert.ok(scripts.indexOf(dependency) >= 0, "módulo obrigatório ausente: " + dependency);
    assert.ok(scripts.indexOf(dependency) < appIndex, dependency + " deve ser carregado antes de app.js");
  }
});

test("o Painel apresenta prontidão quantitativa, causal e de custos com bloqueio explícito de validação", () => {
  const readiness = fs.readFileSync(path.join(root, "project-readiness.js"), "utf8");
  const app = fs.readFileSync(path.join(root, "app.js"), "utf8");
  const sw = fs.readFileSync(path.join(root, "sw.js"), "utf8");
  assert.match(app, /ProjectReadiness\?\.summarize/);
  assert.match(app, /baselineMissing/);
  assert.match(app, /completeForReview/);
  assert.match(readiness, /validated: 0/);
  assert.match(readiness, /possibleOverlapGroups/);
  assert.match(html, /project-readiness\.js/);
  assert.match(sw, /genialidade-app-shell-v46/);
  assert.match(sw, /\.\/project-readiness\.js/);
  assert.match(packageJson.scripts["build:web"], /project-readiness\.js/);
});

test("o Painel apresenta a matriz documental dos 11 componentes e preserva os pesos sem liberar score", () => {
  const status = fs.readFileSync(path.join(root, "iceh-component-status.js"), "utf8");
  const app = fs.readFileSync(path.join(root, "app.js"), "utf8");
  const sw = fs.readFileSync(path.join(root, "sw.js"), "utf8");
  assert.match(html, /iceh-component-status\.js/);
  assert.match(app, /ICEHComponentStatus/);
  assert.match(app, /Estado dos 11 componentes ICEH/);
  assert.match(status, /pendingDefinition: counts\.PENDENTE_DEFINICAO/);
  assert.match(status, /finalScoreEnabled: false/);
  assert.match(sw, /\.\/iceh-component-status\.js/);
  assert.match(packageJson.scripts["build:web"], /iceh-component-status\.js/);
});

test("a Calculadora aceita, preserva e reapresenta comparações quantitativas rastreáveis", () => {
  const app = fs.readFileSync(path.join(root, "app.js"), "utf8");
  const backupValidation = fs.readFileSync(path.join(root, "backup-validation.js"), "utf8");
  assert.match(html, /<form id="calculationForm"/);
  for (const field of ["eventId", "indicator", "baseline", "observed", "unit", "baselinePeriod", "observedPeriod", "source", "sourceUrl", "method", "limitations"]) {
    assert.match(html, new RegExp('name="' + field + '"'));
  }
  assert.match(app, /window\.ConsequenceCalculator\.calculateChange\(x\)/);
  assert.match(app, /db\.calculations\.push/);
  assert.match(app, /calculation:"calculations"/);
  assert.match(app, /calculationEvent/);
  assert.match(backupValidation, /"calculations"/);
  assert.match(backupValidation, /Valor inválido em comparação quantitativa/);
  assert.match(app, /Resultado aritmético reproduzível; não comprova causalidade nem atribuição/);
});

test("registro causal vincula acontecimento e não força agente singular sem evidência", () => {
  const causalRecord = fs.readFileSync(path.join(root, "causal-record.js"), "utf8");
  assert.match(html, /name="eventId" id="causalEvent" required/);
  assert.match(html, /name="agent" placeholder="Preencha somente quando houver identificação documental/);
  assert.match(causalRecord, /const REQUIRED=\["eventId","action"/);
  assert.doesNotMatch(causalRecord, /const REQUIRED=\["eventId","agent"/);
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
  assert.ok(html.includes("PEND-001 está concluída"));
  assert.ok(appSource.includes("initIcehIntegrity()"));
  assert.ok(appSource.includes("ICEHIntegrity.getTrustedMasterReference()"));
  assert.ok(appSource.includes("ICEHIntegrity.evaluate({master,components:{}})"));
  assert.ok(appSource.includes("const master=window.ICEHIntegrity.getTrustedMasterReference()"));
  assert.ok(appSource.includes("Estado do motor:"));
  assert.ok(appSource.includes("spec.masterRegistryStatus"));
  assert.ok(icehSource.includes("calculationGate"));
  assert.ok(icehSource.includes("VERSAO_MESTRE_1_0_ADOTADA"));
  assert.ok(icehSource.includes("PENDENTE_REGRAS_COMPONENTE"));
  assert.ok(icehSource.includes("score:null"));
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
  assert.ok(html.includes("PEND-001 está concluída"));
  assert.match(html, /Uma ficha, relatório, auditoria, teste ou compilação pode estar concluído como entregável individual sem encerrar o projeto integrado/);
  assert.match(html, /controle completo de pendências/);
  assert.match(html, /Nenhuma pendência será encerrada por estimativa sem fonte/);
});

test("a calculadora permite registrar relações causais com contrafactual e fatores concorrentes", () => {
  assert.match(html, /id="causalRecordForm"/);
  for (const field of ["agent","action","mechanism","sequence","affected","counterfactual","competingFactors","attributionMethod","evidence","sourceUrl","period","limitations"]) {
    assert.match(html, new RegExp('name="' + field + '"'));
  }
  assert.match(appSource, /db\.causes\.push/);
  assert.match(appSource, /validated:false/);
  assert.match(appSource, /COMPLETO_PARA_REVISAO/);
});

test("a completude causal nunca é apresentada automaticamente como causalidade validada", () => {
  const causalSource = fs.readFileSync(path.join(root, "causal-record.js"), "utf8");
  assert.match(causalSource, /validated:false/);
  assert.match(causalSource, /não comprova autenticidade da fonte nem causalidade/);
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

test("o novo módulo de referências de eventos é incluído no cache offline e invalida a versão anterior", () => {
  const serviceWorker = fs.readFileSync(path.join(root, "sw.js"), "utf8");
  assert.match(serviceWorker, /genialidade-app-shell-v46/);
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
  assert.match(serviceWorker, /genialidade-app-shell-v46/);
});
