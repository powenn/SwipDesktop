# 桌面是怎麼設定的

[English](desktop.md) | 繁體中文

一般情況執行 `install.sh` 就好，不用看這份。想知道它做了什麼、想改桌面，或是要重建一個一樣的 Kali 容器時再看。

以下都是在 SwipTerm 的 Kali 容器裡做的，其他發行版還沒試過。換成別的發行版時，套件名稱要自己對應，Kali 主題也可能要換成別的。

## 安裝的套件

    sudo apt install --no-install-recommends \
      xfce4 xfce4-terminal dbus xauth curl openssl \
      tigervnc-standalone-server tigervnc-tools websockify devilspie2 \
      fonts-noto-cjk kali-themes-common fonts-cantarell fonts-firacode

`--no-install-recommends` 不能省。少了它，apt 會順便裝上登入畫面和 NetworkManager，容器的網路可能因此出問題。

不要裝 `kali-themes`、`kali-defaults` 或 `kali-desktop-xfce`。前兩個會改掉 xrdp 的設定，最後一個會帶進 LightDM 和 NetworkManager。只要外觀的話，`kali-themes-common` 就夠了。

看圖片用 `ristretto`，看 PDF 用 `atril`，縮圖用 `tumbler`，需要再裝：

    sudo apt install --no-install-recommends ristretto atril tumbler

`atril` 會帶進不少套件，總共約 360 MB。裝好後點檔案就會用它們打開。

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

預設值在專案的 `config/xfconf`。為了省 CPU，視窗的透明和陰影效果是關掉的。視窗一打開就放到最大，這條規則寫在 `config/devilspie2/maximize.lua`。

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
