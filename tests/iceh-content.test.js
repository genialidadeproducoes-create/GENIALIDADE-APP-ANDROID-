const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const moduleSource = fs.readFileSync(path.join(__dirname, "../iceh.js"), "utf8");
const html = fs.readFileSync(path.join(__dirname, "../index.html"), "utf8");
const appSource = fs.readFileSync(path.join(__dirname, "../app.js"), "utf8");
const packageJson = JSON.parse(fs.readFileSync(path.join(__dirname, "../package.json"), "utf8"));
const serviceWorker = fs.readFileSync(path.join(__dirname, "../sw.js"), "utf8");
const workflowSource = fs.readFileSync(path.join(__dirname, "../.github/workflows/build-android.yml"), "utf8");
const wranglerConfig = fs.readFileSync(path.join(__dirname, "../wrangler.jsonc"), "utf8");

test("subtelas abertas pelo menu Mais mantêm a aba-pai ativa", () => {
  assert.match(appSource, /const navTab=\["eventos","evidencias","calculadora","sobre"\]\.includes\(viewId\)\?"mais":viewId/);
  assert.match(appSource, /button\.dataset\.tab===navTab/);
});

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

test("configuração Wrangler separa Pages de Worker Preview", () => {
  const pagesConfig = JSON.parse(wranglerConfig);
  const workerConfig = JSON.parse(fs.readFileSync(path.join(__dirname, "../wrangler.worker.jsonc"), "utf8"));
  assert.equal(pagesConfig.name, "genialidade-producoes-app");
  assert.equal(pagesConfig.pages_build_output_dir, "./www");
  assert.equal(Object.hasOwn(pagesConfig, "assets"), false);
  assert.equal(Object.hasOwn(pagesConfig, "previews"), false);
  assert.equal(workerConfig.assets.directory, "./www");
  assert.deepEqual(workerConfig.previews, {});
});

test("registros numéricos exigem metadados mínimos de rastreabilidade", () => {
  for (const field of ["value","unit","method","classification"]) assert.match(html, new RegExp("name=\"" + field + "\""));
  assert.match(appSource, /Para registrar um valor numérico/);
  assert.match(appSource, /\["period","período"\]/);
  assert.match(appSource, /\["unit","unidade"\]/);
});

test("valor numérico zero também exige unidade, método e classificação", () => {
  assert.match(appSource, /e\.value!==undefined&&e\.value!==null&&String\(e\.value\)\.trim\(\)!==\"\"/);
});

test("a apresentação preserva bloqueio de score e não cria normalizações", () => {
  assert.match(html, /score integral bloqueado/i);
  assert.match(html, /Gates de liberação G1–G6 por componente/);
  assert.match(html, /“Pendente” não apaga aprovações históricas/);
  assert.match(html, /Nenhum dos onze componentes satisfaz G1–G6 integralmente/);
  const componentRows = ["R1/U1","R2/U2","R3/U3","R4/U4","R5/U5","F1/U6","F2/U7","F3/U8","F4/U9","F5/U10","F6/U11"].filter(label => html.includes("<tr><th>"+label+"</th>"));
  assert.equal(componentRows.length, 11);
  assert.match(html, /Piloto histórico separado — Estados Unidos, 2007–2010/);
  assert.match(html, /Data de início do projeto/);
  assert.match(moduleSource, /não validado/i);
  assert.match(moduleSource, /nenhum score U10 validado/i);
  assert.match(moduleSource, /não usar Q\.US\.P como proxy ucraniana/i);
});
test("U9 distingue taxas diretas, derivadas e escopo de overdrafts", () => {
  assert.match(moduleSource, /abr 26,13%/);
  assert.match(moduleSource, /mai 26,99%/);
  assert.match(moduleSource, /Fev e mar\/2022 estão indisponíveis/);
  assert.match(moduleSource, /set\/2022 29,85% e dez\/2022 31,82% são derivados/i);
  assert.match(moduleSource, /MFS Tabela 13 usa 268,0 bi/);
  assert.match(moduleSource, /não prova que toda a diferença seja overdrafts/);
  assert.match(moduleSource, /maturidade média remanescente m_t/);
  assert.match(moduleSource, /gross Q1–Q4 = 896\.633/);
  assert.match(moduleSource, /net = 876\\.461 \/ 829\\.194 \/ 1\\.006\\.192 \/ 1\\.135\\.603/);
  assert.match(moduleSource, /27,1126 milhões UAH/);
  assert.match(moduleSource, /Q1 em reconciliação/);
  assert.match(moduleSource, /maturidade média remanescente m_t/);
  assert.match(moduleSource, /Sem score U9 validado/i);
});

test("o APK Beta 3 permanece indisponível até a validação da assinatura persistente", () => {
  assert.match(html, /Beta 3 está em preparação/i);
  assert.match(html, /somente depois da verificação do certificado/i);
  assert.doesNotMatch(html, /releases\/download\/android-debug-latest\//);
  assert.match(workflowSource, /if: steps\.signing\.outputs\.configured == 'true'[\s\S]*?uses: actions\/upload-artifact/);
  assert.match(workflowSource, /app-debug\.apk#genialidade-iceh-debug\.apk/);
  assert.match(workflowSource, /if: steps\.signing\.outputs\.configured == 'false'[\s\S]*?Beta 3 compilada apenas para validação interna/);
});
test("o shell offline recebe uma versão nova para atualização atômica", () => {
  assert.match(serviceWorker, /const CACHE="genialidade-app-shell-v41"/);
});

test("a ativação do PWA remove apenas caches antigos do GENIALIDADE", () => {
  assert.match(serviceWorker, /key\.startsWith\("genialidade-app-shell-"\)&&key!==CACHE/);
  assert.doesNotMatch(serviceWorker, /keys\.filter\(key=>key!==CACHE\)/);
});

test("downloads APK não entram no cache offline do PWA", () => {
  assert.match(serviceWorker, /if\(\/\\\.apk\$\/i\.test\(url\.pathname\)\)return/);
});

test("a aba ICEH mantém exatamente onze links documentais únicos", () => {
  const links = [...html.matchAll(/<a href="(https:\/\/github\.com\/genialidadeproducoes-create\/GENIALIDADE-PROJETO-INTEGRADO\/blob\/docs\/iceh-fase2-recovery-validation-2026-12-22\/[^"]+)" target="_blank"/g)]
    .map(match => match[1]);
  assert.equal(links.length, 11);
  assert.equal(new Set(links).size, 11);
  assert.ok(links.every(link => link.endsWith(".md")));
});
