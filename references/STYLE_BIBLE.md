# Style Bible: 2D Stickman in Painterly 3D World

Dokumentasi ini merangkum parameter teknis terukur untuk mereplikasi gaya visual dan penyutradaraan video Shorts `@RicksClips3000` menggunakan Three.js.

---

## 1. Format & Spesifikasi Output
- **Resolusi:** `1080 × 1920` (vertikal 9:16), `30 fps` (atau 2K `1440 × 2560` untuk ekspor final).
- **Durasi:** `55–65 detik` (~`1650–1950` frame).
- **Audio & Tempo Narasi:** `3.5–4.1 kata/detik` (median `~3.7 kata/detik`), nyaris tanpa jeda mati (`< 1 detik` total jeda panjang per video). Tanpa intro, logo, maupun outro.
- **Subtitle / Captions (Opsional):** `1–2 kata` per muncul, font sans-serif tebal putih dengan *outline* hitam pekat, posisi *lower-middle*, berganti tepat pada ketukan kata (*hard swap*).

---

## 2. Formula Penulisan Skrip (Ide → Timeline)
Setiap skrip mengikuti struktur 5 babak tanpa basa-basi:
1. **Paradox Hook (0–3 detik / Kalimat 1):** Pernyataan fakta yang terdengar mustahil atau ironis (*"He rolled a bomb into the enemy camp, and made sure it wouldn't go off."*). Tidak ada *"Hey guys"* atau pengantar.
2. **Setting (1–2 kalimat):** Waktu, tempat spesifik, dan taruhan cerita dalam *present tense*.
3. **Escalation & Mockery (3–4 beat):** Tokoh otoritas atau kerumunan meragukan/menertawakan/menguji situasi; ketegangan naik di setiap beat dengan dialog singkat.
4. **The Pivot (`"You see..."` / `"So what's in there?"`):** Titik balik penjelasan mekanisme fisik/logika cerita menggunakan **analogi sehari-hari** yang mudah divisualisasikan (mis. sumbu melilit tabung kayu seperti benang pada gulungan). Biasanya disertai perubahan pencahayaan menjadi lebih dramatis/dingin.
5. **Ironic Payoff / Twist (1–2 kalimat terakhir):** Puncak kejadian (ledakan, terungkapnya rahasia, atau konsekuensi ironis) tepat di kata terakhir sebelum video selesai/loop.

---

## 3. Karakter 2D Stickman (Billboard di Ruang 3D)

### A. Proporsi & Desain Kanvas
- **Kanvas Desain:** `600 × 1000 px` per karakter, telapak kaki menapak tepat pada `y = 975`.
- **Tinggi Dewasa:** `~3.5 × tinggi kepala` (`head-heights`); panjang kaki `~1.4 × tinggi kepala`.
- **Bentuk Kepala:** *Rounded bean* (bukan lingkaran/elips sempurna), rasio `H/W ≈ 0.93–0.96`, bagian dagu sedikit lebih tirus, puncak sedikit membulat-runcing, asimetri pipi `~10%` ke arah hadap karakter, dan sedikit kemiringan (*tilt* `1°–8°`).
- **Warna Wajah:** Putih kertas hangat (`#fef9f6`, luminance `~0.93`), **tanpa blush** dan **tanpa highlight/kilau putih di mata**.
- **Tubuh & Anggota Gerak:** Torso berbentuk kapsul/kacang membulat dengan detail pakaian datar (garis kancing, kerah, sabuk, pola garis). Lengan dan kaki berupa garis tunggal tipis (`~0.055 × lebar kepala`) dengan ujung tangan titik bulat (*ink-dot hands*) atau sepatu minimal.
- **Outline Karakter:** Warna **dark plum** (`#201628` – `#2f1d28`), **jangan gunakan hitam murni (`#000000`)**. Ketebalan garis bervariasi: **~3× lebih tebal di sisi bawah/bayangan** dibanding sisi atas kepala.

### B. Integrasi 2D ke Dunia 3D (Sangat Penting)
- **Bukan `MeshBasicMaterial`:** Karakter tidak boleh terlihat seperti stiker *clipart* yang menyala sendiri (*unlit*). Karakter menggunakan `MeshLambertMaterial` yang dimodifikasi (*custom card shader*) agar:
  - Menerima warna cahaya & bayangan adegan (misalnya sorotan cahaya jendela atau cahaya api unggun yang membelah tubuh karakter).
  - Memiliki gradasi bayangan lembut di sisi yang membelakangi matahari/lampu.
  - Memiliki *inner warm rim light* tipis (`~2 px`) pada adegan *golden hour* atau cahaya api.
- **Contact Shadow:** Wajib memasang *blob* bayangan gelap lembut (*multiplicative blend*) tepat di lantai di bawah kaki karakter agar karakter tidak terlihat melayang.
- **Layer `NOINK`:** Semua *billboard* karakter ditempatkan pada layer khusus yang dikecualikan dari *world InkPass* agar tidak muncul kotak/garis tepi ganda di sekitar bidang transparan karakter.

### C. Aksi & Animasi Karakter
- **Pose *On Ones* (Tanpa Idle Loop / Tanpa Squash-and-Stretch):** Karakter tidak bernapas memantul terus-menerus atau melar seperti karet. Gerakan terjadi pada *acting beats* yang dieksekusi **0–3 frame sebelum kata terkait diucapkan**.
- **Ekspresi Wajah (Swappable Sheets):** Setidaknya 6–14 ekspresi (netral/deadpan, sombong/smug, gugup, terkejut, berteriak, menyeringai, bingung).
- **Kedipan Mata:** Terjadi setiap `0.5–2.3 detik` selama `4 frame` (`half → shut → shut → half`), serta otomatis berkedip saat berganti ekspresi.
- **Siklus Jalan (*Walk Cycle*):** `9–12 frame` per langkah, *vertical body bob* `3%–7%` (ideal `5%`), condong ke depan `1°–7°`, kaki tumpu menapak solid di lantai (*planted foot*, tidak selip).
- **Properti Karakter:** Benda yang dipegang (cangkir, bom, palu, tas) di-*parent* ke koordinat tangan agar ikut bergerak natural saat karakter beraksi.

---

## 4. Dunia 3D Bergaya *Painterly Textured*

### A. Tekstur Lukis Tangan (*Procedural Canvas2D*)
- Semua permukaan 3D (kayu, batu bata, beton sel penjara, ubin lantai, kain tenda, rumput) digambar pada `Canvas2D` (`512×512`) alih-alih warna polos atau tekstur foto PBR:
  - **Per-Tile Color Jitter:** Variasi HSL per balok/papan (`±10%` lightness, `±5°` hue, `±15%` saturation) agar pengulangan tekstur tidak terasa seperti ubin mekanis.
  - **Painted Seams:** Celah antar papan/batu/ubin dilukis sebagai garis gelap lembut (`3–5 px` di skala 1080p), bukan hitam pekat.
- **Background Jauh:** Langit menggunakan shader gradien 5-stop elevation; pegunungan/kota jauh bisa berupa *painted backdrop* datar atau siluet sederhana dengan *aerial perspective fog* (`fog = warna horizon`).

### B. Shader Dunia Two-Tone
- Material 3D menggunakan `MeshLambertMaterial` dengan `onBeforeCompile`:
  - `sunTerm = sunVis * smoothstep(0.0, uTerm, max(dot(N, L), 0.0))`
  - Menggabungkan warna **Lit Key** (hangat) dan **Shade** (biru-indigo/ungu) dengan tetap mempertahankan sedikit *cosine wrap* (`uLambert ≈ 0.35`) agar bentuk 3D tetap bervolume.

---

## 5. Pencahayaan & Color Grading

| Preset | Arah Cahaya (Relatif Kamera) | Warna Lit (Linear RGB) | Warna Shade & Lift | Langit & Kabut |
| :--- | :--- | :--- | :--- | :--- |
| **Day (Siang Cerah)** | `az = 75°`, `el = 48°` | `[1.58, 1.50, 1.33]` (kuning-putih hangat) | Shade `[0.30, 0.29, 0.36]`, Lift `[0.05, 0.06, 0.11]` (biru sejuk di bayangan) | Top `#3e7fd2` → Horizon `#b8d0ec`, Fog `25→300 m` |
| **Golden / Sunset** | `az = 6°`, `el = 7°` (*backlit*) | `[1.50, 0.68, 0.24]` (oranye-emas) | Shade `[0.15, 0.15, 0.30]`, Lift `[0.04, 0.06, 0.17]` (bayangan ungu-biru) | Top `#6a4f8c` → Horizon `#ffd08a`, Fog `50→380 m` |
| **Night / Interior Gelap** | Key *spotlight* hangat / api (`#ffab5e`) | Hangat tinggi lokal (`SpotLight`/`PointLight`) | Ambient indigo pekat (`#1e204d` – `#302f68`), **bukan hitam pekat** | Biru malam / kabut indigo |

**Aturan Emas Warna:**
- **Dilarang memakai hitam murni (`#000000`) pada bayangan.** Bayangan selalu memiliki rona biru-indigo atau ungu gelap.
- **Light Pools:** Pada adegan interior (sel penjara, tenda perang), gunakan *SpotLight* atau *DirectionalLight* dengan `castShadow = true` agar garis teralis/pintu memproyeksikan cahaya hangat di atas ruangan biru dingin.

---

## 6. Urutan Post-Processing Pipeline (`EffectComposer`, MSAA 4×)
Urutan pass **tidak boleh tertukar**:
1. **`InkPass` (Pre-DOF):** Membaca buffer Normal & Depth geometri 3D (kecuali layer `NOINK`). Menggambar garis `#030303` (`~5.1 px` dekat, `~3.3 px` jauh pada 1080p) hanya pada siluet, lompatan kedalaman (`>1%`), dan lipatan cembung (`>35°`). Pertemuan dinding-lantai interior tidak diberi garis.
2. **`LensBlur` (Thin-Lens DOF):** Dijalankan setelah `InkPass` agar garis tinta ikut buram bersama objek latar/depan.
   - `cInf` (`1080p px`): `12–16 px` untuk *Close-Up/Medium Shot*, `7 px` untuk *Medium-Wide*, `0 px` untuk *Wide/Establishing Shot*.
   - Fokus dikunci pada mata karakter utama.
3. **`Bloom` (Selective Emissive):** `luminanceThreshold = 1.0`, `intensity = 0.5`, `radius = 0.6`. Hanya api, lampu, matahari, emas berkilau, dan ledakan yang boleh melewati threshold `1.0`.
4. **`ToneMapping` (PBR Neutral):** Warna langit/kabut di-inversi terlebih dahulu (*untone*) agar tidak pudar oleh kurva *tone mapper*.
5. **`Grade`:** Penyesuaian kontras & saturasi akhir (**Film grain DIMATIKAN** agar garis tetap bersih dan ukuran render optimal).

---

## 7. Penyutradaraan & Grammar Kamera
- **Minim Hard Cut:** Hampir tidak ada *hard cut* biasa. Transisi menggunakan:
  - **4-frame White Flash** setelah kalimat *hook*.
  - **6–8 frame Crossfade Dissolve** saat berpindah lokasi/waktu.
  - **Continuous Camera Glide:** Kamera meluncur mengikuti objek (bom menggelinding, karakter berjalan, atau mengintip lewat pintu/teralis).
- **Easing:** Semua perpindahan kamera menggunakan kurva *symmetric smootherstep* berdurasi `18–40 frame` (kecepatan puncak dibatasi agar nyaman dilihat di layar vertikal).
- **Anti-Static Hold:** Kamera **tidak pernah diam 100%**. Saat menahan shot dialog, kamera selalu merayap maju (*creeping push-in*) `0.15%–0.35% per frame` (`0.6%/frame` pada kata penekanan).
- **Dutch Tilt & Impact Shake:** Kemiringan kamera `4°–5°` untuk ketegangan/komedi. Saat benturan atau ledakan, terapkan *flip-shake* (osilasi posisi/rotasi berganti tanda tiap frame yang meluruh dalam `7 frame`).
- **Foreground Framing:** Pada ~25–30% shot, letakkan objek dekat lensa (teralis sel, tiang tenda, pilar) yang diburamkan oleh DOF untuk menciptakan ilusi kedalaman ruang 3D yang kuat.
