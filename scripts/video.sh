#!/usr/bin/env bash
# Codifica un clip para el scroll: quita los bloques de compresión y pasa el color de BT.601 a BT.709.
# Uso: bash scripts/video.sh origen.mp4 destino.mp4 ANCHO:ALTO CRF GOP [filtro previo]
# La limpieza fuerte solo entra donde la imagen es oscura: en las zonas claras ensucia los bordes suaves.
set -e
ffmpeg -v error -y -i "$1" -an -filter_complex "[0]${6:-null},format=yuv444p10le,deblock=filter=strong:block=8:alpha=0.12:beta=0.07:gamma=0.07:delta=0.07,hqdn3d=2:2:4:4,split=3[a][b][c];
[a]deband=1thr=0.018:2thr=0.018:3thr=0.018:range=22:blur=1[suave];
[b]hqdn3d=2:2:3:3,deband=1thr=0.03:2thr=0.03:3thr=0.03:range=32:blur=1,deband=1thr=0.02:2thr=0.02:3thr=0.02:range=64:blur=1[fuerte];
[c]lutyuv=y='clip((400-val)*8,0,1023)':u='clip((400-val)*8,0,1023)':v='clip((400-val)*8,0,1023)',extractplanes=y,gblur=sigma=6,split=3[y][u][v];[y][u][v]mergeplanes=0x001020:yuv444p10le[masc];
[suave][fuerte][masc]maskedmerge,scale=$3:flags=lanczos:in_color_matrix=bt601:in_range=tv:out_color_matrix=bt709:out_range=tv,format=yuv420p" \
  -c:v libx264 -preset slow -crf "$4" -aq-mode 3 -aq-strength 1.2 -threads 6 -g "$5" -keyint_min "$5" -sc_threshold 0 \
  -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -movflags +faststart "$2"
