#!/bin/bash
# Runs tests on a desktop of their own, so the one in use is left alone.
# Usage: tests/run.sh [touch|settings|type|clipboard|size|power|network|panels]...   
# TEST_LANE=2 runs beside another run. The gesture tests need a computer that is not busy.
root=$(dirname "$(dirname "$(readlink -f "$0")")") lane=${TEST_LANE:-1}
[ $# -gt 0 ] || set -- touch settings type clipboard size power network panels
unit=SwipDesktop-test$lane
systemctl is-active -q $unit && { echo "Another test run is still going."; exit 1; }

export TEST_CONF=$(mktemp -d /tmp/SwipDesktop-test.XXXXXX) TEST_UNIT=$unit \
  TEST_SCREEN=$((11 + lane)) TEST_VNC=$((5911 + lane)) TEST_PORT=$((6080 + lane)) TEST_SHARE=$((6452 + lane)) TEST_MARIONETTE=$((2828 + lane))
trap 'sudo systemctl stop $unit-share 2>/dev/null; sudo systemctl stop $unit 2>/dev/null; rm -rf "$TEST_CONF"' EXIT
umask 077
xf=$TEST_CONF/xdg/xfce4/xfconf/xfce-perchannel-xml
# A config folder of its own as well: the panel keeps copies of its launchers there
mkdir -p "$xf" "$TEST_CONF/home" && "$root/lib/settings.sh" "$xf"
tr -dc 'A-Za-z0-9' </dev/urandom | head -c 8 > "$TEST_CONF/secret"
date +%s > "$TEST_CONF/address"
"$(command -v tigervncpasswd || command -v vncpasswd)" -f < "$TEST_CONF/secret" > "$TEST_CONF/passwd"
: > "$TEST_CONF/Xauthority"
xauth -q -f "$TEST_CONF/Xauthority" add :$TEST_SCREEN . "$(od -An -N16 -tx1 /dev/urandom | tr -d ' \n')"
sudo systemd-run -q --collect --unit=$unit --uid="$(id -u)" --gid="$(id -g)" \
  -p RuntimeDirectory=$unit -p RuntimeDirectoryMode=0700 -p WorkingDirectory="$HOME" -p TimeoutStopSec=8 \
  -E HOME="$HOME" -E USER="$USER" -E LANG="${LANG:-C.UTF-8}" -E TZ="$TZ" -E PATH="$PATH" -E SHELL=/bin/bash \
  -E TEST_CONF="$TEST_CONF" -E TEST_UNIT=$unit -E TEST_SCREEN=$TEST_SCREEN -E TEST_VNC=$TEST_VNC -E TEST_PORT=$TEST_PORT -E TEST_SHARE=$TEST_SHARE \
  -E XDG_CONFIG_HOME="$TEST_CONF/home" -E XDG_RUNTIME_DIR=/run/$unit -E XAUTHORITY="$TEST_CONF/Xauthority" \
  "$root/lib/session.sh" "$root" "$TEST_CONF" $TEST_SCREEN $TEST_VNC $TEST_PORT 560x960 || exit 1
# maximize.py is the last thing session.sh starts, but the panel can take longer
for _ in $(seq 80); do
  systemctl status $unit --no-pager -n 0 2>/dev/null | grep -q "python3 -I .*lib/maximize.py" &&
    DISPLAY=:$TEST_SCREEN XAUTHORITY=$TEST_CONF/Xauthority wmctrl -lx 2>/dev/null | grep -q xfce4-panel && break
  sleep .5
done
sleep 3

export PYTHONDONTWRITEBYTECODE=1
failed=0
for t in "$@"; do
  echo "== $t"
  case $t in touch|settings|panels) set -- "test_$t.py" ;; *) set -- test_apps.py "$t" ;; esac
  timeout 150 python3 -u "$root/tests/$1" ${2:+"$2"} || failed=1
done
exit $failed
