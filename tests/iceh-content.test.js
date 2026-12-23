const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const moduleSource = fs.readFileSync(path.join(__dirname, "../iceh.js"), "utf8");
const html = fs.readFileSync(path.join(__dirname, "../index.html"), "utf8");
const packageJson = JSON.parse(fs.readFileSync(path.join(__dirname, "../package.json"), "utf8"));
const serviceWorker = fs.readFileSync(path.join(__dirname, "../sw.js"), "utf8");

test("painel ICEH inclui exatamente os onze componentes documentados", () => {
  const ids = [...moduleSource.matchAll(/id:"(R[1-5]|F[1-6])"/g)].map(match => match[1]);
  assert.deepEqual(ids, ["R1","R2","R3","R4","R5","F1","F2","F3","F4","F5","F6"]);
});

test("a aba ICEH está ligada à navegação e ao módulo", () => {
  assert.match(html, /data-tab="iceh"/);
  assert.match(html, /id="icehContent"/);
  assert.match(html, /src="\.\/iceh\.js"/);
});

test("o módulo ICEH faz parte do build e do cache offline", () => {
  assert.match(packageJson.scripts["build:web"], /iceh\.js/);
  assert.match(packageJson.scripts["check:syntax"], /node --check iceh\.js/);
  assert.match(serviceWorker, /"\.\/iceh\.js"/);
});

test("a apresentação preserva bloqueio de score e não cria normalizações", () => {
  assert.match(html, /score integral bloqueado/i);\n  assert.match(html, /Gates de conclusão G1–G6 por componente/);\n  assert.equal((html.match(/<tr><th>(?:R[1-5]|F[1-6])\\/U\\d+/g)||[]).length, 11);\n  assert.match(html, /Piloto histórico separado — Estados Unidos, 2007–2010/);\n  assert.match(html, /Data de início do projeto/);
  assert.match(moduleSource, /não validado/i);
  assert.match(moduleSource, /nenhum score U10 validado/i);
  assert.match(moduleSource, /não usar Q\.US\.P como proxy ucraniana/i);
});
