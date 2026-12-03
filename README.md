# Penjelajah Waktu Sejarah AI — 2D Stickman in Painterly 3D World (Three.js)

Proyek animasi vertikal (`1080×1920`, `30 fps`) bergaya **2D bean-head stickman di dalam dunia 3D bertekstur lukis (*painterly*)** (`@RicksClips3000` style), dibangun sepenuhnya dengan **Three.js + Post-Processing + Headless Chrome + FFmpeg**.

## Struktur Repository

- `references/` — Dokumentasi hasil studi referensi gaya visual (`STYLE_BIBLE.md`, `CASE_STUDY_VIDEOS.md`, `GEMINI_MASTER_PROMPT.md`).
- `skills/pdf-to-stickman-3d-short/` — Custom skill lengkap untuk mengubah naskah PDF menjadi video animasi 3D stickman secara otomatis.
- `projects/sejarah-ai/` — Source code proyek **"Penjelajah Waktu Sejarah AI: Dari Logika ke Agen Otonom"**:
  - `scene/` (`paint.js`, `shade.js`, `lights.js`, `ink.js`, `toon.js`, `world.js`, `story.js`, `main.js`)
  - `audio/` (`make_audio.py` untuk narasi `edge-tts` Bahasa Indonesia + musik *pizzicato* + SFX, dan `words.json` untuk sinkronisasi kata)
  - `qa/` — Hasil *stop-frame* QA dan *contact sheet*
  - `render_short.mjs` — Renderer deterministik paralel via headless Chrome + FFmpeg

## Unduh Video Hasil Render

File video hasil render (`final.mp4` Full HD 62 MB dan `sejarah_ai_short_hd.mp4` 15.2 MB) tersedia di halaman **Releases** (`v1.0.0`).

## Cara Menjalankan / Render Ulang

```bash
cd projects/sejarah-ai
npm install
python3 audio/make_audio.py
node render_short.mjs --stills 40,220,520,820,1140,1345,1510,1730,1990,2200
node render_short.mjs --chunks 6 --from 0 --to 6 --mux
```
