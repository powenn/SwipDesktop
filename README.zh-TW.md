# SwipDesktop

[English](README.md) | 繁體中文

在 SwipTerm 裡使用的 Linux 桌面。SwipDesktop 在 SwipTerm 的 Linux 環境裡啟動 XFCE，再用 SwipTerm 內建的網頁顯示出來。手指當觸控板用，下方有一排 Esc、Ctrl、方向鍵之類的按鍵。

<p>
  <img src="docs/images/iphone.png" width="18%" alt="在 iPhone 的 SwipTerm 裡使用 SwipDesktop">
  <img src="docs/images/terminal.png" width="24%" alt="Kali 終端機和按鍵列">
  <img src="docs/images/menu.zh-TW.png" width="24%" alt="選單">
  <img src="docs/images/keys.zh-TW.png" width="24%" alt="編輯按鍵列">
</p>

會做這個，是因為在 iPhone 上切到另一個 RDP App 時，SwipTerm 常被系統終止，桌面也跟著消失。放在 SwipTerm 自己的網頁裡，就不用切換 App。

## 安裝

在 SwipTerm 的終端機裡執行。容器要有 systemd 和 sudo。

在 Kali、Ubuntu 24.04、Fedora 45 和 Arch Linux ARM 上測試過。`install.sh` 應該也能用在 Debian，但還沒試過。其他發行版需要哪些東西，寫在 [docs/desktop.zh-TW.md](docs/desktop.zh-TW.md)。

    git clone https://github.com/powenn/SwipDesktop
    cd SwipDesktop
    ./install.sh

`install.sh` 會裝好需要的套件，並把 `swipdesktop` 連到 `~/.local/bin`，bash 也能用 Tab 補全它的子指令。它不會移除現有套件，也不會改掉已經存在的 `~/.xsession`。專案目錄搬家後要重跑一次。

更新：

    git pull
    swipdesktop restart

`restart` 會關掉桌面上開著的程式，先存檔。

## 外觀

<img src="docs/images/looks.png" width="70%" alt="Kali、Ubuntu、Fedora 和 Arch 各自的外觀">

剛裝好的是基本桌面。想換成圖中各發行版自己的外觀，請看 [extras/looks](extras/looks/README.zh-TW.md)。

## 使用

    swipdesktop start        啟動並打開網頁
    swipdesktop open         重新打開網頁
    swipdesktop stop         關閉桌面
    swipdesktop share        讓同一個網路的電腦連進來
    swipdesktop share 60     同上，60 分鐘後自動停止
    swipdesktop share off    停止分享
    swipdesktop log          看紀錄
    swipdesktop reset        還原桌面設定

`start` 和 `open` 會用 `swipterm` 指令轉發連接埠並打開網頁，所以要在 SwipTerm 裡執行。

網頁會比 XFCE 先打開，桌面還沒好時會顯示啟動中。

## 手勢

| 動作 | 效果 |
|---|---|
| 一指滑動 | 移動游標 |
| 點一下 | 左鍵 |
| 兩指點一下 | 右鍵 |
| 兩指滑動 | 捲動 |
| 兩指開合 | 縮放，可以同時拖著畫面走 |
| 長按後滑動 | 拖曳 |

不習慣觸控板的話，可以在「☰ → 設定」改成「直接點」，手指點哪裡就按哪裡。

## 顯示更多內容

在「☰ → 設定」調整顯示比例，範圍是 50% 到 150%。50% 時，畫面能放進的內容大約是 100% 的四倍。「☰ → 隱藏按鍵列」可以收起按鍵列，按角落的圓鈕叫回來。

SwipTerm 自己的標題列和工具列沒辦法從網頁裡隱藏。

## 自訂按鍵

「☰ → 編輯按鍵列」可以決定要放哪些鍵：拖動排序，點一下移除。也能加 Ctrl+C 這類組合鍵，或是按一下打出整段指令的文字鍵。

## 傳檔案

「☰ → 傳檔案進來」會把裝置上的檔案放進桌面的 Downloads 資料夾。反過來要存到手機，在檔案管理員對檔案按右鍵，選「傳送到 → 手機」。

## 語言

介面有中文和英文，預設跟隨系統：系統是中文就顯示中文，其他語言顯示英文。可以在設定裡改。

## 省電

10 秒沒操作時，畫面改成每秒只更新一兩次，一碰螢幕或按鍵就恢復。桌面裡的程式照常執行。要看影片或盯著輸出時，可以在「☰ → 設定」關掉。

## 安全

- 桌面只聽本機，密碼每次啟動都會換。
- `share` 會在 6443 埠開 HTTPS，用的是自簽憑證，所以瀏覽器會跳警告。拿到連結的人就能操作桌面，用完請關掉，或設定一小時後自動停止。網頁的「☰ → 分享」也能開關，還有 QR code 和連線中的裝置清單。
- 沒開 `share` 時走的是一般 HTTP，只適合本機。

## 已知限制

- 沒有聲音。
- 桌面和手機的剪貼簿要從選單手動交換。
- 可以多個裝置同時連線，但共用同一個桌面和游標，桌面大小跟著正在操作的裝置。
- iPhone 鎖定或切走 App 太久，桌面還是會中斷。

## 目錄

    install.sh        安裝
    bin/swipdesktop   啟動、停止、分享
    web/              操作頁面；vendor/novnc 是 noVNC 1.6.0
    lib/              桌面啟動腳本和網頁伺服器，由 systemd 執行
    config/           網頁桌面專用的 XFCE 設定，和原本的桌面分開
    share/            給桌面的附加設定：「傳送到」項目、預設程式、自動啟動
    tools/            build.sh，把 web/js 合併成 web/app.js
    extras/looks/     選用的各發行版外觀
    completions/      bash 的 Tab 補全
    docs/             桌面環境的設定說明
    tests/            用無頭 Firefox 跑的測試

改過 `web/js` 之後要執行 `tools/build.sh`。

## 授權

採用 MIT 授權，見 [LICENSE](LICENSE)。`web/vendor/novnc` 來自 [noVNC](https://github.com/novnc/noVNC)，採用 MPL 2.0，裡面的 pako 採用 MIT 和 Zlib，授權檔都在同一個目錄。`web/app.js` 包含這兩者。
