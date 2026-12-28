# How the desktop is set up

English | [繁體中文](desktop.zh-TW.md)

Normally you just run `install.sh` and never need this page. It is here for when you want to know what the installer did, change the desktop, or rebuild the same Kali container.

Everything below was done in a Kali container in SwipTerm. What is different on Ubuntu, Fedora and Arch is in the sections below.

## Packages

    sudo apt install --no-install-recommends \
      xfce4 xfce4-terminal dbus xauth curl openssl \
      tigervnc-standalone-server tigervnc-tools websockify wmctrl qrencode \
      fonts-noto-cjk kali-themes-common fonts-cantarell fonts-firacode librsvg2-common

Keep `--no-install-recommends`. Without it apt also installs a login screen and NetworkManager, which can break the container's network.

Do not install `kali-themes`, `kali-defaults` or `kali-desktop-xfce`. The first two change the xrdp configuration and the last one brings in LightDM and NetworkManager. `kali-themes-common` is enough for the looks.

To view pictures and PDFs, add `ristretto` and `atril`, plus `tumbler` for thumbnails:

    sudo apt install --no-install-recommends ristretto atril tumbler

`atril` brings quite a few packages, about 360 MB in total. Clicking a file then opens it in the right one.

## Ubuntu

The packages are the same, with `arc-theme adwaita-icon-theme` in place of `kali-themes-common`.

Ubuntu's own `firefox` package is a snap, which may not run in a container. Mozilla has a normal one:

    sudo install -d -m 0755 /etc/apt/keyrings
    curl -fsSL https://packages.mozilla.org/apt/repo-signing-key.gpg | sudo tee /etc/apt/keyrings/packages.mozilla.org.asc >/dev/null
    echo "deb [signed-by=/etc/apt/keyrings/packages.mozilla.org.asc] https://packages.mozilla.org/apt mozilla main" | sudo tee /etc/apt/sources.list.d/mozilla.list
    printf 'Package: *\nPin: origin packages.mozilla.org\nPin-Priority: 1000\n' | sudo tee /etc/apt/preferences.d/mozilla
    sudo apt update && sudo apt install --no-install-recommends firefox

## Fedora

    sudo dnf install --setopt=install_weak_deps=False \
      xfce4-session xfce4-panel xfce4-settings xfce4-terminal xfce4-appfinder xfconf xfdesktop xfwm4 Thunar \
      dbus-daemon xorg-x11-xauth curl openssl procps-ng \
      /usr/bin/Xvnc /usr/bin/vncpasswd python3-websockify wmctrl qrencode \
      google-noto-sans-cjk-vf-fonts abattis-cantarell-fonts fira-code-fonts arc-theme adwaita-icon-theme

`install_weak_deps=False` does the same as `--no-install-recommends` above. For the browser, add `firefox`.

The Kali theme does not exist here, so `lib/settings.sh` picks Arc-Dark, the Adwaita icons and an XFCE wallpaper. It does that on every system without the Kali theme.

## Arch

    sudo pacman -Syu --needed \
      xfce4-session xfce4-panel xfce4-settings xfce4-terminal xfce4-appfinder xfconf xfdesktop xfwm4 thunar \
      dbus xorg-xauth curl openssl procps-ng tigervnc python wmctrl qrencode \
      noto-fonts-cjk cantarell-fonts ttf-fira-code adwaita-icon-theme gnome-themes-extra

There is no package for websockify, so `install.sh` downloads a fixed version from PyPI, checks it and puts it in `~/.local/share/SwipDesktop`. There is none for Arc-Dark either, so the desktop uses Adwaita-dark. For the browser, add `firefox`.

## What happens at start

`swipdesktop start` makes a new password and has systemd run `lib/session.sh`. That opens an invisible screen, `:11`, with TigerVNC, starts `lib/server.py` to serve the page, and then runs `~/.xsession` to bring up XFCE.

VNC uses port 5911 and the page uses 6080. Both can only be reached from the same machine.

If the desktop does not appear, look at `swipdesktop log`.

## Changing the looks

Change things on the desktop itself, as in any XFCE. The settings are kept in `~/.config/SwipDesktop/xdg` and leave `~/.config/xfce4` alone, so an RDP desktop keeps its own look. Only the program icons on the panel are shared.

To go back to the original settings:

    swipdesktop stop
    swipdesktop reset
    swipdesktop start

The originals are in `config/xfconf`. Transparency and window shadows are off to save CPU. Windows open maximized because of the rule in `lib/maximize.py`.

Terminal, Files, Firefox and All apps in the menu simply send Super+1 to Super+4. To open something else, change the keyboard shortcuts in XFCE.

## The Kali prompt

The two-line prompt comes from `kali-defaults`. Take the files out of the package instead of installing it:

    sudo apt install --no-install-recommends zsh zsh-autosuggestions zsh-syntax-highlighting bash-completion
    cd "$(mktemp -d)"
    apt-get download kali-defaults
    dpkg-deb -x kali-defaults_*.deb x
    cp ~/.bashrc ~/.bashrc.bak
    cp x/usr/share/kali-defaults/etc/skel/.bashrc ~/.bashrc
    cp x/etc/skel/.zshrc x/etc/skel/.zprofile ~/

`john` and a few others live in `/usr/sbin`, which is not in a normal user's `PATH`. Add it:

    echo 'PATH="$PATH:/usr/sbin"' | tee -a ~/.bashrc >> ~/.zshrc

To make zsh your default shell, run `chsh -s /usr/bin/zsh`.

## RDP as well

SwipDesktop does not need RDP. If you also want to connect with Windows App:

    sudo apt install --no-install-recommends xrdp xorgxrdp
    sudo sed -i 's#^port=3389$#port=tcp://.:3389#' /etc/xrdp/xrdp.ini
    sudo sed -i 's/^AllowRootLogin=true/AllowRootLogin=false/' /etc/xrdp/sesman.ini
    sudo adduser xrdp ssl-cert
    sudo systemctl enable --now xrdp-sesman xrdp
    swipterm port forward 3389

The first `sed` makes xrdp accept local connections only.

SwipTerm sets `WAYLAND_DISPLAY`, but its Wayland only exchanges the clipboard, and programs that try to open a window there fail. So `~/.xsession` has to unset it first:

    #!/bin/sh
    unset WAYLAND_DISPLAY
    export XDG_SESSION_TYPE=x11 GDK_BACKEND=x11
    exec startxfce4

Then run `chmod 755 ~/.xsession`. Log in with your normal Linux user and password.

Do not run RDP and SwipDesktop at the same time. The phone does not have the memory for two desktops.
