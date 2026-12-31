"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const manifest = JSON.parse(fs.readFileSync(path.join(root, "manifest.webmanifest"), "utf8"));
const worker = fs.readFileSync(path.join(root, "sw.js"), "utf8");
const install = fs.readFileSync(path.join(root, "pwa-install.js"), "utf8");
const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));

test("manifest mantém identidade ICEH e modo instalável independente de APK", () => {
  assert.equal(manifest.name, "GENIALIDADE ICEH");
  assert.equal(manifest.short_name, "GENIALIDADE ICEH");
  assert.equal(manifest.display, "standalone");
  assert.equal(manifest.start_url, "./index.html");
  assert.equal(manifest.scope, "./");
  assert.ok(manifest.icons.some(icon => icon.src === "./icon-192.svg" && icon.sizes === "192x192"));
  assert.ok(manifest.icons.some(icon => icon.src === "./icon-512.webp" && icon.sizes === "512x512"));
});

test("interface oferece ação acessível de instalação e carrega o módulo PWA no build", () => {
  assert.match(html, /id="pwaInstallBtn"/);
  assert.match(html, /id="pwaInstallStatus"[^>]*aria-live="polite"/);
  assert.match(html, /<script src="\.\/pwa-install\.js"><\/script>/);
  assert.match(pkg.scripts["build:web"], /pwa-install\.js/);
  assert.ok(fs.existsSync(path.join(root, "pwa-install.js")));
});

test("fluxo usa prompt nativo quando disponível e orienta instalação manual quando não", () => {
  assert.match(install, /beforeinstallprompt/);
  assert.match(install, /event\.preventDefault\(\)/);
  assert.match(install, /promptEvent\.prompt\(\)/);
  assert.match(install, /promptEvent\.userChoice/);
  assert.match(install, /appinstalled/);
  assert.match(install, /Adicionar à tela inicial/);
  assert.match(install, /Adicionar à Tela de Início/);
  assert.match(install, /display-mode: standalone/);
});

test("service worker atualiza o cache e disponibiliza o módulo de instalação offline", () => {
  assert.match(worker, /genialidade-app-shell-v53/);
  assert.match(worker, /CACHE_PREFIX="genialidade-app-shell-"/);
  assert.match(worker, /key\.startsWith\(CACHE_PREFIX\)/);
  assert.doesNotMatch(worker, /keys\.filter\(key=>key!==CACHE\)/);
  assert.match(worker, /"\.\/pwa-install\.js"/);
  assert.match(worker, /self\.skipWaiting\(\)/);
  assert.match(worker, /self\.clients\.claim\(\)/);
});

test("ícones PWA declarados no manifesto são gerados pelo build oficial", () => {
  const generator = fs.readFileSync(path.join(root, "scripts/prepare-iceh-brand-assets.js"), "utf8");
  assert.match(generator, /icon-512\.webp/);
  assert.match(generator, /icon-192\.svg/);
  assert.match(pkg.scripts["build:web"], /prepare-iceh-brand-assets\.js --web/);
});

test("service worker registra apenas a aplicação ICEH e preserva caches de outros aplicativos", () => {
  assert.match(worker, /CACHE_PREFIX="genialidade-app-shell-"/);
  assert.match(worker, /key\.startsWith\(CACHE_PREFIX\)/);
  assert.match(worker, /await cache\.addAll\(FILES\)/);
});


function createInstallHarness() {
  const windowHandlers = {};
  const buttonHandlers = {};
  const button = { hidden: false, disabled: false, textContent: "Instalar GENIALIDADE ICEH",
    addEventListener(name, handler) { buttonHandlers[name] = handler; } };
  const status = { hidden: true, textContent: "" };
  const context = {
    document: { querySelector(selector) { return selector === "#pwaInstallBtn" ? button : status; } },
    window: {
      matchMedia() { return { matches: false }; },
      addEventListener(name, handler) { windowHandlers[name] = handler; }
    },
    navigator: { standalone: false }
  };
  vm.runInNewContext(install, context);
  return { button, status, windowHandlers, buttonHandlers };
}

test("fallback orienta instalação manual sem simular sucesso", () => {
  const h = createInstallHarness();
  h.buttonHandlers.click();
  assert.match(h.status.textContent, /Chrome/);
  assert.match(h.status.textContent, /Adicionar à tela inicial/);
  assert.equal(h.button.hidden, false);
  assert.equal(h.status.hidden, false);
});

test("prompt nativo registra aceite somente após resposta do navegador", async () => {
  const h = createInstallHarness();
  let prompted = false;
  let prevented = false;
  h.windowHandlers.beforeinstallprompt({
    preventDefault() { prevented = true; },
    async prompt() { prompted = true; },
    userChoice: Promise.resolve({ outcome: "accepted" })
  });
  assert.equal(prevented, true);
  await h.buttonHandlers.click();
  assert.equal(prompted, true);
  assert.match(h.status.textContent, /Pedido de instalação aceito/);
  assert.equal(h.button.hidden, false);
});

test("evento appinstalled oculta a ação e confirma o estado instalado", () => {
  const h = createInstallHarness();
  h.windowHandlers.appinstalled();
  assert.equal(h.button.hidden, true);
  assert.match(h.status.textContent, /foi instalado/);
});
