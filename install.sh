#!/bin/bash
# Installs what SwipDesktop needs on Debian, Kali, Ubuntu, Fedora or Arch and links the command. Safe to run again.
set -e
cd "$(dirname "$(readlink -f "$0")")"

[ "$(id -u)" -ne 0 ] || { echo "Run this as your normal user, not as root."; exit 1; }
command -v systemd-run >/dev/null || { echo "This needs a system with systemd."; exit 1; }

# Recommended extras stay out: they bring a login screen and NetworkManager, which can break the network
# in a container. Nothing that is already installed may be removed.
if command -v apt-get >/dev/null; then
  packages="xfce4 xfce4-terminal dbus xauth curl openssl procps
    tigervnc-standalone-server tigervnc-tools websockify wmctrl qrencode
    fonts-noto-cjk fonts-cantarell fonts-firacode librsvg2-common"
  sudo apt-get update -q
  if apt-cache show kali-themes-common >/dev/null 2>&1; then
    packages="$packages kali-themes-common"
  else
    packages="$packages arc-theme adwaita-icon-theme"
  fi
  sudo apt-get install --no-install-recommends --no-remove $packages
elif command -v dnf >/dev/null; then
  sudo dnf install --setopt=install_weak_deps=False \
    xfce4-session xfce4-panel xfce4-settings xfce4-terminal xfce4-appfinder xfconf xfdesktop xfwm4 Thunar \
    dbus-daemon xorg-x11-xauth curl openssl procps-ng \
    /usr/bin/Xvnc /usr/bin/vncpasswd python3-websockify wmctrl qrencode \
    google-noto-sans-cjk-vf-fonts abattis-cantarell-fonts fira-code-fonts arc-theme adwaita-icon-theme
elif command -v pacman >/dev/null; then
  # -u as well: Arch does not support installing new packages into an outdated system
  sudo pacman -Syu --needed \
    xfce4-session xfce4-panel xfce4-settings xfce4-terminal xfce4-appfinder xfconf xfdesktop xfwm4 thunar \
    dbus xorg-xauth curl openssl procps-ng tigervnc python wmctrl qrencode \
    noto-fonts-cjk cantarell-fonts ttf-fira-code adwaita-icon-theme gnome-themes-extra
else
  echo "This needs apt, dnf or pacman. For other systems see docs/desktop.md."; exit 1
fi

# Arch has no package for websockify. It is plain Python, so its folder is all we need (see lib/server.py).
if ! python3 -Ic 'import websockify' 2>/dev/null; then
  extra=~/.local/share/SwipDesktop
  tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
  curl -sSfL -o "$tmp/w.tgz" https://files.pythonhosted.org/packages/f7/9e/fa7b6322fe22a02cf34256cbe300a9468533038b1262c7960119a787b595/websockify-0.13.0.tar.gz
  echo "9969731116653226c4c499a8a50712c8f3f7c105c615ead7ebc6ae781f0ba954  $tmp/w.tgz" | sha256sum -c --quiet
  tar xzf "$tmp/w.tgz" -C "$tmp"
  mkdir -p "$extra" && rm -rf "$extra/websockify" && cp -r "$tmp"/websockify-*/websockify "$extra/"
fi

# -s and not -e: an interrupted install can leave an empty file
if [ ! -s ~/.xsession ]; then
  printf '#!/bin/sh\nexec startxfce4\n' > ~/.xsession
  chmod 755 ~/.xsession
fi

mkdir -p ~/.local/bin
ln -sfn "$PWD/bin/swipdesktop" ~/.local/bin/swipdesktop
mkdir -p ~/.local/share/bash-completion/completions
ln -sfn "$PWD/completions/swipdesktop.bash" ~/.local/share/bash-completion/completions/swipdesktop
case ":$PATH:" in
  *":$HOME/.local/bin:"*) echo "Done. Start it with: swipdesktop start" ;;
  *) echo "Done. Open a new terminal, then run: swipdesktop start" ;;
esac
