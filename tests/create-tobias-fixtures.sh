#!/usr/bin/env bash
set -euo pipefail
# Synthetic, silent assets only. Never Instagram content.
out="${1:-./tobias-fixtures}"
mkdir -p "$out"
ffmpeg -hide_banner -loglevel error -y -f lavfi -i color=c=0x211A35:s=360x640:r=24:d=3 \
  -vf "drawtext=text='TESTE - NAO PUBLICAR':fontsize=22:fontcolor=white:x=(w-tw)/2:y=(h-th)/2" \
  -an -c:v libx264 -pix_fmt yuv420p -movflags +faststart "$out/teste-tobias.mp4"
ffmpeg -hide_banner -loglevel error -y -i "$out/teste-tobias.mp4" -frames:v 1 "$out/teste-tobias.png"
(cd "$out" && sha256sum teste-tobias.mp4 teste-tobias.png > SHA256SUMS && sha256sum -c SHA256SUMS)
