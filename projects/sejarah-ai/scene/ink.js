// Screen-space world InkPass (runs BEFORE Bloom/ToneMap).
// Renders layer 0 (3D world) normals+depth, then depth-occludes with NOINK_LAYER (2D stickmen & screens)
// so background 3D ink NEVER bleeds over 2D stickman characters or monitor screens!
import * as THREE from "three";
import { Pass } from "postprocessing";

export const NOINK_LAYER = 1;

const NORMAL_VERT = /* glsl */ `
varying vec3 vN;
varying float vZ;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vN = normalize(normalMatrix * normal);
  vZ = -mv.z;
  gl_Position = projectionMatrix * mv;
}
`;

const NORMAL_FRAG = /* glsl */ `
uniform float uFar;
varying vec3 vN;
varying float vZ;
void main() {
  vec3 n = normalize(vN) * 0.5 + 0.5;
  float d = clamp(vZ / uFar, 0.002, 0.998);
  gl_FragColor = vec4(n, d);
}
`;

const MASK_VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const MASK_FRAG = /* glsl */ `
uniform sampler2D tCut;
uniform float uHasCut;
varying vec2 vUv;
void main() {
  if (uHasCut > 0.5 && texture2D(tCut, vUv).a < 0.45) discard;
  gl_FragColor = vec4(0.0, 0.0, 0.0, 0.0);
}
`;

const INK_VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

const INK_FRAG = /* glsl */ `
uniform sampler2D tColor;
uniform sampler2D tND;
uniform vec2 uTexel;
uniform float uWidthNear;
uniform float uWidthFar;
uniform float uFar;
varying vec2 vUv;

void main() {
  vec4 base = texture2D(tColor, vUv);
  vec4 c = texture2D(tND, vUv);
  // Skip sky (a >= 0.995) AND skip NOINK_LAYER 2D stickmen / screens (a <= 0.001)
  if (c.a <= 0.001 || c.a >= 0.995) {
    gl_FragColor = base;
    return;
  }

  float z0 = c.a * uFar;
  vec3 n0 = normalize(c.rgb * 2.0 - 1.0);
  float w = mix(uWidthNear, uWidthFar, clamp((z0 - 4.0) / 38.0, 0.0, 1.0));
  vec2 off = uTexel * w;

  vec4 s1 = texture2D(tND, vUv + vec2(off.x, 0.0));
  vec4 s2 = texture2D(tND, vUv - vec2(off.x, 0.0));
  vec4 s3 = texture2D(tND, vUv + vec2(0.0, off.y));
  vec4 s4 = texture2D(tND, vUv - vec2(0.0, off.y));

  // Ignore neighbor samples that belong to NOINK_LAYER so 2D characters never get a 3D ink halo
  float z1 = s1.a <= 0.001 ? z0 : s1.a * uFar;
  float z2 = s2.a <= 0.001 ? z0 : s2.a * uFar;
  float z3 = s3.a <= 0.001 ? z0 : s3.a * uFar;
  float z4 = s4.a <= 0.001 ? z0 : s4.a * uFar;

  float zMax = max(max(z1, z2), max(z3, z4));
  float zMin = min(min(z1, z2), min(z3, z4));
  float relDepth = (zMax - zMin) / max(z0, 0.5);
  float depthEdge = smoothstep(0.055, 0.115, relDepth);

  float d1 = s1.a <= 0.001 ? 0.0 : 1.0 - dot(n0, normalize(s1.rgb * 2.0 - 1.0));
  float d2 = s2.a <= 0.001 ? 0.0 : 1.0 - dot(n0, normalize(s2.rgb * 2.0 - 1.0));
  float d3 = s3.a <= 0.001 ? 0.0 : 1.0 - dot(n0, normalize(s3.rgb * 2.0 - 1.0));
  float d4 = s4.a <= 0.001 ? 0.0 : 1.0 - dot(n0, normalize(s4.rgb * 2.0 - 1.0));
  float nDiff = max(max(d1, d2), max(d3, d4));
  float normalEdge = smoothstep(0.28, 0.48, nDiff) * 0.78;

  float edge = clamp(max(depthEdge, normalEdge), 0.0, 1.0);
  float distFade = 1.0 - smoothstep(42.0, 85.0, z0);
  vec3 inkCol = vec3(0.035, 0.025, 0.05);
  gl_FragColor = vec4(mix(base.rgb, inkCol, edge * distFade * 0.90), base.a);
}
`;

export class WorldInkPass extends Pass {
  constructor(scene, camera) {
    super("WorldInkPass");
    this.scene = scene;
    this.camera = camera;
    this.ndTarget = new THREE.WebGLRenderTarget(720, 1280, {
      type: THREE.HalfFloatType,
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
    });
    this.normalMat = new THREE.ShaderMaterial({
      uniforms: { uFar: { value: 90.0 } },
      vertexShader: NORMAL_VERT,
      fragmentShader: NORMAL_FRAG,
    });
    this.maskMat = new THREE.ShaderMaterial({
      uniforms: { tCut: { value: null }, uHasCut: { value: 0.0 } },
      vertexShader: MASK_VERT,
      fragmentShader: MASK_FRAG,
      side: THREE.DoubleSide,
    });
    // Dynamically bind each NOINK billboard's alpha texture during the mask pass!
    this.maskMat.onBeforeRender = (_r, _s, _c, _g, _m, obj) => {
      const orig = obj && obj.userData && obj.userData._inkOrigMat;
      if (orig && orig.map && (orig.alphaTest > 0 || orig.transparent)) {
        this.maskMat.uniforms.tCut.value = orig.map;
        this.maskMat.uniforms.uHasCut.value = 1.0;
      } else {
        this.maskMat.uniforms.uHasCut.value = 0.0;
      }
      this.maskMat.uniformsNeedUpdate = true;
    };

    this.fullscreenMaterial = new THREE.ShaderMaterial({
      uniforms: {
        tColor: { value: null },
        tND: { value: this.ndTarget.texture },
        uTexel: { value: new THREE.Vector2(1 / 720, 1 / 1280) },
        uWidthNear: { value: 2.2 },
        uWidthFar: { value: 1.3 },
        uFar: { value: 90.0 },
      },
      vertexShader: INK_VERT,
      fragmentShader: INK_FRAG,
      depthTest: false,
      depthWrite: false,
    });
  }

  setSize(w, h) {
    this.ndTarget.setSize(w, h);
    this.fullscreenMaterial.uniforms.uTexel.value.set(1 / Math.max(1, w), 1 / Math.max(1, h));
    const scale = h / 1920;
    this.fullscreenMaterial.uniforms.uWidthNear.value = 2.6 * scale;
    this.fullscreenMaterial.uniforms.uWidthFar.value = 1.5 * scale;
  }

  render(renderer, inputBuffer, outputBuffer) {
    const prevMask = this.camera.layers.mask;
    const prevOverride = this.scene.overrideMaterial;
    const prevBg = this.scene.background;
    const prevAutoClear = renderer.autoClear;
    const prevClearColor = new THREE.Color();
    renderer.getClearColor(prevClearColor);
    const prevClearAlpha = renderer.getClearAlpha();

    // Pass 1: Render 3D world (layer 0) into ndTarget
    this.camera.layers.set(0);
    this.scene.overrideMaterial = this.normalMat;
    this.scene.background = null;
    renderer.autoClear = false;
    renderer.setClearColor(0x000000, 1.0);
    renderer.setRenderTarget(this.ndTarget);
    renderer.clear(true, true, false);
    renderer.render(this.scene, this.camera);

    // Pass 2: Depth-occlude with NOINK_LAYER (layer 1: 2D stickmen, screens, holograms)
    // Skip skyDome and semi-transparent beams/glass so they don't wipe out 3D outlines behind them!
    const hidden = [];
    this.scene.traverse((obj) => {
      if (obj.isMesh && obj.layers.isEnabled(NOINK_LAYER) && obj.visible) {
        if (obj.userData.skipInkMask) {
          obj.visible = false;
          hidden.push(obj);
        } else {
          obj.userData._inkOrigMat = obj.material;
        }
      }
    });
    this.camera.layers.set(NOINK_LAYER);
    this.scene.overrideMaterial = this.maskMat;
    renderer.render(this.scene, this.camera);
    for (const obj of hidden) obj.visible = true;

    // Restore scene & renderer state
    this.scene.overrideMaterial = prevOverride;
    this.scene.background = prevBg;
    this.camera.layers.mask = prevMask;
    renderer.autoClear = prevAutoClear;
    renderer.setClearColor(prevClearColor, prevClearAlpha);

    // Composite world ink over inputBuffer
    this.fullscreenMaterial.uniforms.tColor.value = inputBuffer.texture;
    renderer.setRenderTarget(this.renderToScreen ? null : outputBuffer);
    renderer.render(this._getFsScene(), this._getFsCam());
  }

  _getFsScene() {
    if (!this._fsScene) {
      this._fsScene = new THREE.Scene();
      this._fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.fullscreenMaterial);
      this._fsScene.add(quad);
    }
    return this._fsScene;
  }

  _getFsCam() {
    this._getFsScene();
    return this._fsCam;
  }
}
