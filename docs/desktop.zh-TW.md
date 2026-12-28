# 桌面是怎麼設定的

[English](desktop.md) | 繁體中文

一般情況執行 `install.sh` 就好，不用看這份。想知道它做了什麼、想改桌面，或是要重建一個一樣的 Kali 容器時再看。

以下都是在 SwipTerm 的 Kali 容器裡做的，Ubuntu、Fedora 和 Arch 不一樣的地方寫在後面幾節。

## 安裝的套件

    sudo apt install --no-install-recommends \
      xfce4 xfce4-terminal dbus xauth curl openssl \
      tigervnc-standalone-server tigervnc-tools websockify wmctrl qrencode \
      fonts-noto-cjk kali-themes-common fonts-cantarell fonts-firacode librsvg2-common

`--no-install-recommends` 不能省。少了它，apt 會順便裝上登入畫面和 NetworkManager，容器的網路可能因此出問題。

不要裝 `kali-themes`、`kali-defaults` 或 `kali-desktop-xfce`。前兩個會改掉 xrdp 的設定，最後一個會帶進 LightDM 和 NetworkManager。只要外觀的話，`kali-themes-common` 就夠了。

看圖片用 `ristretto`，看 PDF 用 `atril`，縮圖用 `tumbler`，需要再裝：

    sudo apt install --no-install-recommends ristretto atril tumbler

`atril` 會帶進不少套件，總共約 360 MB。裝好後點檔案就會用它們打開。

## Ubuntu

套件都一樣，只是把 `kali-themes-common` 換成 `arc-theme adwaita-icon-theme`。

Ubuntu 自己的 `firefox` 套件是 snap 版，在容器裡可能跑不起來。Mozilla 有提供一般的版本：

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

`install_weak_deps=False` 的作用和上面的 `--no-install-recommends` 一樣。要用瀏覽器的話，再裝 `firefox`。

這裡沒有 Kali 主題，所以 `lib/settings.sh` 會改用 Arc-Dark、Adwaita 圖示和 XFCE 的桌布。沒有 Kali 主題的系統都是這樣處理。

## Arch

    sudo pacman -Syu --needed \
      xfce4-session xfce4-panel xfce4-settings xfce4-terminal xfce4-appfinder xfconf xfdesktop xfwm4 thunar \
      dbus xorg-xauth curl openssl procps-ng tigervnc python wmctrl qrencode \
      noto-fonts-cjk cantarell-fonts ttf-fira-code adwaita-icon-theme gnome-themes-extra

Arch 沒有 websockify 套件，所以 `install.sh` 會從 PyPI 下載固定的版本，檢查過後放在 `~/.local/share/SwipDesktop`。也沒有 Arc-Dark，桌面會改用 Adwaita-dark。要用瀏覽器的話，再裝 `firefox`。

## 啟動時發生的事

`swipdesktop start` 會產生一組新密碼，再用 systemd 執行 `lib/session.sh`。它先用 TigerVNC 開一個看不見的螢幕 `:11`，接著啟動 `lib/server.py` 提供網頁，最後執行 `~/.xsession` 開啟 XFCE。

VNC 用 5911 埠，網頁用 6080 埠，都只有本機連得到。

如果桌面沒出現，用 `swipdesktop log` 看紀錄。

## 改桌面外觀

直接在桌面上改就好，跟平常用 XFCE 一樣。改過的設定放在 `~/.config/SwipDesktop/xdg`，不會動到 `~/.config/xfce4`，所以原本的 RDP 桌面不受影響。唯一共用的是面板上的程式圖示。

改壞了就還原：

    swipdesktop stop
    swipdesktop reset
    swipdesktop start

預設值在專案的 `config/xfconf`。為了省 CPU，視窗的透明和陰影效果是關掉的。視窗一打開就放到最大，這條規則寫在 `lib/maximize.py`。

選單裡的「終端機」「檔案」「Firefox」「所有程式」其實是送出 Super+1 到 Super+4。想換成別的程式，改 XFCE 的鍵盤快速鍵就行。

## Kali 的終端機樣式

兩行式的提示字元在 `kali-defaults` 裡。不要安裝它，把檔案拿出來用：

    sudo apt install --no-install-recommends zsh zsh-autosuggestions zsh-syntax-highlighting bash-completion
    cd "$(mktemp -d)"
    apt-get download kali-defaults
    dpkg-deb -x kali-defaults_*.deb x
    cp ~/.bashrc ~/.bashrc.bak
    cp x/usr/share/kali-defaults/etc/skel/.bashrc ~/.bashrc
    cp x/etc/skel/.zshrc x/etc/skel/.zprofile ~/

`john` 之類的程式在 `/usr/sbin`，一般使用者的 `PATH` 裡沒有，要自己加：

    echo 'PATH="$PATH:/usr/sbin"' | tee -a ~/.bashrc >> ~/.zshrc

想把預設的 shell 換成 zsh，執行 `chsh -s /usr/bin/zsh`。

## 另外開 RDP

SwipDesktop 不需要 RDP。如果也想用 Windows App 連線：

    sudo apt install --no-install-recommends xrdp xorgxrdp
    sudo sed -i 's#^port=3389$#port=tcp://.:3389#' /etc/xrdp/xrdp.ini
    sudo sed -i 's/^AllowRootLogin=true/AllowRootLogin=false/' /etc/xrdp/sesman.ini
    sudo adduser xrdp ssl-cert
    sudo systemctl enable --now xrdp-sesman xrdp
    swipterm port forward 3389

第一個 `sed` 讓 xrdp 只接受本機連線。

SwipTerm 會設定 `WAYLAND_DISPLAY`，但它的 Wayland 只能交換剪貼簿，程式照著它開視窗會失敗。所以 `~/.xsession` 要先取消它：

    #!/bin/sh
    unset WAYLAND_DISPLAY
    export XDG_SESSION_TYPE=x11 GDK_BACKEND=x11
    exec startxfce4

存檔後執行 `chmod 755 ~/.xsession`。連線時用平常的 Linux 帳號和密碼。

RDP 和 SwipDesktop 不要同時開，手機的記憶體撐不住兩個桌面。
