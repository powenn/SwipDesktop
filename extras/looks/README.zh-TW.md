# 外觀

[English](README.md) | 繁體中文

這是選用的。`install.sh` 在每個系統上裝的都是一樣的基本桌面，這裡可以把它換成各發行版自己的外觀。

![Kali、Ubuntu、Fedora 和 Arch](../../docs/images/looks.png)

先裝你的系統需要的套件，Kali 不用裝：

    # Ubuntu
    sudo apt install --no-install-recommends yaru-theme-gtk yaru-theme-icon ubuntu-wallpapers fonts-ubuntu
    # Fedora
    sudo dnf install --setopt=install_weak_deps=False adw-gtk3-theme papirus-icon-theme-dark f45-backgrounds-base
    # Arch
    sudo pacman -S --needed materia-gtk-theme tela-circle-icon-theme-blue archlinux-wallpaper

然後在專案資料夾裡執行：

    swipdesktop stop
    extras/looks/apply.sh
    swipdesktop start

這會換掉網頁桌面的設定，包括你自己改過的面板。舊設定會留著，執行 `extras/looks/apply.sh undo` 就能還原。

Kali 只有面板會變：選單按鈕換成 Kali 標誌，開啟的視窗只顯示圖示、不顯示文字。
