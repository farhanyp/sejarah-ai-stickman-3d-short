// 2D Bean-Head Stickman Generator (@RicksClips3000 style)
// Canvas 600x1000, soles anchored at y=975, adults = 3.5 head-heights, legs = 1.4 HH.
// Dark plum variable-width outline (#241726), asymmetric bean head H/W=0.93, no blush, no eye shine.
import * as THREE from "three";
import { cardShade, blobMaterial } from "./shade.js";
import { contactBlobTex } from "./paint.js";
import { NOINK_LAYER } from "./ink.js";

const INK = "#241726";
const FACE_FILL = "#fef9f6";

function drawBeanHead(g, cx, cy, rx, ry, facing = 1, tilt = 0) {
  g.save();
  g.translate(cx, cy);
  g.rotate(tilt);

  // Build asymmetric superellipse bean contour (narrower chin, cheek bulge toward facing side)
  const buildPath = (scaleX = 1, scaleY = 1, dy = 0, dx = 0) => {
    g.beginPath();
    const N = 64;
    for (let i = 0; i <= N; i++) {
      const a = (i / N) * Math.PI * 2;
      const c = Math.cos(a);
      const s = Math.sin(a);
      const n = s < 0 ? 1.78 : 2.22; // slightly pointier crown, fuller jaw
      let X = Math.sign(c) * Math.pow(Math.abs(c), 2 / n);
      let Y = Math.sign(s) * Math.pow(Math.abs(s), 2 / n);
      X *= 1 - 0.11 * Y; // chin taper
      X *= 1 + 0.09 * Math.sign(X) * facing; // cheek asymmetry
      const px = X * rx * scaleX + dx;
      const py = Y * ry * scaleY + dy;
      if (i === 0) g.moveTo(px, py);
      else g.lineTo(px, py);
    }
    g.closePath();
  };

  // Variable-weight dark plum outline: thicker at bottom/shadow side (~3x top weight)
  buildPath(1.06, 1.07, 7, -3 * facing);
  g.fillStyle = INK;
  g.fill();

  buildPath(1.0, 1.0, 0, 0);
  g.fillStyle = FACE_FILL;
  g.fill();
  g.strokeStyle = INK;
  g.lineWidth = 6.5;
  g.stroke();

  g.restore();
}

function drawFace(g, cx, cy, rx, facing, expr = "neutral", blinkState = 0, tilt = 0, opts = {}) {
  g.save();
  g.translate(cx, cy);
  g.rotate(tilt);
  const sx = facing * rx * 0.12;
  const eyeSep = rx * 0.48;
  const ex1 = sx - eyeSep * 0.5;
  const ex2 = sx + eyeSep * 0.5;
  const ey = -rx * 0.04;

  // Eyes (no white catchlights, no blush!)
  g.fillStyle = INK;
  g.strokeStyle = INK;
  g.lineCap = "round";

  for (const ex of [ex1, ex2]) {
    if (blinkState === 2) {
      // shut
      g.lineWidth = 7;
      g.beginPath();
      g.moveTo(ex - 14, ey);
      g.lineTo(ex + 14, ey);
      g.stroke();
    } else if (blinkState === 1) {
      // half
      g.beginPath();
      g.ellipse(ex, ey + 2, 12, 6, 0, 0, Math.PI * 2);
      g.fill();
    } else if (expr === "shiver" || expr === "tense") {
      g.beginPath();
      g.ellipse(ex, ey, 11, 13, 0, 0, Math.PI * 2);
      g.fill();
    } else if (expr === "smug" || expr === "tired") {
      // half-lidded cool/deadpan eyes
      g.beginPath();
      g.arc(ex, ey + 2, 13, 0, Math.PI);
      g.fill();
      g.lineWidth = 6;
      g.beginPath();
      g.moveTo(ex - 16, ey + 1);
      g.lineTo(ex + 16, ey + 1);
      g.stroke();
    } else if (expr === "amazed" || expr === "gasp") {
      g.beginPath();
      g.ellipse(ex, ey, 14, 17, 0, 0, Math.PI * 2);
      g.fill();
    } else {
      g.beginPath();
      g.ellipse(ex, ey, 12, 15, 0, 0, Math.PI * 2);
      g.fill();
    }
  }

  // Brows
  g.lineWidth = 7.5;
  const by = ey - 28;
  if (expr === "amazed" || expr === "gasp") {
    for (const [i, ex] of [ex1, ex2].entries()) {
      g.beginPath();
      g.arc(ex, by - 4, 15, Math.PI * 1.15, Math.PI * 1.85);
      g.stroke();
    }
  } else if (expr === "tense" || expr === "shiver") {
    g.beginPath();
    g.moveTo(ex1 - 14, by - 4);
    g.lineTo(ex1 + 12, by + 6);
    g.moveTo(ex2 - 12, by + 6);
    g.lineTo(ex2 + 14, by - 4);
    g.stroke();
  } else if (expr === "curious") {
    g.beginPath();
    g.moveTo(ex1 - 14, by + 2);
    g.lineTo(ex1 + 12, by + 2);
    g.moveTo(ex2 - 12, by - 8);
    g.lineTo(ex2 + 14, by - 12);
    g.stroke();
  } else if (expr === "smug") {
    g.beginPath();
    g.moveTo(ex1 - 15, by + 2);
    g.lineTo(ex1 + 14, by + 5);
    g.moveTo(ex2 - 14, by + 5);
    g.lineTo(ex2 + 15, by - 2);
    g.stroke();
  } else {
    g.beginPath();
    g.moveTo(ex1 - 13, by);
    g.lineTo(ex1 + 13, by);
    g.moveTo(ex2 - 13, by);
    g.lineTo(ex2 + 13, by);
    g.stroke();
  }

  // Glasses (for Alex & scientist)
  if (opts.glasses) {
    g.strokeStyle = "#2c2230";
    g.lineWidth = 5;
    g.beginPath();
    g.arc(ex1, ey, 26, 0, Math.PI * 2);
    g.stroke();
    g.beginPath();
    g.arc(ex2, ey, 26, 0, Math.PI * 2);
    g.stroke();
    g.beginPath();
    g.moveTo(ex1 + 26, ey);
    g.lineTo(ex2 - 26, ey);
    g.stroke();
  }

  // Beard / Mustache (for Turing)
  if (opts.mustache) {
    g.fillStyle = "#3a2926";
    g.beginPath();
    g.ellipse(sx, ey + 34, 24, 9, 0, 0, Math.PI * 2);
    g.fill();
  }

  // Mouth
  const my = ey + 44;
  g.strokeStyle = INK;
  g.fillStyle = INK;
  g.lineWidth = 7;
  if (expr === "amazed" || expr === "happy") {
    g.beginPath();
    g.arc(sx, my - 4, 24, 0, Math.PI);
    g.closePath();
    g.fill();
    g.fillStyle = "#d95b6a";
    g.beginPath();
    g.ellipse(sx, my + 12, 13, 6, 0, 0, Math.PI * 2);
    g.fill();
  } else if (expr === "gasp") {
    g.beginPath();
    g.ellipse(sx, my + 4, 15, 20, 0, 0, Math.PI * 2);
    g.fill();
  } else if (expr === "shiver") {
    // chattering teeth zigzag
    g.fillStyle = "#ffffff";
    g.beginPath();
    g.roundRect(sx - 24, my - 8, 48, 20, 8);
    g.fill();
    g.stroke();
    g.lineWidth = 4;
    for (let x = sx - 12; x <= sx + 12; x += 12) {
      g.beginPath();
      g.moveTo(x, my - 8);
      g.lineTo(x, my + 12);
      g.stroke();
    }
  } else if (expr === "smug") {
    g.beginPath();
    g.moveTo(sx - 18, my + 4);
    g.quadraticCurveTo(sx + 2, my + 14, sx + 22, my - 4);
    g.stroke();
  } else if (expr === "curious" || expr === "tense") {
    g.beginPath();
    g.ellipse(sx, my + 2, 12, 8, 0, 0, Math.PI * 2);
    g.fill();
  } else if (expr === "tired") {
    g.beginPath();
    g.moveTo(sx - 18, my + 6);
    g.quadraticCurveTo(sx, my - 4, sx + 18, my + 6);
    g.stroke();
  } else {
    g.beginPath();
    g.moveTo(sx - 15, my + 2);
    g.lineTo(sx + 15, my + 2);
    g.stroke();
  }

  g.restore();
}

function drawHair(g, cx, cy, rx, ry, style, facing = 1, tilt = 0) {
  g.save();
  g.translate(cx, cy);
  g.rotate(tilt);
  g.fillStyle = style === "alex" ? "#5c3926" : style === "turing" ? "#3b2c25" : "#4a3f42";
  g.strokeStyle = INK;
  g.lineWidth = 7;
  g.lineJoin = "round";

  if (style === "alex") {
    // Messy wavy brown hair
    g.beginPath();
    g.moveTo(-rx * 0.96, -ry * 0.15);
    g.quadraticCurveTo(-rx * 1.02, -ry * 0.95, -rx * 0.25, -ry * 1.12);
    g.quadraticCurveTo(rx * 0.1, -ry * 1.32, rx * 0.35, -ry * 1.05);
    g.quadraticCurveTo(rx * 0.98, -ry * 1.02, rx * 0.96, -ry * 0.18);
    g.quadraticCurveTo(rx * 0.52, -ry * 0.56, rx * 0.12, -ry * 0.36);
    g.quadraticCurveTo(-rx * 0.25, -ry * 0.62, -rx * 0.62, -ry * 0.32);
    g.closePath();
    g.fill();
    g.stroke();
  } else if (style === "turing" || style === "kasparov") {
    // Neat side-part hair
    g.beginPath();
    g.moveTo(-rx * 0.94, -ry * 0.12);
    g.quadraticCurveTo(-rx * 0.85, -ry * 1.05, 0, -ry * 1.02);
    g.quadraticCurveTo(rx * 0.92, -ry * 1.0, rx * 0.94, -ry * 0.15);
    g.quadraticCurveTo(rx * 0.35, -ry * 0.58, -rx * 0.25, -ry * 0.52);
    g.quadraticCurveTo(-rx * 0.68, -ry * 0.45, -rx * 0.94, -ry * 0.12);
    g.closePath();
    g.fill();
    g.stroke();
  } else {
    // Scientist / engineer tufted hair
    g.beginPath();
    g.arc(0, -ry * 0.22, rx * 0.95, Math.PI * 1.08, Math.PI * 1.92);
    g.quadraticCurveTo(0, -ry * 0.6, -rx * 0.92, -ry * 0.28);
    g.closePath();
    g.fill();
    g.stroke();
  }
  g.restore();
}

function drawTorso(g, cx, topY, w, h, role) {
  g.save();
  // Variable-weight dark plum outline behind torso
  g.fillStyle = INK;
  g.beginPath();
  g.roundRect(cx - w * 0.5 - 9, topY - 6, w + 18, h + 18, [w * 0.38, w * 0.38, w * 0.24, w * 0.24]);
  g.fill();

  g.beginPath();
  g.roundRect(cx - w * 0.5, topY, w, h, [w * 0.35, w * 0.35, w * 0.2, w * 0.2]);
  g.clip();

  if (role === "alex") {
    // Retro patterned shirt (teal + warm ochre stripes) over white tee
    g.fillStyle = "#2b8a89";
    g.fillRect(cx - w * 0.5, topY, w, h);
    g.fillStyle = "#e88a3c";
    for (let y = topY + 26; y < topY + h; y += 44) {
      g.fillRect(cx - w * 0.5, y, w, 14);
    }
    // White tee center strip
    g.fillStyle = "#f7f5f0";
    g.fillRect(cx - 28, topY, 56, h);
    g.strokeStyle = INK;
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(cx - 28, topY);
    g.lineTo(cx - 28, topY + h);
    g.moveTo(cx + 28, topY);
    g.lineTo(cx + 28, topY + h);
    g.stroke();
  } else if (role === "turing") {
    // 1950s brown tweed jacket + tie
    g.fillStyle = "#7a5b44";
    g.fillRect(cx - w * 0.5, topY, w, h);
    g.fillStyle = "#f2eee6";
    g.beginPath();
    g.moveTo(cx - 24, topY);
    g.lineTo(cx + 24, topY);
    g.lineTo(cx, topY + 76);
    g.closePath();
    g.fill();
    g.fillStyle = "#9e2d35";
    g.fillRect(cx - 7, topY + 14, 14, 66);
  } else if (role === "scientist") {
    // White lab coat over blue shirt
    g.fillStyle = "#edf0f4";
    g.fillRect(cx - w * 0.5, topY, w, h);
    g.fillStyle = "#3e6999";
    g.fillRect(cx - 18, topY, 36, 68);
    g.strokeStyle = INK;
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(cx, topY + 68);
    g.lineTo(cx, topY + h);
    g.stroke();
  } else if (role === "kasparov") {
    // Dark championship suit + crimson tie
    g.fillStyle = "#2d354f";
    g.fillRect(cx - w * 0.5, topY, w, h);
    g.fillStyle = "#f4f4f8";
    g.beginPath();
    g.moveTo(cx - 22, topY);
    g.lineTo(cx + 22, topY);
    g.lineTo(cx, topY + 72);
    g.closePath();
    g.fill();
    g.fillStyle = "#d93644";
    g.fillRect(cx - 7, topY + 12, 14, 62);
  } else {
    // 1970s engineer white shirt + loosened tie
    g.fillStyle = "#d7e2ec";
    g.fillRect(cx - w * 0.5, topY, w, h);
    g.fillStyle = "#354a6b";
    g.fillRect(cx - 8, topY + 10, 16, 78);
    g.fillStyle = "#3d4659";
    g.fillRect(cx - w * 0.5, topY + h - 34, w, 34);
  }
  g.restore();
}

function drawChronorDial(g, x, y, glow = 1.0) {
  g.save();
  g.translate(x, y);
  // Outer blue-gold energy halo
  if (glow > 0.1) {
    const gr = g.createRadialGradient(0, 0, 12, 0, 0, 56);
    gr.addColorStop(0, `rgba(90,220,255,${0.75 * glow})`);
    gr.addColorStop(0.55, `rgba(255,205,90,${0.45 * glow})`);
    gr.addColorStop(1, "rgba(90,220,255,0)");
    g.fillStyle = gr;
    g.beginPath();
    g.arc(0, 0, 56, 0, Math.PI * 2);
    g.fill();
  }
  // Brass casing
  g.fillStyle = "#e6b44c";
  g.strokeStyle = INK;
  g.lineWidth = 6;
  g.beginPath();
  g.arc(0, 0, 28, 0, Math.PI * 2);
  g.fill();
  g.stroke();
  // Red button on top
  g.fillStyle = "#ff4252";
  g.beginPath();
  g.roundRect(-8, -38, 16, 12, 4);
  g.fill();
  g.stroke();
  // Inner neon dial face
  g.fillStyle = "#162d59";
  g.beginPath();
  g.arc(0, 0, 19, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = "#5ee6ff";
  g.lineWidth = 3;
  g.stroke();
  // Clock hands
  g.strokeStyle = "#ffd966";
  g.lineWidth = 3.5;
  g.lineCap = "round";
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(0, -12);
  g.moveTo(0, 0);
  g.lineTo(10, 4);
  g.stroke();
  g.restore();
}

export class StickActor {
  constructor(parent, role = "alex", heightMeters = 1.95) {
    this.role = role;
    this.cv = document.createElement("canvas");
    this.cv.width = 600;
    this.cv.height = 1000;
    this.g = this.cv.getContext("2d");
    this.tex = new THREE.CanvasTexture(this.cv);
    this.tex.colorSpace = THREE.SRGBColorSpace;
    this.tex.anisotropy = 4;

    const aspect = 600 / 1000;
    const planeW = heightMeters * aspect;
    const geo = new THREE.PlaneGeometry(planeW, heightMeters);
    // Anchor soles (y=975 of 1000) to local y = 0!
    geo.translate(0, heightMeters * (0.975 - 0.5), 0);

    this.mat = cardShade(
      new THREE.MeshLambertMaterial({
        map: this.tex,
        alphaTest: 0.45,
        side: THREE.DoubleSide,
      })
    );
    this.dmat = new THREE.MeshDepthMaterial({
      depthPacking: THREE.RGBADepthPacking,
      map: this.tex,
      alphaTest: 0.45,
      side: THREE.DoubleSide,
    });

    this.group = new THREE.Group();
    this.mesh = new THREE.Mesh(geo, this.mat);
    this.mesh.customDepthMaterial = this.dmat;
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
    this.mesh.layers.set(NOINK_LAYER); // NEVER outlined by world InkPass!
    this.mesh.renderOrder = 2;
    this.group.add(this.mesh);

    // Tight dark ground contact shadow blob (pins character to floor)
    const blobGeo = new THREE.PlaneGeometry(0.95, 0.55);
    blobGeo.rotateX(-Math.PI / 2);
    this.blob = new THREE.Mesh(blobGeo, blobMaterial(contactBlobTex()));
    this.blob.position.y = 0.015;
    this.blob.layers.set(NOINK_LAYER);
    this.blob.renderOrder = 1;
    this.group.add(this.blob);

    parent.add(this.group);
    this._lastKey = "";
  }

  /**
   * Pose & redraw only when state key changes (fast deterministic rendering).
   */
  pose(state) {
    const {
      x = 0,
      y = 0,
      z = 0,
      facing = 1,
      expr = "neutral",
      armL = "down",
      armR = "down",
      prop = "none",
      walkPhase = -1,
      shiver = 0,
      frame = 0,
      visible = true,
      showBlob = true,
      scale = 1,
      camera = null,
    } = state;

    this.group.visible = visible;
    if (!visible) return;

    this.blob.visible = showBlob;
    this.group.position.set(x, y, z);
    this.group.scale.setScalar(scale);

    // Cylindrical Y-billboard toward camera
    if (camera) {
      const dx = camera.position.x - x;
      const dz = camera.position.z - z;
      this.group.rotation.y = Math.atan2(dx, dz);
    }

    // Deterministic 4-frame blink cycle (every ~42 frames)
    const bCycle = (frame + (this.role === "alex" ? 11 : 27)) % 52;
    const blinkState = bCycle === 0 || bCycle === 3 ? 1 : bCycle === 1 || bCycle === 2 ? 2 : 0;

    // Quantize walk/shiver for caching
    const wStep = walkPhase >= 0 ? Math.round(walkPhase * 12) % 12 : -1;
    const shStep = shiver > 0 ? frame % 4 : 0;
    const key = `${facing}|${expr}|${armL}|${armR}|${prop}|${wStep}|${shStep}|${blinkState}`;
    if (key === this._lastKey) return;
    this._lastKey = key;

    const g = this.g;
    g.clearRect(0, 0, 600, 1000);

    // Proportions: 3.5 head-heights total (soles at y=975 -> head top around y=195 -> HH ~= 222)
    // Legs = 1.4 HH ~= 310 px (hips y=665 -> soles y=975)
    // Torso = y=410..665 (h=255), Head center y=300 (rx=122, ry=114 -> H/W=0.93)
    const bob = wStep >= 0 ? Math.abs(Math.sin((wStep / 12) * Math.PI * 2)) * 22 : 0;
    const lean = wStep >= 0 ? 0.08 * facing : 0;
    const jitterX = shStep ? (shStep % 2 === 0 ? -7 : 7) : 0;

    const cx = 300 + jitterX;
    const headY = 302 - bob;
    const torsoTop = 414 - bob;
    const torsoH = 248;
    const hipY = torsoTop + torsoH - 8;
    const soleY = 975;

    // 1. Stick Legs (single thin dark plum stroke, ~0.055 * headWidth ~= 13px)
    g.strokeStyle = INK;
    g.lineWidth = 14;
    g.lineCap = "round";
    g.lineJoin = "round";

    const stride = wStep >= 0 ? Math.sin((wStep / 12) * Math.PI * 2) * 65 : 0;
    const liftL = wStep >= 0 ? Math.max(0, Math.cos((wStep / 12) * Math.PI * 2)) * 28 : 0;
    const liftR = wStep >= 0 ? Math.max(0, -Math.cos((wStep / 12) * Math.PI * 2)) * 28 : 0;

    const footLX = cx - 42 - stride;
    const footRX = cx + 42 + stride;
    const footLY = soleY - liftL;
    const footRY = soleY - liftR;

    // Left leg
    g.beginPath();
    g.moveTo(cx - 32, hipY);
    g.quadraticCurveTo(cx - 46 - stride * 0.4, (hipY + footLY) * 0.5, footLX, footLY);
    g.lineTo(footLX + 24 * facing, footLY);
    g.stroke();

    // Right leg
    g.beginPath();
    g.moveTo(cx + 32, hipY);
    g.quadraticCurveTo(cx + 46 + stride * 0.4, (hipY + footRY) * 0.5, footRX, footRY);
    g.lineTo(footRX + 24 * facing, footRY);
    g.stroke();

    // 2. Torso
    drawTorso(g, cx, torsoTop, 178, torsoH, this.role);

    // 3. Stick Arms + Ink-dot hands + Props
    const shY = torsoTop + 42;
    const drawArm = (side, mode) => {
      const sx = cx + side * 84;
      let ex = sx + side * 46;
      let ey = shY + 148;
      let mx = sx + side * 38;
      let my = shY + 78;

      if (mode === "raise") {
        ex = sx + side * 64;
        ey = shY - 82;
        mx = sx + side * 66;
        my = shY - 6;
      } else if (mode === "point") {
        ex = sx + side * 124;
        ey = shY - 12;
        mx = sx + side * 66;
        my = shY + 12;
      } else if (mode === "hug") {
        ex = cx - side * 30;
        ey = shY + 90;
        mx = sx + side * 24;
        my = shY + 95;
      } else if (mode === "highfive") {
        ex = sx + side * 95;
        ey = shY - 115;
        mx = sx + side * 70;
        my = shY - 35;
      } else if (mode === "wave") {
        const wv = Math.sin(frame * 0.45) * 28;
        ex = sx + side * 78 + wv;
        ey = shY - 96;
        mx = sx + side * 64;
        my = shY - 22;
      } else if (mode === "hold") {
        ex = sx + side * 84;
        ey = shY - 34;
        mx = sx + side * 62;
        my = shY + 34;
      }

      g.strokeStyle = INK;
      g.lineWidth = 14;
      g.lineCap = "round";
      g.beginPath();
      g.moveTo(sx, shY);
      g.quadraticCurveTo(mx, my, ex, ey);
      g.stroke();

      // Solid ink-dot hand
      g.fillStyle = INK;
      g.beginPath();
      g.arc(ex, ey, 11, 0, Math.PI * 2);
      g.fill();

      return { ex, ey };
    };

    const hL = drawArm(-1, armL);
    const hR = drawArm(1, armR);

    if (prop === "dial") {
      drawChronorDial(g, hR.ex, hR.ey - 10, 1.0);
    } else if (prop === "chalk") {
      g.fillStyle = "#ffffff";
      g.strokeStyle = INK;
      g.lineWidth = 4;
      g.save();
      g.translate(hR.ex, hR.ey - 6);
      g.rotate(-0.4);
      g.fillRect(-16, -6, 32, 12);
      g.strokeRect(-16, -6, 32, 12);
      g.restore();
    }

    // 4. Bean Head + Hair + Face
    const headTilt = lean + (expr === "curious" ? -0.09 : expr === "smug" ? 0.05 : 0);
    drawBeanHead(g, cx, headY, 122, 114, facing, headTilt);
    drawHair(g, cx, headY, 122, 114, this.role, facing, headTilt);
    drawFace(g, cx, headY, 122, facing, expr, blinkState, headTilt, {
      glasses: this.role === "alex" || this.role === "scientist",
      mustache: this.role === "turing",
    });

    this.tex.needsUpdate = true;
  }
}
