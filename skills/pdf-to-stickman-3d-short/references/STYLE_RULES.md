# Condensed Style & Shader Reference (`@RicksClips3000` 2D-in-3D)

Gunakan angka-angka ini sebagai target keras saat membangun adegan Three.js. Jika `/home/antigravity/references/` tersedia, baca juga `STYLE_BIBLE.md` dan `CASE_STUDY_VIDEOS.md` di sana.

## 1. Karakter 2D Stickman (Canvas2D `600×1000`, telapak kaki `y=975`)
- **Tinggi Dewasa:** `3.5` *head-heights*; kaki `1.4` *head-heights*.
- **Kepala:** *Asymmetric rounded bean* (`H/W = 0.93`, dagu lebih tirus, pipi menonjol `~10%` ke arah hadap, miring `1°–8°`). Isi putih hangat `#fef9f6` (`luma ~0.93`). **Tanpa blush, tanpa kilau/highlight putih di mata.**
- **Limbs:** Garis tunggal tipis (`0.055 × headWidth`), tangan berupa titik tinta (*ink-dot*).
- **Outline Karakter:** Dark plum `#201628`–`#2f1d28` (jangan `#000000`). Ketebalan `~3×` lebih tebal di sisi bawah/bayangan dibanding sisi atas.
- **Integrasi 3D:** Billboard menghadap kamera pada layer `NOINK` (`layer 1`), material `MeshLambertMaterial` + *custom card shader* (`receiveShadow = true`, menerima *light pools* & *directional shadow*, gradasi sisi bayangan, *inner warm rim 2 px* saat golden/api). Wajib ada *multiplicative contact shadow blob* di lantai bawah kaki.
- **Animasi:** *On ones* (tanpa idle breathing loop atau squash-stretch). Reaksi/pose mendarat `0–3 frame` sebelum kata pemicu. Kedip tiap `0.5–2.3 s` (`4 frame`: half/shut/shut/half) + tiap ganti ekspresi. Jalan: `9–12 f/langkah`, bob `5%`, condong `1°–7°`, kaki tumpu menapak solid.

## 2. Dunia 3D & Tekstur Lukis Tangan
- **Tekstur:** `Canvas2D` `512×512` untuk semua material (kayu, batu bata, beton, ubin, tenda, rumput) dengan variasi HSL per ubin (`±10%` L, `±5°` H, `±15%` S) dan celah/nat gelap `3–5 px`.
- **Two-Tone World Shader (`onBeforeCompile` pada `MeshLambertMaterial`):**
  - `sunTerm = sunVis * smoothstep(0.0, uTerm, max(dot(N, L), 0.0))`
  - Campur warna `uLitCol` (hangat) dan `uShadeCol` (indigo/ungu dingin) + `uShadeLift` (hanya di area bayangan).

## 3. Preset Pencahayaan
- **Day:** sun `az 75°`, `el 48°` (relatif kamera, dibekukan per shot), `lit [1.58, 1.50, 1.33]`, `shade [0.30, 0.29, 0.36]`, `lift [0.05, 0.06, 0.11]`, langit `#3e7fd2 → #b8d0ec`, fog = warna horizon (`25→300 m`).
- **Golden / Sunset:** backlit `az 6°`, `el 7°`, `lit [1.50, 0.68, 0.24]`, `shade [0.15, 0.15, 0.30]`, `lift [0.04, 0.06, 0.17]`, langit `#6a4f8c → #ffd08a`, fog `#efb489` (`50→380 m`).
- **Night / Interior Gelap:** ambient indigo pekat `#1e204d`–`#302f68` (**dilarang hitam murni `#000000`**), dipadukan *SpotLight* / *PointLight* hangat (`#ffab5e`) dengan *shadow map* aktif agar garis jendela/pintu jatuh di lantai & tubuh 2D karakter.

## 4. Urutan Post-Processing (`EffectComposer`, MSAA 4×)
1. **`InkPass` (Pre-DOF):** Hanya render normal+depth geometri 3D (kecuali layer `NOINK`). Garis `#030303` (`5.1 px` dekat → `3.3 px` jauh @1080p) pada *depth jump* `>1%` dan *convex crease* `>35°`. Jangan beri garis pada pertemuan dinding-lantai interior.
2. **`LensBlur` (Thin-Lens DOF):** Setelah `InkPass` agar garis tinta ikut buram. `cInf = 10–16 px` untuk CU/MS, `7 px` untuk park/medium-wide, `0 px` untuk wide. Fokus pada mata karakter utama.
3. **`Bloom`:** Additive, `luminanceThreshold = 1.0`, `intensity = 0.5`, `radius = 0.6` (hanya api, lampu, emas bercahaya, matahari, ledakan).
4. **`Neutral ToneMapping` + `Grade`:** Tanpa film grain.

## 5. Kamera & Skrip
- **Skrip:** `~3.7 kata/detik` (`55–65 s`), 5 babak: *Paradox Hook → Setting → Escalation/Mockery → "You see..." Mechanism + Analogy → Ironic Payoff*.
- **Kamera:** Hampir tanpa *hard cut* (pakai *4-frame white flash* setelah hook, *6–8 frame crossfade* pindah tempat, atau *continuous glide*). Perpindahan `smootherstep` `18–40 frame`. Hold selalu *creeping push-in* `0.15–0.35%/f` (`0.6%/f` saat kata penting). Dutch tilt `4–5°`, impact flip-shake meluruh `7 frame`, *foreground framing prop* pada `~25%` shot.
