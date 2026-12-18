import * as THREE from "../vendor/three.module.min.js";
import { CHARACTERS, buildCharacterMesh, getCharacterMeta } from "./characters.js";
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
  createTurfTexture,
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
const charPillsEl = document.getElementById("char-pills");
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
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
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
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(1024, 1024);
sunLight.shadow.camera.near = 2;
sunLight.shadow.camera.far = 90;
sunLight.shadow.camera.left = -22;
sunLight.shadow.camera.right = 22;
sunLight.shadow.camera.top = 24;
sunLight.shadow.camera.bottom = -24;
sunLight.shadow.bias = -0.0005;
scene.add(sunLight);

const warmGlow = new THREE.PointLight(0xffb84d, 2.2, 34, 1.5);
warmGlow.position.set(0, 5.5, -14);
scene.add(warmGlow);

const fountainGlow = new THREE.PointLight(0x7dd3fc, 1.2, 18, 1.6);
fountainGlow.position.set(0, 2.5, 0);
scene.add(fountainGlow);

buildWorldBackdrop(scene);

// Shared textures
const turfTex = createTurfTexture();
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
  new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25, metalness: 0.05 })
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

  const mansion = buildKingswayMansion();
  mansion.position.set(0, 0, -18.5);
  showcaseGroup.add(mansion);

  showcaseFountain = buildTumnusFountain(2.5);
  showcaseFountain.position.set(-4.6, 0, -6.2);
  showcaseGroup.add(showcaseFountain);

  // Courtyard Blackcard Crest medallion in foreground
  const med = buildBlackcardMedallion(1.45);
  med.position.set(0, -0.05, 0);
  showcaseGroup.add(med);

  // Stone showcase pedestal
  const ped = new THREE.Mesh(
    new THREE.CylinderGeometry(0.95, 1.15, 0.22, 24),
    new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.7 })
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
}

function refreshShowcaseCharacter() {
  if (showcaseCharMesh) {
    showcaseGroup.remove(showcaseCharMesh);
  }
  showcaseCharMesh = buildCharacterMesh(save.characterId, save.putterId);
  showcaseCharMesh.position.set(0, 0.22, 0);
  showcaseCharMesh.scale.setScalar(1.22);
  showcaseGroup.add(showcaseCharMesh);

  const meta = getCharacterMeta(save.characterId);
  charNameEl.textContent = meta.name;
  charTaglineEl.textContent = meta.tagline;
  document.querySelectorAll(".char-pill").forEach((el) => {
    el.classList.toggle("active", el.dataset.id === save.characterId);
  });
}

// --- BUILD 3D HOLE ---
function getWallMaterial(style) {
  if (style === "marble") return new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.45, metalness: 0.12 });
  if (style === "timber") return new THREE.MeshStandardMaterial({ color: 0x7c4a26, roughness: 0.72, metalness: 0.05 });
  return new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.78, metalness: 0.08 });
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
    if (s.type === "sand") {
      mat = new THREE.MeshStandardMaterial({ map: sandTex, roughness: 0.95, metalness: 0.02 });
    } else if (s.type === "boost") {
      mat = new THREE.MeshStandardMaterial({ map: boostTex, emissive: 0x0891b2, emissiveIntensity: 0.35, roughness: 0.4 });
    } else {
      const tex = turfTex.clone();
      tex.needsUpdate = true;
      tex.repeat.set(Math.max(1, s.w / 3.5), Math.max(1, s.d / 3.5));
      mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, metalness: 0.02 });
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
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.y = -0.24;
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

  // 2. Walls (curbs & rails)
  for (const w of hole.walls) {
    const [x1, z1, x2, z2, style] = w;
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    if (len < 0.05) continue;
    const midX = (x1 + x2) * 0.5;
    const midZ = (z1 + z2) * 0.5;
    const baseY = Math.max(
      sampleSurface(hole, x1, z1).y,
      sampleSurface(hole, x2, z2).y,
      sampleSurface(hole, midX, midZ).y
    );
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(len + 0.26, 0.46, 0.26),
      getWallMaterial(style)
    );
    mesh.position.set(midX, baseY + 0.20, midZ);
    mesh.rotation.y = -Math.atan2(dz, dx);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    holeGroup.add(mesh);
  }

  // 3. Bumpers
  for (const b of hole.bumpers) {
    if (b.style === "fountain") continue; // Rendered by the actual Ian Tumnus Fountain!
    const by = sampleSurface(hole, b.x, b.z).y;
    const col = b.style === "gold" ? 0xf4c542 : b.style === "marble" ? 0xe2e8f0 : 0xb45309;
    const cyl = new THREE.Mesh(
      new THREE.CylinderGeometry(b.r, b.r * 1.04, 0.58, 18),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.38, metalness: b.style === "gold" ? 0.65 : 0.15 })
    );
    cyl.position.set(b.x, by + 0.29, b.z);
    cyl.castShadow = true;
    holeGroup.add(cyl);
    if (b.bouncy) {
      const band = new THREE.Mesh(
        new THREE.TorusGeometry(b.r + 0.02, 0.06, 8, 20),
        new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.35 })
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
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.35, metalness: 0.35 })
    );
    mesh.position.set(m.x, my + 0.29, m.z);
    mesh.castShadow = true;
    holeGroup.add(mesh);
    activeMovers.push({ def: m, mesh, baseY: my });
  }

  // 5. Tee Mat & Cup + Blackcard Crest 3D Flag!
  const startY = sampleSurface(hole, hole.start[0], hole.start[1]).y;
  const teeMat = new THREE.Mesh(
    new THREE.CylinderGeometry(0.48, 0.48, 0.03, 20),
    new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.9 })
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
    new THREE.MeshStandardMaterial({ color: 0xf4c542, roughness: 0.3, metalness: 0.7 })
  );
  cupRim.rotation.x = Math.PI / 2;
  cupRim.position.set(hole.cup[0], cupY + 0.02, hole.cup[1]);
  holeGroup.add(cupHole, cupRim);

  // 3D Flagpole + Real Blackcard University Crest Flag!
  activeFlagGroup = new THREE.Group();
  activeFlagGroup.position.set(hole.cup[0], cupY, hole.cup[1]);
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.032, 2.7, 8),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3, metalness: 0.5 })
  );
  pole.position.y = 1.35;
  const finial = new THREE.Mesh(
    new THREE.SphereGeometry(0.075, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0xf4c542, roughness: 0.25, metalness: 0.85 })
  );
  finial.position.y = 2.72;
  const flagBack = new THREE.Mesh(
    new THREE.BoxGeometry(1.05, 0.76, 0.03),
    new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.45, metalness: 0.2 })
  );
  flagBack.position.set(0.54, 2.26, 0);
  const flagGoldBorder = new THREE.Mesh(
    new THREE.BoxGeometry(1.11, 0.82, 0.02),
    new THREE.MeshStandardMaterial({ color: 0xf4c542, roughness: 0.3, metalness: 0.75 })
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

  // 6. Kingsway Mansion, Ian Tumnus Statue Fountain & Narnia Lampposts
  if (hole.scenery?.mansionPos) {
    const mansion = buildKingswayMansion();
    mansion.position.set(...hole.scenery.mansionPos);
    mansion.rotation.y = hole.scenery.mansionRotY || 0;
    holeGroup.add(mansion);
    warmGlow.position.set(hole.scenery.mansionPos[0], 5.5, hole.scenery.mansionPos[2] + 8);
  }

  if (hole.scenery?.fountainPos) {
    const fr = hole.scenery.fountainRadius || 2.55;
    activeFountain = buildTumnusFountain(fr);
    activeFountain.position.set(...hole.scenery.fountainPos);
    holeGroup.add(activeFountain);
    fountainGlow.position.set(hole.scenery.fountainPos[0], 2.5, hole.scenery.fountainPos[2]);
  }

  for (const lp of hole.scenery?.lampposts || []) {
    const lamp = buildLamppost(!!lp[2]);
    lamp.position.set(lp[0], 0, lp[1]);
    holeGroup.add(lamp);
  }

  // 7. Per-Hole Estate Garden Theming (flower beds, topiaries, hedges, arches, Blackcard medallion)
  const th = hole.theme;
  if (th) {
    for (const fb of th.flowerBeds || []) {
      const bed = buildFlowerBed(fb[2], fb[3], th.flowerColors);
      bed.position.set(fb[0], -0.14, fb[1]);
      bed.rotation.y = fb[4] || 0;
      holeGroup.add(bed);
    }
    for (const tp of th.topiaries || []) {
      const top = buildTopiary(th.hedgeColor, th.flowerColors[0]);
      top.position.set(tp[0], -0.14, tp[1]);
      holeGroup.add(top);
    }
    for (const hg of th.hedges || []) {
      const hMesh = buildGardenHedge(hg[2], th.hedgeColor);
      hMesh.position.set(hg[0], -0.14, hg[1]);
      hMesh.rotation.y = hg[3] || 0;
      holeGroup.add(hMesh);
    }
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
  activePlayerMesh.position.set(hole.start[0] - 0.95, startY, hole.start[1] + 0.35);
  activePlayerMesh.rotation.y = Math.PI * 0.45;
  activePlayerMesh.scale.setScalar(0.88);
  holeGroup.add(activePlayerMesh);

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
  if (!aim.active || aim.power < 0.05) {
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

function executeShot(dirX, dirZ, power) {
  if (ball.moving || ball.sunk || power < 0.05) return;
  ball.safeX = ball.x;
  ball.safeZ = ball.z;
  ball.vx = dirX * power * MAX_SHOT_SPEED;
  ball.vz = dirZ * power * MAX_SHOT_SPEED;
  ball.moving = true;
  strokes++;
  sound.putt(power);
  updateHUD();
  hideAimVisuals();

  // Position character subtly swinging putter
  if (activePlayerMesh && activePlayerMesh.userData.putter) {
    activePlayerMesh.userData.swingTimer = 0.28;
  }
}

// --- POINTER CONTROLS (One-Thumb Drag-Back Slingshot + Upper-Area Orbit Peek) ---
canvas.addEventListener("pointerdown", (e) => {
  if (mode !== "playing") return;
  if (!hcModal.classList.contains("hidden") || !scModal.classList.contains("hidden") || !lockerModal.classList.contains("hidden")) return;

  canvas.setPointerCapture(e.pointerId);
  aim.pointerId = e.pointerId;
  aim.startX = e.clientX;
  aim.startY = e.clientY;
  aim.curX = e.clientX;
  aim.curY = e.clientY;

  // Upper 22% of screen or right-click -> gentle orbit peek without shooting
  if (e.button === 2 || e.clientY < window.innerHeight * 0.22 || ball.moving || cameraMode === "overview") {
    aim.orbiting = true;
    aim.active = false;
  } else {
    aim.active = true;
    aim.orbiting = false;
    aim.power = 0;
  }
});

canvas.addEventListener("pointermove", (e) => {
  if (aim.pointerId !== e.pointerId) return;
  const dx = e.clientX - aim.curX;
  aim.curX = e.clientX;
  aim.curY = e.clientY;

  if (aim.orbiting) {
    cameraOrbitOffset -= dx * 0.008;
    return;
  }

  if (aim.active && !ball.moving && !ball.sunk) {
    // Drag-back slingshot: pulling DOWN & LEFT aims UP & RIGHT relative to camera view!
    const pullX = aim.startX - e.clientX;
    const pullY = aim.startY - e.clientY;
    const pullLen = Math.hypot(pullX, pullY);
    const maxPull = Math.min(185, window.innerHeight * 0.25);
    const normPower = Math.min(1, pullLen / maxPull);

    if (pullLen < 12) {
      aim.power = 0;
      hideAimVisuals();
      return;
    }

    // Map screen pull vector into world XZ using camera forward/right vectors
    const camFwd = new THREE.Vector3();
    camera.getWorldDirection(camFwd);
    camFwd.y = 0;
    camFwd.normalize();
    const camRight = new THREE.Vector3().crossVectors(camFwd, new THREE.Vector3(0, 1, 0)).normalize();

    // pullY > 0 means dragged UP? Wait: startY - curY < 0 when dragging DOWN (pulling back)!
    // So forward aim = (curY - startY) along camFwd, and (startX - curX) along camRight!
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
      updateAimVisuals();
    }
  }
});

function releasePointer(e) {
  if (aim.pointerId !== e.pointerId) return;
  if (aim.active && aim.power >= 0.05 && !ball.moving && !ball.sunk) {
    executeShot(aim.dirX, aim.dirZ, aim.power);
  } else {
    hideAimVisuals();
  }
  aim.active = false;
  aim.orbiting = false;
  aim.pointerId = null;
  aim.power = 0;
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

function updateCamera(dt) {
  if (mode === "title") {
    const a = Math.sin(elapsed * 0.22) * 0.14;
    camera.position.set(Math.sin(a) * 6.4, 2.75, Math.cos(a) * 6.4);
    camera.lookAt(0, 1.65, -4.5);
    return;
  }

  const hole = HOLES[holeIndex];
  if (cameraMode === "overview") {
    const midX = (hole.start[0] + hole.cup[0]) * 0.5;
    const midZ = (hole.start[1] + hole.cup[1]) * 0.5;
    const a = cameraOrbitOffset;
    camTargetPos.set(midX + Math.sin(a) * 14, 21.5, midZ + Math.cos(a) * 14 + 4);
    camTargetLook.set(midX, 0.5, midZ - 2.0);
  } else {
    const yaw = cameraYaw + cameraOrbitOffset;
    const dist = ball.moving ? 9.0 : 7.8;
    const height = ball.moving ? 7.2 : 6.1;
    camTargetPos.set(
      ball.x + Math.sin(yaw) * dist,
      ball.y + height,
      ball.z + Math.cos(yaw) * dist
    );
    camTargetLook.set(
      ball.x - Math.sin(yaw) * 3.8,
      ball.y + 0.4,
      ball.z - Math.cos(yaw) * 3.8
    );
  }

  const lerpK = 1 - Math.exp(-5.5 * dt);
  camera.position.lerp(camTargetPos, lerpK);
  camera.lookAt(camTargetLook);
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
    hcStars.textContent = earnedStars > 0 ? "★".repeat(earnedStars) + "☆".repeat(3 - earnedStars) : "☆☆☆";
    hcStrokes.textContent = String(strokes);
    hcPar.textContent = String(hole.par);
    hcTotal.textContent = getRoundVsPar();
    btnNextHole.textContent = holeIndex === HOLES.length - 1 ? "VIEW FINAL SCORECARD" : "NEXT HOLE →";
    hcModal.classList.remove("hidden");
  }, 950);
}

// --- MODALS & UI BINDINGS ---
function renderCharPills() {
  charPillsEl.innerHTML = "";
  for (const c of CHARACTERS) {
    const b = document.createElement("button");
    b.className = "char-pill" + (c.id === save.characterId ? " active" : "");
    b.dataset.id = c.id;
    b.textContent = c.name.replace("Stefan Aarnio", "Vampire").replace("Carpenter ", "").replace("The Lyin' ", "Lyin' ");
    b.addEventListener("click", () => {
      sound.uiClick();
      save.characterId = c.id;
      writeSave(save);
      refreshShowcaseCharacter();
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
  refreshShowcaseCharacter();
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
    row.innerHTML = `
      <div class="sc-row-left">
        <div class="sc-row-num">HOLE ${h.id}</div>
        <div class="sc-row-name">${h.name}</div>
      </div>
      <div class="sc-row-scores">
        <div class="sc-row-val">${typeof s === "number" ? s : "—"}</div>
        <div class="sc-row-par">P${h.par}${typeof best === "number" ? " · B" + best : ""}</div>
      </div>
    `;
    row.addEventListener("click", () => {
      startPlaying(i, false);
    });
    scGrid.appendChild(row);
  });

  scRoundTotal.textContent = played > 0 ? `${sum} (${getRoundVsPar()})` : "—";
  scBestRound.textContent = save.bestRound !== null ? `${save.bestRound} (${formatVsPar(save.bestVsPar || 0)})` : "—";
  scStars.textContent = "★ " + save.stars;
}

function renderLocker() {
  lockerStarsEl.textContent = "★ " + save.stars;
  lockerTrailsEl.innerHTML = "";
  for (const t of TRAILS) {
    const unlocked = save.stars >= t.cost;
    const btn = document.createElement("button");
    btn.className = "locker-item" + (save.trailId === t.id ? " selected" : "") + (!unlocked ? " locked" : "");
    btn.innerHTML = `
      <div class="locker-item-title">${t.name}</div>
      <div class="locker-item-sub">${unlocked ? (save.trailId === t.id ? "Equipped" : t.desc) : "Unlock at ★ " + t.cost}</div>
    `;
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
    btn.className = "locker-item" + (save.putterId === p.id ? " selected" : "") + (!unlocked ? " locked" : "");
    btn.innerHTML = `
      <div class="locker-item-title">${p.name}</div>
      <div class="locker-item-sub">${unlocked ? (save.putterId === p.id ? "Equipped" : p.desc) : "Unlock at ★ " + p.cost}</div>
    `;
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

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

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

    // Player character idle / swing / celebration hop & spin!
    if (activePlayerMesh) {
      if (ball.sunk) {
        ball.sunkTimer += dt;
        activePlayerMesh.position.y = sampleSurface(hole, hole.start[0], hole.start[1]).y + Math.abs(Math.sin(ball.sunkTimer * 7.5)) * 0.65;
        activePlayerMesh.rotation.y += dt * 6.5;
      } else if (activePlayerMesh.userData.swingTimer > 0) {
        activePlayerMesh.userData.swingTimer = Math.max(0, activePlayerMesh.userData.swingTimer - dt);
        const s = Math.sin((activePlayerMesh.userData.swingTimer / 0.28) * Math.PI);
        activePlayerMesh.userData.putter.rotation.x = -s * 0.85;
      } else {
        if (activePlayerMesh.userData.putter) activePlayerMesh.userData.putter.rotation.x = 0;
      }
    }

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
    if (aim.active && aim.power >= 0.05) {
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

  updateCamera(dt);
  renderer.render(scene, camera);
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
