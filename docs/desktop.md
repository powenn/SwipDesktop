# How the desktop is set up

English | [繁體中文](desktop.zh-TW.md)

Normally you just run `install.sh` and never need this page. It is here for when you want to know what the installer did, change the desktop, or rebuild the same Kali container.

Everything below was done in a Kali container in SwipTerm. Other distributions have not been tried. On those you will have to find the matching package names yourself, and probably a different theme.

## Packages

    sudo apt install --no-install-recommends \
      xfce4 xfce4-terminal dbus xauth curl openssl \
      tigervnc-standalone-server tigervnc-tools websockify devilspie2 \
      fonts-noto-cjk kali-themes-common fonts-cantarell fonts-firacode

Keep `--no-install-recommends`. Without it apt also installs a login screen and NetworkManager, which can break the container's network.

Do not install `kali-themes`, `kali-defaults` or `kali-desktop-xfce`. The first two change the xrdp configuration and the last one brings in LightDM and NetworkManager. `kali-themes-common` is enough for the looks.

To view pictures and PDFs, add `ristretto` and `atril`, plus `tumbler` for thumbnails:

    sudo apt install --no-install-recommends ristretto atril tumbler

`atril` brings quite a few packages, about 360 MB in total. Clicking a file then opens it in the right one.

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

The originals are in `config/xfconf`. Transparency and window shadows are off to save CPU. Windows open maximized because of the rule in `config/devilspie2/maximize.lua`.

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
