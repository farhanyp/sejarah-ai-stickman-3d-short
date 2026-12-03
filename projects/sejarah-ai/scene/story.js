// Deterministic director timeline locked to audio/words.json (2360 frames @ 30 fps)
// Rules: smootherstep camera moves, creeping push-in on every hold, 4f white flash, 7f impact flip-shakes,
// 4-5 deg Dutch rolls, and actions landing 0-3 frames before spoken words.
import * as THREE from "three";
import { applyLightPreset } from "./lights.js";

export const FPS = 30;
export const TOTAL_FRAMES = 2360;

export const clamp01 = (x) => Math.max(0, Math.min(1, x));
export const smootherstep = (x) => {
  const u = clamp01(x);
  return u * u * u * (u * (u * 6 - 15) + 10);
};
const lerp = (a, b, t) => a + (b - a) * t;
const lerp3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

// Shots synced directly to words.json anchor frames
export const SHOTS = [
  { id: 1, name: "Study Hook", a: 0, b: 158, light: "night_interior", zoneX: 0, dof: 1.0 },
  { id: 2, name: "Time Portal", a: 158, b: 302, light: "cyber_portal", zoneX: 45, dof: 0.4 },
  { id: 3, name: "1956 Dartmouth & Turing", a: 302, b: 692, light: "day_warm", zoneX: 90, dof: 0.85 },
  { id: 4, name: "1970s AI Winter", a: 692, b: 1006, light: "ice_winter", zoneX: 135, dof: 0.9 },
  { id: 5, name: "1997 Deep Blue -> 2016 AlphaGo", a: 1006, b: 1402, light: "spotlight_dramatic", zoneX: 180, dof: 0.8 },
  { id: 6, name: "2017 Transformer & GPT", a: 1402, b: 1630, light: "cyber_gold", zoneX: 225, dof: 0.65 },
  { id: 7, name: "Glass Box Brain Pivot", a: 1630, b: 1844, light: "blue_pivot", zoneX: 270, dof: 1.0 },
  { id: 8, name: "AI Harness Assembly", a: 1844, b: 2076, light: "golden_hero", zoneX: 270, dof: 0.9 },
  { id: 9, name: "Return to Study Outro", a: 2076, b: TOTAL_FRAMES, light: "night_interior", zoneX: 0, dof: 0.85 },
];

// 4-frame white flashes (after hook & breaking out of AI Winter)
export const FLASH_FRAMES = [158, 1006];

// 7-frame decaying alternating-sign impact flip-shakes
export const KICKS = [
  { f: 156, amp: 0.14 }, // portal burst
  { f: 618, amp: 0.08 }, // chalk snap
  { f: 1154, amp: 0.22 }, // "Boom!" Deep Blue checkmate
  { f: 1920, amp: 0.14 }, // AI Harness chest snap
  { f: 2022, amp: 0.16 }, // ERROR -> OK + high five
];

export function shotAt(f) {
  for (const s of SHOTS) {
    if (f >= s.a && f < s.b) return s;
  }
  return SHOTS[SHOTS.length - 1];
}

export function flashAlphaAt(f) {
  let alpha = 0;
  for (const ff of FLASH_FRAMES) {
    const df = f - ff;
    if (df >= -1 && df <= 3) {
      const k = 1 - Math.abs(df - 0.5) / 2.8;
      alpha = Math.max(alpha, clamp01(k) * 0.92);
    }
  }
  return alpha;
}

export function fadeOverlayAt(f) {
  // Subtle 6-frame crossfade dip at non-flash era jumps (not between Shot 7->8 which is continuous!)
  const cuts = [302, 692, 1402, 1630, 2076];
  for (const c of cuts) {
    const d = Math.abs(f - c);
    if (d <= 3) return (1 - d / 3.5) * 0.65;
  }
  return 0;
}

function kickOffset(f) {
  let ox = 0, oy = 0, rz = 0;
  for (const k of KICKS) {
    const df = f - k.f;
    if (df >= 0 && df < 7) {
      const sign = df % 2 === 0 ? 1 : -1;
      const decay = 1 - df / 7;
      ox += sign * k.amp * decay;
      oy += -sign * k.amp * 0.65 * decay;
      rz += sign * 0.032 * decay;
    }
  }
  return { ox, oy, rz };
}

function evalCamera(shot, f) {
  const u = clamp01((f - shot.a) / Math.max(1, shot.b - shot.a));
  const sx = shot.zoneX;
  let pos, look, fov = 42, rollDeg = 0;

  switch (shot.id) {
    case 1: {
      // Study Hook: creeping push-in toward Alex holding Chronor-Dial + live monitors
      const p0 = [sx - 0.55, 1.85, 4.4];
      const p1 = [sx - 0.15, 1.72, 2.85];
      pos = lerp3(p0, p1, u * 0.75 + smootherstep(u) * 0.25);
      look = [sx + 0.05, 1.55, -1.2];
      fov = lerp(44, 38, u);
      rollDeg = lerp(-1.5, 3.5, smootherstep((u - 0.55) / 0.45));
      break;
    }
    case 2: {
      // Time Portal: high-energy forward fly-through tunnel passing 2024 -> 2012 -> 1980 -> 1950
      const zTravel = lerp(6.5, -27.0, smootherstep(u));
      pos = [sx + Math.sin(u * Math.PI * 2) * 0.45, 2.05 + Math.cos(u * Math.PI * 2) * 0.22, zTravel];
      look = [sx, 2.0, zTravel - 10];
      fov = lerp(52, 62, Math.sin(u * Math.PI));
      rollDeg = Math.sin(u * Math.PI * 2) * 5.0;
      break;
    }
    case 3: {
      // 1956 Dartmouth: starts on Alan Turing at typewriter, glides smoothly to Alex + full chalkboard
      const g = smootherstep((u - 0.2) / 0.4);
      const creep = u * 0.6;
      pos = [
        sx + lerp(-2.1, 0.25, g),
        lerp(1.85, 1.9, g),
        lerp(4.4, 4.35, g) - creep * 0.5,
      ];
      look = [sx + lerp(-2.1, 0.25, g), lerp(1.6, 1.95, g), -2.6];
      fov = lerp(46, 44, u);
      rollDeg = u > 0.78 ? lerp(0, 4.2, smootherstep((u - 0.78) / 0.22)) : 0.8;
      break;
    }
    case 4: {
      // 1970s AI Winter: Dutch-tilted cold push-in on shivering Alex + blinking red ERROR mainframe
      pos = [sx - 0.45 + u * 0.35, 1.72, lerp(4.25, 3.15, u)];
      look = [sx + 0.05, 1.65, -2.0];
      fov = lerp(44, 39, u);
      rollDeg = lerp(-4.2, -2.6, u);
      break;
    }
    case 5: {
      // 1997 Deep Blue Chess (Kasparov + board + Deep Blue + Alex) -> CONTINUOUS GLIDE -> 2016 AlphaGo + Alex + Neural Net
      const glide = smootherstep((f - 1265) / 52);
      const c1 = [sx + 0.15, 2.05, lerp(5.1, 4.1, clamp01((f - 1006) / 260))];
      const c2 = [sx + 9.45, 2.05, lerp(5.1, 4.2, clamp01((f - 1315) / 85))];
      pos = lerp3(c1, c2, glide);
      const l1 = [sx + 0.15, 1.62, -1.2];
      const l2 = [sx + 9.45, 1.95, -1.2];
      look = lerp3(l1, l2, glide);
      fov = lerp(46, 44, u);
      rollDeg = glide > 0.05 && glide < 0.95 ? 4.5 * Math.sin(glide * Math.PI) : -1.5;
      break;
    }
    case 6: {
      // 2017 Transformer & GPT: orbit & push-in framing Alex + GPT + all 4 Self-Attention context chips
      const ang = lerp(-0.18, 0.18, smootherstep(u));
      const dist = lerp(5.3, 4.3, u);
      pos = [sx + Math.sin(ang) * dist, 2.15, Math.cos(ang) * dist];
      look = [sx, 2.25, -1.6];
      fov = 46;
      rollDeg = lerp(-2.2, 2.2, u);
      break;
    }
    case 7: {
      // Pivot: Otak di Kotak Kaca — frames Alex (left), Glass Cube + Brain (center), Holographic Terminal (top)
      pos = [sx - 0.15, 1.95, lerp(5.35, 4.45, u)];
      look = [sx + 0.05, 1.88, -1.2];
      fov = lerp(46, 43, u);
      rollDeg = -2.0;
      break;
    }
    case 8: {
      // Seamless continuation from Shot 7! Wide enough for Harness exoskeleton + Alex high-five + OK terminal
      const widen = smootherstep(u * 2.2);
      const punch = smootherstep((u - 0.55) / 0.45);
      pos = [
        sx + lerp(-0.15, 0.05, widen),
        lerp(1.95, 1.88, widen),
        lerp(4.45, 5.15, widen) - punch * 0.65,
      ];
      look = [sx + 0.05, 1.92, -1.2];
      fov = lerp(43, 46, widen) - punch * 2.5;
      rollDeg = lerp(-2.0, 4.0, punch);
      break;
    }
    case 9:
    default: {
      // Outro: Return to modern study, monitor "TUGAS SELESAI", smooth calm dolly-out
      pos = [sx - 0.05, 1.78, lerp(3.2, 4.55, smootherstep(u))];
      look = [sx - 0.05, 1.62, -1.4];
      fov = lerp(42, 45, u);
      rollDeg = lerp(1.8, 0.0, smootherstep(u));
      break;
    }
  }

  const k = kickOffset(f);
  return {
    pos: [pos[0] + k.ox, pos[1] + k.oy, pos[2]],
    look,
    fov,
    roll: THREE.MathUtils.degToRad(rollDeg) + k.rz,
  };
}

export function updateStory(world, scene, camera, dirLight, f) {
  const shot = shotAt(f);
  const t = f / FPS;
  const u = clamp01((f - shot.a) / Math.max(1, shot.b - shot.a));
  const camCfg = evalCamera(shot, f);

  camera.position.set(...camCfg.pos);
  camera.fov = camCfg.fov;
  camera.lookAt(...camCfg.look);
  camera.rotation.z += camCfg.roll;
  camera.updateProjectionMatrix();

  const targetVec = new THREE.Vector3(...camCfg.look);
  applyLightPreset(shot.light, scene, dirLight, targetVec, world.skyUniforms);
  world.skyDome.position.copy(camera.position);

  // Hide all actors first, then pose active ones for current shot
  for (const a of Object.values(world.actors)) a.group.visible = false;

  const { alex, turing, scientist, engineer, kasparov } = world.actors;
  const {
    mainScreen,
    monCodeMat,
    monCompleteMat,
    studyPortal,
    portalRings,
    yearCards,
    chalkPiece,
    errScreen,
    errRedLight,
    snowFlakes,
    deepBlueLeds,
    nnGroup,
    gptChip,
    chipGroup,
    brainGroup,
    holoTerm,
    harnessParts,
  } = world.dynamic;

  // Reset dynamic elements
  mainScreen.material = shot.id === 9 ? monCompleteMat : monCodeMat;
  studyPortal.scale.setScalar(0.001);

  if (shot.id === 1) {
    // Study Hook: Alex excited holding glowing Chronor-Dial; portal begins opening near end of shot
    alex.pose({
      x: 0.45,
      y: 0,
      z: -0.25,
      facing: -1,
      expr: f < 110 ? "amazed" : "smug",
      armL: f < 95 ? "point" : "down",
      armR: "hold",
      prop: "dial",
      frame: f,
      camera,
    });
    const pOpen = smootherstep((f - 128) / 28);
    studyPortal.scale.setScalar(Math.max(0.001, pOpen * 1.15));
    studyPortal.rotation.z = t * 4.5;
  } else if (shot.id === 2) {
    // Time Portal: rings spin rapidly, Alex rides along the time tunnel
    portalRings.forEach((ring, i) => {
      ring.rotation.z = t * (i % 2 === 0 ? 2.4 : -3.1) + i * 0.4;
    });
    yearCards.forEach((card, i) => {
      card.position.y = 2.1 + Math.sin(t * 3 + i) * 0.25;
    });
    alex.pose({
      x: 45 + Math.sin(u * Math.PI * 2) * 0.35,
      y: 0.95 + Math.sin(t * 5) * 0.15,
      z: camera.position.z - 4.2,
      facing: 1,
      expr: "amazed",
      armL: "raise",
      armR: "hold",
      prop: "dial",
      showBlob: false,
      scale: 0.85,
      frame: f,
      camera,
    });
  } else if (shot.id === 3) {
    // 1956 Dartmouth & Turing Lab
    turing.pose({
      x: 90 - 2.35,
      y: 0,
      z: -2.25,
      facing: 1,
      expr: "curious",
      armL: "down",
      armR: "point",
      frame: f,
      camera,
    });
    scientist.pose({
      x: 90 + 1.85,
      y: 0,
      z: -2.6,
      facing: -1,
      expr: f > 560 ? "smug" : "happy",
      armL: "raise",
      armR: "down",
      frame: f,
      camera,
    });
    // Alex pops in and catches snapped chalk at f=618!
    const caught = f >= 618;
    alex.pose({
      x: 90 + 0.15,
      y: 0,
      z: -0.75,
      facing: 1,
      expr: caught ? "smug" : f > 460 ? "happy" : "amazed",
      armL: "down",
      armR: caught ? "raise" : "hold",
      prop: caught ? "chalk" : "dial",
      frame: f,
      camera,
    });
    // Flying chalk arc from chalkboard to Alex's hand
    const cu = clamp01((f - 595) / 23);
    chalkPiece.visible = f >= 595 && f < 618;
    chalkPiece.position.set(lerp(1.5, 0.55, cu), 2.1 + Math.sin(cu * Math.PI) * 0.85, lerp(-3.6, -0.75, cu));
    chalkPiece.rotation.z = cu * 8;
  } else if (shot.id === 4) {
    // 1970s AI Winter: Alex shivers, blinking ERROR screen, tired engineer walks away
    const blinkOn = Math.floor(f / 8) % 2 === 0;
    errScreen.visible = blinkOn;
    errRedLight.intensity = blinkOn ? 6.5 : 1.0;

    snowFlakes.forEach((fl, i) => {
      fl.position.y = 5.4 - ((t * 1.4 + i * 0.37) % 5.4);
      fl.position.x += Math.sin(t * 2 + i) * 0.005;
    });

    alex.pose({
      x: 135 - 0.45,
      y: 0,
      z: -0.55,
      facing: 1,
      expr: "shiver",
      armL: "hug",
      armR: "hug",
      shiver: 1,
      frame: f,
      camera,
    });
    const walkU = clamp01((f - 780) / 180);
    engineer.pose({
      x: 135 + lerp(1.0, 4.6, walkU),
      y: 0,
      z: -1.4,
      facing: 1,
      expr: "tired",
      armL: "down",
      armR: "down",
      walkPhase: walkU > 0 && walkU < 1 ? (f / 10) % 1 : -1,
      frame: f,
      camera,
    });
  } else if (shot.id === 5) {
    // 1997 Deep Blue Chess -> Continuous glide -> 2016 AlphaGo & Neural Net
    deepBlueLeds.forEach((led, i) => {
      led.visible = ((Math.floor(f / 4) + i * 7) % 5) !== 0;
    });
    nnGroup.rotation.y = Math.sin(t * 1.1) * 0.25;

    const afterBoom = f >= 1154;
    kasparov.pose({
      x: 180 - 0.92,
      y: 0,
      z: -0.55,
      facing: 1,
      expr: afterBoom ? "gasp" : "tense",
      armL: afterBoom ? "raise" : "down",
      armR: afterBoom ? "raise" : "point",
      frame: f,
      camera,
    });
    // Alex appears right of chessboard, then stands visibly beside the Go board on right!
    const atGo = f >= 1290;
    alex.pose({
      x: atGo ? 180 + 8.65 : 180 + 0.85,
      y: 0,
      z: atGo ? -0.25 : 0.45,
      facing: atGo ? 1 : -1,
      expr: afterBoom ? "amazed" : "curious",
      armL: atGo ? "raise" : "down",
      armR: atGo ? "raise" : "hold",
      prop: atGo ? "none" : "dial",
      frame: f,
      camera,
    });
  } else if (shot.id === 6) {
    // 2017 Transformer & GPT Cyber-Space
    gptChip.scale.setScalar(1 + Math.sin(t * 4) * 0.05);
    chipGroup.rotation.y = Math.sin(t * 0.9) * 0.14;
    alex.pose({
      x: 225 - 0.1,
      y: 0.25 + Math.sin(t * 3.2) * 0.12,
      z: 0.15,
      facing: 1,
      expr: f > 1575 ? "curious" : "amazed",
      armL: "raise",
      armR: "point",
      showBlob: false,
      frame: f,
      camera,
    });
  } else if (shot.id === 7) {
    // Pivot: Otak di Kotak Kaca — Alex left, glass cube center-right, terminal top
    brainGroup.rotation.y = t * 1.4;
    brainGroup.position.y = 1.75 + Math.sin(t * 3.8) * 0.07;
    holoTerm.material = errScreen.material;
    harnessParts.forEach((p) => (p.visible = false));

    alex.pose({
      x: 270 - 0.95,
      y: 0,
      z: 0.15,
      facing: 1,
      expr: "curious",
      armL: "down",
      armR: "point",
      frame: f,
      camera,
    });
  } else if (shot.id === 8) {
    // AI Harness Assembly! Exoskeleton plates fly in & snap onto cube, ERROR -> COMPLETE, High-Five!
    brainGroup.rotation.y = t * 2.2;
    harnessParts.forEach((p, i) => {
      p.visible = true;
      const partU = smootherstep((f - (1850 + i * 7)) / 32);
      p.position.lerpVectors(p.userData.start, p.userData.target, partU);
    });
    const fixed = f >= 2020;
    holoTerm.material = fixed ? monCompleteMat : errScreen.material;

    alex.pose({
      x: 270 - 0.98,
      y: 0,
      z: 0.15,
      facing: 1,
      expr: fixed ? "happy" : "amazed",
      armL: "down",
      armR: fixed ? "highfive" : "raise",
      frame: f,
      camera,
    });
  } else if (shot.id === 9) {
    // Return to Study Outro: portal shrinks away, monitor shows "TUGAS SELESAI ✓", Alex smiles & waves
    const pClose = 1 - smootherstep((f - 2076) / 36);
    studyPortal.scale.setScalar(Math.max(0.001, pClose * 1.2));
    studyPortal.rotation.z = t * 5.0;

    alex.pose({
      x: 0.35,
      y: 0,
      z: -0.2,
      facing: -1,
      expr: "happy",
      armL: f > 2220 ? "wave" : "down",
      armR: "hold",
      prop: "dial",
      frame: f,
      camera,
    });
  }

  return shot;
}
