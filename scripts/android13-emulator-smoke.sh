#!/usr/bin/env bash
set -euo pipefail

cd "${GITHUB_WORKSPACE:?GITHUB_WORKSPACE não definido}"
: "${ANDROID_TEST_PACKAGE:?ANDROID_TEST_PACKAGE não definido}"

REPORT_DIR="${ANDROID_TEST_REPORT_DIR:-reports}"
APK="$GITHUB_WORKSPACE/android/app/build/outputs/apk/debug/app-debug.apk"
mkdir -p "$REPORT_DIR"
printf 'operation\ttimeout_seconds\tduration_seconds\texit_code\n' > "$REPORT_DIR/android-adb-operations.tsv"

adb_exec() {
  local label="$1"
  local limit_seconds="$2"
  shift 2
  local started_at ended_at elapsed status
  started_at="$(date +%s)"
  if timeout --signal=TERM --kill-after=3s "${limit_seconds}s" adb "$@"; then
    status=0
  else
    status=$?
  fi
  ended_at="$(date +%s)"
  elapsed=$((ended_at - started_at))
  printf '%s\t%s\t%s\t%s\n' "$label" "$limit_seconds" "$elapsed" "$status" >> "$REPORT_DIR/android-adb-operations.tsv"
  printf 'ADB %s: %ss (limite %ss), exit=%s\n' "$label" "$elapsed" "$limit_seconds" "$status" >&2
  return "$status"
}

# Aguarda o transporte ADB ficar realmente utilizável. O estado "offline"
# não pode avançar para instalação ou para a sonda DevTools.
wait_for_adb_device() {
  local serial="${ANDROID_SERIAL:-emulator-5554}"
  local deadline=$((SECONDS + 120))
  local restarted=0
  local state=""
  adb_exec "start_adb_server" 20 start-server >/dev/null 2>&1 || true
  while [ "$SECONDS" -lt "$deadline" ]; do
    state="$(adb_exec "read_adb_device_state" 8 -s "$serial" get-state 2>/dev/null | tr -d '\r' || true)"
    if [ "$state" = "device" ]; then
      printf 'serial=%s\nstate=%s\nwaited_seconds=%s\n' "$serial" "$state" "$((120 - (deadline - SECONDS)))" > "$REPORT_DIR/android-adb-readiness.txt"
      return 0
    fi
    if [ "$restarted" -eq 0 ] && [ "$((deadline - SECONDS))" -le 90 ]; then
      adb_exec "reconnect_offline" 20 reconnect offline >/dev/null 2>&1 || true
      adb_exec "stop_adb_server" 20 kill-server >/dev/null 2>&1 || true
      adb_exec "start_adb_server" 20 start-server >/dev/null 2>&1 || true
      restarted=1
    fi
    sleep 2
  done
  {
    echo "serial=$serial"
    echo "last_state=${state:-unavailable}"
    echo "devices:"
    adb_exec "devices_after_readiness_timeout" 20 devices -l || true
  } > "$REPORT_DIR/android-adb-readiness.txt" 2>&1
  echo "ADB não estabilizou em estado 'device' para $serial dentro de 120 segundos." >&2
  return 1
}

capture_failure_diagnostics() {
  local status=$?
  if [ "$status" -ne 0 ]; then
    adb_exec "failure_logcat" 45 logcat -d -v threadtime > "$REPORT_DIR/android-logcat-launch-failure.txt" 2>&1 || true
    adb_exec "failure_activity_dump" 30 shell dumpsys activity activities > "$REPORT_DIR/android-activity-state.txt" 2>&1 || true
    adb_exec "failure_top_activity_dump" 30 shell dumpsys activity top > "$REPORT_DIR/android-resumed-activity.txt" 2>&1 || true
    adb_exec "failure_window_dump" 30 shell dumpsys window windows > "$REPORT_DIR/android-window-state.txt" 2>&1 || true
    adb_exec "failure_screenshot" 30 exec-out screencap -p > "$REPORT_DIR/android13-app-screen.png" 2>/dev/null || true
  fi
  return "$status"
}
diagnostic_failure() {
  local message="$1"
  echo "$message" >&2
  {
    echo "reason=$message"
    echo "captured_at_utc=$(date -u +%Y-%m-%dT%H:%M:%SZ)"
    echo "package=$ANDROID_TEST_PACKAGE"
    echo
    echo "ADB devices:"
    adb_exec "failure_devices" 20 devices -l || true
    echo
    echo "App process:"
    adb_exec "failure_app_pid" 20 shell pidof "$ANDROID_TEST_PACKAGE" || true
    echo
    echo "Resolved launcher activity:"
    cat "$REPORT_DIR/android-resolved-activity.txt" 2>/dev/null || true
  } > "$REPORT_DIR/android-launch-failure-summary.txt" 2>&1
  adb_exec "failure_activity_dump" 30 shell dumpsys activity activities > "$REPORT_DIR/android-activity-state.txt" 2>&1 || true
  adb_exec "failure_top_activity_dump" 30 shell dumpsys activity top > "$REPORT_DIR/android-resumed-activity.txt" 2>&1 || true
  adb_exec "failure_window_dump" 30 shell dumpsys window windows > "$REPORT_DIR/android-window-state.txt" 2>&1 || true
  adb_exec "failure_logcat" 45 logcat -d -v threadtime > "$REPORT_DIR/android-logcat-launch-failure.txt" 2>&1 || true
  if adb_exec "failure_screenshot" 30 exec-out screencap -p > "$REPORT_DIR/android13-app-screen.png" 2>/dev/null; then
    echo "screenshot=captured" >> "$REPORT_DIR/android-launch-failure-summary.txt"
  else
    echo "screenshot=unavailable" >> "$REPORT_DIR/android-launch-failure-summary.txt"
  fi
}

restore_network() {
  adb_exec "restore_wifi" 20 shell svc wifi enable >/dev/null 2>&1 || true
  adb_exec "restore_mobile_data" 20 shell svc data enable >/dev/null 2>&1 || true
}
trap capture_failure_diagnostics ERR
trap restore_network EXIT

adb_exec "devices_before_test" 20 devices -l > "$REPORT_DIR/android-emulator-devices.txt" 2>&1
wait_for_adb_device

# O primeiro boot frio do AVD API 33 pode deixar Play Services e o system_server
# ocupados mesmo depois de o runner sinalizar que o emulador está disponível.
# Aguarda boot completo e estabilização antes de instalar/iniciar o WebView.
BOOT_DEADLINE=$((SECONDS + 180))
while [ "$(adb_exec "read_boot_completed" 15 shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" != "1" ]; do
  if [ "$SECONDS" -ge "$BOOT_DEADLINE" ]; then
    diagnostic_failure "Android 13 não concluiu sys.boot_completed dentro de 180 segundos."
    exit 1
  fi
  sleep 2
done
while [ "$(adb_exec "read_boot_animation" 15 shell getprop init.svc.bootanim 2>/dev/null | tr -d '\r')" = "running" ]; do
  if [ "$SECONDS" -ge "$BOOT_DEADLINE" ]; then
    diagnostic_failure "Animação de boot do Android 13 não terminou dentro do limite."
    exit 1
  fi
  sleep 2
done
# Janela de estabilização do AVD Google APIs. A execução anterior confirmou
# instalação do APK e abertura do processo, mas registrou ANRs em serviços do
# sistema/Google e travamento da System UI durante a inicialização do WebView.
# Aumentamos a reserva de RAM na configuração do AVD e aguardamos 45s antes
# de iniciar a aplicação para reduzir contenção no primeiro boot frio.
sleep 45
adb_exec "write_boot_completed" 15 shell getprop sys.boot_completed > "$REPORT_DIR/android-boot-completed.txt" 2>&1
adb_exec "write_boot_animation" 15 shell getprop init.svc.bootanim >> "$REPORT_DIR/android-boot-completed.txt" 2>&1
adb_exec "google_play_services_pid" 15 shell pidof com.google.android.gms >> "$REPORT_DIR/android-boot-completed.txt" 2>&1 || true
adb_exec "read_android_release" 20 shell getprop ro.build.version.release > "$REPORT_DIR/android-emulator-install.txt" 2>&1
adb_exec "read_android_api_level" 20 shell getprop ro.build.version.sdk >> "$REPORT_DIR/android-emulator-install.txt" 2>&1
adb_exec "capture_emulator_fingerprint" 20 shell getprop ro.build.fingerprint > "$REPORT_DIR/android-emulator-build.txt" 2>&1
adb_exec "capture_webview_provider" 30 shell dumpsys webviewupdate > "$REPORT_DIR/android-webview-provider.txt" 2>&1
cat "$REPORT_DIR/android-webview-provider.txt" >> "$REPORT_DIR/android-emulator-install.txt"

adb_exec "install_test_apk" 120 install -r "$APK" > "$REPORT_DIR/android-adb-install.txt" 2>&1
cat "$REPORT_DIR/android-adb-install.txt" >> "$REPORT_DIR/android-emulator-install.txt"
grep -F "Success" "$REPORT_DIR/android-adb-install.txt"
echo "adb_install_exit_code=0" >> "$REPORT_DIR/android-emulator-install.txt"

adb_exec "verify_package_presence" 30 shell pm path "$ANDROID_TEST_PACKAGE" > "$REPORT_DIR/android-package-path.txt" 2>&1
cat "$REPORT_DIR/android-package-path.txt" >> "$REPORT_DIR/android-emulator-install.txt"
grep -F "package:" "$REPORT_DIR/android-package-path.txt"
echo "package_presence_check_exit_code=0" >> "$REPORT_DIR/android-emulator-install.txt"

adb_exec "resolve_launcher_activity" 30 shell cmd package resolve-activity --brief -a android.intent.action.MAIN -c android.intent.category.LAUNCHER "$ANDROID_TEST_PACKAGE" > "$REPORT_DIR/android-resolved-activity.txt" 2>&1
cat "$REPORT_DIR/android-resolved-activity.txt"
RESOLVED_ACTIVITY="$(grep -E '^[^[:space:]]+/[^[:space:]]+$' "$REPORT_DIR/android-resolved-activity.txt" | tail -n 1 || true)"
if [ -z "$RESOLVED_ACTIVITY" ]; then
  diagnostic_failure "Package Manager não encontrou uma atividade MAIN/LAUNCHER válida para o pacote de teste."
  exit 1
fi
printf 'resolved_activity=%s\n' "$RESOLVED_ACTIVITY" >> "$REPORT_DIR/android-emulator-install.txt"

adb_exec "clear_logcat" 30 logcat -c
# Não usar o tempo de espera do am start -W como critério de aprovação.
# O comando inicia a atividade; o teste Node confirma depois PID, socket DevTools,
# documento carregado, navegação, persistência e funcionamento offline.
if ! adb_exec "launch_test_activity" 60 shell am start -n "$RESOLVED_ACTIVITY" > "$REPORT_DIR/android-app-launch.txt" 2>&1; then
  cat "$REPORT_DIR/android-app-launch.txt"
  diagnostic_failure "O comando Android am start não conseguiu solicitar a abertura da atividade."
  exit 1
fi
cat "$REPORT_DIR/android-app-launch.txt"
echo "launch_command=success" >> "$REPORT_DIR/android-emulator-install.txt"
sleep 5
node "$GITHUB_WORKSPACE/scripts/android13-smoke-test.mjs"
adb_exec "collect_success_logcat" 60 logcat -d -v threadtime > "$REPORT_DIR/android13-logcat-after.txt" 2>&1
adb_exec "devices_after_test" 20 devices -l > "$REPORT_DIR/android-emulator-devices-after.txt" 2>&1
echo "android13_functional_smoke=passed" >> "$REPORT_DIR/android-emulator-install.txt"
cat "$REPORT_DIR/android-emulator-install.txt"
