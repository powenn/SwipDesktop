# SwipDesktop

English | [繁體中文](README.zh-TW.md)

A Linux desktop for use inside SwipTerm. SwipDesktop starts XFCE in SwipTerm's Linux environment and shows it in SwipTerm's built-in web view. Your finger works as a touchpad, and a row of keys below the desktop has Esc, Ctrl, the arrows and so on.

<p>
  <img src="docs/images/iphone.png" width="18%" alt="SwipDesktop in SwipTerm on an iPhone">
  <img src="docs/images/terminal.png" width="24%" alt="Kali terminal with the key bar">
  <img src="docs/images/menu.png" width="24%" alt="The menu">
  <img src="docs/images/keys.png" width="24%" alt="Editing the key bar">
</p>

It exists because switching from SwipTerm to a separate RDP app on an iPhone often gets SwipTerm killed, and the desktop goes with it. Keeping the desktop in SwipTerm's own web view means you never have to switch apps.

The interface is in English or Traditional Chinese. It follows the system language, and you can change it in the settings.

## Install

Run this in the SwipTerm terminal. The container needs systemd and sudo.

SwipDesktop is tested on Kali, Ubuntu 24.04, Fedora 45 and Arch Linux ARM. `install.sh` should also work on Debian, but that has not been tried. For other distributions [docs/desktop.md](docs/desktop.md) lists what is needed.

    git clone https://github.com/powenn/SwipDesktop
    cd SwipDesktop
    ./install.sh

`install.sh` installs the packages it needs and links `swipdesktop` into `~/.local/bin`. It also sets up tab completion for bash. It does not remove packages or change an existing `~/.xsession`. If you move the project folder, run it again.

To update:

    git pull
    swipdesktop restart

`restart` closes the programs open on the desktop, so save your work first.

## Looks

<img src="docs/images/looks.png" width="70%" alt="Kali, Ubuntu, Fedora and Arch with their own look">

The desktop is plain after the installation. To give it the look of your distribution, as in the picture, see [extras/looks](extras/looks/README.md).

## Use

    swipdesktop start        start the desktop and open the page
    swipdesktop open         open the page again
    swipdesktop stop         shut the desktop down
    swipdesktop share        let a computer on the same network connect
    swipdesktop share 60     the same, but only for 60 minutes
    swipdesktop share off    stop sharing
    swipdesktop log          show the log
    swipdesktop reset        restore the desktop settings

`start` and `open` use the `swipterm` command to forward the port and open the page, so run them inside SwipTerm.

The page opens before XFCE is ready and tells you while it is still starting.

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

## Your own keys

☰ → Edit keys decides what is on the key bar. Drag to sort, tap to remove. You can add combinations such as Ctrl+C, and text keys that type a whole command.

## Files

☰ → Send files puts files from your device in the desktop's Downloads folder. To go the other way, right-click a file in the file manager and choose Send To → Phone.

## Saving power

After 10 seconds without touching the page, the picture is only updated once or twice a second. Any touch or key brings it back to full speed. Programs keep running normally. You can turn this off in ☰ → Settings, for example to watch a video.

## Security

- The desktop only listens on the local machine, and the password changes every time it starts.
- `share` opens HTTPS on port 6443 with a self-signed certificate, so browsers show a warning. Anyone with the link can control the desktop. Turn it off when you are done, or let it end by itself after an hour. "☰ → Share" does the same from the page, with a QR code and a list of connected devices.
- Without `share`, the page uses plain HTTP and is meant for the local machine only.

## Limits

- No sound.
- The phone and desktop clipboards are exchanged by hand from the menu.
- Several devices can connect, but they share one desktop and one pointer. It takes the size of the device in use.
- If the iPhone is locked or SwipTerm stays in the background too long, the desktop still stops.

## Layout

    install.sh        installer
    bin/swipdesktop   start, stop, share
    web/              the page; vendor/novnc is noVNC 1.6.0
    lib/              desktop startup script and web server, run by systemd
    config/           XFCE settings for this desktop, separate from your normal ones
    share/            what the desktop gets on top: Send To entries, default programs, autostart
    tools/            build.sh, which packs web/js into web/app.js
    extras/looks/     optional looks for each distribution
    completions/      tab completion for bash
    docs/             how the desktop is set up
    tests/            tests that use headless Firefox

After changing anything in `web/js`, run `tools/build.sh`.

## License

MIT, see [LICENSE](LICENSE). `web/vendor/novnc` comes from [noVNC](https://github.com/novnc/noVNC) under MPL 2.0 and includes pako under MIT and Zlib; their licenses are in the same folder. `web/app.js` contains both.
