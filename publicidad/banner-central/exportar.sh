#!/usr/bin/env bash
# Exporta el banner central (compu y celular) al doble de tamaño con Chrome sin ventana.
# Uso (Git Bash, desde esta carpeta): bash exportar.sh
set -e
cd "$(dirname "$0")"
CH="C:/Program Files (x86)/Google/Chrome/Application/chrome.exe"
F="file:///$(cygpath -m "$PWD")/banner.html"
W="$(cygpath -w "$PWD")"
"$CH" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=2 --virtual-time-budget=4000 \
  --window-size=1180,120 --screenshot="$W\\banner-central-compu.png" "$F" 2>/dev/null
"$CH" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=2 --virtual-time-budget=4000 \
  --window-size=320,100 --screenshot="$W\\banner-central-celular.png" "$F#cel" 2>/dev/null
echo "Listo: banner-central-compu.png (2360 x 240) y banner-central-celular.png (640 x 200)"
