"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const script = fs.readFileSync(path.join(root, "scripts/android13-emulator-smoke.sh"), "utf8");
const workflow = fs.readFileSync(path.join(root, ".github/workflows/build-android.yml"), "utf8");

test("workflow Android cancela builds obsoletos apenas no mesmo evento e branch", () => {
  assert.ok(workflow.includes("concurrency:"));
  assert.ok(workflow.includes("group: ${{ github.workflow }}-${{ github.event_name }}-${{ github.head_ref || github.ref_name }}"));
  assert.ok(workflow.includes("cancel-in-progress: true"));
});

test("Android 13 runner uses Google APIs image and records its WebView provider", () => {
  assert.ok(workflow.includes("target: google_apis"));
  assert.ok(!workflow.includes("target: default"));
  assert.ok(script.includes('adb_exec "capture_webview_provider" 30 shell dumpsys webviewupdate'));
  assert.ok(workflow.includes("reports/android-webview-provider.txt"));
  assert.ok(workflow.includes("reports/android-emulator-build.txt"));
});

test("Android 13 smoke test uses bounded per-operation ADB timeouts and startup gates", () => {
  assert.match(script, /function adb_exec|adb_exec\(\)\s*\{/);
  assert.match(script, /adb_exec "install_test_apk" 120 install/);
  assert.match(script, /adb_exec "launch_test_activity" 60 shell am start/);
  assert.match(script, /adb_exec "verify_package_presence" 30 shell pm path/);
  assert.match(script, /adb_exec "failure_activity_dump" 30 shell dumpsys/);
  assert.match(script, /adb_exec "failure_logcat" 45 logcat/);
  assert.match(script, /adb_exec "failure_screenshot" 30 exec-out screencap/);
  assert.match(script, /wait_for_adb_device\(\)\s*\{/);
  assert.match(script, /sys\.boot_completed/);
  assert.match(script, /init\.svc\.bootanim/);
  assert.match(script, /sleep 45/);
  assert.match(script, /ANRs em serviços do/);
  assert.match(workflow, /-memory 4096/);
  assert.doesNotMatch(script, /adb_quick|8s adb/);
});

test("each ADB operation is logged as real tab-delimited TSV with duration and exit code", () => {
  assert.match(script, /android-adb-operations\.tsv/);
  assert.match(script, /operation\\ttimeout_seconds\\tduration_seconds\\texit_code\\n/);
  assert.match(script, /printf '%s\\t%s\\t%s\\t%s\\n'/);
  assert.match(script, /printf 'ADB %s: %ss \(limite %ss\), exit=%s\\n'/);
  assert.match(script, /elapsed=\$\(\(ended_at - started_at\)\)/);
  assert.match(script, /return "\$status"/);
  assert.doesNotMatch(script, /\\\\[tn]/, "não gravar escapes duplos como texto literal");
  const directCommands = script.split("\n").filter(line => /^\s*adb\s/.test(line));
  assert.deepEqual(directCommands, [], "todas as chamadas adb devem passar pelo helper instrumentado");
  assert.equal(script.split('adb "$@"').length - 1, 1, "ADB deve ser executado apenas pelo helper instrumentado");
});


test("preflight Android 13 verifica acesso ao cache privado antes do DevTools", () => {
  const smoke = fs.readFileSync(path.join(root, "scripts/android13-smoke-test.mjs"), "utf8");
  assert.ok(smoke.includes("cacheRootWritable"));
  assert.ok(smoke.includes("CACHE_ROOT_WRITABLE"));
  assert.ok(smoke.includes("cachePathDetails"));
  assert.ok(smoke.includes("dataFilesystem"));
  assert.ok(smoke.includes("run-as"));
  assert.ok(smoke.includes("!cacheRootWritable"), "cache privado inacessível deve bloquear o ensaio");
});

test("timeouts do ADB não transformam falhas funcionais em aprovação", () => {
  const installLine = script.split("\n").find(line => line.includes('adb_exec "install_test_apk"'));
  const launchLine = script.split("\n").find(line => line.includes('adb_exec "launch_test_activity"'));
  assert.ok(installLine);
  assert.ok(launchLine);
  assert.doesNotMatch(installLine, /\|\|\s*true/);
  assert.match(launchLine, /if ! adb_exec/);
  assert.match(script, /node "\$GITHUB_WORKSPACE\/scripts\/android13-smoke-test\.mjs"/);
});


test("a etapa offline exige que o WebView confirme navigator.onLine false antes de registrar aprovação", () => {
  const smoke = fs.readFileSync(path.join(root, "scripts/android13-smoke-test.mjs"), "utf8");
  const offlineAssertion = smoke.indexOf("persisted.navigatorOnline !== false");
  const offlineApproval = smoke.indexOf("record('abertura-offline-e-dados-preservados', 'APROVADO', persisted)");
  assert.ok(offlineAssertion >= 0, "o estado reportado pelo WebView deve ser verificado");
  assert.ok(offlineApproval > offlineAssertion, "o ensaio não pode aprovar offline antes de confirmar a desconexão");
  assert.ok(smoke.includes("navigatorOnline: navigator.onLine"));
  assert.ok(smoke.includes("'svc', 'wifi', 'disable'"));
  assert.ok(smoke.includes("'svc', 'data', 'disable'"));
});


test("falha de screenshot é registrada como diagnóstico indisponível sem substituir os gates funcionais", () => {
  const smoke = fs.readFileSync(path.join(root, "scripts/android13-smoke-test.mjs"), "utf8");
  assert.match(smoke, /async function captureScreen\(name\)/);
  assert.match(smoke, /attempt <= 2/);
  assert.match(smoke, /timeout: 15000/);
  assert.match(smoke, /status: 'unavailable'/);
  assert.match(smoke, /Screenshot is diagnostic evidence, not a functional acceptance gate/);
  assert.match(smoke, /!pids\.length \|\| !socketName \|\| !cacheRootWritable/);
  assert.match(smoke, /const android13PreProbeScreen = await captureScreen/);
  assert.match(smoke, /screenshot: android13PreProbeScreen/);
  assert.match(smoke, /await captureScreen\('android13-online-screen'\)/);
  assert.match(smoke, /await captureScreen\('android13-relaunch-screen'\)/);
  assert.match(smoke, /await captureScreen\('android13-offline-screen'\)/);
  for (const stage of ["online","apos-reinicio","offline"]) {
    assert.match(smoke, new RegExp("captura-tela-" + stage));
  }
});

test("capturas opcionais são registradas depois da captura e usam identificadores declarados", () => {
  const smoke = fs.readFileSync(path.join(root, "scripts/android13-smoke-test.mjs"), "utf8");
  const cases = [
    ["android13OnlineScreen", "android13-online-screen", "captura-tela-online"],
    ["android13RelaunchScreen", "android13-relaunch-screen", "captura-tela-apos-reinicio"],
    ["android13OfflineScreen", "android13-offline-screen", "captura-tela-offline"]
  ];
  for (const [variable, file, stage] of cases) {
    const capture = smoke.indexOf("const " + variable + " = await captureScreen('" + file + "')");
    const record = smoke.indexOf("record('" + stage + "'");
    assert.ok(capture >= 0, variable + " deve ser declarado");
    assert.ok(record > capture, stage + " só pode ser registrado depois da captura");
    assert.ok(smoke.includes("record('" + stage + "', " + variable + ".status === 'captured' ? 'COLETADO' : 'INDISPONIVEL', " + variable + ")"),
      stage + " deve usar o mesmo identificador declarado");
  }
});
