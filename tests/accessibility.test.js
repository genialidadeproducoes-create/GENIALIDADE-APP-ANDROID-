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
  const match = html.match(/<section id="genialidadeSystem"[^>]*>[\\s\\S]*?<\\/section>/);
  assert.ok(match, "seção GENIALIDADE SYSTEM não encontrada");
  const section = match[0];
  assert.match(section, /<h1>GENIALIDADE SYSTEM<\\/h1>/);
  assert.match(section, /EM DESENVOLVIMENTO/);
  assert.match(section, /System of Intelligence, Security &amp; Technology/);
});

test("os cinco pilares da GENIALIDADE SYSTEM permanecem identificados", () => {
  const section = html.match(/<section id="genialidadeSystem"[^>]*>[\\s\\S]*?<\\/section>/)?.[0] || "";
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
  const section = html.match(/<section id="genialidadeSystem"[^>]*>[\\s\\S]*?<\\/section>/)?.[0] || "";
  assert.doesNotMatch(section, /<(?:form|button|input|select|textarea)\\b/i);
  assert.equal((section.match(/<span>NÃO ATIVO<\\/span>/g) || []).length, 5);
  assert.match(section, /nenhum serviço pago ou consumo de créditos será iniciado automaticamente/i);
});

test("GENIALIDADE SYSTEM pode ser aberta pelas áreas de navegação", () => {
  const links = [...html.matchAll(/data-open-view="genialidadeSystem"/g)];
  assert.ok(links.length >= 2, "esperados atalhos em Início e Mais");
});

