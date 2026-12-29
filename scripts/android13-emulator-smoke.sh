#!/usr/bin/env bash
set -euo pipefail

cd "${GITHUB_WORKSPACE:?GITHUB_WORKSPACE não definido}"
: "${ANDROID_TEST_PACKAGE:?ANDROID_TEST_PACKAGE não definido}"

REPORT_DIR="${ANDROID_TEST_REPORT_DIR:-reports}"
APK="$GITHUB_WORKSPACE/android/app/build/outputs/apk/debug/app-debug.apk"
mkdir -p "$REPORT_DIR"

capture_failure_diagnostics() {
  local status=$?
  if [ "$status" -ne 0 ]; then
    adb logcat -d -v threadtime > "$REPORT_DIR/android-logcat-launch-failure.txt" 2>&1 || true
    adb shell dumpsys activity activities > "$REPORT_DIR/android-activity-state.txt" 2>&1 || true
    adb shell dumpsys window windows > "$REPORT_DIR/android-window-state.txt" 2>&1 || true
  fi
  return "$status"
}
restore_network() {
  adb shell svc wifi enable >/dev/null 2>&1 || true
  adb shell svc data enable >/dev/null 2>&1 || true
}
trap capture_failure_diagnostics ERR
trap restore_network EXIT

adb devices -l > "$REPORT_DIR/android-emulator-devices.txt" 2>&1
adb shell getprop ro.build.version.release > "$REPORT_DIR/android-emulator-install.txt" 2>&1
adb shell getprop ro.build.version.sdk >> "$REPORT_DIR/android-emulator-install.txt" 2>&1

adb install -r "$APK" > "$REPORT_DIR/android-adb-install.txt" 2>&1
cat "$REPORT_DIR/android-adb-install.txt" >> "$REPORT_DIR/android-emulator-install.txt"
grep -F "Success" "$REPORT_DIR/android-adb-install.txt"
echo "adb_install_exit_code=0" >> "$REPORT_DIR/android-emulator-install.txt"

adb shell pm path "$ANDROID_TEST_PACKAGE" > "$REPORT_DIR/android-package-path.txt" 2>&1
cat "$REPORT_DIR/android-package-path.txt" >> "$REPORT_DIR/android-emulator-install.txt"
grep -F "package:" "$REPORT_DIR/android-package-path.txt"
echo "package_presence_check_exit_code=0" >> "$REPORT_DIR/android-emulator-install.txt"

adb shell cmd package resolve-activity --brief -a android.intent.action.MAIN -c android.intent.category.LAUNCHER "$ANDROID_TEST_PACKAGE" > "$REPORT_DIR/android-resolved-activity.txt" 2>&1
cat "$REPORT_DIR/android-resolved-activity.txt"
if ! grep -q '/' "$REPORT_DIR/android-resolved-activity.txt"; then
  echo "ERRO: Package Manager não encontrou uma atividade MAIN/LAUNCHER para o pacote de teste."
  exit 1
fi

adb logcat -c
if ! adb shell am start -W -n "$ANDROID_TEST_PACKAGE/.MainActivity" > "$REPORT_DIR/android-app-launch.txt" 2>&1; then
  cat "$REPORT_DIR/android-app-launch.txt"
  exit 1
fi
cat "$REPORT_DIR/android-app-launch.txt"
if ! grep -q 'Status: ok' "$REPORT_DIR/android-app-launch.txt"; then
  echo "ERRO: am start explícito não confirmou Status: ok."
  exit 1
fi

echo "app_launch_status=ok" >> "$REPORT_DIR/android-emulator-install.txt"
sleep 5
node "$GITHUB_WORKSPACE/scripts/android13-smoke-test.mjs"
adb logcat -d -v threadtime > "$REPORT_DIR/android13-logcat-after.txt" 2>&1
adb devices -l > "$REPORT_DIR/android-emulator-devices-after.txt" 2>&1
echo "android13_functional_smoke=passed" >> "$REPORT_DIR/android-emulator-install.txt"
cat "$REPORT_DIR/android-emulator-install.txt"
