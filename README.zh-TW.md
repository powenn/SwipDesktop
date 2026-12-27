# SwipDesktop

[English](README.md) | 繁體中文

在 SwipTerm 裡使用的 Linux 桌面。SwipDesktop 在 SwipTerm 的 Linux 環境裡啟動 XFCE，再用 SwipTerm 內建的網頁顯示出來。手指當觸控板用，下方有一排 Esc、Ctrl、方向鍵之類的按鍵。

會做這個，是因為在 iPhone 上切到另一個 RDP App 時，SwipTerm 常被系統終止，桌面也跟著消失。放在 SwipTerm 自己的網頁裡，就不用切換 App。

## 安裝

在 SwipTerm 的終端機裡執行。容器要是 Debian 或 Kali，並且有 systemd 和 sudo。目前只在 Kali 上測過。

    gh repo clone powenn/SwipDesktop
    cd SwipDesktop
    ./install.sh

`install.sh` 會裝好需要的套件，並把 `swipdesktop` 連到 `~/.local/bin`，bash 也能用 Tab 補全它的子指令。它不會移除現有套件，也不會改掉已經存在的 `~/.xsession`。專案目錄搬家後要重跑一次。

更新：

    git pull
    swipdesktop restart

`restart` 會關掉桌面上開著的程式，先存檔。

## 使用

    swipdesktop start        啟動並打開網頁
    swipdesktop open         重新打開網頁
    swipdesktop stop         關閉桌面
    swipdesktop share        讓同一個網路的電腦連進來
    swipdesktop share off    停止分享
    swipdesktop log          看紀錄
    swipdesktop reset        還原桌面設定

`start` 和 `open` 會用 `swipterm` 指令轉發連接埠並打開網頁，所以要在 SwipTerm 裡執行。

在沒有 JIT 的 iPhone 上，啟動後大約要 20 秒才會看到桌面。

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

## 語言

介面有中文和英文，預設跟隨系統：系統是中文就顯示中文，其他語言顯示英文。可以在設定裡改。

## 安全

- 桌面只聽本機，密碼每次啟動都會換。
- `share` 會在 6443 埠開 HTTPS，用的是自簽憑證，所以瀏覽器會跳警告。拿到連結的人就能操作桌面，用完請關掉。
- 沒開 `share` 時走的是一般 HTTP，只適合本機。

## 已知限制

- 沒有聲音。
- 桌面和手機的剪貼簿要從選單手動交換。
- 同時間只適合一個裝置使用，因為桌面大小會跟著最後連上的螢幕改變。
- iPhone 鎖定或切走 App 太久，桌面還是會中斷。

## 目錄

    install.sh        安裝
    bin/swipdesktop   啟動、停止、分享
    web/              操作頁面；vendor/novnc 是 noVNC 1.6.0
    lib/              桌面啟動腳本，由 systemd 執行
    config/           網頁桌面專用的 XFCE 設定，和原本的桌面分開
    completions/      bash 的 Tab 補全
    docs/             桌面環境的設定說明
    tests/            用無頭 Firefox 跑的測試

`web/vendor/novnc` 來自 [noVNC](https://github.com/novnc/noVNC)，授權見同目錄的 `LICENSE`。
