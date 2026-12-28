#!/bin/bash
# Copies the XFCE settings from config/xfconf that are not in <folder> yet. Usage: settings.sh <folder>
# They are made for Kali; on other systems the looks that are missing are swapped for ones install.sh brings.
from=$(dirname "$(dirname "$(readlink -f "$0")")")/config/xfconf share=/usr/share swap=()
if [ -d $share/themes/Kali-Dark ]; then :
elif [ -d $share/themes/Arc-Dark ]; then swap+=(-e 's/"Kali-Dark"/"Arc-Dark"/')
else swap+=(-e '/"ThemeName"/s/"Kali-Dark"/"Adwaita-dark"/' -e 's/"Kali-Dark"/"Default"/'); fi
[ -d $share/icons/Flat-Remix-Blue-Dark ] || swap+=(-e 's/"Flat-Remix-Blue-Dark"/"Adwaita"/')
if [ ! -e $share/backgrounds/kali/kali-cubes-16x9.jpg ]; then
  for picture in $share/backgrounds/xfce/*.{jpg,png,svg}; do [ -e "$picture" ] && break; done
  swap+=(-e "s#$share/backgrounds/kali/kali-cubes-16x9.jpg#$picture#")
fi
# Only Debian and Kali call it firefox-esr
if ! command -v firefox-esr >/dev/null && ! grep -qsE '^ID=(debian|kali)$' /etc/os-release; then
  entry=firefox.desktop
  [ -e $share/applications/org.mozilla.firefox.desktop ] && entry=org.mozilla.firefox.desktop
  swap+=(-e "s/\"firefox-esr.desktop\"/\"$entry\"/" -e 's/"firefox-esr"/"firefox"/')
fi
for f in "$from"/*.xml; do
  [ -e "$1/${f##*/}" ] || sed -e '' "${swap[@]}" "$f" > "$1/${f##*/}"
done
