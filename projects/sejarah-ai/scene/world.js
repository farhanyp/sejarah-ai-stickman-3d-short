// Builds all 7 painterly 3D zones for "Penjelajah Waktu Sejarah AI"
// Refined after Stop-Frame QA: crisp portrait framing, chess crowns, stylized neural brain, full AI Harness,
// skipInkMask flags for translucent/sky meshes.
import * as THREE from "three";
import { twoTone } from "./shade.js";
import {
  woodPlanks,
  paintedWall,
  studyRug,
  chalkboardTex,
  monitorTex,
  iceFloorTex,
  mainframeTex,
  chessBoardTex,
  goBoardTex,
  armorMetalTex,
  yearSignTex,
  wordChipTex,
} from "./paint.js";
import { StickActor } from "./toon.js";
import { NOINK_LAYER } from "./ink.js";

const mat = (opts) => twoTone(new THREE.MeshLambertMaterial(opts));
const glowMat = (hex, intensity = 1.6) =>
  new THREE.MeshBasicMaterial({
    color: new THREE.Color(hex).multiplyScalar(intensity),
    toneMapped: false,
  });

function addBox(parent, w, h, d, material, x, y, z, rx = 0, ry = 0, rz = 0, cast = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.castShadow = cast;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

export function createWorld(scene) {
  const root = new THREE.Group();
  scene.add(root);

  // Sky dome (5-stop painterly gradient shader)
  const skyUniforms = {
    uTop: { value: new THREE.Color("#141838") },
    uHor: { value: new THREE.Color("#283366") },
  };
  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(260, 24, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: skyUniforms,
      vertexShader: `varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `uniform vec3 uTop; uniform vec3 uHor; varying vec3 vP;
        void main(){ float h = clamp(normalize(vP).y * 1.8 + 0.15, 0.0, 1.0);
        gl_FragColor = vec4(mix(uHor, uTop, smoothstep(0.0, 1.0, h)), 1.0); }`,
    })
  );
  skyDome.layers.set(NOINK_LAYER);
  skyDome.userData.skipInkMask = true;
  root.add(skyDome);

  const refs = {
    skyDome,
    skyUniforms,
    zones: {},
    actors: {},
    dynamic: {},
  };

  // =========================================================================
  // ZONE 0 (x = 0): MODERN STUDY ROOM (Shots 1 & 9)
  // =========================================================================
  const z0 = new THREE.Group();
  z0.position.set(0, 0, 0);
  root.add(z0);
  refs.zones.study = z0;

  const woodDark = mat({ map: woodPlanks("wood_study", ["#8c5d3a", "#7e5132", "#966542"], 3, 3) });
  const wallIndigo = mat({ map: paintedWall("wall_study", "#3e4873", "rgba(25,28,55,0.35)", 6, 2, 2) });
  const rugMat = mat({ map: studyRug() });
  const deskWood = mat({ map: woodPlanks("desk_wood", ["#b87a48", "#a86d3e", "#c48754"], 1, 1) });
  const trimDark = mat({ color: "#2d324d" });

  // Floor, rug, walls (use PlaneGeometry for flat walls so zero BoxGeometry diagonal artifacts!)
  const floor0 = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), woodDark);
  floor0.rotation.x = -Math.PI / 2;
  floor0.receiveShadow = true;
  z0.add(floor0);
  addBox(z0, 5.2, 0.03, 4.2, rugMat, 0, 0.015, 0.6, 0, 0, 0, false);

  const backWall0 = new THREE.Mesh(new THREE.PlaneGeometry(14, 8), wallIndigo);
  backWall0.position.set(0, 4, -4.1);
  backWall0.receiveShadow = true;
  z0.add(backWall0);
  addBox(z0, 0.3, 8, 14, wallIndigo, -5.2, 4, 0, 0, 0, 0, false);
  addBox(z0, 0.3, 8, 14, wallIndigo, 5.2, 4, 0, 0, 0, 0, false);

  // Computer desk
  addBox(z0, 4.4, 0.16, 1.6, deskWood, 0, 1.05, -2.2);
  addBox(z0, 0.16, 1.05, 1.4, trimDark, -2.0, 0.52, -2.2);
  addBox(z0, 0.16, 1.05, 1.4, trimDark, 2.0, 0.52, -2.2);

  // Dual glowing monitors
  addBox(z0, 2.05, 1.32, 0.12, trimDark, 0.05, 1.92, -2.55);
  addBox(z0, 0.24, 0.35, 0.18, trimDark, 0.05, 1.25, -2.55);
  const monCodeMat = new THREE.MeshBasicMaterial({ map: monitorTex("code"), toneMapped: false });
  const monCompleteMat = new THREE.MeshBasicMaterial({ map: monitorTex("complete"), toneMapped: false });
  const mainScreen = new THREE.Mesh(new THREE.PlaneGeometry(1.88, 1.16), monCodeMat);
  mainScreen.position.set(0.05, 1.92, -2.48);
  mainScreen.layers.set(NOINK_LAYER);
  z0.add(mainScreen);
  refs.dynamic.mainScreen = mainScreen;
  refs.dynamic.monCodeMat = monCodeMat;
  refs.dynamic.monCompleteMat = monCompleteMat;

  // Warm brass desk lamp clearly visible on left of desk!
  addBox(z0, 0.36, 0.08, 0.36, mat({ color: "#d6a048" }), -1.35, 1.17, -2.1);
  addBox(z0, 0.08, 0.85, 0.08, mat({ color: "#d6a048" }), -1.35, 1.58, -2.1, 0, 0, -0.18);
  const lampShade = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.34, 16), mat({ color: "#e69a45" }));
  lampShade.position.set(-1.18, 1.98, -2.05);
  lampShade.rotation.z = -0.42;
  z0.add(lampShade);
  const lampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 12), glowMat("#ffd580", 1.8));
  lampBulb.position.set(-1.14, 1.86, -2.05);
  lampBulb.layers.set(NOINK_LAYER);
  z0.add(lampBulb);

  const studyWarmLight = new THREE.PointLight("#ffad54", 7.0, 12, 1.6);
  studyWarmLight.position.set(-1.0, 2.2, -1.3);
  z0.add(studyWarmLight);
  const studyBlueLight = new THREE.PointLight("#3daeff", 3.5, 9, 1.7);
  studyBlueLight.position.set(0.2, 2.0, -1.6);
  z0.add(studyBlueLight);

  // Floating wall shelf with colorful books above monitor
  addBox(z0, 2.8, 0.12, 0.45, deskWood, 0.0, 3.2, -3.8);
  const bookCols = ["#d9594c", "#4785b8", "#e8b44c", "#4fa37a", "#8a5ab8", "#e88a3c"];
  for (let b = 0; b < 7; b++) {
    addBox(z0, 0.22, 0.46 + (b % 3) * 0.08, 0.32, mat({ color: bookCols[b % bookCols.length] }), -1.05 + b * 0.34, 3.5, -3.78);
  }

  // Swirl portal ring inside study
  const studyPortal = new THREE.Group();
  studyPortal.position.set(0.85, 1.7, -0.4);
  const pRing1 = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.08, 12, 36), glowMat("#4ad8ff", 1.7));
  const pRing2 = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.06, 12, 32), glowMat("#ffcb57", 1.8));
  pRing1.layers.set(NOINK_LAYER);
  pRing2.layers.set(NOINK_LAYER);
  pRing1.userData.skipInkMask = true;
  pRing2.userData.skipInkMask = true;
  studyPortal.add(pRing1, pRing2);
  studyPortal.scale.setScalar(0.001);
  z0.add(studyPortal);
  refs.dynamic.studyPortal = studyPortal;

  // =========================================================================
  // ZONE 1 (x = 45): TIME PORTAL TUNNEL (Shot 2)
  // =========================================================================
  const z1 = new THREE.Group();
  z1.position.set(45, 0, 0);
  root.add(z1);
  refs.zones.portal = z1;

  const portalRings = [];
  for (let i = 0; i < 16; i++) {
    const isGold = i % 2 === 0;
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(3.1 + (i % 3) * 0.22, isGold ? 0.14 : 0.1, 10, isGold ? 16 : 32),
      glowMat(isGold ? "#ffca54" : "#3bcfff", 1.55)
    );
    ring.position.set(0, 2.0, 6 - i * 3.0);
    ring.layers.set(NOINK_LAYER);
    ring.userData.skipInkMask = true;
    z1.add(ring);
    portalRings.push(ring);
  }
  refs.dynamic.portalRings = portalRings;

  const yearCards = [];
  const years = ["2024", "2012", "1980", "1950"];
  years.forEach((yr, idx) => {
    const plane = new THREE.Mesh(
      new THREE.PlaneGeometry(1.85, 0.92),
      new THREE.MeshBasicMaterial({ map: yearSignTex(yr), transparent: true, toneMapped: false })
    );
    plane.position.set(idx % 2 === 0 ? -0.78 : 0.78, 2.5 + (idx % 2 === 0 ? 0.35 : -0.3), -2.5 - idx * 8.2);
    plane.layers.set(NOINK_LAYER);
    z1.add(plane);
    yearCards.push(plane);
  });
  refs.dynamic.yearCards = yearCards;

  // =========================================================================
  // ZONE 2 (x = 90): 1956 DARTMOUTH LECTURE HALL & TURING LAB (Shot 3)
  // =========================================================================
  const z2 = new THREE.Group();
  z2.position.set(90, 0, 0);
  root.add(z2);
  refs.zones.dartmouth = z2;

  const hallFloor = mat({ map: woodPlanks("hall_floor", ["#c9965b", "#bd884d", "#d4a36a"], 4, 4) });
  const hallWall = mat({ map: paintedWall("hall_wall", "#e6d8bd", "rgba(95,75,55,0.22)", 6, 3, 2) });
  const woodFrame = mat({ map: woodPlanks("frame_wood", ["#7d4f2b", "#6e4322"], 1, 1) });

  const floor2 = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), hallFloor);
  floor2.rotation.x = -Math.PI / 2;
  floor2.receiveShadow = true;
  z2.add(floor2);
  const backWall2 = new THREE.Mesh(new THREE.PlaneGeometry(16, 8), hallWall);
  backWall2.position.set(0, 4, -4.4);
  backWall2.receiveShadow = true;
  z2.add(backWall2);

  // Window wall casting real warm sunbeam shadows!
  addBox(z2, 0.3, 8, 4.5, hallWall, 5.2, 4, -3.5);
  addBox(z2, 0.3, 8, 4.5, hallWall, 5.2, 4, 4.2);
  addBox(z2, 0.3, 2.2, 4.0, hallWall, 5.2, 1.1, 0.5);
  addBox(z2, 0.3, 2.0, 4.0, hallWall, 5.2, 7.0, 0.5);
  addBox(z2, 0.25, 4.0, 0.22, woodFrame, 5.2, 4.0, 0.5);

  // Chalkboard sized cleanly to fit 9:16 portrait frame!
  addBox(z2, 4.4, 2.4, 0.16, woodFrame, 0.25, 2.75, -4.2);
  const chalkMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(4.1, 2.1),
    new THREE.MeshBasicMaterial({ map: chalkboardTex() })
  );
  chalkMesh.position.set(0.25, 2.75, -4.1);
  chalkMesh.layers.set(NOINK_LAYER);
  z2.add(chalkMesh);

  // Turing's wooden desk + vintage typewriter + paper stack
  addBox(z2, 2.2, 0.14, 1.15, woodFrame, -2.5, 1.0, -1.6);
  addBox(z2, 0.14, 1.0, 1.0, woodFrame, -3.4, 0.5, -1.6);
  addBox(z2, 0.14, 1.0, 1.0, woodFrame, -1.6, 0.5, -1.6);
  addBox(z2, 0.72, 0.34, 0.62, mat({ color: "#3d4652" }), -2.5, 1.24, -1.6);
  addBox(z2, 0.55, 0.42, 0.04, mat({ color: "#faf6eb" }), -2.5, 1.56, -1.75, -0.25, 0, 0);
  for (let i = 0; i < 6; i++) {
    addBox(z2, 0.85, 0.05, 0.65, mat({ color: "#f6f0df" }), 0.1 + (i % 2) * 0.12, 0.04 + i * 0.05, -0.8, 0, i * 0.35, 0);
  }
  const beamMat = new THREE.MeshBasicMaterial({
    color: "#ffd98a",
    transparent: true,
    opacity: 0.12,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const sunBeam = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 8.5), beamMat);
  sunBeam.position.set(2.2, 3.0, -0.6);
  sunBeam.rotation.set(0, -0.45, 0.52);
  sunBeam.layers.set(NOINK_LAYER);
  sunBeam.userData.skipInkMask = true;
  z2.add(sunBeam);

  const chalkPiece = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.22, 8), mat({ color: "#ffffff" }));
  chalkPiece.position.set(1.2, 2.2, -3.5);
  z2.add(chalkPiece);
  refs.dynamic.chalkPiece = chalkPiece;

  // =========================================================================
  // ZONE 3 (x = 135): 1970s AI WINTER FROZEN MAINFRAME LAB (Shot 4)
  // =========================================================================
  const z3 = new THREE.Group();
  z3.position.set(135, 0, 0);
  root.add(z3);
  refs.zones.winter = z3;

  const iceFloor = mat({ map: iceFloorTex() });
  const coldWall = mat({ map: paintedWall("cold_wall", "#7a9fc4", "rgba(30,52,92,0.35)", 6, 3, 2) });
  const mfMat = mat({ map: mainframeTex() });
  const iceCrystalMat = mat({ color: "#a8e4ff" });

  const floor3 = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), iceFloor);
  floor3.rotation.x = -Math.PI / 2;
  floor3.receiveShadow = true;
  z3.add(floor3);
  const backWall3 = new THREE.Mesh(new THREE.PlaneGeometry(16, 8), coldWall);
  backWall3.position.set(0, 4, -4.3);
  backWall3.receiveShadow = true;
  z3.add(backWall3);

  for (const mx of [-2.8, 0, 2.8]) {
    addBox(z3, 2.1, 3.8, 1.3, mfMat, mx, 1.9, -3.2);
    const ic = new THREE.Mesh(new THREE.ConeGeometry(0.26, 1.15, 6), iceCrystalMat);
    ic.position.set(mx - 0.65, 3.35, -2.5);
    ic.rotation.x = Math.PI;
    z3.add(ic);
    const ic2 = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.85, 6), iceCrystalMat);
    ic2.position.set(mx + 0.6, 3.5, -2.5);
    ic2.rotation.x = Math.PI;
    z3.add(ic2);
  }
  const errScreenMat = new THREE.MeshBasicMaterial({ map: monitorTex("error"), toneMapped: false });
  const errScreen = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 1.1), errScreenMat);
  errScreen.position.set(0, 2.65, -2.53);
  errScreen.layers.set(NOINK_LAYER);
  z3.add(errScreen);
  const errRedLight = new THREE.PointLight("#ff2a4b", 5.5, 10, 1.5);
  errRedLight.position.set(0, 2.6, -1.8);
  z3.add(errRedLight);
  refs.dynamic.errScreen = errScreen;
  refs.dynamic.errRedLight = errRedLight;

  const snowGroup = new THREE.Group();
  const snowGeo = new THREE.OctahedronGeometry(0.055, 0);
  const snowMat = glowMat("#eaf7ff", 1.1);
  const snowFlakes = [];
  for (let i = 0; i < 60; i++) {
    const fl = new THREE.Mesh(snowGeo, snowMat);
    fl.position.set(((i * 37) % 100) / 10 - 5, ((i * 53) % 55) / 10 + 0.3, ((i * 29) % 80) / 10 - 3.5);
    fl.layers.set(NOINK_LAYER);
    fl.userData.skipInkMask = true;
    snowGroup.add(fl);
    snowFlakes.push(fl);
  }
  z3.add(snowGroup);
  refs.dynamic.snowFlakes = snowFlakes;

  // =========================================================================
  // ZONE 4 (x = 180): 1997 DEEP BLUE CHESS STAGE -> 2016 ALPHAGO & NEURAL NET (Shot 5)
  // =========================================================================
  const z4 = new THREE.Group();
  z4.position.set(180, 0, 0);
  root.add(z4);
  refs.zones.ml = z4;

  const stageFloor = mat({ map: woodPlanks("stage_wood", ["#6b4938", "#5c3d2e", "#78533f"], 4, 3) });
  const stageWall = mat({ map: paintedWall("stage_wall", "#2b325c", "rgba(18,22,45,0.4)", 6, 4, 2) });
  const floor4 = new THREE.Mesh(new THREE.PlaneGeometry(24, 14), stageFloor);
  floor4.rotation.x = -Math.PI / 2;
  floor4.position.set(4.5, 0, 0);
  floor4.receiveShadow = true;
  z4.add(floor4);
  const backWall4 = new THREE.Mesh(new THREE.PlaneGeometry(24, 9), stageWall);
  backWall4.position.set(4.5, 4.5, -4.4);
  backWall4.receiveShadow = true;
  z4.add(backWall4);

  // LEFT HALF (local x = 0): 1997 Chess Stage + Deep Blue Rack
  addBox(z4, 2.0, 0.14, 1.6, deskWood, 0, 1.0, -0.6);
  addBox(z4, 0.22, 1.0, 0.22, trimDark, 0, 0.5, -0.6);
  const chessMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.4), mat({ map: chessBoardTex() }));
  chessMesh.rotation.x = -Math.PI / 2;
  chessMesh.position.set(0, 1.08, -0.6);
  z4.add(chessMesh);

  // Stylized 3D chessmen with rounded pawn/king heads & bases!
  const pieceW = mat({ color: "#f5ebd6" });
  const pieceB = mat({ color: "#2c3448" });
  for (let i = 0; i < 6; i++) {
    const pMat = i < 3 ? pieceW : pieceB;
    const px = -0.42 + (i % 3) * 0.42;
    const pz = i < 3 ? -0.25 : -0.95;
    const isKing = i % 3 === 1;
    const h = isKing ? 0.34 : 0.24;
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.1, h, 10), pMat);
    body.position.set(px, 1.08 + h * 0.5, pz);
    body.castShadow = true;
    z4.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(isKing ? 0.08 : 0.068, 10, 10), pMat);
    head.position.set(px, 1.08 + h + 0.055, pz);
    z4.add(head);
    if (isKing) {
      addBox(z4, 0.03, 0.1, 0.03, pMat, px, 1.08 + h + 0.15, pz);
      addBox(z4, 0.09, 0.03, 0.03, pMat, px, 1.08 + h + 0.17, pz);
    }
  }

  // Towering IBM Deep Blue Supercomputer
  addBox(z4, 2.0, 4.2, 1.3, mat({ color: "#252c40" }), 1.55, 2.1, -2.7);
  const deepBlueLeds = [];
  for (let r = 0; r < 6; r++) {
    for (let c = 0; c < 4; c++) {
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.06), glowMat(r === 0 ? "#ff4d5a" : "#3bcfff", 1.5));
      led.position.set(0.92 + c * 0.42, 3.6 - r * 0.45, -2.02);
      led.layers.set(NOINK_LAYER);
      z4.add(led);
      deepBlueLeds.push(led);
    }
  }
  refs.dynamic.deepBlueLeds = deepBlueLeds;

  // RIGHT HALF (local x = 9.5): 2016 Deep Learning 3D Neural Network + Go Board
  addBox(z4, 1.9, 0.14, 1.9, deskWood, 9.7, 0.95, -0.9);
  addBox(z4, 0.3, 0.95, 0.3, deskWood, 9.7, 0.48, -0.9);
  const goMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.6), mat({ map: goBoardTex() }));
  goMesh.rotation.x = -Math.PI / 2;
  goMesh.position.set(9.7, 1.03, -0.9);
  z4.add(goMesh);
  const stoneGeo = new THREE.CylinderGeometry(0.075, 0.075, 0.045, 12);
  const goCoords = [[-0.38, -0.3, 1], [-0.1, -0.3, 0], [0.2, 0.1, 1], [0.42, -0.1, 0], [-0.24, 0.32, 1], [0.15, 0.38, 0]];
  goCoords.forEach(([gx, gz, isW]) => {
    const st = new THREE.Mesh(stoneGeo, isW ? glowMat("#fff8e8", 1.15) : mat({ color: "#1d2230" }));
    st.position.set(9.7 + gx, 1.055, -0.9 + gz);
    z4.add(st);
  });

  // Floating 3D Neural Network scaled cleanly for portrait above Go board
  const nnGroup = new THREE.Group();
  nnGroup.position.set(9.5, 2.9, -1.6);
  const layersX = [-1.05, -0.35, 0.35, 1.05];
  const layerCounts = [3, 4, 4, 2];
  const nodePts = [];
  const nodeGeo = new THREE.SphereGeometry(0.11, 12, 12);
  const nodeMat = glowMat("#ffd15c", 1.6);
  layersX.forEach((lx, li) => {
    const arr = [];
    const cnt = layerCounts[li];
    for (let k = 0; k < cnt; k++) {
      const ly = (k - (cnt - 1) / 2) * 0.48;
      const nm = new THREE.Mesh(nodeGeo, nodeMat);
      nm.position.set(lx, ly, 0);
      nm.layers.set(NOINK_LAYER);
      nnGroup.add(nm);
      arr.push(nm.position);
    }
    nodePts.push(arr);
  });
  const lineVerts = [];
  for (let l = 0; l < nodePts.length - 1; l++) {
    for (const a of nodePts[l]) {
      for (const b of nodePts[l + 1]) {
        lineVerts.push(a.x, a.y, a.z, b.x, b.y, b.z);
      }
    }
  }
  const nnGeo = new THREE.BufferGeometry();
  nnGeo.setAttribute("position", new THREE.Float32BufferAttribute(lineVerts, 3));
  const nnLines = new THREE.LineSegments(nnGeo, new THREE.LineBasicMaterial({ color: "#5ee2ff" }));
  nnLines.layers.set(NOINK_LAYER);
  nnLines.userData.skipInkMask = true;
  nnGroup.add(nnLines);
  z4.add(nnGroup);
  refs.dynamic.nnGroup = nnGroup;

  // =========================================================================
  // ZONE 5 (x = 225): 2017 TRANSFORMER & GPT CYBER-SPACE (Shot 6)
  // =========================================================================
  const z5 = new THREE.Group();
  z5.position.set(225, 0, 0);
  root.add(z5);
  refs.zones.transformer = z5;

  const cyberPad = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 5.8, 0.25, 24), mat({ color: "#243063" }));
  cyberPad.position.set(0, -0.12, 0);
  z5.add(cyberPad);
  const cyberRim = new THREE.Mesh(new THREE.TorusGeometry(5.5, 0.08, 10, 48), glowMat("#4ad8ff", 1.5));
  cyberRim.rotation.x = Math.PI / 2;
  cyberRim.position.set(0, 0.02, 0);
  cyberRim.layers.set(NOINK_LAYER);
  cyberRim.userData.skipInkMask = true;
  z5.add(cyberRim);

  // Giant glowing "GPT" centerpiece
  const gptChip = new THREE.Mesh(
    new THREE.PlaneGeometry(2.3, 0.96),
    new THREE.MeshBasicMaterial({ map: wordChipTex("GPT", "#ffd15c"), transparent: true, toneMapped: false })
  );
  gptChip.position.set(0, 3.25, -2.0);
  gptChip.layers.set(NOINK_LAYER);
  z5.add(gptChip);
  refs.dynamic.gptChip = gptChip;

  // Tightly composed 9:16 halo of context words + golden Self-Attention beams!
  const chipSpecs = [
    ["ATTENTION", -1.05, 4.15, -2.1],
    ["KONTEKS", 1.05, 4.15, -2.1],
    ["KODE", -1.2, 2.35, -1.9],
    ["KARYA", 1.2, 2.35, -1.9],
  ];
  const chipGroup = new THREE.Group();
  const beamVerts = [];
  chipSpecs.forEach(([word, cx, cy, cz]) => {
    const ch = new THREE.Mesh(
      new THREE.PlaneGeometry(1.32, 0.48),
      new THREE.MeshBasicMaterial({ map: wordChipTex(word, "#54d8ff"), transparent: true, toneMapped: false })
    );
    ch.position.set(cx, cy, cz);
    ch.layers.set(NOINK_LAYER);
    chipGroup.add(ch);
    beamVerts.push(cx, cy, cz, 0, 3.25, -2.0);
  });
  const attGeo = new THREE.BufferGeometry();
  attGeo.setAttribute("position", new THREE.Float32BufferAttribute(beamVerts, 3));
  const attLines = new THREE.LineSegments(attGeo, new THREE.LineBasicMaterial({ color: "#ffd566" }));
  attLines.layers.set(NOINK_LAYER);
  attLines.userData.skipInkMask = true;
  chipGroup.add(attLines);
  z5.add(chipGroup);
  refs.dynamic.chipGroup = chipGroup;

  // =========================================================================
  // ZONE 6 (x = 270): GLASS BOX BRAIN -> AI HARNESS ASSEMBLY (Shots 7 & 8)
  // Tightly arranged for 9:16 portrait: Alex left, Cube/Harness center, Terminal top-right!
  // =========================================================================
  const z6 = new THREE.Group();
  z6.position.set(270, 0, 0);
  root.add(z6);
  refs.zones.harness = z6;

  const labFloor = mat({ map: paintedWall("lab_floor", "#36456b", "rgba(22,30,55,0.45)", 6, 4, 4) });
  const labWall = mat({ map: paintedWall("lab_wall", "#2c385e", "rgba(18,24,48,0.4)", 6, 3, 2) });
  const floor6 = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), labFloor);
  floor6.rotation.x = -Math.PI / 2;
  floor6.receiveShadow = true;
  z6.add(floor6);
  const backWall6 = new THREE.Mesh(new THREE.PlaneGeometry(16, 9), labWall);
  backWall6.position.set(0, 4.5, -4.4);
  backWall6.receiveShadow = true;
  z6.add(backWall6);

  // Pedestal
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.35, 0.7, 16), mat({ map: armorMetalTex() }));
  ped.position.set(0.55, 0.35, -1.2);
  ped.castShadow = true;
  ped.receiveShadow = true;
  z6.add(ped);

  // Stylized Glowing Holographic AI Brain (smooth shaded lobes + neural rings + glowing core!)
  const brainGroup = new THREE.Group();
  brainGroup.position.set(0.55, 1.75, -1.2);
  const brainLobeMat = mat({ color: "#4de2ff" });
  const brainCoreMat = glowMat("#7ef5ff", 1.7);
  const lobeOffsets = [
    [-0.18, 0.08, 0.05, 0.25],
    [0.18, 0.08, 0.05, 0.25],
    [-0.22, -0.08, -0.05, 0.21],
    [0.22, -0.08, -0.05, 0.21],
    [0.0, 0.16, -0.06, 0.22],
  ];
  lobeOffsets.forEach(([bx, by, bz, br]) => {
    const lb = new THREE.Mesh(new THREE.SphereGeometry(br, 14, 12), brainLobeMat);
    lb.position.set(bx, by, bz);
    brainGroup.add(lb);
  });
  const brainRing = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.032, 10, 28), brainCoreMat);
  brainRing.rotation.x = Math.PI / 2.6;
  brainRing.layers.set(NOINK_LAYER);
  brainRing.userData.skipInkMask = true;
  brainGroup.add(brainRing);
  const brainRing2 = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.025, 10, 28), glowMat("#ffcf5c", 1.6));
  brainRing2.rotation.y = Math.PI / 3;
  brainRing2.layers.set(NOINK_LAYER);
  brainRing2.userData.skipInkMask = true;
  brainGroup.add(brainRing2);
  z6.add(brainGroup);
  refs.dynamic.brainGroup = brainGroup;

  // Transparent Glass Cube trapping the brain
  const glassCube = new THREE.Mesh(
    new THREE.BoxGeometry(1.42, 1.42, 1.42),
    new THREE.MeshBasicMaterial({ color: "#8ae8ff", transparent: true, opacity: 0.22, depthWrite: false })
  );
  glassCube.position.set(0.55, 1.75, -1.2);
  glassCube.layers.set(NOINK_LAYER);
  glassCube.userData.skipInkMask = true;
  z6.add(glassCube);
  const glassEdges = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(1.44, 1.44, 1.44)),
    new THREE.LineBasicMaterial({ color: "#b5f3ff" })
  );
  glassEdges.position.copy(glassCube.position);
  glassEdges.layers.set(NOINK_LAYER);
  glassEdges.userData.skipInkMask = true;
  z6.add(glassEdges);

  // Floating yellow file folder (left-top) + Holographic Terminal (top-center/right, clearly visible in portrait!)
  addBox(z6, 0.56, 0.42, 0.08, mat({ color: "#f5c451" }), -0.85, 3.05, -1.2, 0, 0.25, 0.08);
  const holoTerm = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 0.92), errScreenMat);
  holoTerm.position.set(0.65, 3.35, -1.55);
  holoTerm.layers.set(NOINK_LAYER);
  z6.add(holoTerm);
  refs.dynamic.holoTerm = holoTerm;

  // AI HARNESS EXOSKELETON PARTS (fly in & snap cleanly around cube in Shot 8!)
  const armorMat = mat({ map: armorMetalTex() });
  const goldTrim = mat({ color: "#f2b84b" });
  const harnessParts = [];
  const makeHarnessPart = (geo, material, targetPos, startOffset) => {
    const m = new THREE.Mesh(geo, material);
    m.castShadow = true;
    m.receiveShadow = true;
    m.userData.target = new THREE.Vector3(...targetPos);
    m.userData.start = new THREE.Vector3(targetPos[0] + startOffset[0], targetPos[1] + startOffset[1], targetPos[2] + startOffset[2]);
    m.position.copy(m.userData.start);
    m.visible = false;
    z6.add(m);
    harnessParts.push(m);
    return m;
  };
  makeHarnessPart(new THREE.BoxGeometry(1.85, 0.36, 1.65), armorMat, [0.55, 2.58, -1.2], [0, 3.2, 0]); // visor helmet top
  makeHarnessPart(new THREE.BoxGeometry(1.25, 0.2, 0.18), glowMat("#ffcb57", 1.7), [0.55, 2.58, -0.35], [0, 3.2, 1.2]); // glowing visor
  makeHarnessPart(new THREE.BoxGeometry(0.45, 1.4, 1.05), armorMat, [-0.42, 1.78, -1.2], [-3.2, 0.5, 0]); // left shoulder
  makeHarnessPart(new THREE.BoxGeometry(0.45, 1.4, 1.05), armorMat, [1.52, 1.78, -1.2], [3.2, 0.5, 0]); // right shoulder
  makeHarnessPart(new THREE.BoxGeometry(0.24, 0.24, 1.1), goldTrim, [1.52, 1.95, -0.35], [2.8, -0.4, 2.2]); // right terminal arm
  makeHarnessPart(new THREE.BoxGeometry(0.24, 0.24, 1.1), goldTrim, [-0.42, 2.05, -0.35], [-2.8, 0.4, 2.2]); // left high-five arm
  makeHarnessPart(new THREE.BoxGeometry(1.75, 0.34, 1.65), armorMat, [0.55, 0.92, -1.2], [0, -2.0, 0]); // base belt
  refs.dynamic.harnessParts = harnessParts;

  // =========================================================================
  // 2D STICKMAN CAST
  // =========================================================================
  refs.actors.alex = new StickActor(root, "alex", 1.95);
  refs.actors.turing = new StickActor(root, "turing", 2.0);
  refs.actors.scientist = new StickActor(root, "scientist", 1.92);
  refs.actors.engineer = new StickActor(root, "engineer", 1.95);
  refs.actors.kasparov = new StickActor(root, "kasparov", 2.0);

  return refs;
}
