#!/bin/bash
# Prepara el recorrido para la página:   herramientas/recorrido.sh <video maestro 4K> <entrega en Full HD, con su música> <salida>
# Deja celular.mp4 (720p), hd.mp4 (la entrega, tal cual) y 4k.mp4 (menos de 300 MB, el tope de wrangler) para R2, y la portada y los seis momentos en publico/recorrido
set -e; V="$1"; A="$2"; O="$3"; P="$(dirname "$0")/../publico/recorrido"; mkdir -p "$O" "$P"
son=(-map 0:v:0 -map 1:a:0 -c:a copy -movflags +faststart -pix_fmt yuv420p)
ffmpeg -v error -y -i "$V" -i "$A" -vf scale=1280:720:flags=lanczos -c:v libx264 -preset slow -crf 22 -maxrate 3500k -bufsize 7M -g 60 "${son[@]}" "$O/celular.mp4"
ffmpeg -v error -y -i "$A" -c copy -movflags +faststart "$O/hd.mp4"
[ -n "$SIN4K" ] || nice -n 15 ffmpeg -v error -y -hwaccel videotoolbox -i "$V" -i "$A" -c:v libx264 -preset medium -threads 5 -crf 19 -maxrate 18M -bufsize 36M -g 60 "${son[@]}" "$O/4k.mp4"
foto() { ffmpeg -v error -y -ss "$1" -i "$V" -frames:v 1 -vf "scale=$2:-2:flags=lanczos" "$O/$3.png"; cwebp -quiet -q 84 "$O/$3.png" -o "$P/$3.webp"; rm "$O/$3.png"; }
foto 51.8 2560 portada; i=1; for t in 3 27 53.8 73.4 87.6 116; do foto $t 640 $i; i=$((i+1)); done; ls -la "$O" "$P"
