# Referensi Style & Pipeline Three.js (`@RicksClips3000` 2D-in-3D Shorts)

Folder ini berisi hasil studi dan dokumentasi teknis untuk mereplikasi gaya visual, penyutradaraan, pencahayaan, animasi karakter 2D, dan dunia 3D bergaya *hand-painted* dalam kode **Three.js** (format vertikal `1080×1920`, `30 fps`, durasi `55–65 detik`).

## Struktur Folder

- [`videos/`](./videos/) — Tempat menyimpan file video referensi `.mp4` (untuk studi lokal).
- [`STYLE_BIBLE.md`](./STYLE_BIBLE.md) — Spesifikasi teknis lengkap: proporsi karakter 2D, shader material 3D, aturan *ink outline*, pencahayaan & palet warna, urutan *post-processing*, grammar kamera, dan formula skrip.
- [`CASE_STUDY_VIDEOS.md`](./CASE_STUDY_VIDEOS.md) — Bedah detail dua video referensi:
  1. **The Prisoner Who Tunneled Into a Bank** (`7dGWuCeZ8Ic`)
  2. **Why Samurai Feared The Flying Thunder** (`R-mWVMM-LAs`)
- [`GEMINI_MASTER_PROMPT.md`](./GEMINI_MASTER_PROMPT.md) — Prompt siap pakai (*single-shot* & *step-by-step*) untuk memastikan Gemini menghasilkan kode Three.js yang akurat 1:1.

## Ringkasan Arsitektur Kode Target

1. **Karakter 2D (`Canvas2D` → `THREE.Mesh` Billboard):** Digambar prosedural di kanvas 2D (`600×1000`), dipasang ke *billboard* menghadap kamera pada layer `NOINK`, menggunakan shader kustom agar tetap menerima cahaya & bayangan 3D (*shadow-receiving*), serta memiliki *contact shadow blob* di lantai.
2. **Dunia 3D (*Painterly Toon*):** Geometri 3D dengan tekstur lukis tangan (`Canvas2D` + *HSL jitter* + garis sambungan), memakai *two-tone cel/Lambert shader* (kunci hangat + bayangan biru-indigo, tanpa hitam pekat).
3. **Post-Processing (`EffectComposer`, MSAA 4×):**
   `InkPass` (hanya objek 3D) → `LensBlur` (DOF tipis) → `Bloom` (khusus objek emisif HDR `threshold ≥ 1.0`) → `Neutral ToneMapping` → `Grade`.
4. **Timeline & Kamera Deterministik:** Semua gerakan kamera, kedipan mata, langkah kaki, dan reaksi karakter diikat ke `frameIndex` (sinkron `0–3 frame` sebelum kata kunci narasi).
