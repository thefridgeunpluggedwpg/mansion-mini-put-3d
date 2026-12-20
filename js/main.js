import * as THREE from "../vendor/three.module.min.js";
import { CHARACTERS, buildCharacterMesh, getCharacterMeta, animateGolferRig } from "./characters.js";
import {
  buildKingswayMansion,
  buildTumnusFountain,
  buildLamppost,
  buildWorldBackdrop,
  buildFlowerBed,
  buildTopiary,
  buildGardenHedge,
  buildGardenArch,
  buildBlackcardMedallion,
  buildHoleGardenBatch,
  createTurfTexture,
  TURF_CELLS_PER_TILE,
  createSandTexture,
  createBoostTexture,
  getBlackcardCrestTexture,
} from "./environment.js";
import { HOLES, TOTAL_PAR } from "./holes.js";
import {
  BALL_RADIUS,
  CUP_RADIUS,
  MAX_SHOT_SPEED,
  stepBall,
  sampleSurface,
  getMoverRect,
  computeAimTrajectory,
} from "./physics.js";
import { sound } from "./audio.js";
import { batchStaticMeshes, batchRigidSiblings } from "./batching.js";
import {
  loadSave,
  writeSave,
  computeStarsForScore,
  recalcTotalStars,
  TRAILS,
  PUTTERS,
} from "./storage.js";

// Register Service Worker for PWA offline install
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}

// --- STATE ---
const save = loadSave();
sound.setMuted(save.muted);

let mode = "title"; // "title" | "playing" | "sunk"
let holeIndex = 0;
let strokes = 0;
let roundScores = new Array(HOLES.length).fill(null);
let cameraMode = "follow"; // "follow" | "overview"
let cameraYaw = 0;
let cameraOrbitOffset = 0;
let cameraPitch = 0;
let elapsed = 0;

const ball = {
  x: 0, y: 0, z: 0,
  vx: 0, vz: 0,
  safeX: 0, safeZ: 0,
  moving: false,
  sunk: false,
  sunkTimer: 0,
};

// Slingshot aiming state
const aim = {
  active: false,
  orbiting: false,
  pointerId: null,
  startX: 0,
  startY: 0,
  curX: 0,
  curY: 0,
  dirX: 0,
  dirZ: -1,
  power: 0,
};

// --- DOM REFS ---
const canvas = document.getElementById("game-canvas");
const titleScreen = document.getElementById("title-screen");
const hud = document.getElementById("hud");
const charNameEl = document.getElementById("char-name");
const charTaglineEl = document.getElementById("char-tagline");
const charPillsEl = document.getElementById("char-tokens");
const charMarkerEl = document.getElementById("char-marker");
const titleStarsEl = document.getElementById("title-stars");

const hudHoleNum = document.getElementById("hud-hole-num");
const hudHoleName = document.getElementById("hud-hole-name");
const hudPar = document.getElementById("hud-par");
const hudStrokes = document.getElementById("hud-strokes");
const hudTotal = document.getElementById("hud-total");
const btnCam = document.getElementById("btn-cam");
const btnReset = document.getElementById("btn-reset");
const btnMute = document.getElementById("btn-mute");
const iconSoundOn = document.getElementById("icon-sound-on");
const iconSoundOff = document.getElementById("icon-sound-off");
const btnScorecard = document.getElementById("btn-scorecard");

const calloutEl = document.getElementById("callout");
const powerWrap = document.getElementById("power-wrap");
const powerFill = document.getElementById("power-bar-fill");
const powerLabel = document.getElementById("power-label");
const aimHint = document.getElementById("aim-hint");

const hcModal = document.getElementById("hole-complete-modal");
const hcBadge = document.getElementById("hc-badge");
const hcHoleTitle = document.getElementById("hc-hole-title");
const hcStars = document.getElementById("hc-stars");
const hcStrokes = document.getElementById("hc-strokes");
const hcPar = document.getElementById("hc-par");
const hcTotal = document.getElementById("hc-total");
const btnNextHole = document.getElementById("btn-next-hole");
const btnNextHoleLabel = document.getElementById("btn-next-hole-label");
const btnReplayHole = document.getElementById("btn-replay-hole");

const scModal = document.getElementById("scorecard-modal");
const scTitle = document.getElementById("sc-title");
const scSub = document.getElementById("sc-sub");
const scGrid = document.getElementById("sc-grid");
const scRoundTotal = document.getElementById("sc-round-total");
const scBestRound = document.getElementById("sc-best-round");
const scStars = document.getElementById("sc-stars");

const lockerModal = document.getElementById("locker-modal");
const lockerStarsEl = document.getElementById("locker-stars");
const lockerTrailsEl = document.getElementById("locker-trails");
const lockerPuttersEl = document.getElementById("locker-putters");

// --- THREE.JS SETUP ---
// v1.4.2 perf: cap the drawing-buffer pixel ratio (fill-rate bound on phones / integrated GPUs)
const IS_COARSE = (window.matchMedia && window.matchMedia("(pointer: coarse)").matches) || Math.min(window.innerWidth, window.innerHeight) <= 520;
const DPR_MAX = IS_COARSE ? 1.25 : 1.5;
const DPR_MIN = 1.0;
let currentDpr = Math.min(window.devicePixelRatio || 1, DPR_MAX);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: !IS_COARSE, powerPreference: "high-performance" });
renderer.setPixelRatio(currentDpr);
renderer.setSize(window.innerWidth, window.innerHeight);
// v1.4.2 perf: no real-time shadow-map pass (it re-drew every caster each frame).
// Grounding comes from cheap blob shadows under the ball and golfer instead.
renderer.shadowMap.enabled = false;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;

const scene = new THREE.Scene();
// Rich golden-twilight enchanted estate garden sky (readable & vibrant!)
scene.background = new THREE.Color(0x1f3a4d);
scene.fog = new THREE.Fog(0x213d4d, 44, 128);

const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 220);

// Lighting
const hemiLight = new THREE.HemisphereLight(0xe0f0ff, 0x3a6b48, 1.18);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xffe7be, 1.55);
sunLight.position.set(16, 28, 14);
sunLight.castShadow = false;
sunLight.shadow.mapSize.set(1024, 1024);
sunLight.shadow.camera.near = 2;
sunLight.shadow.camera.far = 90;
sunLight.shadow.camera.left = -16;
sunLight.shadow.camera.right = 16;
sunLight.shadow.camera.top = 16;
sunLight.shadow.camera.bottom = -16;
sunLight.shadow.bias = -0.0005;
scene.add(sunLight);

const warmGlow = new THREE.PointLight(0xffb84d, 2.2, 34, 1.5);
warmGlow.position.set(0, 5.5, -14);
warmGlow.visible = false; // v1.4.2 perf: per-pixel point light cost, visually negligible (measured)
scene.add(warmGlow);

const fountainGlow = new THREE.PointLight(0x7dd3fc, 1.2, 18, 1.6);
fountainGlow.position.set(0, 2.5, 0);
fountainGlow.visible = false; // v1.4.2 perf: per-pixel point light cost, visually negligible (measured)
scene.add(fountainGlow);

buildWorldBackdrop(scene);
{
  batchStaticMeshes(scene.getObjectByName("worldBackdrop"));
}

// Shared textures
const turfTex = createTurfTexture();
const TURF_CELL = 0.62; // ~2 ft square checker cells
const sandTex = createSandTexture();
const boostTex = createBoostTexture();
const crestTex = getBlackcardCrestTexture();

// Dynamic groups
const holeGroup = new THREE.Group();
scene.add(holeGroup);

const showcaseGroup = new THREE.Group();
scene.add(showcaseGroup);

// Golf Ball
const ballMesh = new THREE.Mesh(
  new THREE.SphereGeometry(BALL_RADIUS, 20, 16),
  new THREE.MeshLambertMaterial({ color: 0xffffff })
);
ballMesh.castShadow = true;
scene.add(ballMesh);

// Ball trail dots
const TRAIL_COUNT = 16;
const trailMeshes = [];
const trailGeo = new THREE.SphereGeometry(0.085, 8, 8);
for (let i = 0; i < TRAIL_COUNT; i++) {
  const m = new THREE.Mesh(
    trailGeo,
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0 })
  );
  m.visible = false;
  scene.add(m);
  trailMeshes.push(m);
}
let trailHistory = [];

// Live Aiming Arc Dots + Power Ring around ball
const AIM_DOTS = 22;
const aimDotMeshes = [];
const aimDotGeo = new THREE.SphereGeometry(0.095, 8, 8);
for (let i = 0; i < AIM_DOTS; i++) {
  const m = new THREE.Mesh(
    aimDotGeo,
    new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.92 })
  );
  m.visible = false;
  scene.add(m);
  aimDotMeshes.push(m);
}

const powerRing = new THREE.Mesh(
  new THREE.RingGeometry(0.32, 0.48, 28),
  new THREE.MeshBasicMaterial({ color: 0x34d399, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
);
powerRing.rotation.x = -Math.PI / 2;
powerRing.visible = false;
scene.add(powerRing);

// Subtle pulsing "grab here to putt" target ring around the ball
const readyRing = new THREE.Mesh(
  new THREE.RingGeometry(0.40, 0.50, 36),
  new THREE.MeshBasicMaterial({ color: 0xfff1be, side: THREE.DoubleSide, transparent: true, opacity: 0.85, depthWrite: false })
);
readyRing.rotation.x = -Math.PI / 2;
readyRing.visible = false;
scene.add(readyRing);
const readyRing2 = new THREE.Mesh(
  new THREE.RingGeometry(0.52, 0.58, 36),
  new THREE.MeshBasicMaterial({ color: 0xc99a3b, side: THREE.DoubleSide, transparent: true, opacity: 0.6, depthWrite: false })
);
readyRing2.rotation.x = -Math.PI / 2;
readyRing2.visible = false;
scene.add(readyRing2);


// v1.4.2: soft blob shadows (replace the real-time shadow map)
function makeBlobTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 31);
  g.addColorStop(0, "rgba(0,0,0,0.55)");
  g.addColorStop(0.55, "rgba(0,0,0,0.32)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  return t;
}
const blobTex = makeBlobTexture();
function makeBlob(radius) {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(radius * 2, radius * 2),
    new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, opacity: 0.85 })
  );
  m.rotation.x = -Math.PI / 2;
  m.renderOrder = 2;
  m.userData.noBatch = true;
  return m;
}
const ballBlob = makeBlob(BALL_RADIUS * 2.1);
const golferBlob = makeBlob(0.95);
const showcaseBlob = makeBlob(1.05);
scene.add(ballBlob, golferBlob, showcaseBlob);

function updateBlobShadows() {
  const playing = (mode === "playing" || mode === "sunk") && holeGroup.visible;
  ballBlob.visible = playing && ballMesh.visible && !ball.sunk;
  golferBlob.visible = playing && !!activePlayerMesh && activePlayerMesh.visible;
  showcaseBlob.visible = mode === "title" && showcaseGroup.visible && !!showcaseCharMesh;
  if (ballBlob.visible) {
    const gy = sampleSurface(HOLES[holeIndex], ball.x, ball.z).y;
    ballBlob.position.set(ball.x + 0.05, gy + 0.012, ball.z + 0.04);
    const lift = Math.max(0, ball.y - gy);
    ballBlob.material.opacity = 0.85 / (1 + lift * 1.5);
  }
  if (golferBlob.visible) {
    const gx = activePlayerMesh.position.x, gz = activePlayerMesh.position.z;
    const gy = sampleSurface(HOLES[holeIndex], gx, gz).y;
    golferBlob.position.set(gx + 0.08, gy + 0.014, gz + 0.06);
  }
  if (showcaseBlob.visible) {
    showcaseBlob.position.set(showcaseCharMesh.position.x, 0.225, showcaseCharMesh.position.z);
  }
}

// Confetti burst particles
const confettiParticles = [];
const confettiGeo = new THREE.BoxGeometry(0.11, 0.04, 0.16);
const confettiColors = [0xf4c542, 0x34d399, 0xef4444, 0x38bdf8, 0xa855f7, 0xffffff];

function spawnConfetti(x, y, z) {
  for (let i = 0; i < 42; i++) {
    const m = new THREE.Mesh(
      confettiGeo,
      new THREE.MeshBasicMaterial({ color: confettiColors[i % confettiColors.length] })
    );
    m.position.set(x, y + 0.35, z);
    const angle = Math.random() * Math.PI * 2;
    const sp = 1.6 + Math.random() * 3.8;
    m.userData = {
      vx: Math.cos(angle) * sp,
      vy: 4.5 + Math.random() * 4.2,
      vz: Math.sin(angle) * sp,
      rx: (Math.random() - 0.5) * 10,
      ry: (Math.random() - 0.5) * 10,
      life: 1.9 + Math.random() * 0.6,
    };
    scene.add(m);
    confettiParticles.push(m);
  }
}

// Active hole references for per-frame updates
let activeMovers = [];
let activeFountain = null;
let activePlayerMesh = null;
let activeFlagGroup = null;
let showcaseCharMesh = null;
let showcaseFountain = null;

function getActiveTrailColor() {
  const t = TRAILS.find((x) => x.id === save.trailId);
  if (t && t.color) return t.color;
  return getCharacterMeta(save.characterId).accent;
}

function formatVsPar(diff) {
  if (diff === 0) return "E";
  return diff > 0 ? "+" + diff : String(diff);
}

function getRoundVsPar() {
  let diff = 0;
  let any = false;
  for (let i = 0; i < HOLES.length; i++) {
    if (typeof roundScores[i] === "number") {
      diff += roundScores[i] - HOLES[i].par;
      any = true;
    }
  }
  return any ? formatVsPar(diff) : "E";
}

function getScoreLabel(st, par) {
  if (st === 1) return "HOLE IN ONE!";
  const d = st - par;
  if (d <= -2) return "EAGLE!";
  if (d === -1) return "BIRDIE!";
  if (d === 0) return "PAR";
  if (d === 1) return "BOGEY";
  if (d === 2) return "DOUBLE BOGEY";
  return "+" + d;
}

let calloutTimeout = null;
function showCallout(text, ms = 1500) {
  calloutEl.textContent = text;
  calloutEl.classList.remove("hidden");
  clearTimeout(calloutTimeout);
  calloutTimeout = setTimeout(() => calloutEl.classList.add("hidden"), ms);
}

// --- TITLE SHOWCASE SCENE ---
function buildTitleShowcase() {
  while (showcaseGroup.children.length) showcaseGroup.remove(showcaseGroup.children[0]);

  showcaseFountain = buildTumnusFountain(2.6);
  showcaseFountain.position.set(-5.6, 0, -6.6);
  showcaseGroup.add(showcaseFountain);

  // Courtyard Blackcard Crest medallion in foreground
  const med = buildBlackcardMedallion(1.45);
  med.position.set(0, -0.05, 0);
  showcaseGroup.add(med);

  // Stone showcase pedestal
  const ped = new THREE.Mesh(
    new THREE.CylinderGeometry(0.95, 1.15, 0.22, 24),
    new THREE.MeshLambertMaterial({ color: 0xd1d5db })
  );
  ped.position.set(0, 0.11, 0);
  ped.receiveShadow = true;
  showcaseGroup.add(ped);

  // Lush garden flower beds & topiaries framing the showcase
  const bedL = buildFlowerBed(3.6, 1.2, [0xe11d48, 0xf59e0b, 0xa855f7]);
  bedL.position.set(-3.4, 0, -1.2);
  bedL.rotation.y = 0.35;
  const bedR = buildFlowerBed(3.6, 1.2, [0x38bdf8, 0xf43f5e, 0xfacc15]);
  bedR.position.set(3.4, 0, -1.2);
  bedR.rotation.y = -0.35;
  showcaseGroup.add(bedL, bedR);

  const topL = buildTopiary(0x2d7d46, 0xf43f5e);
  topL.position.set(-2.2, 0, -3.2);
  const topR = buildTopiary(0x2d7d46, 0xf59e0b);
  topR.position.set(2.4, 0, -3.0);
  showcaseGroup.add(topL, topR);

  const lamp = buildLamppost(true);
  lamp.position.set(4.6, 0, -4.5);
  showcaseGroup.add(lamp);

  refreshShowcaseCharacter();
  batchShowcase();
}

let showcaseSpinKick = 0;
function updateCharMarker() {
  if (!charMarkerEl) return;
  const idx = Math.max(0, CHARACTERS.findIndex((c) => c.id === save.characterId));
  const tok = charPillsEl.children[idx];
  if (!tok) return;
  const railW = charPillsEl.clientWidth;
  if (railW <= 0) return;
  const nSlots = CHARACTERS.length;
  const slotW = (railW - 4 * (nSlots - 1)) / nSlots;
  const x = idx * (slotW + 4);
  charMarkerEl.style.width = slotW.toFixed(1) + "px";
  charMarkerEl.style.transform = `translateX(${x.toFixed(1)}px)`;
}

function batchShowcase() {
  const skip = new Set();
  if (showcaseCharMesh) skip.add(showcaseCharMesh);
  showcaseGroup.traverse((o) => { if (o.userData && ("goldenBoy" in o.userData)) skip.add(o); });
  batchStaticMeshes(showcaseGroup, skip);
  if (showcaseCharMesh) batchRigidSiblings(showcaseCharMesh);
}

function refreshShowcaseCharacter(turnDir = 0) {
  if (showcaseCharMesh) {
    showcaseGroup.remove(showcaseCharMesh);
  }
  showcaseCharMesh = buildCharacterMesh(save.characterId, save.putterId);
  showcaseCharMesh.position.set(0, 0.22, 0);
  showcaseCharMesh.scale.setScalar(1.42);
  if (turnDir !== 0) {
    showcaseCharMesh.rotation.y = -turnDir * 0.65;
    showcaseSpinKick = turnDir * 2.8;
  }
  showcaseGroup.add(showcaseCharMesh);
  batchRigidSiblings(showcaseCharMesh);

  const meta = getCharacterMeta(save.characterId);
  charNameEl.textContent = meta.name;
  charTaglineEl.textContent = meta.tagline;
  document.querySelectorAll(".char-token").forEach((el) => {
    el.classList.toggle("active", el.dataset.id === save.characterId);
  });
  requestAnimationFrame(updateCharMarker);
}

// --- BUILD 3D HOLE ---
const _wallMats = {
  marble: new THREE.MeshLambertMaterial({ color: 0xeae6dc }),
  timber: new THREE.MeshLambertMaterial({ color: 0x6f4323 }),
  stone: new THREE.MeshLambertMaterial({ color: 0x94a3b8 }),
};
function getWallMaterial(style) {
  return _wallMats[style] || _wallMats.stone;
}

function loadHole(idx) {
  holeIndex = Math.max(0, Math.min(HOLES.length - 1, idx));
  const hole = HOLES[holeIndex];
  strokes = 0;
  ball.x = hole.start[0];
  ball.z = hole.start[1];
  ball.y = sampleSurface(hole, ball.x, ball.z).y;
  ball.vx = 0;
  ball.vz = 0;
  ball.safeX = ball.x;
  ball.safeZ = ball.z;
  ball.moving = false;
  ball.sunk = false;
  ball.sunkTimer = 0;
  trailHistory = [];
  trailMeshes.forEach((m) => (m.visible = false));

  cameraMode = "follow";
  cameraYaw = hole.cameraYaw || 0;
  cameraOrbitOffset = 0;
  btnCam.classList.remove("active");
  aimHint.classList.remove("hidden");
  powerWrap.classList.add("hidden");
  hideAimVisuals();

  // Clear previous hole
  while (holeGroup.children.length) holeGroup.remove(holeGroup.children[0]);
  activeMovers = [];
  activeFountain = null;

  // Apply per-hole subtle warm light tint
  sunLight.color.setHex(hole.theme?.lightTint || 0xffe7be);

  // 1. Surfaces (turf, sand, boost, ramps)
  for (const s of hole.surfaces) {
    let mat;
    let tileWorld = TURF_CELL * TURF_CELLS_PER_TILE;
    let tex = null;
    if (s.type === "sand") {
      mat = new THREE.MeshLambertMaterial({ map: sandTex });
    } else if (s.type === "boost") {
      mat = new THREE.MeshLambertMaterial({ map: boostTex, emissive: 0x0891b2, emissiveIntensity: 0.35 });
    } else {
      tex = turfTex.clone();
      tex.needsUpdate = true;
      // World-space consistent ~2 ft checker squares (0.62 world units), aligned to world origin
      tileWorld = TURF_CELL * TURF_CELLS_PER_TILE;
      tex.repeat.set(s.w / tileWorld, s.d / tileWorld);
      tex.offset.set((s.x - s.w * 0.5) / tileWorld, (s.z - s.d * 0.5) / tileWorld);
      mat = new THREE.MeshLambertMaterial({ map: tex });
    }

    if (s.type === "ramp" && typeof s.yStart === "number") {
      const dy = s.yEnd - s.yStart;
      const len = Math.hypot(s.d, dy);
      const geo = new THREE.BoxGeometry(s.w, 0.24, len);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(s.x, (s.yStart + s.yEnd) * 0.5 - 0.12, s.z);
      mesh.rotation.x = Math.atan2(dy, s.d);
      mesh.receiveShadow = true;
      holeGroup.add(mesh);
    } else if (s.type === "turf" && (hole.id === 3 || hole.id === 12) && s.w > 10) {
      // Exact chamfered octagon turf flush with marble courtyard walls
      const sh = new THREE.Shape();
      const pts = hole.id === 3
        ? [[-3.2, 10.8], [3.2, 10.8], [5.7, 5.2], [5.7, -5.2], [3.2, -10.8], [-3.2, -10.8], [-5.7, -5.2], [-5.7, 5.2]]
        : [[-3.4, 11.8], [3.4, 11.8], [5.7, 6.2], [5.7, -3.5], [2.3, -4.4], [-2.3, -4.4], [-5.7, -3.5], [-5.7, 6.2]];
      sh.moveTo(pts[0][0], -pts[0][1]);
      for (let i = 1; i < pts.length; i++) sh.lineTo(pts[i][0], -pts[i][1]);
      sh.closePath();
      const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.24, bevelEnabled: false });
      geo.rotateX(-Math.PI / 2);
      // ExtrudeGeometry cap UVs are in shape units (world units), not 0-1: remap to world XZ so the
      // checker grid matches every other hole's world-space squares.
      {
        const pos = geo.attributes.position, uv = geo.attributes.uv;
        for (let vi = 0; vi < pos.count; vi++) uv.setXY(vi, pos.getX(vi) / tileWorld, -pos.getZ(vi) / tileWorld);
        uv.needsUpdate = true;
        tex.repeat.set(1, 1);
        tex.offset.set(0, 0);
      }
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.y = -0.24;
      mesh.receiveShadow = true;
      holeGroup.add(mesh);
    } else if (s.poly) {
      // v1.4.3: polygon turf patch (corner fill) with world-space checker UVs
      const sh = new THREE.Shape();
      sh.moveTo(s.poly[0][0], -s.poly[0][1]);
      for (let i = 1; i < s.poly.length; i++) sh.lineTo(s.poly[i][0], -s.poly[i][1]);
      sh.closePath();
      const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.24, bevelEnabled: false });
      geo.rotateX(-Math.PI / 2);
      {
        const pos = geo.attributes.position, uv = geo.attributes.uv;
        for (let vi = 0; vi < pos.count; vi++) uv.setXY(vi, pos.getX(vi) / tileWorld, -pos.getZ(vi) / tileWorld);
        uv.needsUpdate = true;
        if (tex) { tex.repeat.set(1, 1); tex.offset.set(0, 0); }
      }
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.y = (s.y || 0) - 0.24;
      mesh.receiveShadow = true;
      holeGroup.add(mesh);
    } else {
      const thickness = s.type === "turf" ? 0.24 + (s.y || 0) : 0.06;
      const geo = new THREE.BoxGeometry(s.w, thickness, s.d);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(s.x, (s.y || 0) - thickness * 0.5 + (s.type !== "turf" ? 0.035 : 0), s.z);
      mesh.receiveShadow = true;
      holeGroup.add(mesh);
    }
  }

  // 2. Walls (curbs & rails) — single InstancedMesh per hole for 60 FPS!
  const wallMat = getWallMaterial(hole.wallStyle);
  const wallH = 0.44;
  const wallT = 0.28;
  if (hole.walls.length > 0) {
    const unitBox = new THREE.BoxGeometry(1, 1, 1);
    const wallInst = new THREE.InstancedMesh(unitBox, wallMat, hole.walls.length);
    const wd = new THREE.Object3D();
    for (let wi = 0; wi < hole.walls.length; wi++) {
      const w = hole.walls[wi];
      const dx = w[2] - w[0];
      const dz = w[3] - w[1];
      const len = Math.hypot(dx, dz) + wallT;
      const mx = (w[0] + w[2]) * 0.5;
      const mz = (w[1] + w[3]) * 0.5;
      const wy = sampleSurface(hole, mx, mz).y;
      wd.position.set(mx, wy + wallH * 0.5 - 0.04, mz);
      wd.rotation.set(0, -Math.atan2(dz, dx), 0);
      wd.scale.set(len, wallH, wallT);
      wd.updateMatrix();
      wallInst.setMatrixAt(wi, wd.matrix);
    }
    wallInst.instanceMatrix.needsUpdate = true;
    wallInst.castShadow = true;
    wallInst.receiveShadow = true;
    holeGroup.add(wallInst);
  }

  // 3. Bumpers
  for (const b of hole.bumpers) {
    if (b.style === "fountain") continue; // Rendered by the actual Ian Tumnus Fountain!
    const by = sampleSurface(hole, b.x, b.z).y;
    const col = b.style === "gold" ? 0xf4c542 : b.style === "marble" ? 0xe2e8f0 : 0xb45309;
    const cyl = new THREE.Mesh(
      new THREE.CylinderGeometry(b.r, b.r * 1.04, 0.58, 18),
      new THREE.MeshLambertMaterial({ color: col })
    );
    cyl.position.set(b.x, by + 0.29, b.z);
    cyl.castShadow = true;
    holeGroup.add(cyl);
    if (b.bouncy) {
      const band = new THREE.Mesh(
        new THREE.TorusGeometry(b.r + 0.02, 0.06, 8, 20),
        new THREE.MeshLambertMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.35 })
      );
      band.rotation.x = Math.PI / 2;
      band.position.set(b.x, by + 0.32, b.z);
      holeGroup.add(band);
    }
  }

  // 4. Moving Obstacles
  for (const m of hole.movers) {
    const my = sampleSurface(hole, m.x, m.z).y;
    const col = m.style === "crimson" ? 0xb91c1c : 0xd99d1e;
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(m.w, 0.58, m.d),
      new THREE.MeshLambertMaterial({ color: col })
    );
    mesh.position.set(m.x, my + 0.29, m.z);
    mesh.castShadow = true;
    mesh.userData.noBatch = true; // moving obstacle
    holeGroup.add(mesh);
    activeMovers.push({ def: m, mesh, baseY: my });
  }

  // 5. Tee Mat & Cup + Blackcard Crest 3D Flag!
  const startY = sampleSurface(hole, hole.start[0], hole.start[1]).y;
  const teeMat = new THREE.Mesh(
    new THREE.CylinderGeometry(0.48, 0.48, 0.03, 20),
    new THREE.MeshLambertMaterial({ color: 0x166534 })
  );
  teeMat.position.set(hole.start[0], startY + 0.015, hole.start[1]);
  holeGroup.add(teeMat);

  const cupY = sampleSurface(hole, hole.cup[0], hole.cup[1]).y;
  const cupHole = new THREE.Mesh(
    new THREE.CylinderGeometry(CUP_RADIUS, CUP_RADIUS, 0.06, 24),
    new THREE.MeshBasicMaterial({ color: 0x05080a })
  );
  cupHole.position.set(hole.cup[0], cupY + 0.005, hole.cup[1]);
  const cupRim = new THREE.Mesh(
    new THREE.TorusGeometry(CUP_RADIUS + 0.02, 0.035, 8, 24),
    new THREE.MeshLambertMaterial({ color: 0xf4c542 })
  );
  cupRim.rotation.x = Math.PI / 2;
  cupRim.position.set(hole.cup[0], cupY + 0.02, hole.cup[1]);
  holeGroup.add(cupHole, cupRim);

  // 3D Flagpole + Real Blackcard University Crest Flag!
  activeFlagGroup = new THREE.Group();
  activeFlagGroup.userData.noBatch = true; // flutters
  activeFlagGroup.position.set(hole.cup[0], cupY, hole.cup[1]);
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.032, 2.7, 8),
    new THREE.MeshLambertMaterial({ color: 0xf8fafc })
  );
  pole.position.y = 1.35;
  const finial = new THREE.Mesh(
    new THREE.SphereGeometry(0.075, 10, 8),
    new THREE.MeshLambertMaterial({ color: 0xf4c542 })
  );
  finial.position.y = 2.72;
  const flagBack = new THREE.Mesh(
    new THREE.BoxGeometry(1.05, 0.76, 0.03),
    new THREE.MeshLambertMaterial({ color: 0x111827 })
  );
  flagBack.position.set(0.54, 2.26, 0);
  const flagGoldBorder = new THREE.Mesh(
    new THREE.BoxGeometry(1.11, 0.82, 0.02),
    new THREE.MeshLambertMaterial({ color: 0xf4c542 })
  );
  flagGoldBorder.position.set(0.54, 2.26, 0);
  const crestFront = new THREE.Mesh(
    new THREE.CircleGeometry(0.34, 24),
    new THREE.MeshBasicMaterial({ map: crestTex, transparent: true })
  );
  crestFront.position.set(0.54, 2.26, 0.022);
  const crestBack = new THREE.Mesh(
    new THREE.CircleGeometry(0.34, 24),
    new THREE.MeshBasicMaterial({ map: crestTex, transparent: true })
  );
  crestBack.rotation.y = Math.PI;
  crestBack.position.set(0.54, 2.26, -0.022);
  activeFlagGroup.add(pole, finial, flagGoldBorder, flagBack, crestFront, crestBack);
  holeGroup.add(activeFlagGroup);

  // 6. Ian Tumnus Statue Fountain centerpiece inside the hollow-square mansion courtyard
  warmGlow.position.set(0, 6.0, -16);
  const fPos = hole.scenery?.fountainPos || [-12.6, 0, -11.8];
  const fr = hole.scenery?.fountainRadius || 2.55;
  activeFountain = buildTumnusFountain(fr);
  activeFountain.position.set(fPos[0], fPos[1], fPos[2]);
  holeGroup.add(activeFountain);
  fountainGlow.position.set(fPos[0], 2.5, fPos[2]);

  // Courtyard perimeter already has 12 instanced Narnia lampposts; keep at most 1 hero lamppost per hole
  const lps = hole.scenery?.lampposts || [];
  if (lps.length > 0) {
    const lp = lps[0];
    const lamp = buildLamppost(!!lp[2]);
    lamp.position.set(lp[0], 0, lp[1]);
    holeGroup.add(lamp);
  }

  // 7. Per-Hole Estate Garden Theming (flower beds, topiaries, hedges, arches, Blackcard medallion)
  const th = hole.theme;
  if (th) {
    holeGroup.add(buildHoleGardenBatch(th));
    if (th.arch) {
      const arch = buildGardenArch(th.arch.span, th.flowerColors[0]);
      arch.position.set(th.arch.x, -0.14, th.arch.z);
      arch.rotation.y = th.arch.rotY || 0;
      holeGroup.add(arch);
    }
    if (th.medallion) {
      const med = buildBlackcardMedallion(th.medallion.r);
      med.position.set(th.medallion.x, -0.15, th.medallion.z);
      holeGroup.add(med);
    }
  }

  // 8. Selected Character standing beside the tee!
  activePlayerMesh = buildCharacterMesh(save.characterId, save.putterId);
  {
    const ddx = hole.cup[0] - hole.start[0];
    const ddz = hole.cup[1] - hole.start[1];
    const dl = Math.hypot(ddx, ddz) || 1;
    golfer.side = 1;
    golfer.hop = 0;
    placeCharacterBesideBall(ddx / dl, ddz / dl, true);
  }
  activePlayerMesh.scale.setScalar(2.40); // v1.3.1: +30% vs golf ball
  holeGroup.add(activePlayerMesh);

  // v1.4.2: merge static hole scenery into one mesh per material (statue, golfer, flag,
  // movers, animated water stay separate)
  {
    const skip = new Set([activePlayerMesh]);
    holeGroup.traverse((o) => { if (o.userData && ("goldenBoy" in o.userData)) skip.add(o); });
    batchStaticMeshes(holeGroup, skip);
    batchRigidSiblings(activePlayerMesh);
    if (activeFlagGroup) batchRigidSiblings(activeFlagGroup);
  }

  syncBallMesh();
  updateHUD();
  snapCameraToBall();
}

function syncBallMesh() {
  ballMesh.position.set(ball.x, ball.y + BALL_RADIUS, ball.z);
}

function updateHUD() {
  const hole = HOLES[holeIndex];
  hudHoleNum.textContent = `HOLE ${hole.id}/${HOLES.length}`;
  hudHoleName.textContent = hole.name;
  hudPar.textContent = String(hole.par);
  hudStrokes.textContent = String(strokes);
  hudTotal.textContent = getRoundVsPar();
}

// --- AIMING VISUALS ---
function hideAimVisuals() {
  aimDotMeshes.forEach((m) => (m.visible = false));
  powerRing.visible = false;
  powerWrap.classList.add("hidden");
}

function powerColor(p) {
  if (p < 0.45) return 0x34d399; // crisp emerald
  if (p < 0.78) return 0xf4c542; // Blackcard gold
  return 0xef4444;               // hot crimson
}

function powerHex(p) {
  if (p < 0.45) return "#34d399";
  if (p < 0.78) return "#f4c542";
  return "#ef4444";
}

function updateAimVisuals() {
  if (!aim.active || aim.power < MIN_PUTT_POWER) {
    hideAimVisuals();
    return;
  }
  const hole = HOLES[holeIndex];
  const pts = computeAimTrajectory(hole, ball.x, ball.z, aim.dirX, aim.dirZ, aim.power, elapsed);
  const col = powerColor(aim.power);

  for (let i = 0; i < AIM_DOTS; i++) {
    const m = aimDotMeshes[i];
    if (i + 1 < pts.length) {
      const pt = pts[i + 1];
      m.position.set(pt.x, pt.y + 0.16, pt.z);
      m.material.color.setHex(col);
      m.material.opacity = Math.max(0.22, 0.95 - (i / AIM_DOTS) * 0.7);
      const sc = Math.max(0.45, 1.05 - (i / AIM_DOTS) * 0.55);
      m.scale.setScalar(sc);
      m.visible = true;
    } else {
      m.visible = false;
    }
  }

  powerRing.position.set(ball.x, ball.y + 0.04, ball.z);
  powerRing.scale.setScalar(0.85 + aim.power * 1.15);
  powerRing.material.color.setHex(col);
  powerRing.visible = true;

  powerWrap.classList.remove("hidden");
  aimHint.classList.add("hidden");
  const pct = Math.round(aim.power * 100);
  powerFill.style.width = pct + "%";
  powerFill.style.background = powerHex(aim.power);
  powerLabel.textContent = pct + "%";
}

// Golfer stands beside the ball and follows it to every new lie
const golfer = { tx: 0, tz: 0, side: 1, faceX: 0, faceZ: -1, hop: 0, moving: false };

function segDist(px, pz, x1, z1, x2, z2) {
  const dx = x2 - x1, dz = z2 - z1;
  const l2 = dx * dx + dz * dz;
  const t = l2 < 1e-8 ? 0 : Math.max(0, Math.min(1, ((px - x1) * dx + (pz - z1) * dz) / l2));
  return Math.hypot(px - (x1 + t * dx), pz - (z1 + t * dz));
}

function golferSpotScore(hole, x, z) {
  const surf = sampleSurface(hole, x, z);
  if (!surf.onCourse) return -10;
  let clear = 9;
  for (const w of hole.walls) clear = Math.min(clear, segDist(x, z, w[0], w[1], w[2], w[3]));
  for (const b of hole.bumpers) clear = Math.min(clear, Math.hypot(x - b.x, z - b.z) - b.r);
  for (const m of hole.movers) {
    const r = getMoverRect(m, elapsed);
    const cx = Math.max(r.cx - r.hw, Math.min(x, r.cx + r.hw));
    const cz = Math.max(r.cz - r.hd, Math.min(z, r.cz + r.hd));
    clear = Math.min(clear, Math.hypot(x - cx, z - cz) - Math.hypot(r.hw, r.hd) * 0 + 0);
    if (Math.abs(x - r.cx) < r.hw && Math.abs(z - r.cz) < r.hd) clear = Math.min(clear, 0);
  }
  clear = Math.min(clear, Math.hypot(x - hole.cup[0], z - hole.cup[1]));
  return clear;
}

function placeCharacterBesideBall(dirX, dirZ, instant) {
  if (!activePlayerMesh) return;
  const hole = HOLES[holeIndex];
  const dl = Math.hypot(dirX, dirZ) || 1;
  const fx = dirX / dl, fz = dirZ / dl;
  // perpendicular offsets
  const px = -fz, pz = fx;
  let best = null;
  for (const side of [golfer.side, -golfer.side]) {
    for (const off of [1.32, 1.17, 1.49]) {
      // slightly behind the ball so the 1.85x character's putter rests cleanly beside the ball
      const x = ball.x + px * side * off - fx * 0.23;
      const z = ball.z + pz * side * off - fz * 0.23;
      const score = golferSpotScore(hole, x, z);
      const bias = side === golfer.side ? 0.08 : 0;
      if (!best || score + bias > best.score) best = { x, z, side, score: score + bias };
      if (score >= 0.55) break;
    }
    if (best && best.score >= 0.5) break;
  }
  golfer.side = best.side;
  golfer.tx = best.x;
  golfer.tz = best.z;
  golfer.faceX = fx;
  golfer.faceZ = fz;
  if (instant) {
    activePlayerMesh.position.set(best.x, sampleSurface(hole, best.x, best.z).y, best.z);
    activePlayerMesh.rotation.y = Math.atan2(ball.x - best.x, ball.z - best.z) + Math.PI * 0.0;
    // putter is on the character's +x side; face so the body lines up along the shot
    activePlayerMesh.rotation.y = Math.atan2(fx, fz) - Math.PI / 2 * (best.side > 0 ? 1 : -1) + (best.side > 0 ? 0 : 0);
    activePlayerMesh.rotation.y = facingForSide(best, fx, fz);
  }
}

function facingForSide(spot, fx, fz) {
  // Turn the character so it looks at the ball (perpendicular to the shot line)
  return Math.atan2(ball.x - spot.x, ball.z - spot.z);
}

const _rigInput = { t: 0, power: 0, aiming: false, strokeT: -1, sunk: false, watching: false, ballLocalAngle: 0 };

function updateGolfer(dt, hole) {
  if (!activePlayerMesh) return;
  const m = activePlayerMesh;
  if (ball.sunk) {
    ball.sunkTimer += dt;
    const gy = sampleSurface(hole, m.position.x, m.position.z).y;
    m.position.y = gy + Math.abs(Math.sin(ball.sunkTimer * 7.5)) * 0.65;
    m.rotation.y += dt * 6.5;
    _rigInput.t = elapsed;
    _rigInput.power = 0;
    _rigInput.aiming = false;
    _rigInput.strokeT = -1;
    _rigInput.sunk = true;
    _rigInput.watching = false;
    _rigInput.ballLocalAngle = 0;
    animateGolferRig(m, dt, _rigInput);
    return;
  }
  const dx = golfer.tx - m.position.x;
  const dz = golfer.tz - m.position.z;
  const dist = Math.hypot(dx, dz);
  const walking = dist > 0.02 && !ball.moving;
  if (dist > 0.001) {
    const k = 1 - Math.exp(-(walking ? 7.5 : 14) * dt);
    m.position.x += dx * k;
    m.position.z += dz * k;
  }
  const gy = sampleSurface(hole, m.position.x, m.position.z);
  const baseY = gy.onCourse ? gy.y : ball.y;
  m.position.y = baseY + (walking ? Math.abs(Math.sin(elapsed * 11)) * 0.07 : 0);

  let targetYaw;
  if (walking && dist > 0.12) {
    targetYaw = Math.atan2(dx, dz);
  } else {
    targetYaw = Math.atan2(ball.x - m.position.x, ball.z - m.position.z);
  }
  let diff = targetYaw - m.rotation.y;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  m.rotation.y += diff * (1 - Math.exp(-12 * dt));

  // v1.4.0 jointed putting animation (idle breathing, drag-back backswing, stroke + follow-through, celebration)
  if (m.userData.strokeT !== undefined && m.userData.strokeT >= 0) {
    m.userData.strokeT += dt;
    if (m.userData.strokeT > 1.0) m.userData.strokeT = -1;
  }
  _rigInput.t = elapsed;
  _rigInput.power = aim.active ? aim.power : 0;
  _rigInput.aiming = !!(aim.active && !aim.cancelling && !ball.moving && !ball.sunk);
  _rigInput.strokeT = ball.sunk ? -1 : (m.userData.strokeT === undefined ? -1 : m.userData.strokeT);
  _rigInput.sunk = !!ball.sunk;
  _rigInput.watching = !!ball.moving;
  // ball direction relative to the golfer's facing, for head tracking
  const bdx = ball.x - m.position.x, bdz = ball.z - m.position.z;
  let rel = Math.atan2(bdx, bdz) - m.rotation.y;
  while (rel > Math.PI) rel -= Math.PI * 2;
  while (rel < -Math.PI) rel += Math.PI * 2;
  _rigInput.ballLocalAngle = rel;
  _rigInput.swingDir = swingDirForSide();
  animateGolferRig(m, dt, _rigInput);
}

// v1.4.1: which way along the golfer's local X is "back down the putt line".
// Local +X in world is (cos yaw, -sin yaw); compare with the shot direction.
function swingDirForSide() {
  const m = activePlayerMesh;
  const fx = golfer.faceX || 0, fz = golfer.faceZ === undefined ? -1 : golfer.faceZ;
  const lx = Math.cos(m.rotation.y), lz = -Math.sin(m.rotation.y);
  return (lx * fx + lz * fz) < 0 ? 1 : -1;
}

function executeShot(dirX, dirZ, power) {
  if (ball.moving || ball.sunk || power < MIN_PUTT_POWER) return;
  ball.safeX = ball.x;
  ball.safeZ = ball.z;
  ball.vx = dirX * power * MAX_SHOT_SPEED;
  ball.vz = dirZ * power * MAX_SHOT_SPEED;
  ball.moving = true;
  strokes++;
  sound.putt(power);
  updateHUD();
  hudStrokes.classList.remove("stamped");
  void hudStrokes.offsetWidth;
  hudStrokes.classList.add("stamped");
  setTimeout(() => hudStrokes.classList.remove("stamped"), 220);
  hideAimVisuals();

  // Position character subtly swinging putter
  if (activePlayerMesh && activePlayerMesh.userData.putter) {
    activePlayerMesh.userData.strokeT = 0;
    activePlayerMesh.userData.strokePower = power;
  }
}

// --- POINTER CONTROLS ---
// Touch near the ball = drag-back slingshot putt. Touch anywhere else = free camera orbit.
const PUTT_GRAB_RADIUS = 95;   // px around the ball's screen position
// v1.4.2: power scales from 0% right at the drag origin. The old 42px cancel ring around the
// ball meant the first power you could ever see was ~25-40% (the "starts at 30%" bug).
const PUTT_DEADZONE = 6;       // px of pull from the drag origin that still reads 0% (tap = cancel)
const CANCEL_RADIUS = 16;      // px: after pulling out, dragging back this close to the ball = release to cancel
const MIN_PUTT_POWER = 0.008;  // releasing above this putts (1% gentle tap-ins allowed)

// Pull distance -> power. Starts at 0 just past the deadzone, eases in gently so short
// pulls are delicate tap-ins, and reaches exactly 100% at full pull.
function powerFromPull(pullLen, maxPull) {
  const t = Math.max(0, Math.min(1, (pullLen - PUTT_DEADZONE) / Math.max(1, maxPull - PUTT_DEADZONE)));
  return Math.pow(t, 1.3);
}
const btnCancelPutt = document.getElementById("btn-cancel-putt");
aim.cancelling = false;
aim.orbitLastX = 0;
aim.orbitLastY = 0;

const _projV = new THREE.Vector3();
function ballScreenPos() {
  _projV.set(ball.x, ball.y + BALL_RADIUS, ball.z).project(camera);
  return {
    x: (_projV.x * 0.5 + 0.5) * window.innerWidth,
    y: (-_projV.y * 0.5 + 0.5) * window.innerHeight,
    visible: _projV.z < 1,
  };
}

function setCancelling(on) {
  aim.cancelling = on;
  powerWrap.classList.toggle("cancelling", on);
  if (on) {
    powerLabel.textContent = "CANCEL";
    aimDotMeshes.forEach((m) => (m.visible = false));
    powerRing.material.color.setHex(0xc8202e);
  }
}

function cancelPutt() {
  aim.active = false;
  aim.orbiting = false;
  aim.pointerId = null;
  aim.power = 0;
  setCancelling(false);
  hideAimVisuals();
  btnCancelPutt.classList.add("hidden");
  aimHint.classList.remove("hidden");
  powerLabel.textContent = "0%";
}

btnCancelPutt.addEventListener("pointerdown", (e) => { e.stopPropagation(); });
btnCancelPutt.addEventListener("click", (e) => {
  e.stopPropagation();
  sound.uiClick();
  cancelPutt();
});

canvas.addEventListener("pointerdown", (e) => {
  if (mode !== "playing") return;
  if (!hcModal.classList.contains("hidden") || !scModal.classList.contains("hidden") || !lockerModal.classList.contains("hidden")) return;
  if (aim.pointerId !== null) return; // ignore extra fingers mid-drag

  canvas.setPointerCapture(e.pointerId);
  aim.pointerId = e.pointerId;
  aim.startX = e.clientX;
  aim.startY = e.clientY;
  aim.curX = e.clientX;
  aim.curY = e.clientY;
  aim.orbitLastX = e.clientX;
  aim.orbitLastY = e.clientY;
  aim.cancelling = false;

  const bp = ballScreenPos();
  const nearBall = bp.visible && Math.hypot(e.clientX - bp.x, e.clientY - bp.y) <= PUTT_GRAB_RADIUS;
  const canPutt = nearBall && e.button !== 2 && !ball.moving && !ball.sunk && cameraMode === "follow";
  if (canPutt) {
    aim.active = true;
    aim.orbiting = false;
    aim.power = 0;
    aim.pulledOut = false;
    btnCancelPutt.classList.remove("hidden");
  } else {
    aim.orbiting = true;
    aim.active = false;
  }
});

canvas.addEventListener("pointermove", (e) => {
  if (aim.pointerId !== e.pointerId) return;

  if (aim.orbiting) {
    const dx = e.clientX - aim.orbitLastX;
    const dy = e.clientY - aim.orbitLastY;
    aim.orbitLastX = e.clientX;
    aim.orbitLastY = e.clientY;
    cameraOrbitOffset -= dx * 0.0085;
    cameraPitch = Math.max(-0.28, Math.min(0.55, cameraPitch + dy * 0.0045));
    return;
  }

  aim.curX = e.clientX;
  aim.curY = e.clientY;

  if (aim.active && !ball.moving && !ball.sunk) {
    const pullLen = Math.hypot(aim.startX - e.clientX, aim.startY - e.clientY);
    const maxPull = Math.min(185, window.innerHeight * 0.25);
    const normPower = powerFromPull(pullLen, maxPull);
    const bp = ballScreenPos();
    // "Back near the ball" only cancels once the player has actually pulled out past the cancel ring
    const distToBall = Math.hypot(e.clientX - bp.x, e.clientY - bp.y);
    if (distToBall > CANCEL_RADIUS + 6) aim.pulledOut = true;
    const backNearBall = !!aim.pulledOut && distToBall <= CANCEL_RADIUS;

    if (pullLen < PUTT_DEADZONE || backNearBall || normPower < MIN_PUTT_POWER) {
      aim.power = 0;
      if (pullLen >= PUTT_DEADZONE || aim.cancelling || backNearBall) {
        // dragged out and came back: show release-to-cancel
        setCancelling(true);
        powerWrap.classList.remove("hidden");
        aimHint.classList.add("hidden");
        powerFill.style.width = "0%";
        powerRing.position.set(ball.x, ball.y + 0.04, ball.z);
        powerRing.visible = true;
      } else {
        hideAimVisuals();
      }
      return;
    }

    const camFwd = new THREE.Vector3();
    camera.getWorldDirection(camFwd);
    camFwd.y = 0;
    camFwd.normalize();
    const camRight = new THREE.Vector3().crossVectors(camFwd, new THREE.Vector3(0, 1, 0)).normalize();

    const fwdAmt = e.clientY - aim.startY;
    const rightAmt = aim.startX - e.clientX;
    const worldDir = new THREE.Vector3()
      .addScaledVector(camFwd, fwdAmt)
      .addScaledVector(camRight, rightAmt);
    if (worldDir.lengthSq() > 1e-6) {
      worldDir.normalize();
      aim.dirX = worldDir.x;
      aim.dirZ = worldDir.z;
      aim.power = normPower;
      if (aim.cancelling) setCancelling(false);
      updateAimVisuals();
      // line the golfer up with the shot
      placeCharacterBesideBall(aim.dirX, aim.dirZ, false);
    }
  }
});

function releasePointer(e) {
  if (aim.pointerId !== e.pointerId) return;
  if (aim.active && !aim.cancelling && aim.power >= MIN_PUTT_POWER && !ball.moving && !ball.sunk) {
    executeShot(aim.dirX, aim.dirZ, aim.power);
  }
  cancelPutt();
}

canvas.addEventListener("pointerup", releasePointer);
canvas.addEventListener("pointercancel", releasePointer);
canvas.addEventListener("contextmenu", (e) => e.preventDefault());

// --- CAMERA ---
const camTargetPos = new THREE.Vector3();
const camTargetLook = new THREE.Vector3();

function snapCameraToBall() {
  const hole = HOLES[holeIndex];
  const dx = hole.cup[0] - ball.x;
  const dz = hole.cup[1] - ball.z;
  cameraYaw = Math.atan2(-dx, -dz);
  cameraOrbitOffset = 0;
  const yaw = cameraYaw;
  camera.position.set(ball.x + Math.sin(yaw) * 8.2, ball.y + 6.4, ball.z + Math.cos(yaw) * 8.2);
  camera.lookAt(ball.x - Math.sin(yaw) * 3.5, ball.y + 0.4, ball.z - Math.cos(yaw) * 3.5);
}

// Title screen: fit the character + pedestal fully inside the open window
// between the logo lockup (top) and the character dock (bottom).
const _tv = new THREE.Vector3();
const _titlePts = [];
{
  const R = 1.15;
  for (const y of [-0.02, 0.24, 2.75]) {
    for (let i = 0; i < 10; i++) {
      const t = (i / 10) * Math.PI * 2;
      _titlePts.push([Math.cos(t) * R, y, Math.sin(t) * R]);
    }
  }
  _titlePts.push([0, 2.95, 0]);
}
let titleViewShift = 0;
function updateTitleCamera() {
  const a = Math.sin(elapsed * 0.20) * 0.09;
  const W = window.innerWidth, H = window.innerHeight;
  const sideLayout = (W / H) >= 1.1;
  const dist = sideLayout ? (H <= 520 ? 7.9 : 8.4) : 9.4;
  camera.clearViewOffset();
  camera.position.set(Math.sin(a) * dist, 3.15, Math.cos(a) * dist);
  camera.lookAt(0, 1.4, -2.5);
  camera.updateMatrixWorld(true);

  const logo = document.querySelector(".logo-lockup");
  const dock = document.querySelector(".club-board");
  if (!logo || !dock || !showcaseCharMesh) return;
  let topLimit = logo.getBoundingClientRect().bottom + 14;
  let botLimit = dock.getBoundingClientRect().top - 14;
  let hShift = 0;
  if (sideLayout) {
    topLimit = H <= 520 ? 28 : 76;
    botLimit = H - (H <= 520 ? 12 : 28);
    const dockLeft = dock.getBoundingClientRect().left;
    hShift = (dockLeft * 0.50) - (W * 0.50);
  }
  if (botLimit - topLimit < 80) return;

  let minY = Infinity, maxY = -Infinity;
  for (let i = 0; i < _titlePts.length; i++) {
    const p = _titlePts[i];
    _tv.set(p[0], p[1], p[2]).project(camera);
    const sy = (-_tv.y * 0.5 + 0.5) * H;
    if (sy < minY) minY = sy;
    if (sy > maxY) maxY = sy;
  }
  const want = (topLimit + botLimit) / 2;
  const have = (minY + maxY) / 2;
  const shift = want - have;
  if (Math.abs(shift) > 0.5 || Math.abs(hShift) > 0.5) {
    camera.setViewOffset(W, H, -hShift, -shift, W, H);
  }
  titleViewShift = shift;
}

function holeBounds(hole) {
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (const sf of hole.surfaces) {
    minX = Math.min(minX, sf.x - sf.w / 2);
    maxX = Math.max(maxX, sf.x + sf.w / 2);
    minZ = Math.min(minZ, sf.z - sf.d / 2);
    maxZ = Math.max(maxZ, sf.z + sf.d / 2);
  }
  return { minX, maxX, minZ, maxZ, cx: (minX + maxX) / 2, cz: (minZ + maxZ) / 2 };
}

function updateCamera(dt) {
  if (mode === "title") {
    updateTitleCamera();
    return;
  }
  if (camera.view && camera.view.enabled) camera.clearViewOffset();

  const hole = HOLES[holeIndex];
  if (cameraMode === "overview") {
    const bb = holeBounds(hole);
    const spanX = bb.maxX - bb.minX + 2.2;
    const spanZ = bb.maxZ - bb.minZ + 2.2;
    const vFov = THREE.MathUtils.degToRad(camera.fov);
    const hFov = 2 * Math.atan(Math.tan(vFov / 2) * camera.aspect);
    const need = Math.max(spanZ / 2 / Math.tan(vFov / 2), spanX / 2 / Math.tan(hFov / 2)) * 1.08;
    const a = cameraOrbitOffset;
    // steep top-down view, slightly tilted so the mansion behind stays in frame
    camTargetPos.set(bb.cx + Math.sin(a) * need * 0.30, need * 0.95, bb.cz + Math.cos(a) * need * 0.30);
    camTargetLook.set(bb.cx, 0, bb.cz);
  } else {
    const yaw = cameraYaw + cameraOrbitOffset;
    const dist = ball.moving ? 10.8 : 9.7;
    const height = (ball.moving ? 8.3 : 7.2) + cameraPitch * 9.0;
    const d = dist * (1 - cameraPitch * 0.35);
    camTargetPos.set(
      ball.x + Math.sin(yaw) * d,
      ball.y + Math.max(2.2, height),
      ball.z + Math.cos(yaw) * d
    );
    camTargetLook.set(
      ball.x - Math.sin(yaw) * 3.8,
      ball.y + 0.4,
      ball.z - Math.cos(yaw) * 3.8
    );
  }

  let lerpK = 1 - Math.exp(-5.5 * dt);
  if (cameraSnapFrames > 0) { lerpK = 1; cameraSnapFrames--; }
  camera.position.lerp(camTargetPos, lerpK);
  camera.lookAt(camTargetLook);
  if (window.__CAM_OVR__) { const o = window.__CAM_OVR__; camera.position.set(...o.pos); camera.lookAt(...o.look); } // debug-only close-up camera
}

// --- HOLE SINK & PROGRESSION ---
function onBallSunk() {
  ball.sunk = true;
  ball.moving = false;
  ball.sunkTimer = 0;
  mode = "sunk";

  const hole = HOLES[holeIndex];
  roundScores[holeIndex] = strokes;

  // Save best hole & stars
  const prevBest = save.bestHoles[hole.id];
  if (typeof prevBest !== "number" || strokes < prevBest) {
    save.bestHoles[hole.id] = strokes;
  }
  save.stars = recalcTotalStars(save.bestHoles, HOLES);

  // Check if all 12 holes completed in this round
  if (roundScores.every((s) => typeof s === "number")) {
    const sum = roundScores.reduce((a, b) => a + b, 0);
    if (save.bestRound === null || sum < save.bestRound) {
      save.bestRound = sum;
      save.bestVsPar = sum - TOTAL_PAR;
    }
    save.roundsCompleted = (save.roundsCompleted || 0) + 1;
  }
  writeSave(save);
  titleStarsEl.textContent = String(save.stars);

  const label = getScoreLabel(strokes, hole.par);
  const earnedStars = computeStarsForScore(strokes, hole.par);
  sound.cupSink(strokes, hole.par);
  spawnConfetti(hole.cup[0], ball.y, hole.cup[1]);
  showCallout(label, 1800);
  updateHUD();

  setTimeout(() => {
    if (mode !== "sunk") return;
    hcBadge.textContent = label;
    hcHoleTitle.textContent = `Hole ${hole.id} · ${hole.name}`;
    const starSvg = (filled) => '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M12 3.2 14.6 8.5 20.5 9.3 16.2 13.4 17.3 19.2 12 16.4 6.7 19.2 7.8 13.4 3.5 9.3 9.4 8.5z" fill="' + (filled ? '#9E1F24' : 'none') + '" stroke="' + (filled ? '#161A18' : '#B59457') + '" stroke-width="1.6" stroke-linejoin="miter"/></svg>';
    hcStars.innerHTML = [0, 1, 2].map((i) => starSvg(i < earnedStars)).join("");
    hcStrokes.textContent = String(strokes);
    hcPar.textContent = String(hole.par);
    hcTotal.textContent = getRoundVsPar();
    if (btnNextHoleLabel) btnNextHoleLabel.textContent = holeIndex === HOLES.length - 1 ? "VIEW FINAL SCORECARD" : "NEXT HOLE \u2192";
    aimHint.classList.add("hidden");
    hcModal.classList.remove("hidden");
  }, 950);
}

// --- MODALS & UI BINDINGS ---
const CHAR_EMBLEMS = {
  "penguin": '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="20" fill="#bfe3f5"/><ellipse cx="20" cy="23" rx="10" ry="12" fill="#161a22"/><ellipse cx="20" cy="25" rx="6.2" ry="8.4" fill="#fbf7ee"/><circle cx="20" cy="12.5" r="6.6" fill="#161a22"/><ellipse cx="17.4" cy="13" rx="2.2" ry="2.6" fill="#fbf7ee"/><ellipse cx="22.6" cy="13" rx="2.2" ry="2.6" fill="#fbf7ee"/><circle cx="17.8" cy="12.8" r="1" fill="#111"/><circle cx="22.2" cy="12.8" r="1" fill="#111"/><path d="M17.6 15.2 22.4 15.2 20 18z" fill="#f28c28"/><path d="M16.5 19.5h7l-3.5 2.4z" fill="#c8202e"/><ellipse cx="15.5" cy="35" rx="3.6" ry="1.6" fill="#f28c28"/><ellipse cx="24.5" cy="35" rx="3.6" ry="1.6" fill="#f28c28"/></svg>',
  "cool-penguin": '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="20" fill="#9fd8ee"/><ellipse cx="20" cy="23" rx="10" ry="12" fill="#11151c"/><ellipse cx="20" cy="25.5" rx="6.2" ry="8" fill="#fbf7ee"/><circle cx="20" cy="12.5" r="6.6" fill="#11151c"/><path d="M12.6 11.2h6.2v3.6c0 1.2-1 2-2.8 2s-3.4-.8-3.4-2z" fill="#0b0d12" stroke="#2b3340" stroke-width="0.6"/><path d="M21.2 11.2h6.2v3.6c0 1.2-1 2-3.4 2s-2.8-.8-2.8-2z" fill="#0b0d12" stroke="#2b3340" stroke-width="0.6"/><path d="M18.8 12h2.4" stroke="#0b0d12" stroke-width="1.4"/><path d="M13.6 12.2l2 .2" stroke="#7fd3f0" stroke-width="0.9" stroke-linecap="round"/><path d="M22.2 12.2l2 .2" stroke="#7fd3f0" stroke-width="0.9" stroke-linecap="round"/><path d="M17.6 16.2 22.4 16.2 20 18.8z" fill="#f28c28"/><path d="M16.5 20h7l-3.5 2.4z" fill="#14b8c8"/><ellipse cx="15.5" cy="35" rx="3.6" ry="1.6" fill="#f28c28"/><ellipse cx="24.5" cy="35" rx="3.6" ry="1.6" fill="#f28c28"/></svg>',
  "vampire": '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="20" fill="#5a1620"/><path d="M6 34c1-10 5-15 9-17h10c4 2 8 7 9 17z" fill="#14141a"/><path d="M12 22l8 12 8-12-3 0-5 6-5-6z" fill="#b3162a"/><path d="M13 9.5c0-4 3-6 7-6s7 2 7 6l-.6 6.5c-.6 4-3 6.5-6.4 6.5s-5.8-2.5-6.4-6.5z" fill="#e9e6e1"/><path d="M12.6 10.5c-.4-5 3.4-7.5 7.4-7.5s7.8 2.5 7.4 7.5c-1.6-2-3.2-2.6-4.6-1.6l-2.8 2.4-2.8-2.4c-1.4-1-3-.4-4.6 1.6z" fill="#0d0d12"/><ellipse cx="17" cy="13" rx="1.3" ry="1.1" fill="#d81f2f"/><ellipse cx="23" cy="13" rx="1.3" ry="1.1" fill="#d81f2f"/><path d="M17.4 18h5.2l-.8 1.4h-3.6z" fill="#7a1a24"/><path d="M18 19.2l.7 2.2.7-2.2zM20.6 19.2l.7 2.2.7-2.2z" fill="#fff"/></svg>',
  "johnny": '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="20" fill="#f3c98b"/><path d="M8 37c1-8 5-12 12-12s11 4 12 12z" fill="#6b7280"/><circle cx="20" cy="18" r="7.4" fill="#e6b89c"/><path d="M12.5 16.2h15v3.4c0 1.4-1.6 2.2-3.6 2.2h-7.8c-2 0-3.6-.8-3.6-2.2z" fill="#1493d6" stroke="#0f172a" stroke-width="0.8"/><path d="M6 13.5c3-.4 5.5-1.4 6.6-3.2 1-3.6 3.4-5.4 7.4-5.4s6.4 1.8 7.4 5.4c1.1 1.8 3.6 2.8 6.6 3.2-2.6 2-25.4 2-28 0z" fill="#d4242c" stroke="#7a1019" stroke-width="0.8"/><path d="M12.8 11.2c2 .8 12.4.8 14.4 0" stroke="#1f2937" stroke-width="1.6"/><path d="M30 38 33.5 23" stroke="#a16207" stroke-width="2.4" stroke-linecap="round"/><path d="M30.4 23.6 37 21.6l.8 2.8-6.4 2z" fill="#9ca3af" stroke="#4b5563" stroke-width="0.7"/></svg>',
  "piledriver": '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="20" fill="#f1d36b"/><path d="M5 38c1-9 6-13 15-13s14 4 15 13z" fill="#1c1c22"/><path d="M9 31h22v4.4H9z" fill="#e2b32a" stroke="#8a6116" stroke-width="0.8"/><rect x="16.5" y="30" width="7" height="6.4" rx="1" fill="#f6d55c" stroke="#8a6116" stroke-width="0.8"/><circle cx="20" cy="17" r="7.6" fill="#dca984"/><path d="M12.4 14.2c.6-5 3.6-7.6 7.6-7.6s7 2.6 7.6 7.6c-3-1.4-12.2-1.4-15.2 0z" fill="#d4242c"/><path d="M27.4 12.6l5 1.4-4.4 2.2z" fill="#d4242c"/><path d="M12.8 15h14.4v3.4c0 1.3-1.6 2.1-3.6 2.1h-7.2c-2 0-3.6-.8-3.6-2.1z" fill="#0b0d12"/><path d="M14.6 22.6c2.4-1.6 4-.4 5.4.4 1.4-.8 3-2 5.4-.4-1.4 1.6-3.4 1.2-5.4.6-2 .6-4 1-5.4-.6z" fill="#27272a"/></svg>',
  "turtle": '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="20" fill="#bfe3c0"/><path d="M7 38c.6-9 5.4-13.5 13-13.5S32.4 29 33 38z" fill="#1e293b"/><path d="M17 25.5h6l-1 12.5h-4z" fill="#f8fafc"/><path d="M19 27h2l.8 3-1.8 1.4L18.2 30z" fill="#c8202e"/><path d="M19.6 30.6h.8l.6 6.4h-2z" fill="#c8202e"/><circle cx="20" cy="16.5" r="8" fill="#5b8a1f"/><ellipse cx="20" cy="19" rx="4.6" ry="3" fill="#7aa82f"/><circle cx="16.8" cy="15" r="2.2" fill="#fff"/><circle cx="23.2" cy="15" r="2.2" fill="#fff"/><circle cx="17.1" cy="15.2" r="1.1" fill="#111"/><circle cx="23.5" cy="15.2" r="1.1" fill="#111"/><path d="M18 20.4c1.2.8 2.8.8 4 0" stroke="#2f4a10" stroke-width="0.9" fill="none" stroke-linecap="round"/></svg>',
  "twin-turtle": '<svg viewBox="0 0 40 40"><defs><clipPath id="tt-sc"><path d="M9 27.2c2.6 2.4 6.6 3.6 11 3.6s8.4-1.2 11-3.6v3.8c-2.6 2.2-6.6 3.3-11 3.3S11.6 33.2 9 31z"/></clipPath><clipPath id="tt-t1"><path d="M12.6 31.6h4.6l-.8 8.4h-4.8z"/></clipPath><clipPath id="tt-t2"><path d="M22.8 31.6h4.6l1.4 8.4h-4.8z"/></clipPath></defs><circle cx="20" cy="20" r="20" fill="#f7c6df"/><path d="M7 38c.6-9 5.4-13.5 13-13.5S32.4 29 33 38z" fill="#1e293b"/><path d="M17 25.5h6l-1 12.5h-4z" fill="#f8fafc"/><g clip-path="url(#tt-t1)"><rect x="10" y="31" width="9" height="1.5" fill="#e11d2e"/><rect x="10" y="32.5" width="9" height="1.5" fill="#f97316"/><rect x="10" y="34" width="9" height="1.5" fill="#facc15"/><rect x="10" y="35.5" width="9" height="1.5" fill="#22c55e"/><rect x="10" y="37" width="9" height="1.5" fill="#2563eb"/><rect x="10" y="38.5" width="9" height="1.5" fill="#8b5cf6"/></g><g clip-path="url(#tt-t2)"><rect x="22" y="31" width="9" height="1.5" fill="#8b5cf6"/><rect x="22" y="32.5" width="9" height="1.5" fill="#2563eb"/><rect x="22" y="34" width="9" height="1.5" fill="#22c55e"/><rect x="22" y="35.5" width="9" height="1.5" fill="#facc15"/><rect x="22" y="37" width="9" height="1.5" fill="#f97316"/><rect x="22" y="38.5" width="9" height="1.5" fill="#e11d2e"/></g><g clip-path="url(#tt-sc)"><rect x="8" y="26" width="24" height="1.4" fill="#e11d2e"/><rect x="8" y="27.4" width="24" height="1.4" fill="#f97316"/><rect x="8" y="28.8" width="24" height="1.4" fill="#facc15"/><rect x="8" y="30.2" width="24" height="1.4" fill="#22c55e"/><rect x="8" y="31.6" width="24" height="1.4" fill="#2563eb"/><rect x="8" y="33" width="24" height="1.4" fill="#8b5cf6"/></g><circle cx="20" cy="16.5" r="8" fill="#5b8a1f"/><ellipse cx="20" cy="19.6" rx="4.6" ry="2.6" fill="#7aa82f"/><path d="M17.6 20.8c1.4.9 3.4.9 4.8 0" stroke="#2f4a10" stroke-width="0.9" fill="none" stroke-linecap="round"/><path d="M10.4 13.4 12.6 14" stroke="#f2c14e" stroke-width="1.2" stroke-linecap="round"/><path d="M29.6 13.4 27.4 14" stroke="#f2c14e" stroke-width="1.2" stroke-linecap="round"/><path d="M11.6 13.2c1.2-.2 5.2-.4 7-.2.6 2.8-.4 5-2.8 5.2-2.4.2-4-1.4-4.2-5z" fill="#e0218a" stroke="#f2c14e" stroke-width="1.1" stroke-linejoin="round"/><path d="M28.4 13.2c-1.2-.2-5.2-.4-7-.2-.6 2.8.4 5 2.8 5.2 2.4.2 4-1.4 4.2-5z" fill="#e0218a" stroke="#f2c14e" stroke-width="1.1" stroke-linejoin="round"/><path d="M11.6 13.2 9.4 10.4l3.2 1.6z" fill="#f2c14e"/><path d="M28.4 13.2 30.6 10.4l-3.2 1.6z" fill="#f2c14e"/><path d="M18.6 14.2h2.8" stroke="#f2c14e" stroke-width="1.1"/><path d="M13.4 14.6l1.6 1.8" stroke="#ffd1ec" stroke-width="0.8" stroke-linecap="round"/><path d="M22.6 14.6l1.6 1.8" stroke="#ffd1ec" stroke-width="0.8" stroke-linecap="round"/></svg>',
  "lyin-ryan": '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="20" fill="#f6c97a"/><path d="M8 38c1-8 5-12 12-12s11 4 12 12z" fill="#d99b43"/><circle cx="20" cy="29.5" r="2.4" fill="#facc15" stroke="#8a6116" stroke-width="0.7"/><path d="M20 5.5c2.4 0 3.6 1.4 5.4 1.2 1.8 1.6 3.4 1.6 4.4 3.6 1.8.8 2.4 2.8 1.8 4.6 1.2 1.8.6 3.8-.8 4.8.2 2.4-1.2 4-3 4.6-.8 2-2.8 3-4.6 2.8-1.8 1-3.8.6-5-.6-2 .2-3.8-1-4.2-2.8-1.8-.8-2.8-2.6-2.2-4.6-1.2-1.6-.8-3.8.8-5-.2-2.2 1.2-3.8 3-4.2.8-2 2.6-3 4.4-2.8z" fill="#9a5a0c"/><circle cx="20" cy="18" r="7.2" fill="#e0a64e"/><ellipse cx="20" cy="20.6" rx="4" ry="2.8" fill="#f3d39b"/><ellipse cx="20" cy="19.2" rx="1.8" ry="1.2" fill="#3f2314"/><circle cx="17.2" cy="16.4" r="1.2" fill="#1c1917"/><circle cx="22.8" cy="16.4" r="1.2" fill="#1c1917"/><path d="M13.6 8.6 15 4.4l2.6 2.4L20 3.2l2.4 3.6L25 4.4l1.4 4.2z" fill="#facc15" stroke="#8a6116" stroke-width="0.8" stroke-linejoin="round"/></svg>',
};

function renderCharPills() {
  charPillsEl.innerHTML = "";
  for (const c of CHARACTERS) {
    const b = document.createElement("button");
    b.className = "char-token" + (c.id === save.characterId ? " active" : "");
    b.dataset.id = c.id;
    b.setAttribute("role", "tab");
    b.setAttribute("aria-label", c.name);
    b.title = c.name;
    b.innerHTML = CHAR_EMBLEMS[c.id] || "";
    b.addEventListener("click", () => {
      const oldIdx = CHARACTERS.findIndex((x) => x.id === save.characterId);
      const newIdx = CHARACTERS.findIndex((x) => x.id === c.id);
      sound.uiClick();
      save.characterId = c.id;
      writeSave(save);
      refreshShowcaseCharacter(newIdx >= oldIdx ? 1 : -1);
    });
    charPillsEl.appendChild(b);
  }
}

function cycleChar(delta) {
  sound.uiClick();
  const curIdx = CHARACTERS.findIndex((c) => c.id === save.characterId);
  const next = (curIdx + delta + CHARACTERS.length) % CHARACTERS.length;
  save.characterId = CHARACTERS[next].id;
  writeSave(save);
  refreshShowcaseCharacter(delta >= 0 ? 1 : -1);
}

function startPlaying(startHoleIdx = 0, resetRound = true) {
  sound.uiClick();
  if (resetRound) roundScores = new Array(HOLES.length).fill(null);
  mode = "playing";
  titleScreen.classList.add("hidden");
  showcaseGroup.visible = false;
  holeGroup.visible = true;
  ballMesh.visible = true;
  hud.classList.remove("hidden");
  scModal.classList.add("hidden");
  hcModal.classList.add("hidden");
  lockerModal.classList.add("hidden");
  loadHole(startHoleIdx);
}

function openTitleScreen() {
  sound.uiClick();
  mode = "title";
  hud.classList.add("hidden");
  scModal.classList.add("hidden");
  hcModal.classList.add("hidden");
  lockerModal.classList.add("hidden");
  titleScreen.classList.remove("hidden");
  holeGroup.visible = false;
  ballMesh.visible = false;
  hideAimVisuals();
  showcaseGroup.visible = true;
  titleStarsEl.textContent = String(save.stars);
  refreshShowcaseCharacter();
}

function renderScorecard() {
  scSub.textContent = `Kingsway Mansion Estate · Par ${TOTAL_PAR}`;
  scGrid.innerHTML = "";
  let sum = 0;
  let played = 0;
  HOLES.forEach((h, i) => {
    const s = roundScores[i];
    if (typeof s === "number") { sum += s; played++; }
    const best = save.bestHoles[h.id];
    const row = document.createElement("button");
    row.className = "sc-row" + (mode !== "title" && i === holeIndex ? " current" : "");
    let mark = "";
    if (typeof s === "number") {
      const d = s - h.par;
      if (s === 1 || d <= -2) mark = " mk-eagle";
      else if (d === -1) mark = " mk-birdie";
      else if (d === 0) mark = " mk-par";
      else mark = " mk-bogey";
    }
    row.style.animationDelay = (i * 40) + "ms";
    row.title = h.name;
    row.innerHTML =
      '<span class="sc-hole"><span class="sc-h">' + h.id + '</span></span>' +
      '<span class="sc-p">' + h.par + '</span>' +
      '<span class="sc-s' + mark + '">' + (typeof s === "number" ? s : "") + '</span>' +
      '<span class="sc-b">' + (typeof best === "number" ? best : "\u2013") + '</span>';
    row.addEventListener("click", () => {
      startPlaying(i, false);
    });
    scGrid.appendChild(row);
  });

  scRoundTotal.textContent = played > 0 ? `${sum} (${getRoundVsPar()})` : "—";
  scBestRound.textContent = save.bestRound !== null ? `${save.bestRound} (${formatVsPar(save.bestVsPar || 0)})` : "—";
  scStars.textContent = String(save.stars);
}

function renderLocker() {
  lockerStarsEl.textContent = save.stars + (save.stars === 1 ? " STAR" : " STARS");
  lockerTrailsEl.innerHTML = "";
  for (const t of TRAILS) {
    const unlocked = save.stars >= t.cost;
    const btn = document.createElement("button");
    btn.className = "locker-item" + (save.trailId === t.id ? " equipped" : "") + (!unlocked ? " locked" : "");
    btn.innerHTML = `<strong>${t.name}</strong><span>${unlocked ? (save.trailId === t.id ? "Equipped" : t.desc) : "Unlock at " + t.cost + " stars"}</span>`;
    btn.addEventListener("click", () => {
      if (!unlocked) return;
      sound.uiClick();
      save.trailId = t.id;
      writeSave(save);
      renderLocker();
    });
    lockerTrailsEl.appendChild(btn);
  }

  lockerPuttersEl.innerHTML = "";
  for (const p of PUTTERS) {
    const unlocked = save.stars >= p.cost;
    const btn = document.createElement("button");
    btn.className = "locker-item" + (save.putterId === p.id ? " equipped" : "") + (!unlocked ? " locked" : "");
    btn.innerHTML = `<strong>${p.name}</strong><span>${unlocked ? (save.putterId === p.id ? "Equipped" : p.desc) : "Unlock at " + p.cost + " stars"}</span>`;
    btn.addEventListener("click", () => {
      if (!unlocked) return;
      sound.uiClick();
      save.putterId = p.id;
      writeSave(save);
      refreshShowcaseCharacter();
      renderLocker();
    });
    lockerPuttersEl.appendChild(btn);
  }
}

document.getElementById("btn-prev-char").addEventListener("click", () => cycleChar(-1));
document.getElementById("btn-next-char").addEventListener("click", () => cycleChar(1));
document.getElementById("btn-play").addEventListener("click", () => startPlaying(0, true));
document.getElementById("btn-open-holes").addEventListener("click", () => {
  sound.uiClick();
  renderScorecard();
  scModal.classList.remove("hidden");
});
document.getElementById("btn-open-locker").addEventListener("click", () => {
  sound.uiClick();
  renderLocker();
  lockerModal.classList.remove("hidden");
});
document.getElementById("btn-close-locker").addEventListener("click", () => {
  sound.uiClick();
  lockerModal.classList.add("hidden");
});

btnCam.addEventListener("click", () => {
  sound.uiClick();
  cameraMode = cameraMode === "follow" ? "overview" : "follow";
  btnCam.classList.toggle("active", cameraMode === "overview");
});

btnReset.addEventListener("click", () => {
  if (mode !== "playing") return;
  sound.uiClick();
  ball.x = ball.safeX;
  ball.z = ball.safeZ;
  ball.y = sampleSurface(HOLES[holeIndex], ball.x, ball.z).y;
  ball.vx = 0;
  ball.vz = 0;
  ball.moving = false;
  syncBallMesh();
  snapCameraToBall();
  {
    const h = HOLES[holeIndex];
    const ddx = h.cup[0] - ball.x;
    const ddz = h.cup[1] - ball.z;
    const dl = Math.hypot(ddx, ddz) || 1;
    placeCharacterBesideBall(ddx / dl, ddz / dl, true);
  }
});

function syncMuteUI() {
  iconSoundOn.classList.toggle("hidden", save.muted);
  iconSoundOff.classList.toggle("hidden", !save.muted);
}
syncMuteUI();

btnMute.addEventListener("click", () => {
  save.muted = !save.muted;
  sound.setMuted(save.muted);
  writeSave(save);
  syncMuteUI();
});

btnScorecard.addEventListener("click", () => {
  sound.uiClick();
  renderScorecard();
  scModal.classList.remove("hidden");
});
document.getElementById("btn-close-sc").addEventListener("click", () => {
  sound.uiClick();
  scModal.classList.add("hidden");
});
document.getElementById("btn-new-round").addEventListener("click", () => startPlaying(0, true));
document.getElementById("btn-back-title").addEventListener("click", () => openTitleScreen());

btnNextHole.addEventListener("click", () => {
  sound.uiClick();
  hcModal.classList.add("hidden");
  if (holeIndex === HOLES.length - 1) {
    renderScorecard();
    scModal.classList.remove("hidden");
  } else {
    mode = "playing";
    loadHole(holeIndex + 1);
  }
});
btnReplayHole.addEventListener("click", () => {
  sound.uiClick();
  hcModal.classList.add("hidden");
  mode = "playing";
  loadHole(holeIndex);
});

function handleViewportChange() {
  const W = window.innerWidth, H = window.innerHeight;
  camera.aspect = W / H;
  // Slightly narrower vertical FOV on wide landscape phones keeps the ball & aim arc readable
  camera.fov = (W > H && H <= 520) ? 46 : 50;
  camera.updateProjectionMatrix();
  renderer.setSize(W, H);
  camera.clearViewOffset();
  // Reframe immediately after rotation (no stale lerp from the old aspect)
  if (mode !== "title" && cameraMode !== "overview") {
    cameraSnapFrames = 3;
  }
  updateCharMarker();
}
let cameraSnapFrames = 0;
window.addEventListener("resize", handleViewportChange);
window.addEventListener("orientationchange", () => {
  handleViewportChange();
  setTimeout(handleViewportChange, 120);
  setTimeout(handleViewportChange, 400);
});
if (window.visualViewport) window.visualViewport.addEventListener("resize", handleViewportChange);
handleViewportChange();

// v1.4.2: adaptive resolution. If sustained frame time is slow (weak phone / integrated GPU),
// step the pixel ratio down toward 1.0; step back up if there is plenty of headroom.
const _adapt = { frames: 0, acc: 0, last: 0, cooldown: 0 };
function adaptResolution(now) {
  const a = _adapt;
  if (a.last) {
    const d = now - a.last;
    if (d < 250) { a.acc += d; a.frames++; }
  }
  a.last = now;
  if (a.frames < 45) return;
  const avg = a.acc / a.frames;
  a.frames = 0; a.acc = 0;
  if (now < a.cooldown) return;
  const native = window.devicePixelRatio || 1;
  if (avg > 21.5 && currentDpr > DPR_MIN) {
    currentDpr = Math.max(DPR_MIN, +(currentDpr - 0.25).toFixed(2));
    renderer.setPixelRatio(currentDpr);
    renderer.setSize(window.innerWidth, window.innerHeight);
    a.cooldown = now + 1500;
  } else if (avg < 17.2 && currentDpr < Math.min(native, DPR_MAX)) {
    currentDpr = Math.min(Math.min(native, DPR_MAX), +(currentDpr + 0.25).toFixed(2));
    renderer.setPixelRatio(currentDpr);
    renderer.setSize(window.innerWidth, window.innerHeight);
    a.cooldown = now + 4000;
  }
}

// --- MAIN LOOP ---
let lastTime = performance.now();

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  elapsed += dt;

  // Title showcase animation
  if (mode === "title") {
    if (showcaseCharMesh) {
      showcaseCharMesh.rotation.y = elapsed * 0.72;
      showcaseCharMesh.position.y = 0.22 + Math.sin(elapsed * 2.2) * 0.04;
    }
    if (showcaseFountain?.userData.update) showcaseFountain.userData.update(elapsed);
  }

  // Active hole animations
  if (mode === "playing" || mode === "sunk") {
    const hole = HOLES[holeIndex];

    // Update fountains
    if (activeFountain?.userData.update) activeFountain.userData.update(elapsed);

    // Update moving obstacles
    for (const m of activeMovers) {
      const r = getMoverRect(m.def, elapsed);
      m.mesh.position.set(r.cx, m.baseY + 0.29, r.cz);
    }

    // Gentle flag flutter
    if (activeFlagGroup) {
      activeFlagGroup.rotation.y = Math.sin(elapsed * 2.1) * 0.14;
    }

    // Golfer follows the ball, faces it, swings on release, celebrates on sink
    updateGolfer(dt, hole);

    // Step ball physics
    if (ball.moving && !ball.sunk) {
      const ev = {};
      stepBall(ball, hole, dt, elapsed, ev);

      if (ev.wallHit) sound.wallBonk(ev.wallHit);
      if (ev.bumperHit) sound.bumperBoing();
      if (ev.boost) sound.boost();

      if (ev.oob) {
        sound.splash();
        showCallout("OUT OF BOUNDS", 1000);
        ball.x = ball.safeX;
        ball.z = ball.safeZ;
        ball.y = sampleSurface(hole, ball.x, ball.z).y;
        ball.vx = 0;
        ball.vz = 0;
        ball.moving = false;
      } else if (ev.sunk) {
        onBallSunk();
      } else {
        const sp = Math.hypot(ball.vx, ball.vz);
        if (sp < 0.001) {
          ball.moving = false;
          // Auto-frame toward cup smoothly after stopping!
          const dx = hole.cup[0] - ball.x;
          const dz = hole.cup[1] - ball.z;
          cameraYaw = Math.atan2(-dx, -dz);
          cameraOrbitOffset = 0;
          cameraPitch = 0;
          placeCharacterBesideBall(dx, dz, false);
        }
      }

      // Record trail
      trailHistory.unshift({ x: ball.x, y: ball.y + 0.14, z: ball.z });
      if (trailHistory.length > TRAIL_COUNT) trailHistory.pop();
      const tCol = getActiveTrailColor();
      for (let i = 0; i < TRAIL_COUNT; i++) {
        const tm = trailMeshes[i];
        if (i < trailHistory.length && ball.moving) {
          const p = trailHistory[i];
          tm.position.set(p.x, p.y, p.z);
          tm.material.color.setHex(tCol);
          tm.material.opacity = (1 - i / TRAIL_COUNT) * 0.65;
          tm.scale.setScalar(1 - (i / TRAIL_COUNT) * 0.6);
          tm.visible = true;
        } else {
          tm.visible = false;
        }
      }
      syncBallMesh();
    } else if (ball.sunk) {
      // Drop ball into cup visually
      ballMesh.position.y = Math.max(ball.y - 0.18, ballMesh.position.y - dt * 1.4);
    }

    // Keep live aiming arc updated against moving obstacles while dragging
    if (aim.active && aim.power >= MIN_PUTT_POWER) {
      updateAimVisuals();
    }
  }

  // Update confetti particles
  for (let i = confettiParticles.length - 1; i >= 0; i--) {
    const p = confettiParticles[i];
    p.userData.life -= dt;
    if (p.userData.life <= 0) {
      scene.remove(p);
      confettiParticles.splice(i, 1);
      continue;
    }
    p.userData.vy -= 9.5 * dt;
    p.position.x += p.userData.vx * dt;
    p.position.y += p.userData.vy * dt;
    p.position.z += p.userData.vz * dt;
    p.rotation.x += p.userData.rx * dt;
    p.rotation.y += p.userData.ry * dt;
  }

  // Showcase directional turntable flourish
  if (mode === "title" && showcaseCharMesh && Math.abs(showcaseSpinKick) > 0.01) {
    showcaseCharMesh.rotation.y += showcaseSpinKick * dt;
    showcaseSpinKick *= Math.exp(-7.5 * dt);
  }

  // Keep aim-hint hidden whenever any modal or Hole Complete banner is open
  {
    const anyModalOpen = !hcModal.classList.contains("hidden") || !scModal.classList.contains("hidden") || !lockerModal.classList.contains("hidden");
    if (anyModalOpen || mode !== "playing" || ball.sunk || aim.active) {
      aimHint.classList.add("hidden");
    }
  }

  // Pulsing target ring: shows exactly where to grab to putt
  {
    const showReady = (mode === "playing") && !ball.moving && !ball.sunk && !aim.active && cameraMode === "follow"
      && hcModal.classList.contains("hidden") && scModal.classList.contains("hidden") && lockerModal.classList.contains("hidden");
    readyRing.visible = showReady;
    readyRing2.visible = showReady;
    if (showReady) {
      const pulse = 1 + Math.sin(elapsed * 4.2) * 0.10;
      readyRing.position.set(ball.x, ball.y + 0.035, ball.z);
      readyRing.scale.setScalar(pulse);
      readyRing.material.opacity = 0.65 + Math.sin(elapsed * 4.2) * 0.25;
      readyRing2.position.set(ball.x, ball.y + 0.03, ball.z);
      readyRing2.rotation.z = elapsed * 0.8;
      const p2 = 1.0 + ((elapsed * 0.9) % 1) * 0.55;
      readyRing2.scale.setScalar(p2);
      readyRing2.material.opacity = 0.6 * (1 - ((elapsed * 0.9) % 1));
    }
  }

  updateBlobShadows();
  updateCamera(dt);
  renderer.render(scene, camera);
  adaptResolution(now);
}

// --- INIT ---
renderCharPills();
titleStarsEl.textContent = String(save.stars);
buildTitleShowcase();
holeGroup.visible = false;
ballMesh.visible = false;
requestAnimationFrame(animate);

// Debug / Automated Verification API
window.__MMP_DEBUG__ = {
  getRenderInfo: () => ({
    calls: renderer.info.render.calls,
    triangles: renderer.info.render.triangles,
    geometries: renderer.info.memory.geometries,
    programs: renderer.info.programs.length, dpr: renderer.getPixelRatio(),
  }),
  getState: () => ({
    mode,
    holeIndex,
    holeId: HOLES[holeIndex].id,
    holeName: HOLES[holeIndex].name,
    characterId: save.characterId,
    strokes,
    ball: { x: ball.x, y: ball.y, z: ball.z, moving: ball.moving, sunk: ball.sunk },
    totalHoles: HOLES.length,
    cameraMode,
  }),
  selectCharacter: (id) => {
    save.characterId = id;
    writeSave(save);
    refreshShowcaseCharacter();
  },
  startPlay: (idx = 0) => startPlaying(idx, true),
  loadHole: (idx) => {
    mode = "playing";
    loadHole(idx);
  },
  setCameraMode: (m) => {
    cameraMode = m;
    btnCam.classList.toggle("active", m === "overview");
  },
  showAimPreview: (dirX, dirZ, power) => {
    aim.active = true;
    aim.dirX = dirX;
    aim.dirZ = dirZ;
    aim.power = power;
    updateAimVisuals();
  },
  clearAimPreview: () => {
    aim.active = false;
    aim.power = 0;
    hideAimVisuals();
  },
  shoot: (dirX, dirZ, power) => executeShot(dirX, dirZ, power),
  openScorecard: () => {
    renderScorecard();
    scModal.classList.remove("hidden");
  },
  closeScorecard: () => scModal.classList.add("hidden"),
  verifyAllHoles: () => {
    return HOLES.map((h) => {
      const sStart = sampleSurface(h, h.start[0], h.start[1]);
      const sCup = sampleSurface(h, h.cup[0], h.cup[1]);
      return {
        id: h.id,
        name: h.name,
        par: h.par,
        theme: h.theme?.id,
        startOnCourse: sStart.onCourse,
        cupOnCourse: sCup.onCourse,
        wallCount: h.walls.length,
      };
    });
  },
};
