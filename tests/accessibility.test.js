"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const app = fs.readFileSync(path.join(root, "app.js"), "utf8");
const css = fs.readFileSync(path.join(root, "style.css"), "utf8");

test("documento declara idioma principal em português do Brasil", () => {
  assert.match(html, /<html\s+lang="pt-BR">/i);
});

test("região de status anuncia mensagens dinâmicas", () => {
  assert.match(html, /id="appStatus"[^>]*role="status"[^>]*aria-live="polite"/);
  assert.match(html, /id="backupMsg"/);
});

test("cada botão de navegação aponta para uma seção existente", () => {
  const buttons = [...html.matchAll(/<button\b([^>]*data-tab="([^"]+)"[^>]*)>([\s\S]*?)<\/button>/g)];
  assert.ok(buttons.length > 0, "nenhum botão de navegação encontrado");
  for (const match of buttons) {
    const attributes = match[1];
    const target = match[2];
    const accessibleName = match[3].replace(/<[^>]+>/g, "").trim();
    assert.match(attributes, new RegExp('aria-controls="' + target + '"'));
    assert.ok(accessibleName.length > 0, "botão de navegação sem nome acessível: " + target);
    assert.match(html, new RegExp('<section\\b[^>]*id="' + target + '"'));
  }
});

test("a Calculadora das Consequências e Causalidade tem acesso direto pela navegação principal", () => {
  const button = [...html.matchAll(/<button\b([^>]*data-tab="calculadora"[^>]*)>([\s\S]*?)<\/button>/g)];
  assert.equal(button.length, 1, "deve existir exatamente uma aba direta para a Calculadora");
  assert.match(button[0][1], /aria-controls="calculadora"/);
  assert.match(button[0][2], /Análise/);
  assert.match(html, /<section id="calculadora" class="view"><h1>Calculadora das Consequências e Causalidade<\/h1>/);
});

test("somente a página inicial selecionada recebe aria-current no HTML inicial", () => {
  const current = [...html.matchAll(/<button\b[^>]*data-tab="[^"]+"[^>]*aria-current="page"/g)];
  assert.equal(current.length, 1);
  assert.match(current[0][0], /data-tab="catalogo"/);
});

test("navegação atualiza o estado acessível e leva o foco ao título da seção", () => {
  assert.match(app, /button\.setAttribute\("aria-current","page"\)/);
  assert.match(app, /button\.removeAttribute\("aria-current"\)/);
  assert.match(app, /heading\.setAttribute\("tabindex","-1"\)/);
  assert.match(app, /heading\.focus\(\{preventScroll:true\}\)/);
});

test("todos os campos estáticos têm nome acessível", () => {
  const controls = [...html.matchAll(/<(input|select|textarea)\b([^>]*)>/gi)];
  assert.ok(controls.length > 0, "nenhum campo estático encontrado");
  for (const control of controls) {
    const before = html.slice(0, control.index);
    const lastOpen = before.lastIndexOf("<label");
    const lastClose = before.lastIndexOf("</label>");
    const insideLabel = lastOpen > lastClose;
    const attributes = control[2];
    const hasAriaName = /\baria-label\s*=|\baria-labelledby\s*=/.test(attributes);
    assert.ok(insideLabel || hasAriaName, "campo sem nome acessível: " + control[0]);
  }
});
test("controles interativos têm indicador de foco visível", () => {
  for (const selector of ["button", "a", "input", "select", "textarea"]) {
    assert.ok(
      css.includes(selector + ":focus-visible"),
      "seletor sem foco visível: " + selector
    );
  }
});

test("seletor de arquivo permanece acessível por teclado", () => {
  assert.match(html, /id="importFile"[^>]*aria-describedby="backupMsg"/);
  assert.doesNotMatch(css, /\.filebtn\s+input\s*\{[^}]*display\s*:\s*none/i);
  assert.match(css, /\.filebtn:focus-within\s*\{[^}]*outline/);
});

test("botões criados dinamicamente mantêm nomes textuais", () => {
  assert.match(app, /<button class="delete"[^>]*>Excluir registro<\/button>/);
});

test("respeita a preferência do usuário por movimento reduzido", () => {
  assert.match(app, /function preferredScrollBehavior\(\)[\s\S]*prefers-reduced-motion/);
  assert.match(app, /behavior:preferredScrollBehavior\(\)/);
  assert.match(css, /@media\s*\(prefers-reduced-motion:\s*reduce\)/);
  assert.ok(css.includes("transition-duration:.01ms!important"));
});

test("mensagens do fluxo de backup são anunciadas como status", () => {
  assert.match(html, /id="backupMsg"[^>]*role="status"[^>]*aria-live="polite"/);
});


test("link de salto permite pular a navegação e focar o conteúdo principal", () => {
  assert.match(html, /<a class="skip-link" href="#main-content">Pular para o conteúdo principal<\/a>/);
  assert.match(html, /<main id="main-content" tabindex="-1">/);
  assert.match(css, /\.skip-link:focus\s*\{/);
});

test("botões e controles de arquivo têm área de toque mínima de 44 pixels", () => {
  assert.ok(css.includes("button,.filebtn{min-height:44px}"));
});

test("GENIALIDADE SYSTEM é identificada como arquitetura em desenvolvimento", () => {
  const start = html.indexOf('<section id="genialidadeSystem"');
  const end = html.indexOf("</section>", start);
  assert.ok(start >= 0 && end > start, "seção GENIALIDADE SYSTEM não encontrada");
  const section = html.slice(start, end + "</section>".length);
  assert.ok(section.includes("<h1>GENIALIDADE SYSTEM</h1>"));
  assert.ok(section.includes("EM DESENVOLVIMENTO"));
  assert.ok(section.includes("System of Intelligence, Security &amp; Technology"));
});

test("os cinco pilares da GENIALIDADE SYSTEM permanecem identificados", () => {
  const start = html.indexOf('<section id="genialidadeSystem"');
  const end = html.indexOf("</section>", start);
  const section = start >= 0 && end > start ? html.slice(start, end + "</section>".length) : "";
  for (const pillar of [
    "Machine Learning",
    "Intelligent Data Analysis",
    "Advanced Decision-Making",
    "Intelligent Automation",
    "Research &amp; Innovation"
  ]) {
    assert.ok(section.includes(pillar), "pilar ausente: " + pillar);
  }
});

test("a apresentação GENIALIDADE SYSTEM não ativa controles ou execução operacional", () => {
  const start = html.indexOf('<section id="genialidadeSystem"');
  const end = html.indexOf("</section>", start);
  const section = start >= 0 && end > start ? html.slice(start, end + "</section>".length) : "";
  for (const tag of ["<form", "<button", "<input", "<select", "<textarea"]) {
    assert.equal(section.includes(tag), false, "controle operacional encontrado: " + tag);
  }
  assert.equal(section.split("<span>NÃO ATIVO</span>").length - 1, 5);
  assert.ok(section.toLowerCase().includes("nenhum serviço pago ou consumo de créditos será iniciado automaticamente"));
});

test("GENIALIDADE SYSTEM pode ser aberta pelas áreas de navegação", () => {
  const links = html.split('data-open-view="genialidadeSystem"').length - 1;
  assert.ok(links >= 2, "esperados atalhos em Início e Mais");
});

test("a aba de metodologia apresenta o mapa documental ICEH sem liberar pontuação", () => {
  assert.ok(html.includes('id="iceh-recovery-map"'), "mapa ICEH recuperado não encontrado");
  assert.ok(html.includes("Danos físicos, estoque de capital e disponibilidade operacional"));
  assert.ok(html.includes("U6 — Crédito") && html.includes("U7 — Liquidez") && html.includes("U11 — Solvência e risco"));
  assert.ok(html.includes("Soma parcial documentada: 34,847 — resultado parcial preservado."));
  assert.ok(html.includes("Não recuperado"));
  assert.ok(html.includes("Os dados históricos podem ser organizados e auditados por componente"));
});

test("a interface mantém os limites do cadastro-mestre e não apresenta parâmetros U como pesos adicionais", () => {
  const start = html.indexOf('id="iceh-recovery-map"');
  const map = html.slice(start, start + 13000);
  assert.ok(map.includes("A Versão-Mestre 1.0 foi adotada como autoridade documental interna"));
  assert.ok(map.includes("U é parâmetro operacional, não peso adicional"));
  assert.ok(map.toLowerCase().includes("não redistribuir pesos"));
});

test("a metodologia registra a leitura concluída dos dois formatos da Tabela 5 do IBGE", () => {
  assert.ok(html.includes("Tabela 5 do IBGE — leitura e conferência concluídas"));
  assert.ok(html.includes("tab05.xls e tab05.ods"));
  assert.ok(html.includes("Não repetir a leitura"));
});

test("R1, R3 e R5 permanecem aprovados para preservação e não são redefinidos", () => {
  const start=html.indexOf('id="iceh-recovery-map"');
  const end=html.indexOf("</div>",start);
  const map=html.slice(start,start+7000);
  assert.ok(map.includes("PRESERVAR — não repetir leitura nem redefinir resultado"));
  assert.ok(map.includes("R1"));
  assert.ok(map.includes("R3"));
  assert.ok(map.includes("R5"));
});


test("a especificação GENIALIDADE SYSTEM documenta diagnóstico independente, evidência autorizada e recuperação verificável", () => {
  const architecturePath = path.join(root, "docs", "GENIALIDADE-SYSTEM-ARQUITETURA.md");
  assert.ok(fs.existsSync(architecturePath), "especificação arquitetural não encontrada");
  const architecture = fs.readFileSync(architecturePath, "utf8");
  for (const requirement of [
    "independente da funcionalidade",
    "Detectar:",
    "Registrar:",
    "Classificar:",
    "Conter:",
    "Preservar:",
    "Autorizar:",
    "Recuperar:",
    "Verificar:",
    "Encaminhar:",
    "evidence_ref",
    "correlation_id",
    "menor privilégio necessário",
    "Nenhuma automação poderá apagar, substituir ou reclassificar dado histórico",
    "não operacional"
  ]) {
    assert.ok(architecture.includes(requirement), "requisito arquitetural ausente: " + requirement);
  }
});

test("atalhos para telas internas preservam a aba de origem e distinguem localização de página atual", () => {
  assert.match(app, /let currentPrimaryViewId=document\\.querySelector/);
  assert.match(app, /function activateView\\(viewId,sourceViewId=null\\)/);
  assert.match(app, /isCurrentPage\\)button\\.setAttribute\\("aria-current","page"\\)/);
  assert.match(app, /isCurrentLocation\\)button\\.setAttribute\\("aria-current","location"\\)/);
  assert.match(app, /const sourceView=trigger\\.closest\\("\\.view"\\)/);
  assert.match(app, /activateView\\(trigger\\.dataset\\.openView,sourceView\\?\\.id\\|\\|null\\)/);
});
test("painéis expansíveis oferecem alvo de toque mínimo e foco visível", () => {
  assert.match(html, /<details\\b[\\s\\S]*?<summary>/);
  assert.match(css, /details>summary\\{[^}]*min-height:44px/);
  assert.match(css, /details>summary:focus-visible\\{[^}]*outline:3px solid/);
});
