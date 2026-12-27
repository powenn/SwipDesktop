#!/bin/bash
# Packs web/js and noVNC into web/app.js, so the page loads one file instead of 65.
# Run it after every change in web/js. Uses esbuild, downloaded once to ~/.cache/SwipDesktop.
set -e
cd "$(dirname "$(readlink -f "$0")")/.."
version=0.28.2
case $(uname -m) in
  aarch64) arch=arm64 sum="pW4AC0P3it8c7do9MVM4p51FzHzdM/TZrerurgRcHJ2WTa1VQ1CIq18xncfpBJw4ojkiZZrKW2yIBWBP92j6Ug==" ;;
  x86_64) arch=x64 sum="4xTZr1FUmSoQW4XIWmit3tzQrUTZM+N3P0XV8xROKYF50XfI7xeO90+1bZvNwxIufQ9hDQVRJH5YhgPVF8A/HQ==" ;;
  *) echo "No esbuild download set up for $(uname -m)."; exit 1 ;;
esac
bin=$HOME/.cache/SwipDesktop/esbuild-$version
if [ ! -x "$bin" ]; then
  tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
  curl -sSf -o "$tmp/e.tgz" "https://registry.npmjs.org/@esbuild/linux-$arch/-/linux-$arch-$version.tgz"
  [ "$(openssl dgst -sha512 -binary "$tmp/e.tgz" | base64 -w0)" = "$sum" ] || { echo "The esbuild download is damaged."; exit 1; }
  tar xzf "$tmp/e.tgz" -C "$tmp"
  mkdir -p "${bin%/*}" && mv "$tmp/package/bin/esbuild" "$bin"
fi
# The tests compare this with the sources to notice a forgotten build.
sources=$(python3 tests/sources.py)
"$bin" web/js/main.js --bundle --minify --format=esm --target=safari16 --log-level=warning --outfile=web/app.js.new \
  --banner:js="// Built by tools/build.sh from web/js and web/vendor/novnc (noVNC, MPL 2.0). sources: $sources"
mv web/app.js.new web/app.js
echo "web/app.js is up to date."
