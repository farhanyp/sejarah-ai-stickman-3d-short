#!/usr/bin/env python3
"""Generate deterministic word timings (words.json) and optional synth audio bed (bed.wav)."""
import json
import math
import re
import struct
import sys
import wave
from pathlib import Path


def tokenize_words(text: str) -> list[str]:
    return [w for w in re.findall(r"\S+", text) if w]


def build_timings(text: str, wps: float = 3.7, fps: int = 30, lead_frames: int = 2) -> dict:
    tokens = tokenize_words(text)
    words = []
    t = lead_frames / fps
    for tok in tokens:
        clean = re.sub(r"[^\w']", "", tok)
        weight = max(0.65, min(1.55, 0.55 + 0.11 * max(1, len(clean))))
        dur = (1.0 / wps) * weight
        pause = 0.0
        if tok.endswith((".", "!", "?")):
            pause = 0.12
        elif tok.endswith((",", ";", ":", "—")):
            pause = 0.06
        start = round(t, 4)
        end = round(t + dur, 4)
        words.append(
            {
                "word": tok,
                "start": start,
                "end": end,
                "startFrame": int(round(start * fps)),
                "endFrame": int(round(end * fps)),
            }
        )
        t = end + pause

    total_sec = round(t + 0.35, 3)
    total_frames = int(math.ceil(total_sec * fps))
    return {
        "fps": fps,
        "wps_target": wps,
        "duration_sec": total_sec,
        "total_frames": total_frames,
        "words": words,
    }


def synth_pizzicato_bed(out_wav: Path, duration_sec: float, sr: int = 48000):
    """Lightweight rhythmic pizzicato + tension pulse audio bed (no external deps)."""
    n_samples = int(duration_sec * sr)
    bpm = 132.0
    beat_dur = 60.0 / bpm
    notes = [220.0, 261.63, 293.66, 261.63, 246.94, 293.66, 329.63, 293.66]
    buf = [0.0] * n_samples

    beat_idx = 0
    t_beat = 0.0
    while t_beat < duration_sec:
        freq = notes[beat_idx % len(notes)]
        if beat_idx % 8 == 0:
            freq *= 0.5
        start_i = int(t_beat * sr)
        note_len = int(min(0.28 * sr, n_samples - start_i))
        for k in range(note_len):
            dt = k / sr
            env = math.exp(-dt * 18.0) * min(1.0, dt / 0.004)
            sig = (
                0.7 * math.sin(2 * math.pi * freq * dt)
                + 0.25 * math.sin(4 * math.pi * freq * dt)
            )
            buf[start_i + k] += sig * env * 0.18
        beat_idx += 1
        t_beat += beat_dur * 0.5

    out_wav.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(out_wav), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        frames = bytearray()
        for s in buf:
            clamped = max(-0.98, min(0.98, s))
            frames.extend(struct.pack("<h", int(clamped * 32767)))
        wf.writeframes(bytes(frames))


def main():
    if len(sys.argv) < 3:
        print("Usage: build_words_timing.py <script.txt> <out_dir> [wps=3.7]", file=sys.stderr)
        sys.exit(1)

    script_path = Path(sys.argv[1]).expanduser().resolve()
    out_dir = Path(sys.argv[2]).expanduser().resolve()
    wps = float(sys.argv[3]) if len(sys.argv) >= 4 else 3.7

    text = script_path.read_text(encoding="utf-8").strip()
    data = build_timings(text, wps=wps)
    out_dir.mkdir(parents=True, exist_ok=True)
    (out_dir / "words.json").write_text(json.dumps(data, indent=2, ensure_ascii=False), encoding="utf-8")
    synth_pizzicato_bed(out_dir / "bed.wav", data["duration_sec"])
    print(f"Generated words.json ({len(data['words'])} words, {data['total_frames']} frames) and bed.wav -> {out_dir}")


if __name__ == "__main__":
    main()
