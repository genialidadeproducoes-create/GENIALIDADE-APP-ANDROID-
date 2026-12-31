import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';

const PACKAGE = process.env.ANDROID_TEST_PACKAGE || 'br.com.genialidadeproducoes.projetointegrado.instalacaoteste20261229';
const REPORT_DIR = process.env.ANDROID_TEST_REPORT_DIR || 'reports';
const STORAGE_KEY = 'genialidade-projeto-integrado-v1';
const PORT = Number(process.env.ANDROID_CDP_PORT || 9222);
const report = { package: PACKAGE, tests: [], startedAt: new Date().toISOString() };

function adb(args, timeoutMs = 30000) {
  try {
    return execFileSync('adb', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: timeoutMs, maxBuffer: 8 * 1024 * 1024 }).trim();
  } catch (error) {
    throw new Error('adb ' + args.join(' ') + ' falhou: ' + [error.message, error.stdout, error.stderr].filter(Boolean).join('\n'));
  }
}
async function captureScreen(name) {
  const attempts = [];
  for (let attempt = 1; attempt <= 2; attempt += 1) {
    try {
      const bytes = execFileSync('adb', ['exec-out', 'screencap', '-p'], {
        encoding: 'buffer',
        timeout: 15000,
        maxBuffer: 16 * 1024 * 1024
      });
      fs.writeFileSync(REPORT_DIR + '/' + name + '.png', bytes);
      return { status: 'captured', file: name + '.png', attempts: attempt };
    } catch (error) {
      attempts.push({
        attempt,
        code: error.code || null,
        message: error.message || String(error)
      });
      if (attempt < 2) await sleep(1200);
    }
  }
  // Screenshot is diagnostic evidence, not a functional acceptance gate.
  // If screencap stalls, the following PID/WebView/cache checks still decide
  // whether the emulator and application are healthy; those checks must fail
  // normally if ADB itself is no longer usable.
  return { status: 'unavailable', attempts: attempts.length, errors: attempts };
}
function saveCheckpoint(stage) {
  report.currentStage = stage;
  report.updatedAt = new Date().toISOString();
  fs.mkdirSync(REPORT_DIR, { recursive: true });
  fs.writeFileSync(REPORT_DIR + '/android13-functional-smoke.json', JSON.stringify(report, null, 2) + '\n');
}
function record(name, result, details = {}) {
  report.tests.push({ name, result, details, at: new Date().toISOString() });
  saveCheckpoint(name);
}
async function waitFor(description, operation, timeoutMs = 45000, intervalMs = 500) {
  const deadline = Date.now() + timeoutMs;
  let lastError;
  while (Date.now() < deadline) {
    try {
      const value = await operation();
      if (value) return value;
    } catch (error) { lastError = error; }
    await sleep(intervalMs);
  }
  throw new Error('Tempo esgotado aguardando ' + description + (lastError ? ': ' + lastError.message : ''));
}
async function connectDevTools() {
  const pids = await waitFor('processo Android do aplicativo', () => {
    const values = adb(['shell', 'pidof', PACKAGE]).split(/\s+/).filter(Boolean);
    return values.length ? values : null;
  });
  const socketName = await waitFor('socket de depuração do WebView', () => {
    const unix = adb(['shell', 'cat', '/proc/net/unix']);
    return pids.map(pid => 'webview_devtools_remote_' + pid).find(name => unix.includes(name)) || null;
  }, 45000, 500);
  try { adb(['forward', '--remove', 'tcp:' + PORT]); } catch {}
  adb(['forward', 'tcp:' + PORT, 'localabstract:' + socketName]);
  const page = await waitFor('alvo DevTools do WebView', async () => {
    const response = await fetch('http://127.0.0.1:' + PORT + '/json/list');
    if (!response.ok) throw new Error('DevTools HTTP ' + response.status);
    const pages = await response.json();
    return pages.find(item => item.type === 'page' && item.webSocketDebuggerUrl);
  }, 20000, 300);
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Timeout conectando ao WebView DevTools')), 10000);
    ws.addEventListener('open', () => { clearTimeout(timer); resolve(); }, { once: true });
    ws.addEventListener('error', event => { clearTimeout(timer); reject(new Error('WebSocket DevTools: ' + (event.message || 'erro de conexão'))); }, { once: true });
  });
  let nextId = 0;
  const pending = new Map();
  ws.addEventListener('message', event => {
    let message;
    try { message = JSON.parse(event.data); } catch { return; }
    if (!message.id || !pending.has(message.id)) return;
    const waiter = pending.get(message.id);
    pending.delete(message.id);
    clearTimeout(waiter.timer);
    if (message.error) waiter.reject(new Error(message.error.message || 'Erro DevTools'));
    else waiter.resolve(message.result || {});
  });
  function command(method, params = {}) {
    const id = ++nextId;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => { pending.delete(id); reject(new Error('Timeout DevTools em ' + method)); }, 90000);
      pending.set(id, { resolve, reject, timer });
      ws.send(JSON.stringify({ id, method, params }));
    });
  }
  async function evaluate(expression) {
    const response = await command('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true, userGesture: true });
    if (response.exceptionDetails) throw new Error(response.exceptionDetails.text || 'Exceção JavaScript no WebView');
    return response.result?.value;
  }
  // Runtime.evaluate é suficiente para consultas; a habilitação global do domínio não é necessária aqui.
  // A consulta direta separa falha do domínio Runtime de falha de inicialização do WebView.
  const probe = await command('Runtime.evaluate', { expression: '1 + 1', returnByValue: true });
  if (probe.result?.value !== 2) throw new Error('WebView DevTools respondeu de forma inesperada ao teste Runtime.evaluate.');
  await waitFor('documento pronto no WebView', async () => ['complete', 'interactive'].includes(await evaluate('document.readyState')), 20000, 300);
  return { ws, evaluate };
}

const screenExpression = [
  '(() => {',
  '  const nav = [...document.querySelectorAll("nav button[data-tab]")];',
  '  const missing = [], visited = [];',
  '  for (const button of nav) {',
  '    const target = document.getElementById(button.dataset.tab);',
  '    if (!target || !target.classList.contains("view")) { missing.push(button.dataset.tab); continue; }',
  '    button.click();',
  '    const active = [...document.querySelectorAll(".view.active")];',
  '    if (!target.classList.contains("active") || active.length !== 1 || active[0] !== target) missing.push(button.dataset.tab);',
  '    visited.push(button.dataset.tab);',
  '  }',
  '  const required = ["inicio","catalogo","calculadora","painel","mais"];',
  '  const expectedNav = [["inicio","Início"],["catalogo","Consultar"],["calculadora","Análise"],["painel","Meu painel"],["mais","Mais"]];',
  '  const actualNav = nav.map(button => [button.dataset.tab, button.textContent.trim()]);',
  '  const navExact = nav.length === expectedNav.length && expectedNav.every((item, index) => actualNav[index]?.[0] === item[0] && actualNav[index]?.[1] === item[1]);',
  '  return { navCount: nav.length, navExact, navTabs: actualNav, visited, missing, missingRequired: required.filter(id => !document.getElementById(id)), activeView: document.querySelector(".view.active")?.id || null, viewCount: document.querySelectorAll(".view").length };',
  '})()'
].join('\n');

function writeStorageExpression(marker) {
  return [
    '(async () => {',
    '  const eventForm = document.querySelector("#eventForm");',
    '  const evidenceForm = document.querySelector("#evidenceForm");',
    '  if (!eventForm || !evidenceForm) throw new Error("Formulários centrais não encontrados");',
    '  const eventTitle = ' + JSON.stringify(marker) + ';',
    '  eventForm.elements.title.value = eventTitle;',
    '  eventForm.requestSubmit();',
    '  await new Promise(resolve => setTimeout(resolve, 300));',
    '  const key = ' + JSON.stringify(STORAGE_KEY) + ';',
    '  let stored = JSON.parse(localStorage.getItem(key) || "null");',
    '  if (!stored || !Array.isArray(stored.events) || !stored.events.some(item => item.title === eventTitle)) throw new Error("Acontecimento não persistido");',
    '  const savedEvent = stored.events.find(item => item.title === eventTitle);',
    '  evidenceForm.elements.title.value = eventTitle + " — evidência";',
    '  if (evidenceForm.elements.author) evidenceForm.elements.author.value = "Teste automatizado Android 13";',
    '  if (evidenceForm.elements.url) evidenceForm.elements.url.value = "https://example.org/android13-smoke-test";',
    '  if (evidenceForm.elements.period) evidenceForm.elements.period.value = "2026-12-29";',
    '  const selector = evidenceForm.elements.eventId;',
    '  if (selector && [...selector.options].some(option => option.value === savedEvent.id)) selector.value = savedEvent.id;',
    '  evidenceForm.requestSubmit();',
    '  await new Promise(resolve => setTimeout(resolve, 300));',
    '  stored = JSON.parse(localStorage.getItem(key) || "null");',
    '  const savedEvidence = stored?.evidences?.find(item => item.title === eventTitle + " — evidência");',
    '  if (!savedEvidence) throw new Error("Evidência não persistida");',
    '  return { eventId: savedEvent.id, evidenceId: savedEvidence.id, eventCount: stored.events.length, evidenceCount: stored.evidences.length, eventTitle, evidenceTitle: savedEvidence.title };',
    '})()'
  ].join('\n');
}
async function collectStartupDiagnostics(client, phase) {
  const expression = [
    '(() => {',
    '  const markers = Array.isArray(window.__ICEH_STARTUP_DIAGNOSTICS) ? window.__ICEH_STARTUP_DIAGNOSTICS : [];',
    '  const nav = performance.getEntriesByType("navigation")[0];',
    '  return { phase: ' + JSON.stringify(phase) + ', markerCount: markers.length, markers, navigation: nav ? { domInteractiveMs: Math.round(nav.domInteractive * 10) / 10, domContentLoadedEventEndMs: Math.round(nav.domContentLoadedEventEnd * 10) / 10, loadEventEndMs: Math.round(nav.loadEventEnd * 10) / 10 } : null };',
    '})()'
  ].join('\n');
  const details = await client.evaluate(expression);
  if (!details || typeof details !== 'object') throw new Error('Diagnóstico de inicialização não retornou um objeto válido.');
  report.performanceDiagnostics = report.performanceDiagnostics || [];
  report.performanceDiagnostics.push(details);
  record('metricas-inicializacao-' + phase, details.markerCount > 0 ? 'COLETADO' : 'AUSENTE', details);
  return details;
}
function persistenceExpression(marker) {
  return [
    '(() => {',
    '  const data = JSON.parse(localStorage.getItem(' + JSON.stringify(STORAGE_KEY) + ') || "null");',
    '  const event = data?.events?.find(item => item.title === ' + JSON.stringify(marker) + ');',
    '  const evidence = data?.evidences?.find(item => item.title === ' + JSON.stringify(marker + ' — evidência') + ');',
    '  const nav = [...document.querySelectorAll("nav button[data-tab]")];',
    '  const expectedNav = [["inicio","Início"],["catalogo","Consultar"],["calculadora","Análise"],["painel","Meu painel"],["mais","Mais"]];',
    '  const actualNav = nav.map(button => [button.dataset.tab, button.textContent.trim()]);',
    '  const navExact = nav.length === expectedNav.length && expectedNav.every((item, index) => actualNav[index]?.[0] === item[0] && actualNav[index]?.[1] === item[1]);',
    '  return { eventPresent: Boolean(event), evidencePresent: Boolean(evidence), eventCount: data?.events?.length ?? null, evidenceCount: data?.evidences?.length ?? null, appStatus: document.querySelector("#appStatus")?.textContent || "", title: document.title, navCount: nav.length, navExact, navTabs: actualNav, viewCount: document.querySelectorAll(".view").length, navigatorOnline: navigator.onLine };',
    '})()'
  ].join('\n');
}


async function preDevToolsSoak() {
  const configuredMs = Number(process.env.ANDROID_PRE_DEVTOOLS_SOAK_MS || 20000);
  const soakMs = Number.isFinite(configuredMs)
    ? Math.min(Math.max(configuredMs, 10000), 60000)
    : 20000;

  saveCheckpoint('estabilidade-sem-devtools');
  await sleep(soakMs);

  const pids = adb(['shell', 'pidof', PACKAGE]).split(/\s+/).filter(Boolean);
  const webviewProvider = adb(['shell', 'dumpsys', 'webviewupdate'])
    .split('\n')
    .find(line => line.includes('Current WebView package'))?.trim() || 'não identificado';
  const unixSockets = adb(['shell', 'cat', '/proc/net/unix']);
  const socketName = pids
    .map(pid => 'webview_devtools_remote_' + pid)
    .find(name => unixSockets.includes(name)) || null;
  const activity = adb(['shell', 'dumpsys', 'activity', 'activities']);
  const resumedActivity = activity.split('\n')
    .find(line => /mResumedActivity|ResumedActivity/.test(line))?.trim() || 'não identificada';
  const memory = adb(['shell', 'dumpsys', 'meminfo', PACKAGE]).split('\n').slice(0, 16).join('\n');

  let cacheRootWritable = false;
  let cacheWriteProbe = '';
  try {
    const probeName = 'cache/.android13-webview-cache-probe-' + Date.now();
    cacheWriteProbe = adb([
      'shell', 'run-as', PACKAGE, 'sh', '-c',
      'test -d cache && test -w cache && : > "' + probeName + '" && rm "' + probeName + '" && echo CACHE_ROOT_WRITABLE'
    ]);
    cacheRootWritable = cacheWriteProbe.includes('CACHE_ROOT_WRITABLE');
  } catch (error) {
    cacheWriteProbe = error.message;
  }

  let cachePathDetails = '';
  try {
    cachePathDetails = adb([
      'shell', 'run-as', PACKAGE, 'sh', '-c',
      'for p in cache cache/WebView cache/WebView/Default "cache/WebView/Default/HTTP Cache" "cache/WebView/Default/HTTP Cache/Code Cache" "cache/WebView/Default/HTTP Cache/Code Cache/wasm"; do if [ -e "$p" ]; then ls -ld "$p"; else echo "MISSING $p"; fi; done'
    ]);
  } catch (error) {
    cachePathDetails = error.message;
  }

  let dataFilesystem = '';
  try {
    dataFilesystem = adb(['shell', 'df', '-Pk', '/data']);
  } catch (error) {
    dataFilesystem = error.message;
  }

  const android13PreProbeScreen = await captureScreen('android13-pre-probe-screen');

  const details = {
    soakMs,
    appPids: pids,
    webviewProvider,
    webViewDebugSocketPresent: Boolean(socketName),
    resumedActivity,
    memorySummary: memory,
    cacheRootWritable,
    cacheWriteProbe,
    cachePathDetails,
    dataFilesystem,
    screenshot: android13PreProbeScreen
  };

  if (!pids.length || !socketName || !cacheRootWritable) {
    record('estabilidade-sem-devtools', 'FALHOU', details);
    throw new Error(
      'O aplicativo/WebView ou o cache privado não permaneceu acessível antes da conexão DevTools: ' +
      JSON.stringify(details)
    );
  }

  record('estabilidade-sem-devtools', 'APROVADO', details);
  return details;
}

async function main() {
  fs.mkdirSync(REPORT_DIR, { recursive: true });
  const marker = 'ANDROID13-CI-' + Date.now();
  report.marker = marker;
  saveCheckpoint('inicializado');

  saveCheckpoint('conectando-webview-online');
  await preDevToolsSoak();
  const online = await connectDevTools();
  try {
    await collectStartupDiagnostics(online, 'online');
    const screens = await online.evaluate(screenExpression);
    if (screens.missing.length || screens.missingRequired.length || !screens.navExact) throw new Error('Falha na navegação/telas: ' + JSON.stringify(screens));
    record('navegacao-telas-online', 'APROVADO', screens);
    const android13OnlineScreen = await captureScreen('android13-online-screen');
    record('captura-tela-online', android13OnlineScreen.status === 'captured' ? 'COLETADO' : 'INDISPONIVEL', android13OnlineScreen);
    const written = await online.evaluate(writeStorageExpression(marker));
    record('persistencia-gravacao-online', 'APROVADO', written);
    const beforeRestart = await online.evaluate(persistenceExpression(marker));
    if (!beforeRestart.eventPresent || !beforeRestart.evidencePresent) throw new Error('Dados ausentes antes do reinício: ' + JSON.stringify(beforeRestart));
    record('leitura-local-antes-reinicio', 'APROVADO', beforeRestart);
    const android13OnlineScreen = await captureScreen('android13-online-screen');
  } finally { try { online.ws.close(); } catch {} }

  saveCheckpoint('preparando-reabertura-apos-force-stop');
  adb(['shell', 'am', 'force-stop', PACKAGE]);
  await sleep(1200);
  adb(['shell', 'monkey', '-p', PACKAGE, '-c', 'android.intent.category.LAUNCHER', '1']);
  const relaunched = await connectDevTools();
  try {
    await collectStartupDiagnostics(relaunched, 'apos-reinicio');
    const persisted = await relaunched.evaluate(persistenceExpression(marker));
    if (!persisted.eventPresent || !persisted.evidencePresent) throw new Error('Dados não sobreviveram ao reinício: ' + JSON.stringify(persisted));
    const screens = await relaunched.evaluate(screenExpression);
    if (screens.missing.length || screens.missingRequired.length || !screens.navExact) throw new Error('Telas/abas falharam após reinício: ' + JSON.stringify(screens));
    record('persistencia-apos-reinicio', 'APROVADO', persisted);
    record('navegacao-apos-reinicio', 'APROVADO', screens);
    const android13RelaunchScreen = await captureScreen('android13-relaunch-screen');
    record('captura-tela-apos-reinicio', android13RelaunchScreen.status === 'captured' ? 'COLETADO' : 'INDISPONIVEL', android13RelaunchScreen);
  } finally { try { relaunched.ws.close(); } catch {} }

  saveCheckpoint('preparando-validacao-offline');
  adb(['shell', 'svc', 'wifi', 'disable']);
  adb(['shell', 'svc', 'data', 'disable']);
  adb(['shell', 'am', 'force-stop', PACKAGE]);
  await sleep(1200);
  adb(['shell', 'monkey', '-p', PACKAGE, '-c', 'android.intent.category.LAUNCHER', '1']);
  const offline = await connectDevTools();
  try {
    await collectStartupDiagnostics(offline, 'offline');
    const persisted = await offline.evaluate(persistenceExpression(marker));
    if (!persisted.eventPresent || !persisted.evidencePresent) throw new Error('Registros ausentes na abertura sem rede: ' + JSON.stringify(persisted));
    if (persisted.navigatorOnline !== false) throw new Error('WebView continua reportando estado online na etapa offline: ' + JSON.stringify(persisted));
    if (!persisted.navExact || persisted.viewCount < 8) throw new Error('Interface incompleta sem rede: ' + JSON.stringify(persisted));
    const screens = await offline.evaluate(screenExpression);
    if (screens.missing.length || screens.missingRequired.length) throw new Error('Navegação sem rede falhou: ' + JSON.stringify(screens));
    record('abertura-offline-e-dados-preservados', 'APROVADO', persisted);
    record('navegacao-offline', 'APROVADO', screens);
    const android13OfflineScreen = await captureScreen('android13-offline-screen');
    record('captura-tela-offline', android13OfflineScreen.status === 'captured' ? 'COLETADO' : 'INDISPONIVEL', android13OfflineScreen);
  } finally { try { offline.ws.close(); } catch {} }

  report.conclusion = 'SUCCESS';
  report.completedAt = new Date().toISOString();
  fs.writeFileSync(REPORT_DIR + '/android13-functional-smoke.json', JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify(report, null, 2));
}

main().catch(error => {
  record('android13-functional-smoke', 'FALHOU', { message: error.message });
  report.conclusion = 'FAILURE';
  report.completedAt = new Date().toISOString();
  fs.mkdirSync(REPORT_DIR, { recursive: true });
  fs.writeFileSync(REPORT_DIR + '/android13-functional-smoke.json', JSON.stringify(report, null, 2) + '\n');
  try { fs.writeFileSync(REPORT_DIR + '/android13-logcat-failure.txt', adb(['logcat', '-d', '-v', 'threadtime'], 15000)); } catch {}
  console.error(error.stack || error.message);
  process.exitCode = 1;
});
