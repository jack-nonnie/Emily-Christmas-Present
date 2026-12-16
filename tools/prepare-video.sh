#!/usr/bin/env bash
# Get a new Bartholomew video ready for the website.
#
#   tools/prepare-video.sh ~/Downloads/bartholomew_sledding_day.mp4
#
# It does two things:
#   1. Converts the video to a format every phone and browser can play
#      (H.264 yuv420p + AAC, "faststart" so it begins playing right away),
#      and saves it as videos/<name>.mp4.
#   2. Saves a still picture to posters/<name>.jpg. It shows behind the door
#      and before the video starts.
#
# Then add the name (without .mp4) to the right day in config.js.
# Needs ffmpeg (macOS: brew install ffmpeg).
set -euo pipefail

if [ $# -lt 1 ]; then
  echo "Usage: $0 path/to/video.mp4 [poster-second]" >&2
  exit 1
fi

src="$1"
at="${2:-6}"                      # which second to grab the poster from
root="$(cd "$(dirname "$0")/.." && pwd)"
name="$(basename "${src%.*}")"
tmp="$(mktemp -t bartholomew.XXXXXX).mp4"

ffmpeg -v error -y -i "$src" \
  -c:v libx264 -profile:v high -level 4.1 -pix_fmt yuv420p -crf 21 -preset slow \
  -c:a aac -b:a 160k -movflags +faststart "$tmp"
mv "$tmp" "$root/videos/$name.mp4"

mkdir -p "$root/posters"
ffmpeg -v error -y -ss "$at" -i "$root/videos/$name.mp4" -frames:v 1 \
  -vf "scale=480:480:force_original_aspect_ratio=increase,crop=480:480" -q:v 4 \
  "$root/posters/$name.jpg"

size=$(du -m "$root/videos/$name.mp4" | cut -f1)
echo "✔ videos/$name.mp4 (${size} MB) and posters/$name.jpg are ready."
if [ "$size" -ge 25 ]; then
  echo "⚠ That's over Cloudflare Pages' 25 MB limit. Try again with a higher -crf (e.g. 26)." >&2
fi
echo "Now set  video: \"$name\"  for its day in config.js."
