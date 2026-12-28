# Looks

English | [繁體中文](README.zh-TW.md)

Optional. `install.sh` gives every system the same plain desktop. This gives it the look of the distribution it runs on.

![Kali, Ubuntu, Fedora and Arch](../../docs/images/looks.png)

Install the packages for your system. Kali needs none.

    # Ubuntu
    sudo apt install --no-install-recommends yaru-theme-gtk yaru-theme-icon ubuntu-wallpapers fonts-ubuntu
    # Fedora
    sudo dnf install --setopt=install_weak_deps=False adw-gtk3-theme papirus-icon-theme-dark f45-backgrounds-base
    # Arch
    sudo pacman -S --needed materia-gtk-theme tela-circle-icon-theme-blue archlinux-wallpaper

Then, from the project folder:

    swipdesktop stop
    extras/looks/apply.sh
    swipdesktop start

This replaces the settings of the web desktop, including changes you made to its panel. The old ones are kept, and `extras/looks/apply.sh undo` brings them back.

On Kali only the panel changes: the menu button is the Kali logo and open windows are shown as icons without text.
