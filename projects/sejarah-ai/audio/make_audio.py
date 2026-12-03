#!/usr/bin/env python3
"""Generate Indonesian TTS voiceover with exact word timestamps + pizzicato bed + SFX mix."""
import asyncio
import json
import math
import struct
import subprocess
import wave
from pathlib import Path

import edge_tts

ROOT = Path("/home/antigravity/work/sejarah-ai")
SCRIPT_TXT = ROOT / "script_spoken.txt"
AUDIO_DIR = ROOT / "audio"
VOICE_MP3 = AUDIO_DIR / "voice.mp3"
VOICE_WAV = AUDIO_DIR / "voice.wav"
BED_WAV = AUDIO_DIR / "bed.wav"
MIX_WAV = AUDIO_DIR / "mix.wav"
WORDS_JSON = AUDIO_DIR / "words.json"

VOICE = "id-ID-ArdiNeural"
RATE = "+26%"
FPS = 30


async def gen_tts(text: str):
    comm = edge_tts.Communicate(text, VOICE, rate=RATE, boundary="WordBoundary")
    words = []
    audio_chunks = bytearray()
    async for chunk in comm.stream():
        if chunk["type"] == "audio":
            audio_chunks.extend(chunk["data"])
        elif chunk["type"] == "WordBoundary":
            start = chunk["offset"] / 10_000_000.0
            dur = chunk["duration"] / 10_000_000.0
            end = start + dur
            words.append(
                {
                    "word": chunk["text"],
                    "start": round(start, 4),
                    "end": round(end, 4),
                    "startFrame": int(round(start * FPS)),
                    "endFrame": int(round(end * FPS)),
                }
            )
    VOICE_MP3.write_bytes(bytes(audio_chunks))
    return words


def synth_bed_and_sfx(duration_sec: float, words: list[dict], sr: int = 48000):
    n_samples = int(math.ceil(duration_sec * sr))
    buf = [0.0] * n_samples

    # 1. Playful pizzicato marimba/string bed (keeps momentum like @RicksClips3000)
    bpm = 136.0
    step = 60.0 / bpm / 2.0  # 8th notes
    melody = [220.0, 261.63, 293.66, 329.63, 293.66, 261.63, 246.94, 196.0]
    bass = [110.0, 110.0, 130.81, 146.83]

    t = 0.0
    idx = 0
    while t < duration_sec:
        f_mel = melody[idx % len(melody)]
        start_i = int(t * sr)
        n_len = min(int(0.24 * sr), n_samples - start_i)
        for k in range(n_len):
            dt = k / sr
            env = math.exp(-dt * 19.0) * min(1.0, dt / 0.004)
            s = 0.72 * math.sin(2 * math.pi * f_mel * dt) + 0.22 * math.sin(4 * math.pi * f_mel * dt)
            buf[start_i + k] += s * env * 0.14
        if idx % 4 == 0:
            f_b = bass[(idx // 4) % len(bass)]
            b_len = min(int(0.32 * sr), n_samples - start_i)
            for k in range(b_len):
                dt = k / sr
                env = math.exp(-dt * 11.0) * min(1.0, dt / 0.005)
                buf[start_i + k] += math.sin(2 * math.pi * f_b * dt) * env * 0.15
        idx += 1
        t += step

    # 2. Keyword-synced SFX cues (whoosh, boom, chime)
    def add_boom(t0: float, amp: float = 0.45):
        i0 = int(t0 * sr)
        length = min(int(0.45 * sr), n_samples - i0)
        for k in range(max(0, length)):
            dt = k / sr
            freq = 120.0 * math.exp(-dt * 7.0) + 38.0
            env = math.exp(-dt * 8.5)
            buf[i0 + k] += math.sin(2 * math.pi * freq * dt) * env * amp

    def add_chime(t0: float, base_freq: float = 660.0, amp: float = 0.25):
        i0 = int(t0 * sr)
        length = min(int(0.40 * sr), n_samples - i0)
        for k in range(max(0, length)):
            dt = k / sr
            env = math.exp(-dt * 9.0) * min(1.0, dt / 0.004)
            s = math.sin(2 * math.pi * base_freq * dt) + 0.5 * math.sin(2 * math.pi * base_freq * 1.5 * dt)
            buf[i0 + k] += s * env * amp

    for w in words:
        lw = w["word"].lower().strip(".,!?\"'—-")
        if lw in ("putar", "melompat"):
            add_chime(w["start"], 520.0, 0.22)
        elif lw in ("boom", "kalahkan"):
            add_boom(w["start"], 0.48)
        elif lw in ("brrr", "membeku"):
            add_chime(w["start"], 980.0, 0.18)
        elif lw in ("harness", "selesai"):
            add_chime(w["start"], 784.0, 0.26)

    with wave.open(str(BED_WAV), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        frames = bytearray()
        for s in buf:
            clamped = max(-0.98, min(0.98, s))
            frames.extend(struct.pack("<h", int(clamped * 32767)))
        wf.writeframes(bytes(frames))


def main():
    AUDIO_DIR.mkdir(parents=True, exist_ok=True)
    text = SCRIPT_TXT.read_text(encoding="utf-8").strip()
    words = asyncio.run(gen_tts(text))

    # Convert voice MP3 -> 48kHz mono WAV and inspect exact duration
    subprocess.run(
        ["ffmpeg", "-y", "-v", "error", "-i", str(VOICE_MP3), "-ar", "48000", "-ac", "1", str(VOICE_WAV)],
        check=True,
    )
    dur_str = subprocess.check_output(
        [
            "ffprobe",
            "-v",
            "error",
            "-show_entries",
            "format=duration",
            "-of",
            "default=noprint_wrappers=1:nokey=1",
            str(VOICE_WAV),
        ],
        text=True,
    ).strip()
    voice_dur = float(dur_str)
    total_dur = round(voice_dur + 0.6, 3)
    total_frames = int(math.ceil(total_dur * FPS))

    # Fallback if edge-tts did not emit WordBoundary items
    if not words:
        tokens = text.split()
        step = voice_dur / max(1, len(tokens))
        for i, tok in enumerate(tokens):
            s = i * step
            e = (i + 1) * step
            words.append(
                {
                    "word": tok,
                    "start": round(s, 4),
                    "end": round(e, 4),
                    "startFrame": int(round(s * FPS)),
                    "endFrame": int(round(e * FPS)),
                }
            )

    synth_bed_and_sfx(total_dur, words)

    # Mix voice (0 dB, slightly compressed/normalized) + bed (-11 dB ducked under voice)
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-v",
            "error",
            "-i",
            str(VOICE_WAV),
            "-i",
            str(BED_WAV),
            "-filter_complex",
            "[0:a]apad=pad_dur=0.6,loudnorm=I=-15:TP=-1.5:LRA=6[v];[1:a]volume=0.32[b];[v][b]amix=inputs=2:duration=longest:normalize=0[m]",
            "-map",
            "[m]",
            "-ar",
            "48000",
            "-ac",
            "2",
            str(MIX_WAV),
        ],
        check=True,
    )

    payload = {
        "fps": FPS,
        "voice": VOICE,
        "rate": RATE,
        "voice_duration_sec": round(voice_dur, 3),
        "duration_sec": total_dur,
        "total_frames": total_frames,
        "word_count": len(words),
        "words": words,
    }
    WORDS_JSON.write_text(json.dumps(payload, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"Audio ready: {len(words)} words, {total_dur}s ({total_frames} frames @ {FPS}fps)")
    # Print anchor timestamps for shot planning
    for i, w in enumerate(words):
        if i in (0, 15, 25, 42, 60, 82, 100, 118, 138, 158, 180) or w["word"].lower().strip(".,!?—") in (
            "gimana", "tahun", "brrr", "untungnya", "boom", "lalu", "kuncinya", "sampai", "fiuh"
        ):
            print(f"  [{i:3d}] f={w['startFrame']:4d} ({w['start']:5.2f}s) {w['word']}")


if __name__ == "__main__":
    main()
