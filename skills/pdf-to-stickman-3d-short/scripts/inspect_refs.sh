#!/usr/bin/env bash
set -euo pipefail

REFS_DIR="${1:-/home/antigravity/references}"
OUT_DIR="${2:-/tmp/ref_study}"

echo "=== Checking Reference Documentation in $REFS_DIR ==="
if [ -d "$REFS_DIR" ]; then
  ls -la "$REFS_DIR"
else
  echo "No workspace references dir at $REFS_DIR; use bundled references/STYLE_RULES.md."
  exit 0
fi

VIDEOS_DIR="$REFS_DIR/videos"
if [ -d "$VIDEOS_DIR" ]; then
  shopt -s nullglob
  VIDS=("$VIDEOS_DIR"/*.mp4 "$VIDEOS_DIR"/*.mov "$VIDEOS_DIR"/*.webm)
  if [ ${#VIDS[@]} -eq 0 ]; then
    echo "No local video files found in $VIDEOS_DIR (rely on STYLE_BIBLE.md & CASE_STUDY_VIDEOS.md)."
  else
    mkdir -p "$OUT_DIR"
    for v in "${VIDS[@]}"; do
      base="$(basename "$v" | sed 's/\.[^.]*$//')"
      echo "--- Inspecting $v ---"
      if command -v ffprobe >/dev/null 2>&1; then
        ffprobe -v error -select_streams v:0 -show_entries stream=width,height,r_frame_rate,duration -of default=noprint_wrappers=1 "$v"
      fi
      if command -v ffmpeg >/dev/null 2>&1; then
        ffmpeg -y -v error -i "$v" -vf "fps=1,scale=360:-1,tile=5x4" "$OUT_DIR/${base}_sheet_%02d.jpg"
        echo "Generated contact sheet(s) in $OUT_DIR/${base}_sheet_*.jpg"
      fi
    done
  fi
fi
