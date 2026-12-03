// Lighting presets per beat (never pure black shadows; always indigo/violet shade + warm or dramatic key).
import * as THREE from "three";
import { TONE, CHAR_UNI } from "./shade.js";

export const LIGHT_PRESETS = {
  night_interior: {
    az: 52,
    el: 42,
    lit: [1.48, 1.24, 0.92],
    shade: [0.22, 0.23, 0.44],
    lift: [0.05, 0.06, 0.16],
    term: 0.22,
    sat: 1.12,
    charTint: [1.0, 0.92, 0.82],
    charShade: 0.72,
    charGrad: 0.2,
    sideTint: [0.76, 0.80, 1.0],
    rim: 0.35,
    rimCol: [1.0, 0.68, 0.28],
    skyTop: "#141838",
    skyHor: "#283366",
    fog: "#1d244d",
    fogNear: 12,
    fogFar: 65,
  },
  cyber_portal: {
    az: 20,
    el: 30,
    lit: [1.35, 1.28, 1.6],
    shade: [0.16, 0.2, 0.45],
    lift: [0.05, 0.09, 0.22],
    term: 0.2,
    sat: 1.22,
    charTint: [0.92, 0.97, 1.05],
    charShade: 0.85,
    charGrad: 0.14,
    sideTint: [0.75, 0.92, 1.0],
    rim: 0.55,
    rimCol: [0.35, 0.82, 1.0],
    skyTop: "#0e1333",
    skyHor: "#1d3b75",
    fog: "#162654",
    fogNear: 10,
    fogFar: 55,
  },
  day_warm: {
    az: 68,
    el: 44,
    lit: [1.58, 1.46, 1.22],
    shade: [0.30, 0.29, 0.40],
    lift: [0.05, 0.06, 0.12],
    term: 0.18,
    sat: 1.08,
    charTint: [1.02, 0.96, 0.88],
    charShade: 0.76,
    charGrad: 0.18,
    sideTint: [0.85, 0.86, 0.98],
    rim: 0.25,
    rimCol: [1.0, 0.78, 0.38],
    skyTop: "#3e7fd2",
    skyHor: "#c6dcf2",
    fog: "#bcd2eb",
    fogNear: 18,
    fogFar: 90,
  },
  ice_winter: {
    az: 80,
    el: 52,
    lit: [1.18, 1.32, 1.56],
    shade: [0.18, 0.25, 0.48],
    lift: [0.05, 0.09, 0.21],
    term: 0.22,
    sat: 1.1,
    charTint: [0.86, 0.95, 1.08],
    charShade: 0.78,
    charGrad: 0.18,
    sideTint: [0.72, 0.84, 1.05],
    rim: 0.2,
    rimCol: [0.55, 0.88, 1.0],
    skyTop: "#1a2f57",
    skyHor: "#6493c2",
    fog: "#3a5c8a",
    fogNear: 10,
    fogFar: 52,
  },
  spotlight_dramatic: {
    az: 35,
    el: 58,
    lit: [1.56, 1.40, 1.15],
    shade: [0.18, 0.19, 0.36],
    lift: [0.04, 0.05, 0.15],
    term: 0.16,
    sat: 1.14,
    charTint: [1.0, 0.94, 0.86],
    charShade: 0.74,
    charGrad: 0.2,
    sideTint: [0.78, 0.80, 0.98],
    rim: 0.35,
    rimCol: [1.0, 0.75, 0.32],
    skyTop: "#131630",
    skyHor: "#262c59",
    fog: "#1b1f42",
    fogNear: 14,
    fogFar: 70,
  },
  cyber_gold: {
    az: 25,
    el: 34,
    lit: [1.55, 1.24, 0.78],
    shade: [0.16, 0.19, 0.42],
    lift: [0.04, 0.06, 0.18],
    term: 0.18,
    sat: 1.18,
    charTint: [1.04, 0.92, 0.76],
    charShade: 0.82,
    charGrad: 0.18,
    sideTint: [0.76, 0.82, 1.0],
    rim: 0.55,
    rimCol: [1.0, 0.76, 0.25],
    skyTop: "#101638",
    skyHor: "#25316b",
    fog: "#18214d",
    fogNear: 14,
    fogFar: 65,
  },
  blue_pivot: {
    az: 60,
    el: 46,
    lit: [1.10, 1.32, 1.56],
    shade: [0.15, 0.20, 0.44],
    lift: [0.04, 0.07, 0.20],
    term: 0.18,
    sat: 1.15,
    charTint: [0.88, 0.96, 1.06],
    charShade: 0.78,
    charGrad: 0.18,
    sideTint: [0.70, 0.82, 1.04],
    rim: 0.4,
    rimCol: [0.35, 0.85, 1.0],
    skyTop: "#0f1c42",
    skyHor: "#224680",
    fog: "#18305e",
    fogNear: 12,
    fogFar: 60,
  },
  golden_hero: {
    az: 18,
    el: 18,
    lit: [1.62, 1.02, 0.48],
    shade: [0.18, 0.18, 0.38],
    lift: [0.05, 0.06, 0.18],
    term: 0.12,
    sat: 1.16,
    charTint: [1.04, 0.86, 0.68],
    charShade: 0.82,
    charGrad: 0.22,
    sideTint: [0.80, 0.78, 1.0],
    rim: 0.65,
    rimCol: [1.0, 0.62, 0.18],
    skyTop: "#46356e",
    skyHor: "#f5b878",
    fog: "#5e4a78",
    fogNear: 14,
    fogFar: 68,
  },
};

export function applyLightPreset(name, scene, dirLight, targetPos, skyUniforms) {
  const p = LIGHT_PRESETS[name] || LIGHT_PRESETS.day_warm;
  TONE.uLitCol.value.set(...p.lit);
  TONE.uShadeCol.value.set(...p.shade);
  TONE.uShadeLift.value.set(...p.lift);
  TONE.uTerm.value = p.term;
  TONE.uSat.value = p.sat;

  CHAR_UNI.uCharTint.value.set(...p.charTint);
  CHAR_UNI.uCharShade.value = p.charShade;
  CHAR_UNI.uGrad.value = p.charGrad;
  CHAR_UNI.uSideTint.value.set(...p.sideTint);
  CHAR_UNI.uRimStrength.value = p.rim;
  CHAR_UNI.uRimColor.value.set(...p.rimCol);

  const az = THREE.MathUtils.degToRad(p.az);
  const el = THREE.MathUtils.degToRad(p.el);
  const dist = 18;
  dirLight.position.set(
    targetPos.x + Math.sin(az) * Math.cos(el) * dist,
    targetPos.y + Math.sin(el) * dist,
    targetPos.z + Math.cos(az) * Math.cos(el) * dist
  );
  dirLight.target.position.copy(targetPos);
  dirLight.target.updateMatrixWorld();

  if (scene.fog) {
    scene.fog.color.set(p.fog);
    scene.fog.near = p.fogNear;
    scene.fog.far = p.fogFar;
  }
  scene.background = new THREE.Color(p.skyTop);
  if (skyUniforms) {
    skyUniforms.uTop.value.set(p.skyTop);
    skyUniforms.uHor.value.set(p.skyHor);
  }
}
