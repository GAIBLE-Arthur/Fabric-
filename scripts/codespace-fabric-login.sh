#!/usr/bin/env bash
# Fabric CLI sign-in from a GitHub Codespace opened in a web browser.
#
# `rayfin login` redirects to http://localhost:<port>. A browser outside the
# Codespace cannot reach that address, so this script runs a small desktop
# (Xvfb + noVNC) with Chromium inside the Codespace. Open the forwarded port
# 6080 (vnc.html) on your own device and sign in to Microsoft there yourself.
set -euo pipefail

APP_DIR="${1:-/workspaces/test/app}"

echo "> Installing the remote desktop (Xvfb, x11vnc, noVNC)…"
sudo apt-get update -qq >/dev/null
sudo DEBIAN_FRONTEND=noninteractive apt-get install -y -qq xvfb x11vnc novnc websockify >/dev/null

echo "> Installing Chromium…"
npx -y playwright@1.49.1 install --with-deps chromium >/dev/null 2>&1
CHROME="$(ls -d "$HOME"/.cache/ms-playwright/chromium-*/chrome-linux*/chrome 2>/dev/null | head -1)"
[ -x "$CHROME" ] || { echo "Chromium not found"; exit 1; }

mkdir -p /tmp/xbin
cat > /tmp/xbin/xdg-open <<EOF
#!/bin/sh
DISPLAY=:99 "$CHROME" --no-sandbox --no-first-run --user-data-dir=/tmp/chrome-login \\
  --window-position=0,0 --window-size=430,880 --force-device-scale-factor=1 "\$1" >/dev/null 2>&1 &
EOF
chmod +x /tmp/xbin/xdg-open

pgrep -x Xvfb >/dev/null || { Xvfb :99 -screen 0 430x880x24 >/dev/null 2>&1 & sleep 1; }
pgrep -x x11vnc >/dev/null || { x11vnc -display :99 -nopw -forever -shared -rfbport 5900 -localhost -quiet >/dev/null 2>&1 & sleep 1; }
pgrep -f "websockify.*6080" >/dev/null || { websockify --web /usr/share/novnc 6080 localhost:5900 >/dev/null 2>&1 & sleep 1; }

echo
echo "================================================================"
echo " DESKTOP READY. Open this on your phone (signed in to GitHub):"
echo " https://${CODESPACE_NAME:-<codespace>}-6080.${GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN:-app.github.dev}/vnc.html?autoconnect=1&resize=scale"
echo " Then sign in to Microsoft in the window that appears."
echo "================================================================"
echo

cd "$APP_DIR"
PATH="/tmp/xbin:$PATH" BROWSER=/tmp/xbin/xdg-open DISPLAY=:99 npx rayfin login --encryption-fallback-enabled
echo "LOGIN_FINISHED"
npx rayfin login status --encryption-fallback-enabled || true
