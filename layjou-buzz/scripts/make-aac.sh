#!/usr/bin/env bash
# AAC twins of the Buzz Ogg sounds (M-01): iOS before 18.4 cannot decode Ogg Vorbis.
# Run from layjou-buzz/ with ffmpeg installed; rerun whenever the pipeline delivers new .ogg files.
set -euo pipefail
find public/assets/buzz -name '*.ogg' | while read -r ogg; do
  aac="${ogg%.ogg}.aac"
  if [ ! -f "$aac" ] || [ "$ogg" -nt "$aac" ]; then
    ffmpeg -nostdin -loglevel error -y -i "$ogg" -c:a aac -b:a 64k -ac 1 -f adts "$aac"
    echo "made $aac"
  fi
done
