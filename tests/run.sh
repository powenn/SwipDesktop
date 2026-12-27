#!/bin/bash
# Runs tests on a desktop of their own, so the one in use is left alone.
# Usage: tests/run.sh [touch|settings|type|clipboard|size|power]...   (all of them if left out)
# "test_apps.py network" is not included, because sharing only works with the running desktop.
root=$(dirname "$(dirname "$(readlink -f "$0")")") unit=SwipDesktop-test
[ $# -gt 0 ] || set -- touch settings type clipboard size power
systemctl is-active -q $unit && { echo "Another test run is still going."; exit 1; }

export TEST_CONF=$(mktemp -d /tmp/SwipDesktop-test.XXXXXX) TEST_SCREEN=12 TEST_VNC=5912 TEST_PORT=6081
trap 'sudo systemctl stop $unit 2>/dev/null; rm -rf "$TEST_CONF"' EXIT
umask 077
xf=$TEST_CONF/xdg/xfce4/xfconf/xfce-perchannel-xml
mkdir -p "$xf" && cp "$root"/config/xfconf/*.xml "$xf/"
printf testpass > "$TEST_CONF/secret"
date +%s > "$TEST_CONF/address"
tigervncpasswd -f < "$TEST_CONF/secret" > "$TEST_CONF/passwd"
: > "$TEST_CONF/Xauthority"
xauth -q -f "$TEST_CONF/Xauthority" add :$TEST_SCREEN . "$(od -An -N16 -tx1 /dev/urandom | tr -d ' \n')"
sudo systemd-run -q --collect --unit=$unit --uid="$(id -u)" --gid="$(id -g)" \
  -p RuntimeDirectory=$unit -p RuntimeDirectoryMode=0700 -p WorkingDirectory="$HOME" -p TimeoutStopSec=8 \
  -E HOME="$HOME" -E USER="$USER" -E LANG="${LANG:-C.UTF-8}" -E TZ="$TZ" -E PATH="$PATH" -E SHELL=/bin/bash \
  -E XDG_RUNTIME_DIR=/run/$unit -E XAUTHORITY="$TEST_CONF/Xauthority" \
  "$root/lib/session.sh" "$root" "$TEST_CONF" $TEST_SCREEN $TEST_VNC $TEST_PORT 560x960 || exit 1
# devilspie2 is the last thing session.sh starts
for _ in $(seq 80); do systemctl status $unit --no-pager -n 0 2>/dev/null | grep -q "devilspie2 --folder" && break; sleep .5; done
sleep 4

export PYTHONDONTWRITEBYTECODE=1
failed=0
for t in "$@"; do
  echo "== $t"
  case $t in touch|settings) set -- "test_$t.py" ;; *) set -- test_apps.py "$t" ;; esac
  timeout 150 python3 -u "$root/tests/$1" ${2:+"$2"} || failed=1
done
exit $failed
