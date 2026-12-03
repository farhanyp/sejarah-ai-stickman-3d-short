---
name: pdf-to-stickman-3d-short
description: Reads a PDF script or story document together with the local video/style reference analysis (/home/antigravity/references/), adapts the narrative into the 5-beat @RicksClips3000 formula, builds a 1:1 Three.js scene (2D bean-head stickman cutouts in a painterly textured 3D world with two-tone shading, InkPass, thin-lens DOF, and deterministic camera choreography), verifies stop-frames, and renders a final vertical 1080x1920 MP4 video.
---

# PDF-to-Stickman-3D Short Pipeline

Gunakan skill ini saat user memberikan file `.pdf` (atau naskah teks) dan meminta untuk memprosesnya menjadi video animasi vertikal (`1080×1920`, `30 fps`) bergaya **2D stickman di dalam dunia 3D bertekstur lukis (*painterly*)** sesuai hasil studi referensi.

---

## Tahap 1 — Pelajari Referensi Gaya & Video (`references/`)
Sebelum menulis satu baris skrip atau kode Three.js pun, **wajib membaca seluruh referensi** agar gaya visual 1:1 terjaga:
1. Periksa folder `/home/antigravity/references/`:
   - Baca `STYLE_BIBLE.md` dan `CASE_STUDY_VIDEOS.md` untuk aturan proporsi, shader, pencahayaan, kamera, dan struktur cerita.
   - Jalankan `bash scripts/inspect_refs.sh /home/antigravity/references /tmp/ref_study` untuk mengecek apakah ada file `.mp4` baru di `/home/antigravity/references/videos/`. Jika ada, script akan mengekstrak *contact sheet* 1 fps yang wajib Anda tinjau menggunakan `view_file`.
2. Jika `/home/antigravity/references/` tidak ada di workspace saat ini, baca file bawaan skill [`references/STYLE_RULES.md`](references/STYLE_RULES.md).

---

## Tahap 2 — Analisis Naskah PDF
1. **Ekstrak teks & struktur PDF:**
   - Jalankan `python3 scripts/extract_pdf.py "<path/ke/naskah.pdf>" work/<slug>/pdf_extracted.json`.
   - Jika PDF berisi ilustrasi/tabel/diagram visual, tinjau juga halamannya secara langsung dengan `view_file`.
2. **Audit isi PDF (`work/<slug>/ANALYSIS.md`):**
   - Tentukan jenis input:
     - **Mode A (Sudah berupa naskah/skrip narasi):** Pertahankan alur/dialog utama, padatkan jeda, dan sesuaikan durasi ke target `55–65 detik` (`~3.7 kata/detik`, ~`200–240 kata`)—kecuali user meminta durasi spesifik.
     - **Mode B (Artikel, cerita panjang, atau materi edukasi):** Saring fakta paling mengejutkan dan mekanisme sebab-akibat visualnya, lalu tulis ulang mengikuti **Formula 5 Babak**:
       1. **Paradox Hook (0–3s, Kalimat 1):** Fakta paradoks langsung, tanpa intro/salam.
       2. **Setting (1–2 kalimat):** Waktu, tempat spesifik, taruhan (*present tense*).
       3. **Escalation & Mockery (3–4 beat):** Keraguan/ejekan tokoh lain, ketegangan meningkat.
       4. **Pivot (`"You see..."` / `"So how..."`):** Penjelasan mekanisme/logika lewat analogi visual sehari-hari, disertai pergeseran pencahayaan (mis. *day → golden* atau *interior indigo + spotlight*).
       5. **Ironic Payoff (1–2 kalimat terakhir):** Ledakan/klimaks/ironi jatuh tepat di kata terakhir.
   - Inventarisasi kebutuhan produksi dari PDF:
     - **Cast 2D:** Daftar karakter, kostum, aksesori kepala/kumis, properti tangan, dan daftar ekspresi yang dibutuhkan tiap beat.
     - **Set 3D:** Lokasi utama, objek hero 3D (pintu brankas, tenda, ranjang sel, benteng), tekstur *Canvas2D* yang harus dilukis, dan *foreground framing props*.
     - **Mood Pencahayaan:** Peta perubahan preset (`day`, `golden`, `night_interior`) per shot.

---

## Tahap 3 — Finalisasi Skrip, Audio & Word Timings
1. Simpan teks narasi final (hanya kalimat yang diucapkan) ke `work/<slug>/script_spoken.txt` dan breakdown lengkapnya ke `work/<slug>/SCRIPT.md`.
2. **Audio & Timing (`words.json`):**
   - **Jika user menyediakan audio voiceover (`.wav`/`.mp3`):** Gunakan transkripsi word-level (jika tersedia) atau sesuaikan `words.json` dengan durasi audio asli.
   - **Jika tidak ada file audio voiceover:** Jalankan `python3 scripts/build_words_timing.py work/<slug>/script_spoken.txt work/<slug>/audio 3.7` untuk menghasilkan:
     - `words.json` (timestamp per kata dan `startFrame`/`endFrame` @ 30 fps)
     - `bed.wav` (musik *pizzicato* ritmis sebagai dasar audio bed; dapat dicampur dengan TTS jika user mengaktifkan TTS atau diganti voiceover nanti).

---

## Tahap 4 — Bangun Proyek Three.js (1:1 Visual & Direction Rules)
Buat proyek Three.js di `work/<slug>/scene/` (`1080×1920`, `30 fps`, WebGL + `three` + `postprocessing`) dengan arsitektur modular yang wajib mematuhi aturan berikut:

1. **Karakter 2D Stickman (`toon.ts` / `cast.js`):**
   - Kanvas desain `600×1000`, telapak kaki tepat di `y = 975`.
   - Tinggi dewasa `3.5` *head-heights*, kaki `1.4` *head-heights*.
   - Kepala *asymmetric rounded bean* (`H/W ≈ 0.93`, dagu tirus, pipi condong `~10%` ke arah hadap), isi `#fef9f6`, **tanpa blush & tanpa eye highlight**.
   - Lengan & kaki garis tunggal tipis (`0.055 × headWidth`), tangan *ink-dot*.
   - Outline **dark plum** (`#201628`–`#2f1d28`, bukan `#000000`), `~3×` lebih tebal di bawah/sisi bayangan.
   - Billboard menghadap kamera pada **layer `NOINK`** (`mesh.layers.set(1)`), memakai **lit card shader** (`MeshLambertMaterial` + `onBeforeCompile`, `receiveShadow = true`) agar sorotan cahaya jendela/lampu memotong tubuh 2D secara nyata + *multiplicative contact shadow blob* di lantai.
   - Animasi *on ones* (tanpa idle bounce), kedip tiap `0.5–2.3 s` (`4 frame`: half/shut/shut/half), walk cycle `9–12 f/step` (`5%` bob, `1–7°` lean), reaksi mendarat **0–3 frame sebelum kata pemicu**.

2. **Dunia 3D Painterly (`paint.js`, `shade.js`, `lights.js`):**
   - Semua permukaan memakai tekstur prosedural `Canvas2D` (`512×512`) dengan *per-tile HSL jitter* (`±10%` L, `±5°` H) dan garis sambungan terlukis (`3–5 px`).
   - Material 3D memakai *two-tone shader* (`lit` hangat + `shade` biru-indigo/ungu; **dilarang bayangan hitam pekat `#000000`**).
   - Gunakan `LightPreset` per shot (`day`, `golden`, atau `night_interior` dengan *SpotLight* hangat memproyeksikan bayangan).

3. **Post-Processing (`EffectComposer`, MSAA 4×) — Urutan Wajib:**
   1. `InkPass` (hanya layer dunia 3D; kecualikan `NOINK`; garis `#030303`, `~5.1 px` dekat → `3.3 px` jauh pada *depth jump* `>1%` & *convex crease* `>35°`; tanpa garis sudut dinding-lantai interior).
   2. `LensBlur` (Thin-Lens DOF: `cInf = 10–16 px` untuk CU/MS, `0 px` untuk Wide; fokus di mata karakter).
   3. `Bloom` (khusus emissive HDR `luminanceThreshold = 1.0`, `intensity = 0.5`, `radius = 0.6`).
   4. `Neutral ToneMapping` + `Grade` (tanpa film grain).

4. **Kamera & Penyutradaraan (`story.js`):**
   - Minim *hard cut*: pakai *4-frame white flash* setelah hook, *6–8 frame crossfade* antar lokasi, atau *continuous glide* mengikuti objek.
   - Transisi kamera memakai `smootherstep` (`18–40 frame`).
   - **Anti-static hold:** setiap hold wajib merayap maju (*creeping push-in*) `0.15%–0.35%/frame` (`0.6%/f` pada kata kunci).
   - Terapkan `4–5°` *Dutch tilt* untuk ketegangan dan *7-frame decaying flip-shake* pada benturan/ledakan.
   - Pasang *foreground framing props* pada ~25% shot dengan *sight-line culling* agar dinding tidak menghalangi lensa.

5. **Kontrak Deterministik untuk Renderer:**
   - Halaman `index.html` harus mengekspos:
     - `window.__SHORT_READY__ = true` setelah aset & shader siap
     - `window.__SHORT_META__ = { totalFrames, fps: 30, width: 1080, height: 1920 }`
     - `window.renderFrame(frameIndex)` yang menyetel waktu deterministik (`frameIndex / 30`) dan merender satu frame penuh melalui `EffectComposer`.

---

## Tahap 5 — Stop-Frame QA Check (Wajib Sebelum Render Penuh)
Jangan langsung merender 1800 frame tanpa cek!
1. Pastikan `playwright` atau `puppeteer-core` tersedia di proyek (`npm install --no-save playwright` atau `puppeteer-core` jika belum ada).
2. Render 2–3 frame sampel per shot (awal, tengah, klimaks):
   ```bash
   node scripts/render_video.mjs work/<slug>/scene work/<slug>/qa --stills 15,150,450,900,1350,1650
   ```
3. Buka setiap `still_*.png` dengan `view_file` dan periksa checklist berikut:
   - [ ] Kamera tidak terhalang dinding/prop dekat lensa.
   - [ ] Karakter 2D menapak di lantai dengan *contact shadow* (tidak melayang).
   - [ ] Karakter 2D tidak terbungkus kotak garis hitam dari `InkPass`.
   - [ ] Bayangan dunia bernuansa biru-indigo (bukan hitam pekat) dan cahaya jendela/api terlihat jelas.
   - [ ] Jika ada *captions*, posisinya bersih di area *lower-middle* dan tidak terpotong.
4. Perbaiki koordinat kamera/shader jika ada temuan QA sebelum lanjut ke tahap akhir.

---

## Tahap 6 — Render Penuh & Finalisasi Video
1. Render seluruh frame dan gabungkan menjadi video MP4:
   ```bash
   node scripts/render_video.mjs work/<slug>/scene work/<slug>/out
   ```
2. Gabungkan `video_silent.mp4` dengan trek audio (`voice.wav` + `bed.wav` atau `bed.wav` saja jika voiceover menyusul):
   ```bash
   ffmpeg -y -i work/<slug>/out/video_silent.mp4 -i work/<slug>/audio/bed.wav \
     -c:v copy -c:a aac -b:a 192k -shortest work/<slug>/out/final.mp4
   ```
   *(Jika ada `voice.wav`, mix dengan `amix` atau ducking agar musik berada ~6–10 dB di bawah suara narasi.)*
3. Laporkan ringkasan hasil kepada user beserta lokasi file `final.mp4`, `SCRIPT.md`, dan hasil QA frame.
