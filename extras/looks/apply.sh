#!/bin/bash
# Gives the web desktop the look of the distribution it runs on. Usage: apply.sh [undo]
# Not part of the normal installation. See README.md in this folder for the packages it needs.
set -e
here=$(dirname "$(readlink -f "$0")")
settings=~/.config/SwipDesktop/xdg/xfce4/xfconf/xfce-perchannel-xml
backup=$settings.before-looks

if systemctl is-active -q SwipDesktop; then echo "Stop the desktop first: swipdesktop stop"; exit 1; fi
if [ "$1" = undo ]; then
  [ -d "$backup" ] || { echo "Nothing to undo."; exit 1; }
  rm -rf "$settings" && mv "$backup" "$settings"
  echo "The old look is back."; exit
fi

. /etc/os-release
case $ID in
  kali) needs="" name=kali ;;
  ubuntu) needs="themes/Yaru-dark icons/Yaru-dark backgrounds/warty-final-ubuntu.png" name=ubuntu ;;
  fedora) needs="themes/adw-gtk3-dark icons/Papirus-Dark backgrounds/f45" name=fedora ;;
  arch|archarm) needs="themes/Materia-dark icons/Tela-circle-blue-dark backgrounds/archlinux" name=arch ;;
  *) echo "There is no look for $ID."; exit 1 ;;
esac
for f in $needs; do
  [ -e "/usr/share/$f" ] || { echo "/usr/share/$f is missing. Install the packages from extras/looks/README.md first."; exit 1; }
done

tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
mkdir "$tmp/basic"
"$here/../../lib/settings.sh" "$tmp/basic"
"$here/make.py" $name "$tmp/basic" "$tmp/new"
# adw-gtk3 has no window frame for XFCE, so we draw one
[ $name != fedora ] || "$here/frame.py" ~/.themes/SwipDesktop-Fedora/xfwm4 '#2E2E32' '#222226' '#FFFFFF' '#3584E4'
mkdir -p "$settings"
[ -d "$backup" ] || cp -a "$settings" "$backup"
cp "$tmp"/new/*.xml "$settings/"
echo "Done. Start the desktop with: swipdesktop start"
