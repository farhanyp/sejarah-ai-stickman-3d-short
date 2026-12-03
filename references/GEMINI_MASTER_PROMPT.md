# Master Prompt untuk Gemini (Replikasi 1:1 di Three.js)

Gunakan prompt di bawah ini agar Gemini menghasilkan kode Three.js yang **identik secara gaya visual, shader, pencahayaan, animasi stickman, dan penyutradaraan kamera** dengan referensi `@RicksClips3000`.

---

## Opsi 1: Full Master Prompt (Copy-Paste Langsung)

```text
You are an expert Three.js graphics engineer and animation director. Build a complete, deterministic 1080x1920 (9:16 vertical, 30 fps) Three.js animation engine that replicates the exact 2D-stickman-in-3D-painterly-world style (inspired by @RicksClips3000 Shorts).

STRICTLY FOLLOW ALL MEASURED RULES BELOW. Do NOT use generic low-poly flat colors, unlit clipart stickers, or freehand camera wobble.

1. SCRIPT & TIMING ARCHITECTURE
Given a topic, output a ~55–65s script (~3.7 words/s, zero dead pauses) structured in 5 beats:
- Beat 1 (Hook, 0–3s): Immediate paradox stated as fact. No intro.
- Beat 2 (Setting): Present tense, concrete location and stakes.
- Beat 3 (Escalation): 3–4 rising beats where peers/authority mock or test the situation.
- Beat 4 (Pivot - "You see..." / "So how?"): Shift lighting mood (cooler/deeper blue or dramatic spotlight) and explain the physical mechanism with a simple visual analogy.
- Beat 5 (Twist/Payoff): Final punchline/disaster ending cleanly on the last word.
Represent the entire timeline as a frame-indexed shot plan (shots, camera keyframes, light preset per shot, DOF focus target, impact kicks, and word-synced action triggers landing 0–3 frames BEFORE the spoken word).

2. 2D STICKMAN CHARACTERS (CANVAS2D BILLBOARDS IN 3D)
Render characters onto high-res Canvas2D textures (600x1000 design space, feet anchored at y=975) applied to camera-facing billboards in Three.js:
- Proportions: Adults = 3.5 head-heights tall; legs = 1.4 head-heights.
- Head: Asymmetric rounded bean (H/W = 0.93), slightly narrower chin, ~10% cheek bulge toward facing direction, slight tilt. Off-white fill (#fef9f6), brightness ~0.93. NO blush, NO eye shine/catchlights.
- Limbs: Thin single-stroke stick arms and legs (stroke width ~0.055 * headWidth) with solid ink-dot hands.
- Outline: Dark plum (#201628 to #2f1d28), NEVER pure black. Variable stroke weight: ~3x thicker on bottom/shadow edges than top edges.
- Animation: Pose on ones (no idle breathing loops, no squash-and-stretch). Swappable expression sheets (neutral, smug, nervous, shocked, shouting, grinning). Blinks every 0.5–2.3s (4 frames: half, shut, shut, half) + on expression swaps. Walks: 9–12 frames/step, 5% vertical bob, 1–7 deg lean, planted stance foot.
- Grounding: Every character MUST have a tight multiplicative dark contact shadow blob on the floor directly beneath their feet + cast shadow when backlit.

3. PAINTERLY 3D WORLD & TWO-TONE SHADING
- Textures: Generate all world textures procedurally via Canvas2D (planks, stone blocks, brick, plaster, fabric, grass) with painted dark seams (3–5 px) and per-tile HSL jitter (+-10% lightness, +-5 deg hue) to break repetition.
- Custom Two-Tone Shader (onBeforeCompile on MeshLambertMaterial):
  - Clamp N·L with smoothstep(0.0, term, ndl) * shadowVisibility into a warm LIT multiplier and a cool SHADE multiplier + additive shade lift.
  - Day preset: sun az=75 deg, el=48 deg (camera-relative, frozen per shot), lit=[1.58,1.50,1.33], shade=[0.30,0.29,0.36], lift=[0.05,0.06,0.11], sky gradient #3e7fd2 (top) -> #b8d0ec (horizon), matching fog (25–300m).
  - Golden/Dramatic preset: backlit az=6 deg, el=7 deg, lit=[1.50,0.68,0.24], shade=[0.15,0.15,0.30], lift=[0.04,0.06,0.17], sky #6a4f8c -> #ffd08a, fog #efb489 (50–380m).
  - Interior/Night preset: deep indigo ambient (#1e204d), warm tungsten/sunbeam SpotLight/DirectionalLight pools casting crisp window/door shadows.
- Card Lighting Shader: 2D character billboards MUST use a custom lit shader (never unlit MeshBasicMaterial) that multiplies scene tint, directional shadow visibility (so window light beams and shadows cut across 2D characters), a subtle horizontal shadow gradient across the head/torso, and a 2px inner warm rim light during golden/firelit shots.

4. POST-PROCESSING PIPELINE (EXACT PASS ORDER)
Configure EffectComposer (MSAA 4x) in this exact sequence:
1) InkPass (before DOF): Render a normal+depth pre-pass of 3D world geometry ONLY. Put all 2D character billboards on a separate Three.js layer (NOINK) excluded from the ink pass. Draw #030303 outlines (~5px near, ~3px far at 1080p) on depth jumps (>1%) and convex creases (>35 deg). Omit interior wall-floor concave seams.
2) Thin-Lens DOF Pass: Blur foreground framing props (placed close to camera in ~25% of shots) and distant backgrounds (cInf = 10–16 px on closeups/mediums, 0 px on wide establishing shots). Focus locked on the primary character's eyes.
3) Bloom Pass: Additive bloom ONLY for HDR emissives (fire, lamps, explosions, sun disc) with luminanceThreshold = 1.0, intensity = 0.5, radius = 0.6.
4) Tone Mapping: PBR Neutral (ACES/Neutral) with pre-inverted target colors for sky/fog so colors don't wash out.
5) Subtle Grade Pass + NO film grain.

5. CAMERA & DIRECTION RULES
- Almost zero hard cuts. Use 4-frame white flash after the hook, 6–8 frame crossfade on location jumps, or continuous camera glides tracking a moving prop/character.
- Camera moves use symmetric smootherstep easing over 18–40 frames.
- NEVER leave the camera completely static: during dialogue holds, push in continuously at 0.15%–0.35% per frame (0.6%/f on punch words).
- Use 4–5 deg Dutch rolls for tension/comedy and 7-frame decaying alternating-sign positional shakes on physical impacts/explosions.
- Add foreground framing props (doorframes, bars, pillars, crates) softly blurred at frame edges for parallax depth, and ensure sight-line culling so no wall ever blocks the camera.

6. DELIVERABLE
Write clean, modular Three.js (ES modules / TypeScript) code with:
- Procedural Canvas2D texture & character puppet generator
- Custom two-tone world shader, lit 2D card shader, and screen-space InkPass
- Lighting preset manager + post-processing composer
- Deterministic frame-driven renderFrame(frameIndex) loop driven by a declarative SHOTS & TIMELINE config for a complete sample scene demonstrating day, golden/interior light-beam, camera glide, impact shake, and 2D stickman acting.
```

---

## Opsi 2: Alur Bertahap (Agar Gemini Tidak Memotong/Menyederhanakan Shader)

Jika proyek yang dibuat cukup panjang, pecah permintaan ke Gemini menjadi 3 tahap:
1. **Tahap 1 — Engine Visual (`lights.ts`, `shade.ts`, `ink.ts`, `post.ts`):** Minta Gemini membuat dunia uji sederhana (1 bangunan + lantai kayu + 1 objek) dengan *two-tone shader*, *sky gradient*, *InkPass* (`NOINK` layer), dan *Thin-Lens DOF*. Verifikasi 1 frame terlebih dahulu untuk memastikan bayangan berwarna biru-indigo (bukan hitam pekat) dan garis tepi rapi.
2. **Tahap 2 — Rig Karakter 2D (`toon.ts`, `cardshade.ts`):** Minta Gemini membuat *Canvas2D bean-head stickman generator* dengan garis *dark plum* tebal-bawah, *contact shadow blob*, dan *cardShade* agar sorotan cahaya jendela/api bisa memotong tubuh 2D karakter.
3. **Tahap 3 — Skrip & Sutradara (`story.ts`):** Berikan topik cerita Anda, minta Gemini menyusun skrip 5 babak (`~3.7 kata/detik`) lalu memetakan setiap kalimat ke `SHOTS`, `CAMS` (*smootherstep* + *creeping push-in*), `KICKS` (*7-frame shake*), dan aksi karakter (`0–3 frame` sebelum kata).
