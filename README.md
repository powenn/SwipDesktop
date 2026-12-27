# SwipDesktop

English | [繁體中文](README.zh-TW.md)

A Linux desktop for use inside SwipTerm. SwipDesktop starts XFCE in SwipTerm's Linux environment and shows it in SwipTerm's built-in web view. Your finger works as a touchpad, and a row of keys below the desktop has Esc, Ctrl, the arrows and so on.

It exists because switching from SwipTerm to a separate RDP app on an iPhone often gets SwipTerm killed, and the desktop goes with it. Keeping the desktop in SwipTerm's own web view means you never have to switch apps.

The interface is in English or Traditional Chinese. It follows the system language, and you can change it in the settings.

## Install

Run this in the SwipTerm terminal. The container needs to be Debian or Kali, with systemd and sudo. Only Kali has been tested.

    gh repo clone powenn/SwipDesktop
    cd SwipDesktop
    ./install.sh

`install.sh` installs the packages it needs and links `swipdesktop` into `~/.local/bin`. It also sets up tab completion for bash. It does not remove packages or change an existing `~/.xsession`. If you move the project folder, run it again.

To update:

    git pull
    swipdesktop restart

`restart` closes the programs open on the desktop, so save your work first.

## Use

    swipdesktop start        start the desktop and open the page
    swipdesktop open         open the page again
    swipdesktop stop         shut the desktop down
    swipdesktop share        let a computer on the same network connect
    swipdesktop share off    stop sharing
    swipdesktop log          show the log
    swipdesktop reset        restore the desktop settings

`start` and `open` use the `swipterm` command to forward the port and open the page, so run them inside SwipTerm.

On an iPhone without JIT, XFCE takes about 20 seconds to appear after starting.

## Gestures

| Gesture | Effect |
|---|---|
| Slide one finger | Move the pointer |
| Tap | Left click |
| Tap with two fingers | Right click |
| Slide two fingers | Scroll |
| Pinch | Zoom; you can drag the view at the same time |
| Hold, then slide | Drag |

If you would rather tap things directly, open ☰ → Settings and choose Direct.

## Fitting more on the screen

Set the display size in ☰ → Settings, from 50% to 150%. At 50% the screen holds about four times as much as at 100%. ☰ → Hide keys removes the key bar; the round button in the corner brings it back.

SwipTerm's title bar and toolbar cannot be hidden from the page.

## Security

- The desktop only listens on the local machine, and the password changes every time it starts.
- `share` opens HTTPS on port 6443 with a self-signed certificate, so browsers show a warning. Anyone with the link can control the desktop. Turn it off when you are done.
- Without `share`, the page uses plain HTTP and is meant for the local machine only.

## Limits

- No sound.
- The phone and desktop clipboards are exchanged by hand from the menu.
- Use it from one device at a time. The desktop is resized to fit the last screen that connected.
- If the iPhone is locked or SwipTerm stays in the background too long, the desktop still stops.

## Layout

    install.sh        installer
    bin/swipdesktop   start, stop, share
    web/              the page; vendor/novnc is noVNC 1.6.0
    lib/              desktop startup script, run by systemd
    config/           XFCE settings for this desktop, separate from your normal ones
    completions/      tab completion for bash
    docs/             how the desktop is set up (in Chinese)
    tests/            tests that use headless Firefox

`web/vendor/novnc` comes from [noVNC](https://github.com/novnc/noVNC). Its license is in the same folder.
