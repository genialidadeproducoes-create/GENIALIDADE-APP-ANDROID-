#!/usr/bin/env bash
set -euo pipefail

cd "${GITHUB_WORKSPACE:?GITHUB_WORKSPACE não definido}"
: "${ANDROID_TEST_PACKAGE:?ANDROID_TEST_PACKAGE não definido}"

REPORT_DIR="${ANDROID_TEST_REPORT_DIR:-reports}"
APK="$GITHUB_WORKSPACE/android/app/build/outputs/apk/debug/app-debug.apk"
mkdir -p "$REPORT_DIR"

adb_quick() {
  timeout --signal=TERM --kill-after=2s 8s adb "$@"
}

capture_failure_diagnostics() {
  local status=$?
  if [ "$status" -ne 0 ]; then
    adb_quick logcat -d -v threadtime > "$REPORT_DIR/android-logcat-launch-failure.txt" 2>&1 || true
    adb_quick shell dumpsys activity activities > "$REPORT_DIR/android-activity-state.txt" 2>&1 || true
    adb_quick shell dumpsys activity top > "$REPORT_DIR/android-resumed-activity.txt" 2>&1 || true
    adb_quick shell dumpsys window windows > "$REPORT_DIR/android-window-state.txt" 2>&1 || true
    timeout --signal=TERM --kill-after=2s 8s adb exec-out screencap -p > "$REPORT_DIR/android13-app-screen.png" 2>/dev/null || true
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
    timeout --signal=TERM --kill-after=2s 8s adb devices -l || true
    echo
    echo "App process:"
    adb_quick shell pidof "$ANDROID_TEST_PACKAGE" || true
    echo
    echo "Resolved launcher activity:"
    cat "$REPORT_DIR/android-resolved-activity.txt" 2>/dev/null || true
  } > "$REPORT_DIR/android-launch-failure-summary.txt" 2>&1
  adb_quick shell dumpsys activity activities > "$REPORT_DIR/android-activity-state.txt" 2>&1 || true
  adb_quick shell dumpsys activity top > "$REPORT_DIR/android-resumed-activity.txt" 2>&1 || true
  adb_quick shell dumpsys window windows > "$REPORT_DIR/android-window-state.txt" 2>&1 || true
  adb_quick logcat -d -v threadtime > "$REPORT_DIR/android-logcat-launch-failure.txt" 2>&1 || true
  if timeout --signal=TERM --kill-after=2s 8s adb exec-out screencap -p > "$REPORT_DIR/android13-app-screen.png" 2>/dev/null; then
    echo "screenshot=captured" >> "$REPORT_DIR/android-launch-failure-summary.txt"
  else
    echo "screenshot=unavailable" >> "$REPORT_DIR/android-launch-failure-summary.txt"
  fi
}

restore_network() {
  adb_quick shell svc wifi enable >/dev/null 2>&1 || true
  adb_quick shell svc data enable >/dev/null 2>&1 || true
}
trap capture_failure_diagnostics ERR
trap restore_network EXIT

adb_quick devices -l > "$REPORT_DIR/android-emulator-devices.txt" 2>&1
adb_quick shell getprop ro.build.version.release > "$REPORT_DIR/android-emulator-install.txt" 2>&1
adb_quick shell getprop ro.build.version.sdk >> "$REPORT_DIR/android-emulator-install.txt" 2>&1

adb_quick install -r "$APK" > "$REPORT_DIR/android-adb-install.txt" 2>&1
cat "$REPORT_DIR/android-adb-install.txt" >> "$REPORT_DIR/android-emulator-install.txt"
grep -F "Success" "$REPORT_DIR/android-adb-install.txt"
echo "adb_install_exit_code=0" >> "$REPORT_DIR/android-emulator-install.txt"

adb_quick shell pm path "$ANDROID_TEST_PACKAGE" > "$REPORT_DIR/android-package-path.txt" 2>&1
cat "$REPORT_DIR/android-package-path.txt" >> "$REPORT_DIR/android-emulator-install.txt"
grep -F "package:" "$REPORT_DIR/android-package-path.txt"
echo "package_presence_check_exit_code=0" >> "$REPORT_DIR/android-emulator-install.txt"

adb_quick shell cmd package resolve-activity --brief -a android.intent.action.MAIN -c android.intent.category.LAUNCHER -p "$ANDROID_TEST_PACKAGE" > "$REPORT_DIR/android-resolved-activity.txt" 2>&1
cat "$REPORT_DIR/android-resolved-activity.txt"
RESOLVED_ACTIVITY="$(grep -E '^[^[:space:]]+/[^[:space:]]+$' "$REPORT_DIR/android-resolved-activity.txt" | tail -n 1 || true)"
if [ -z "$RESOLVED_ACTIVITY" ]; then
  diagnostic_failure "Package Manager não encontrou uma atividade MAIN/LAUNCHER válida para o pacote de teste."
  exit 1
fi
printf 'resolved_activity=%s\n' "$RESOLVED_ACTIVITY" >> "$REPORT_DIR/android-emulator-install.txt"

adb_quick logcat -c
# Não usar o tempo de espera do am start -W como critério de aprovação.
# O comando inicia a atividade; o teste Node confirma depois PID, socket DevTools,
# documento carregado, navegação, persistência e funcionamento offline.
if ! adb_quick shell am start -n "$RESOLVED_ACTIVITY" > "$REPORT_DIR/android-app-launch.txt" 2>&1; then
  cat "$REPORT_DIR/android-app-launch.txt"
  diagnostic_failure "O comando Android am start não conseguiu solicitar a abertura da atividade."
  exit 1
fi
cat "$REPORT_DIR/android-app-launch.txt"
echo "launch_command=success" >> "$REPORT_DIR/android-emulator-install.txt"
sleep 5
node "$GITHUB_WORKSPACE/scripts/android13-smoke-test.mjs"
adb_quick logcat -d -v threadtime > "$REPORT_DIR/android13-logcat-after.txt" 2>&1
adb_quick devices -l > "$REPORT_DIR/android-emulator-devices-after.txt" 2>&1
echo "android13_functional_smoke=passed" >> "$REPORT_DIR/android-emulator-install.txt"
cat "$REPORT_DIR/android-emulator-install.txt"
