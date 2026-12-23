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
  assert.match(moduleSource, /A alteração NBU nº 126\/2023 só incluiu S240 em A7H001 a partir de 01\/11\/2023/);
  assert.match(moduleSource, /DSR e score bloqueados/);
  assert.match(moduleSource, /gross Q1–Q4 = 896\.633/);
  assert.match(moduleSource, /net = 876\.461 \/ 829\.194 \/ 1\.006\.192 \/ 1\.135\.603/);
  assert.match(moduleSource, /27,1126 milhões UAH/);
  assert.match(moduleSource, /Q1 em reconciliação/);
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

test("U6–U8 incorporam a revisão de fontes IMF de 2026 sem misturar indicadores", () => {
  assert.ok(moduleSource.includes("Country Report 26/188, julho/2026, mantém para 2022 crédito nominal à economia em −3,1% e crédito real em −23,5%"));
  assert.ok(moduleSource.includes("64,3% para 2022 continua sendo o último valor numérico comparável localizado"));
  assert.ok(moduleSource.includes("REER CPI-based e narrativa de NEER em 2026; são medidas/períodos distintos"));
});

test("U9 mantém NDI como candidata, explicita a janela móvel e o canal de maturidade", () => {
  assert.ok(moduleSource.includes("NDI/S.14 (renda disponível líquida) é a candidata preferencial para I_t, mas não está aprovada"));
  assert.ok(moduleSource.includes("Q2–Q4/2021 mais Q1/2022"));
  assert.ok(moduleSource.includes("reporte mensal NBU–FMI de empréstimos familiares por moeda e faixas de maturidade"));
});

test("U10 distingue FSI até novembro de 2025 do Risk Map de dezembro de 2025", () => {
  assert.ok(moduleSource.includes("gráfico do FSI cobre jul/2008–nov/2025, escala 0–1"));
  assert.ok(moduleSource.includes("Risk Map separado do FSI"));
  assert.ok(moduleSource.includes("8 macro, 4 crédito familiar, 4 crédito corporativo, 5 capital, 2 rentabilidade, 3 liquidez e 4 câmbio"));
});


test("U9 localiza o código regulatório S240 sem tratar a regra como série observada", () => {
  assert.ok(moduleSource.includes("S240 é prazo remanescente, distinto de S180 (prazo original) e S241 (agregado curto/longo)"));
  assert.ok(moduleSource.includes("O PDF consolidado exato efetivo em 2022 e seu hash ainda precisam ser preservados"));
  assert.ok(moduleSource.includes("As consolidações oficiais das Regras NBU nº 120 de 01/03/2021 e 10/04/2024 listam AA7F40/A7X com T070 e parâmetros R020, R011/R013, R030, K030, S181, S190 e S240"));
  assert.ok(moduleSource.includes("K030 é residência, não setor; R020 é conta contábil"));
  assert.ok(moduleSource.includes("Seção 22 a seção de créditos concedidos a pessoas físicas ao custo amortizado"));
  assert.ok(moduleSource.includes("Grupo 262 de fundos à ordem de pessoas físicas"));
  assert.ok(moduleSource.includes("2627 registra juros/receitas acumulados de overdraft, não principal"));
  assert.match(moduleSource, /A alteração NBU nº 126\/2023 só incluiu S240 em A7H001 a partir de 01\/11\/2023/);
  assert.ok(moduleSource.includes("ativos problemáticos/não performantes") || moduleSource.includes("ativos problemáticos"), "A ficha U9 deve registrar a necessidade de separar ativos problemáticos de overdrafts.");
});


test("U9 especifica AA7F40 decendial, dimensões e limites da extração S240", () => {
  assert.ok(moduleSource.includes("AA7F40/A7X é o indicador decendial de soma de empréstimos por lista de contas"));
  assert.ok(moduleSource.includes("T070 (soma em moeda nacional equivalente/UAH)"));
  assert.ok(moduleSource.includes("K030 é residência, não setor institucional"));
  assert.ok(moduleSource.includes("cada parcela deve ser classificada pelo prazo residual contratual correspondente"));
  assert.ok(moduleSource.includes("A7H001/7HX não pode ser usado para recuperar S240 da carteira total de 2022"));
  assert.ok(moduleSource.includes("m_t continua sem observação e regra de ponderação aprovadas"));
});

test("README publica a distribuição correta da suíte automatizada", () => {
  const readme = fs.readFileSync(path.join(__dirname, "../README.md"), "utf8");
  const summaryLine = readme.split("\n").find(line => line.startsWith("A suíte contém "));
  assert.ok(summaryLine, "A distribuição dos testes deve estar documentada no README.");
  assert.ok(summaryLine.includes("20 de conteúdo e módulos ICEH"));
  assert.ok(summaryLine.includes("2 de proteção do Service Worker/cache"));
  const counts = [...summaryLine.matchAll(/\d+/g)].map(match => Number(match[0]));
  assert.deepEqual(counts.slice(0, 7), [80, 11, 27, 7, 20, 13, 2]);
  assert.equal(counts.slice(1, 7).reduce((sum, value) => sum + value, 0), 80);
});
