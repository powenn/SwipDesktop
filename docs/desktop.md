# 桌面環境設定

前半是 SwipDesktop 本身的設定，`install.sh` 會處理。後半是目前這台 Kali 容器另外做的設定，重建容器時照著做。

## SwipDesktop

### 套件

| 套件 | 用途 |
|---|---|
| `xfce4`、`xfce4-terminal` | 桌面和終端機 |
| `tigervnc-standalone-server`、`tigervnc-tools` | 虛擬螢幕和 VNC 密碼 |
| `websockify` | 把 VNC 接到網頁 |
| `devilspie2` | 視窗開啟時自動放大 |
| `kali-themes-common` | Kali 主題、圖示、桌布 |
| `fonts-cantarell`、`fonts-firacode`、`fonts-noto-cjk` | 介面、終端機、中文字型 |

全部用 `--no-install-recommends` 安裝，避免帶入登入畫面和網路管理程式。

### 啟動流程

1. `swipdesktop start` 產生新密碼，用 systemd 執行 `lib/session.sh`，服務名稱是 `SwipDesktop`。
2. `Xtigervnc` 開虛擬螢幕 `:11`，VNC 在 5911 埠。
3. `websockify` 在 6080 埠提供網頁。
4. 啟動 `xfconfd`，再執行 `~/.xsession` 開 XFCE。

全部只聽 127.0.0.1。`swipdesktop share` 才會另外在 6443 埠開 HTTPS 給其他裝置。

### XFCE 設定

範本在 `config/xfconf/`，第一次啟動時複製到 `~/.config/SwipDesktop/xdg/`，之後改的都存在那裡。`swipdesktop stop` 之後執行 `swipdesktop reset`，下次啟動就會回到範本。

`~/.config/xfce4` 裡的設定值不受影響，所以 RDP 桌面可以有自己的外觀。面板的啟動圖示例外，兩邊都放在 `~/.config/xfce4/panel`，網頁桌面用編號 102 到 104。

- 關閉視窗合成效果，減少重繪
- 只有一個面板和一個工作區
- 檔案管理員和桌面圖示點一下就開
- 選單用的快速鍵：Super+1 終端機、Super+2 檔案、Super+3 Firefox、Super+4 所有程式

視窗規則在 `config/devilspie2/maximize.lua`：一般視窗開啟時放大，還原後不超出螢幕，對話框不動。

### 踩過的坑

- `startxfce4` 會把 `XDG_CONFIG_HOME` 改回 `~/.config`，所以要先自己啟動 `xfconfd`。
- 連續輸入大寫或符號會觸發相黏鍵，用 `Xtigervnc -accessx` 關掉。
- 網頁的位址每次啟動都不同，避免瀏覽器混用新舊檔案。

## 這台 Kali 另外的設定

### 不要安裝

| 套件 | 原因 |
|---|---|
| `kali-themes`、`kali-defaults` | 會換掉 `/etc/xrdp/xrdp.ini` |
| `kali-desktop-xfce` | 會帶入 LightDM 和 NetworkManager |
| `lightdm` | 容器沒有螢幕，開機時會嘗試啟動登入畫面 |
| `network-manager` | 可能和容器原本的網路設定衝突 |

### RDP

    sudo apt install --no-install-recommends xrdp xorgxrdp
    sudo sed -i 's#^port=3389$#port=tcp://.:3389#' /etc/xrdp/xrdp.ini
    sudo sed -i 's/^AllowRootLogin=true/AllowRootLogin=false/' /etc/xrdp/sesman.ini
    sudo adduser xrdp ssl-cert
    sudo systemctl enable --now xrdp-sesman xrdp
    swipterm port forward 3389

`tcp://.:3389` 表示只聽本機，由 SwipTerm 轉發。

`~/.xsession` 的內容如下，記得 `chmod 755`。SwipTerm 的 Wayland 只有剪貼簿，不取消 `WAYLAND_DISPLAY` 的話程式會開不起來。

    #!/bin/sh
    unset WAYLAND_DISPLAY
    export XDG_SESSION_TYPE=x11 GDK_BACKEND=x11
    exec startxfce4

連線時用 `kali` 帳號和它的 Linux 密碼。不要和 SwipDesktop 同時開，記憶體不夠。

RDP 桌面的主題在登入後從「設定 → 外觀」選 Kali-Dark 和 Flat-Remix-Blue-Dark，「視窗管理員」也選 Kali-Dark。

### 終端機

提示字元的設定在 `kali-defaults` 套件裡。只解壓縮取用，不安裝：

    sudo apt install --no-install-recommends zsh zsh-autosuggestions zsh-syntax-highlighting bash-completion
    cd "$(mktemp -d)" && apt-get download kali-defaults && dpkg-deb -x kali-defaults_*.deb x
    cp ~/.bashrc ~/.bashrc.bak
    cp x/usr/share/kali-defaults/etc/skel/.bashrc ~/.bashrc
    cp x/etc/skel/.zshrc x/etc/skel/.zprofile ~/
    printf '\nPATH="$PATH:/usr/sbin"\n' | tee -a ~/.bashrc >> ~/.zshrc

最後一行是為了 `john` 這類放在 `/usr/sbin` 的程式。登入用的 shell 還是 bash，要換成 zsh 就執行 `chsh -s /usr/bin/zsh`。

### 其他

- `firefox-esr`、`firefox-esr-l10n-zh-tw`
- `gh` 從 GitHub 官方下載，Kali 的套件庫沒有
