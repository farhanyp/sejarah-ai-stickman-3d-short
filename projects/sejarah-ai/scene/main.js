// Main entry: Three.js WebGLRenderer + Post-Processing Composer (WorldInkPass -> Bloom -> Neutral ToneMapping)
// + Word-synced @RicksClips3000 captions overlay + deterministic window.renderFrame(frameIndex)
import * as THREE from "three";
import {
  EffectComposer,
  RenderPass,
  EffectPass,
  BloomEffect,
  ToneMappingEffect,
  ToneMappingMode,
  BlendFunction,
} from "postprocessing";
import { createWorld } from "./world.js";
import { WorldInkPass, NOINK_LAYER } from "./ink.js";
import { TOTAL_FRAMES, FPS, updateStory, flashAlphaAt, fadeOverlayAt } from "./story.js";

const WIDTH = window.innerWidth || 720;
const HEIGHT = window.innerHeight || 1280;

const canvas = document.getElementById("gl");
const captionEl = document.getElementById("caption");
const flashEl = document.getElementById("flash");
const fadeEl = document.getElementById("fade");

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: false,
  powerPreference: "high-performance",
  preserveDrawingBuffer: true,
});
renderer.setSize(WIDTH, HEIGHT, false);
renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.BasicShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping; // Handled cleanly inside EffectComposer!

const scene = new THREE.Scene();
scene.fog = new THREE.Fog("#1d244d", 12, 65);

const camera = new THREE.PerspectiveCamera(42, WIDTH / HEIGHT, 0.2, 320);
camera.layers.enable(0);
camera.layers.enable(NOINK_LAYER);

// Main directional sun/key light (casts shadows onto both 3D world and 2D stickman billboards!)
const dirLight = new THREE.DirectionalLight("#fff1d6", 2.8);
dirLight.castShadow = true;
dirLight.shadow.mapSize.set(512, 512);
dirLight.shadow.camera.near = 2;
dirLight.shadow.camera.far = 45;
dirLight.shadow.camera.left = -10;
dirLight.shadow.camera.right = 10;
dirLight.shadow.camera.top = 10;
dirLight.shadow.camera.bottom = -10;
dirLight.shadow.bias = -0.0005;
dirLight.shadow.normalBias = 0.025;
scene.add(dirLight);
scene.add(dirLight.target);

const hemiLight = new THREE.HemisphereLight("#8aa8ff", "#2a2448", 0.55);
scene.add(hemiLight);

const world = createWorld(scene);

// Post-processing Composer (exact pass order: Render -> WorldInkPass -> Bloom -> Neutral ToneMapping)
const composer = new EffectComposer(renderer, { multisampling: 0 });
composer.setSize(WIDTH, HEIGHT);

const renderPass = new RenderPass(scene, camera);
const inkPass = new WorldInkPass(scene, camera);
inkPass.setSize(WIDTH, HEIGHT);

const bloomEffect = new BloomEffect({
  blendFunction: BlendFunction.ADD,
  luminanceThreshold: 1.0,
  luminanceSmoothing: 0.2,
  intensity: 0.52,
  mipmapBlur: true,
  levels: 3,
  radius: 0.55,
});
const toneEffect = new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL });
const postPass = new EffectPass(camera, bloomEffect, toneEffect);

composer.addPass(renderPass);
composer.addPass(inkPass);
composer.addPass(postPass);

// Load word timings for exact 1-2 word @RicksClips3000 captions
let WORDS = [];
try {
  const res = await fetch("/audio/words.json");
  const json = await res.json();
  WORDS = json.words || [];
} catch (err) {
  console.warn("Could not load words.json:", err);
}

function captionForFrame(f) {
  if (!WORDS.length) return "";
  for (let i = 0; i < WORDS.length; i++) {
    const w = WORDS[i];
    if (f >= w.startFrame && f <= w.endFrame + 2) {
      // Group very short words (<=3 chars) with next word when close, matching @RicksClips3000 1-2 word cadence
      if (w.word.length <= 3 && i + 1 < WORDS.length && WORDS[i + 1].startFrame - w.endFrame <= 3) {
        return `${w.word} ${WORDS[i + 1].word}`;
      }
      return w.word;
    }
  }
  return "";
}

window.renderFrame = function renderFrame(frameIndex) {
  const f = Math.max(0, Math.min(TOTAL_FRAMES - 1, Math.floor(frameIndex)));
  updateStory(world, scene, camera, dirLight, f);
  composer.render();

  // Transitions (4-frame white flash + 6-frame smooth crossfade dip)
  flashEl.style.opacity = String(flashAlphaAt(f).toFixed(3));
  fadeEl.style.opacity = String(fadeOverlayAt(f).toFixed(3));

  // Crisp 1-2 word captions (lower-middle, white bold sans, thick black outline)
  const cap = captionForFrame(f);
  captionEl.textContent = cap;
  captionEl.style.display = cap ? "block" : "none";
};

window.__SHORT_META__ = {
  totalFrames: TOTAL_FRAMES,
  fps: FPS,
  width: WIDTH,
  height: HEIGHT,
};

// Warm up shader compilation on frame 0
window.renderFrame(0);
window.__SHORT_READY__ = true;
