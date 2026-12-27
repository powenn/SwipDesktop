#!/bin/bash
# Installs what SwipDesktop needs on Debian or Kali and links the command. Safe to run again.
set -e
cd "$(dirname "$(readlink -f "$0")")"

[ "$(id -u)" -ne 0 ] || { echo "Run this as your normal user, not as root."; exit 1; }
command -v apt-get >/dev/null && command -v systemd-run >/dev/null || { echo "This needs Debian or Kali with systemd."; exit 1; }

packages="xfce4 xfce4-terminal dbus xauth curl openssl
  tigervnc-standalone-server tigervnc-tools websockify devilspie2 wmctrl qrencode fonts-noto-cjk"
sudo apt-get update -q
if apt-cache show kali-themes-common >/dev/null 2>&1; then
  packages="$packages kali-themes-common fonts-cantarell fonts-firacode"
fi
# --no-remove: stop instead of removing anything that is already installed
sudo apt-get install --no-install-recommends --no-remove $packages

if [ ! -e ~/.xsession ]; then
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
