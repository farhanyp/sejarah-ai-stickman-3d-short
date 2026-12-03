// Procedural hand-painted Canvas2D textures (512x512) with per-tile HSL jitter and painted seams.
import * as THREE from "three";

export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const _c = new THREE.Color();
const _hsl = { h: 0, s: 0, l: 0 };

export function jit(r, hex, dv = 0.1, dh = 5, ds = 0.12) {
  _c.set(hex).getHSL(_hsl);
  const k = (a) => 1 + (r() * 2 - 1) * a;
  _c.setHSL(
    (_hsl.h + ((r() * 2 - 1) * dh) / 360 + 1) % 1,
    Math.min(1, _hsl.s * k(ds)),
    Math.min(0.96, Math.max(0.06, _hsl.l * k(dv)))
  );
  return "#" + _c.getHexString();
}

const pick = (r, arr) => arr[Math.floor(r() * arr.length) % arr.length];
const texCache = new Map();

export function makeCanvasTex(key, w, h, draw, repeatX = 1, repeatY = 1) {
  let tex = texCache.get(key);
  if (!tex) {
    const cv = document.createElement("canvas");
    cv.width = w;
    cv.height = h;
    const g = cv.getContext("2d");
    let seed = 1337;
    for (let i = 0; i < key.length; i++) seed = (seed * 31 + key.charCodeAt(i)) | 0;
    draw(g, mulberry32(seed), w, h);
    tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    texCache.set(key, tex);
  }
  if (repeatX !== 1 || repeatY !== 1) {
    const cl = tex.clone();
    cl.repeat.set(repeatX, repeatY);
    cl.needsUpdate = true;
    return cl;
  }
  return tex;
}

export const woodPlanks = (key = "wood", cols = ["#c68b54", "#b87c46", "#d29a62", "#ba814b"], rx = 2, ry = 2) =>
  makeCanvasTex(
    key,
    512,
    512,
    (g, r) => {
      for (let i = 0; i < 12; i++) {
        const y0 = Math.round((i * 512) / 12);
        const bh = Math.ceil(512 / 12);
        g.fillStyle = jit(r, pick(r, cols), 0.09, 4, 0.1);
        g.fillRect(0, y0, 512, bh);
        // brush grain
        g.strokeStyle = "rgba(80,45,20,0.22)";
        g.lineWidth = 2;
        for (let k = 0; k < 3; k++) {
          const gy = y0 + 7 + r() * (bh - 14);
          g.beginPath();
          g.moveTo(0, gy);
          g.bezierCurveTo(170, gy + (r() - 0.5) * 8, 340, gy + (r() - 0.5) * 8, 512, gy);
          g.stroke();
        }
        // seam
        g.fillStyle = "#3f2618";
        g.fillRect(0, y0, 512, 3);
        const joint = Math.floor(r() * 440) + 36;
        g.fillRect(joint, y0, 3, bh);
      }
    },
    rx,
    ry
  );

export const paintedWall = (key = "wall", base = "#d9cdb8", seam = "rgba(58,46,56,0.28)", rows = 8, rx = 2, ry = 2) =>
  makeCanvasTex(
    key,
    512,
    512,
    (g, r) => {
      g.fillStyle = base;
      g.fillRect(0, 0, 512, 512);
      const rh = 512 / rows;
      for (let row = 0; row < rows; row++) {
        let x = row % 2 ? -64 : 0;
        while (x < 512) {
          const w = 96 + r() * 64;
          g.fillStyle = jit(r, base, 0.08, 4, 0.12);
          g.fillRect(x + 2, row * rh + 2, w - 4, rh - 4);
          g.fillStyle = "rgba(255,255,255,0.08)";
          g.fillRect(x + 2, row * rh + 2, w - 4, 6);
          x += w;
        }
        g.fillStyle = seam;
        g.fillRect(0, row * rh, 512, 3);
      }
      // painterly dabs
      for (let i = 0; i < 65; i++) {
        g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.05)" : "rgba(35,28,55,0.06)";
        g.beginPath();
        g.ellipse(r() * 512, r() * 512, 18 + r() * 42, 10 + r() * 24, r() * 3, 0, Math.PI * 2);
        g.fill();
      }
    },
    rx,
    ry
  );

export const studyRug = () =>
  makeCanvasTex("rug", 512, 512, (g, r) => {
    g.fillStyle = "#8c2b3b";
    g.fillRect(0, 0, 512, 512);
    g.strokeStyle = "#e0b35c";
    g.lineWidth = 14;
    g.strokeRect(22, 22, 468, 468);
    g.strokeStyle = "#253159";
    g.lineWidth = 22;
    g.strokeRect(48, 48, 416, 416);
    g.fillStyle = "#253159";
    g.beginPath();
    g.arc(256, 256, 110, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = "#e8be6b";
    g.lineWidth = 8;
    g.stroke();
    g.fillStyle = "#d96b43";
    g.beginPath();
    g.arc(256, 256, 56, 0, Math.PI * 2);
    g.fill();
    for (let i = 0; i < 400; i++) {
      g.fillStyle = r() > 0.5 ? "rgba(255,240,210,0.06)" : "rgba(20,15,35,0.08)";
      g.fillRect(r() * 512, r() * 512, 6, 3);
    }
  });

export const chalkboardTex = () =>
  makeCanvasTex("chalkboard", 1024, 512, (g, r) => {
    g.fillStyle = "#244237";
    g.fillRect(0, 0, 1024, 512);
    // chalk dust smudges
    for (let i = 0; i < 90; i++) {
      g.fillStyle = "rgba(235,245,235,0.035)";
      g.beginPath();
      g.ellipse(r() * 1024, r() * 512, 40 + r() * 80, 18 + r() * 40, r() * 2, 0, Math.PI * 2);
      g.fill();
    }
    // Title in bold chalk
    g.fillStyle = "#f2f4ea";
    g.font = "bold 62px 'DejaVu Sans', sans-serif";
    g.textAlign = "center";
    g.fillText("ARTIFICIAL", 512, 128);
    g.fillText("INTELLIGENCE", 512, 202);
    g.font = "bold 32px 'DejaVu Sans', sans-serif";
    g.fillStyle = "#ffe28a";
    g.fillText("DARTMOUTH 1956", 512, 254);

    // Neural diagram on bottom half
    g.strokeStyle = "rgba(242,244,234,0.85)";
    g.lineWidth = 4;
    const cols = [
      [210, 320, 410],
      [420, 300, 370, 440],
      [630, 330, 410],
      [810, 370],
    ];
    for (let c = 0; c < cols.length - 1; c++) {
      const x1 = cols[c][0], x2 = cols[c + 1][0];
      for (let i = 1; i < cols[c].length; i++) {
        for (let j = 1; j < cols[c + 1].length; j++) {
          g.beginPath();
          g.moveTo(x1, cols[c][i]);
          g.lineTo(x2, cols[c + 1][j]);
          g.stroke();
        }
      }
    }
    for (const col of cols) {
      const x = col[0];
      for (let i = 1; i < col.length; i++) {
        g.fillStyle = "#244237";
        g.beginPath();
        g.arc(x, col[i], 18, 0, Math.PI * 2);
        g.fill();
        g.stroke();
      }
    }
  });

export const monitorTex = (mode = "code") =>
  makeCanvasTex("mon_" + mode, 512, 320, (g, r) => {
    if (mode === "error") {
      g.fillStyle = "#2a0912";
      g.fillRect(0, 0, 512, 320);
      g.strokeStyle = "#ff3b5c";
      g.lineWidth = 10;
      g.strokeRect(16, 16, 480, 288);
      g.fillStyle = "#ff4d6d";
      g.font = "bold 88px monospace";
      g.textAlign = "center";
      g.fillText("ERROR", 256, 178);
      g.font = "bold 26px monospace";
      g.fillStyle = "#ff9fb0";
      g.fillText("IF-ELSE OVERFLOW", 256, 232);
    } else if (mode === "complete") {
      g.fillStyle = "#0b2430";
      g.fillRect(0, 0, 512, 320);
      g.strokeStyle = "#36f097";
      g.lineWidth = 10;
      g.strokeRect(18, 18, 476, 284);
      g.fillStyle = "#36f097";
      g.beginPath();
      g.arc(256, 118, 52, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = "#0b2430";
      g.lineWidth = 12;
      g.lineCap = "round";
      g.lineJoin = "round";
      g.beginPath();
      g.moveTo(230, 118);
      g.lineTo(248, 138);
      g.lineTo(284, 96);
      g.stroke();
      g.fillStyle = "#e8fff3";
      g.font = "bold 46px 'DejaVu Sans', sans-serif";
      g.textAlign = "center";
      g.fillText("TUGAS SELESAI", 256, 232);
    } else {
      g.fillStyle = "#0f1c36";
      g.fillRect(0, 0, 512, 320);
      const colors = ["#57d9ff", "#ffd166", "#7ef5a6", "#ff8fa3", "#c8b6ff"];
      for (let i = 0; i < 13; i++) {
        const y = 24 + i * 21;
        const indent = (i % 4) * 20 + 22;
        const w1 = 60 + r() * 110;
        const w2 = 40 + r() * 140;
        g.fillStyle = pick(r, colors);
        g.fillRect(indent, y, w1, 10);
        g.fillStyle = "rgba(190,225,255,0.75)";
        g.fillRect(indent + w1 + 12, y, w2, 10);
      }
      g.fillStyle = "#48f29b";
      g.font = "bold 20px monospace";
      g.fillText("> AGENT AUTO-FIX: OK", 22, 304);
    }
  });

export const iceFloorTex = () =>
  makeCanvasTex(
    "ice_floor",
    512,
    512,
    (g, r) => {
      g.fillStyle = "#8cb9e0";
      g.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 40; i++) {
        g.fillStyle = pick(r, ["rgba(220,242,255,0.45)", "rgba(95,145,198,0.35)", "rgba(180,222,250,0.4)"]);
        g.beginPath();
        g.ellipse(r() * 512, r() * 512, 30 + r() * 80, 15 + r() * 45, r() * 3, 0, Math.PI * 2);
        g.fill();
      }
      g.strokeStyle = "rgba(240,250,255,0.75)";
      g.lineWidth = 2.5;
      for (let i = 0; i < 18; i++) {
        let x = r() * 512, y = r() * 512;
        g.beginPath();
        g.moveTo(x, y);
        for (let s = 0; s < 4; s++) {
          x += (r() - 0.5) * 90;
          y += (r() - 0.5) * 90;
          g.lineTo(x, y);
        }
        g.stroke();
      }
    },
    2,
    2
  );

export const mainframeTex = () =>
  makeCanvasTex("mainframe", 512, 512, (g, r) => {
    g.fillStyle = "#5c6f82";
    g.fillRect(0, 0, 512, 512);
    g.strokeStyle = "#222b38";
    g.lineWidth = 6;
    g.strokeRect(14, 14, 484, 484);
    // Two tape reels
    for (const cx of [150, 362]) {
      g.fillStyle = "#273342";
      g.beginPath();
      g.arc(cx, 150, 82, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "#d9e3ec";
      g.beginPath();
      g.arc(cx, 150, 62, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "#273342";
      g.beginPath();
      g.arc(cx, 150, 22, 0, Math.PI * 2);
      g.fill();
    }
    // Control lights
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 10; col++) {
        g.fillStyle = r() > 0.65 ? "#ff4d5a" : r() > 0.5 ? "#ffd166" : "#3a4959";
        g.fillRect(52 + col * 42, 290 + row * 44, 24, 20);
      }
    }
  });

export const chessBoardTex = () =>
  makeCanvasTex("chess", 512, 512, (g, r) => {
    const s = 64;
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 8; x++) {
        const light = (x + y) % 2 === 0;
        g.fillStyle = jit(r, light ? "#efe1c2" : "#4a382c", 0.06, 3, 0.08);
        g.fillRect(x * s, y * s, s, s);
      }
    }
    g.strokeStyle = "#2a1f1b";
    g.lineWidth = 8;
    g.strokeRect(4, 4, 504, 504);
  });

export const goBoardTex = () =>
  makeCanvasTex("go", 512, 512, (g, r) => {
    g.fillStyle = "#d9a962";
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 20; i++) {
      g.strokeStyle = "rgba(130,82,30,0.16)";
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(0, r() * 512);
      g.lineTo(512, r() * 512);
      g.stroke();
    }
    g.strokeStyle = "#2b1d12";
    g.lineWidth = 3;
    const step = 460 / 12;
    for (let i = 0; i <= 12; i++) {
      const p = 26 + i * step;
      g.beginPath();
      g.moveTo(26, p);
      g.lineTo(486, p);
      g.moveTo(p, 26);
      g.lineTo(p, 486);
      g.stroke();
    }
  });

export const armorMetalTex = () =>
  makeCanvasTex("armor", 512, 512, (g, r) => {
    g.fillStyle = "#4a5c78";
    g.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 4; x++) {
        g.fillStyle = jit(r, "#536888", 0.08, 4, 0.1);
        g.fillRect(x * 128 + 4, y * 128 + 4, 120, 120);
        g.strokeStyle = "#222c40";
        g.lineWidth = 4;
        g.strokeRect(x * 128 + 4, y * 128 + 4, 120, 120);
        g.fillStyle = "#f2b84b";
        g.fillRect(x * 128 + 14, y * 128 + 14, 18, 6);
      }
    }
  });

export const yearSignTex = (text, bg = "#1c2b59", fg = "#ffd56b") =>
  makeCanvasTex("yr_" + text, 512, 256, (g) => {
    g.clearRect(0, 0, 512, 256);
    g.fillStyle = bg;
    g.strokeStyle = fg;
    g.lineWidth = 10;
    g.beginPath();
    g.roundRect(18, 28, 476, 200, 32);
    g.fill();
    g.stroke();
    g.fillStyle = fg;
    g.font = "900 120px 'DejaVu Sans', sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(text, 256, 134);
  });

export const wordChipTex = (text, accent = "#ffd166") =>
  makeCanvasTex("chip_" + text, 512, 180, (g) => {
    g.fillStyle = "#18244a";
    g.strokeStyle = accent;
    g.lineWidth = 8;
    g.beginPath();
    g.roundRect(12, 12, 488, 156, 26);
    g.fill();
    g.stroke();
    g.fillStyle = "#ffffff";
    g.font = "900 68px 'DejaVu Sans', sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(text, 256, 94);
  });

export const contactBlobTex = () =>
  makeCanvasTex("contact_blob", 128, 128, (g) => {
    g.fillStyle = "#ffffff";
    g.fillRect(0, 0, 128, 128);
    const gr = g.createRadialGradient(64, 64, 8, 64, 64, 60);
    gr.addColorStop(0, "rgb(72,66,95)");
    gr.addColorStop(0.55, "rgb(145,140,168)");
    gr.addColorStop(1, "rgb(255,255,255)");
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
  });
