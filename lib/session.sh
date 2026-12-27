#!/bin/bash
# The desktop itself: VNC server, web server and XFCE. Started by bin/swipdesktop through systemd.
# Usage: session.sh <root> <config dir> <display> <VNC port> <web port> <geometry>
root=$1 conf=$2 display=$3 vnc=$4 port=$5 geometry=$6

unset WAYLAND_DISPLAY SESSION_MANAGER
export NO_AT_BRIDGE=1 GTK_A11Y=none

# -accessx: five quick Shift presses must not switch on sticky keys
Xtigervnc ":$display" -geometry "$geometry" -depth 24 -localhost -rfbport "$vnc" \
  -SecurityTypes VncAuth -PasswordFile "$conf/passwd" -auth "$XAUTHORITY" -nolisten tcp \
  -FrameRate 30 -accessx -desktop SwipDesktop &
for _ in $(seq 100); do [ -S "/tmp/.X11-unix/X$display" ] && break; sleep .1; done
# A new address for every start, so a browser never mixes cached files from an older version.
www=$XDG_RUNTIME_DIR/www
mkdir -p "$www" && ln -sfn "$root/web" "$www/$(cat "$conf/address")"
websockify --web "$www" "127.0.0.1:$port" "127.0.0.1:$vnc" &
export DISPLAY=:$display

# Start the settings daemon ourselves with private XFCE settings; startxfce4 would
# otherwise point it at ~/.config, which belongs to the normal desktop.
exec dbus-run-session -- bash -c '
  XDG_CONFIG_HOME=$2 /usr/lib/*/xfce4/xfconf/xfconfd &
  for _ in $(seq 50); do xfconf-query -l >/dev/null 2>&1 && break; sleep .1; done
  (sleep 4; exec devilspie2 --folder "$1/config/devilspie2") >/dev/null 2>&1 &
  exec "$HOME/.xsession"' _ "$root" "$conf/xdg"
