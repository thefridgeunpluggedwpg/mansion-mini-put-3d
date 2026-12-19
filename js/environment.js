import * as THREE from "../vendor/three.module.min.js";
import { GLTFLoader } from "../vendor/GLTFLoader.js";

// Material & geometry cache to keep draw calls and GPU memory ultra-low
const _matCache = new Map();
function stdMat(color, roughness = 0.7, metalness = 0.08, extra = null) {
  if (!extra) {
    const k = color + "_" + roughness + "_" + metalness;
    let m = _matCache.get(k);
    if (!m) {
      m = new THREE.MeshLambertMaterial({ color });
      _matCache.set(k, m);
    }
    return m;
  }
  // v1.4.2: Lambert (cheap per-pixel lighting) for all static scenery; PBR stays on the Golden Boy statue only
  const { roughness: _r, metalness: _m, ...rest } = extra || {};
  return new THREE.MeshLambertMaterial({ color, ...rest });
}

// Shared reusable dummy for InstancedMesh matrix baking (zero runtime allocation)
const _dummy = new THREE.Object3D();
const _tmpColor = new THREE.Color();

function makeInstanced(geo, mat, transforms, colors = null) {
  const mesh = new THREE.InstancedMesh(geo, mat, transforms.length);
  for (let i = 0; i < transforms.length; i++) {
    const t = transforms[i];
    _dummy.position.set(t.x, t.y, t.z);
    _dummy.rotation.set(t.rx || 0, t.ry || 0, t.rz || 0);
    _dummy.scale.set(t.sx ?? 1, t.sy ?? 1, t.sz ?? 1);
    _dummy.updateMatrix();
    mesh.setMatrixAt(i, _dummy.matrix);
    if (colors && colors[i] !== undefined) {
      _tmpColor.setHex(colors[i]);
      mesh.setColorAt(i, _tmpColor);
    }
  }
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  return mesh;
}

// Shared Blackcard Crest Texture loader
let _crestTex = null;
export function getBlackcardCrestTexture() {
  if (!_crestTex) {
    const loader = new THREE.TextureLoader();
    _crestTex = loader.load("./assets/blackcard-crest.png");
    _crestTex.colorSpace = THREE.SRGBColorSpace;
  }
  return _crestTex;
}

// Create a canvas texture for the hole putting green: subtle low-contrast square checkerboard grid.
// 8x8 cells per texture tile; cell world size is set by the caller (TURF_CELL world units).
export const TURF_CELLS_PER_TILE = 8;
export function createTurfTexture() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d");
  const n = TURF_CELLS_PER_TILE;
  const cell = 512 / n;
  // Two close shades of rich fairway green (~7% value contrast)
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      ctx.fillStyle = (i + j) % 2 === 0 ? "#269049" : "#218241";
      ctx.fillRect(i * cell, j * cell, cell, cell);
    }
  }
  // Very faint grass grain so the green doesn't look flat, without adding noise
  for (let i = 0; i < 1400; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    ctx.fillStyle = Math.random() > 0.5 ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.03)";
    ctx.fillRect(x, y, 2, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSandTexture() {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#e3c584";
  ctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 600; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? "rgba(255,248,220,0.22)" : "rgba(155,112,48,0.14)";
    ctx.fillRect(Math.random() * 128, Math.random() * 128, 2, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createBoostTexture() {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#0e7490";
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = "#67e8f9";
  ctx.lineWidth = 10;
  for (let y = 26; y <= 110; y += 36) {
    ctx.beginPath();
    ctx.moveTo(24, y + 16);
    ctx.lineTo(64, y - 12);
    ctx.lineTo(104, y + 16);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

let _kingswaySignTex = null;
function makeSignTexture(text) {
  if (text === "Kingsway" && _kingswaySignTex) return _kingswaySignTex;
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#161A18";
  ctx.fillRect(0, 0, 256, 64);
  ctx.strokeStyle = "#B59457";
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 248, 56);
  ctx.fillStyle = "#EAE6DC";
  ctx.font = "bold 34px Georgia, serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 128, 34);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  if (text === "Kingsway") _kingswaySignTex = tex;
  return tex;
}

// Shared low-poly prop geometries
const _leafGeo = new THREE.DodecahedronGeometry(0.24, 0);
const _bloomGeo = new THREE.IcosahedronGeometry(0.125, 0);
const _whiteMatForInst = new THREE.MeshLambertMaterial({ color: 0xffffff });
const _leafMatShared = stdMat(0x2d7a46, 0.82, 0.02);
const _stoneMatShared = stdMat(0xd4d0c5, 0.82, 0.05);
const _soilMatShared = stdMat(0x4a3222, 0.95, 0.02);

// --- ESTATE GARDEN PROPS (Instanced for low draw calls) ---

export function buildFlowerBed(width = 3.2, depth = 1.2, colors = [0xe11d48, 0xf59e0b, 0xa855f7]) {
  const g = new THREE.Group();

  const border = new THREE.Mesh(new THREE.BoxGeometry(width + 0.28, 0.24, depth + 0.28), _stoneMatShared);
  border.position.y = 0.10;
  border.receiveShadow = true;
  g.add(border);

  const soil = new THREE.Mesh(new THREE.BoxGeometry(width, 0.26, depth), _soilMatShared);
  soil.position.y = 0.12;
  g.add(soil);

  const cols = Math.max(3, Math.round(width * 2.0));
  const rows = Math.max(2, Math.round(depth * 1.8));
  const leafTs = [];
  const bloomTs = [];
  const bloomCols = [];
  let idx = 0;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const lx = -width * 0.42 + (cols > 1 ? (c / (cols - 1)) * width * 0.84 : 0);
      const lz = -depth * 0.34 + (rows > 1 ? (r / (rows - 1)) * depth * 0.68 : 0);
      const jx = Math.sin(idx * 3.1) * 0.07;
      const jz = Math.cos(idx * 2.7) * 0.06;
      leafTs.push({ x: lx + jx, y: 0.32, z: lz + jz, sx: 1, sy: 0.68, sz: 1 });
      bloomTs.push({ x: lx + jx, y: 0.48 + (idx % 2) * 0.05, z: lz + jz });
      bloomCols.push(colors[idx % colors.length]);
      idx++;
    }
  }
  g.add(makeInstanced(_leafGeo, _leafMatShared, leafTs));
  g.add(makeInstanced(_bloomGeo, _whiteMatForInst, bloomTs, bloomCols));
  return g;
}

const _potGeo = new THREE.CylinderGeometry(0.42, 0.32, 0.56, 10);
const _potRimGeo = new THREE.CylinderGeometry(0.47, 0.44, 0.10, 10);
const _topSphere1Geo = new THREE.SphereGeometry(0.48, 10, 8);
const _topSphere2Geo = new THREE.SphereGeometry(0.32, 10, 8);
const _accentDotGeo = new THREE.SphereGeometry(0.075, 6, 5);

export function buildTopiary(foliageColor = 0x266f40, accentFlower = 0xf43f5e) {
  const g = new THREE.Group();
  const hedgeMat = stdMat(foliageColor, 0.82, 0.02);

  const pot = new THREE.Mesh(_potGeo, _stoneMatShared);
  pot.position.y = 0.28;
  const potRim = new THREE.Mesh(_potRimGeo, _stoneMatShared);
  potRim.position.y = 0.56;
  const s1 = new THREE.Mesh(_topSphere1Geo, hedgeMat);
  s1.position.y = 0.94;
  const s2 = new THREE.Mesh(_topSphere2Geo, hedgeMat);
  s2.position.y = 1.56;
  g.add(pot, potRim, s1, s2);

  if (accentFlower) {
    const flMat = stdMat(accentFlower, 0.5, 0.05);
    const ts = [];
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      ts.push({ x: Math.cos(a) * 0.45, y: 0.95 + (i % 2) * 0.12, z: Math.sin(a) * 0.45 });
    }
    g.add(makeInstanced(_accentDotGeo, flMat, ts));
  }
  return g;
}

const _hedgeBallGeo = new THREE.SphereGeometry(0.42, 8, 6);

export function buildGardenHedge(length = 4.0, color = 0x1e5c35) {
  const g = new THREE.Group();
  const mat = stdMat(color, 0.86, 0.02);
  const body = new THREE.Mesh(new THREE.BoxGeometry(length, 0.82, 0.72), mat);
  body.position.y = 0.41;
  body.receiveShadow = true;
  g.add(body);

  const n = Math.max(3, Math.round(length * 1.4));
  const ts = [];
  for (let i = 0; i < n; i++) {
    const lx = -length * 0.44 + (i / (n - 1)) * length * 0.88;
    ts.push({ x: lx, y: 0.82, z: 0, sx: 1, sy: 0.58, sz: 0.88 });
  }
  g.add(makeInstanced(_hedgeBallGeo, mat, ts));
  return g;
}

export function buildGardenArch(span = 4.4, flowerColor = 0xe11d48) {
  const g = new THREE.Group();
  const marbleMat = stdMat(0xeae6dc, 0.55, 0.08);
  const ivyMat = stdMat(0x22683a, 0.82, 0.02);
  const flowerMat = stdMat(flowerColor, 0.5, 0.05);

  const half = span * 0.5;
  const colGeo = new THREE.BoxGeometry(0.44, 3.0, 0.44);
  const capGeo = new THREE.BoxGeometry(0.58, 0.24, 0.58);
  for (const s of [-1, 1]) {
    const col = new THREE.Mesh(colGeo, marbleMat);
    col.position.set(s * half, 1.5, 0);
    const cap = new THREE.Mesh(capGeo, marbleMat);
    cap.position.set(s * half, 3.05, 0);
    g.add(col, cap);
  }

  const arch = new THREE.Mesh(new THREE.TorusGeometry(half, 0.20, 8, 18, Math.PI), marbleMat);
  arch.position.set(0, 3.0, 0);
  g.add(arch);

  const leafTs = [];
  const flTs = [];
  for (let i = 0; i < 9; i++) {
    const a = (i / 8) * Math.PI;
    const ax = Math.cos(a) * half;
    const ay = 3.0 + Math.sin(a) * half;
    leafTs.push({ x: ax, y: ay + 0.06, z: (i % 2 === 0 ? 1 : -1) * 0.16 });
    if (i % 2 === 1) {
      flTs.push({ x: ax, y: ay + 0.12, z: (i % 2 === 0 ? -1 : 1) * 0.2 });
    }
  }
  g.add(makeInstanced(_leafGeo, ivyMat, leafTs));
  g.add(makeInstanced(_bloomGeo, flowerMat, flTs));
  return g;
}

// Flat Courtyard Blackcard University Crest Medallion
export function buildBlackcardMedallion(radius = 1.45) {
  const g = new THREE.Group();
  const brassMat = stdMat(0xb59457, 0.35, 0.72);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius + 0.10, 0.08, 28), brassMat);
  disc.position.y = 0.04;
  disc.receiveShadow = true;
  const crest = new THREE.Mesh(
    new THREE.CircleGeometry(radius * 0.88, 28),
    new THREE.MeshBasicMaterial({ map: getBlackcardCrestTexture(), transparent: true })
  );
  crest.rotation.x = -Math.PI / 2;
  crest.position.y = 0.085;
  g.add(disc, crest);
  return g;
}

// Keep buildKingswayMansion exported for compatibility (returns a lightweight facade group)
export function buildKingswayMansion() {
  const g = new THREE.Group();
  return g;
}


// --- Golden Boy statue: gold PBR + reflections + Blackcard crest on the book ---
let _goldEnvTex = null;
function goldEnvironmentTexture() {
  if (_goldEnvTex) return _goldEnvTex;
  const c = document.createElement("canvas");
  c.width = 512; c.height = 256;
  const ctx = c.getContext("2d");
  // Bright studio-like surround: pale sky, warm-white horizon band, soft golden floor.
  // Kept bright so flat faces (the medical bag, book edges) stay gold instead of mirroring dark ground.
  const grd = ctx.createLinearGradient(0, 0, 0, 256);
  grd.addColorStop(0.0, "#b9cbe0");
  grd.addColorStop(0.38, "#f4efe2");
  grd.addColorStop(0.50, "#fff6dc");
  grd.addColorStop(0.60, "#f1d59a");
  grd.addColorStop(0.80, "#c9a05a");
  grd.addColorStop(1.0, "#8a6a36");
  ctx.fillStyle = grd;
  ctx.fillRect(0, 0, 512, 256);
  // Soft bright highlight streaks so the gold catches long gleaming reflections
  const spots = [[70, 100, 40, "#ffffff"], [200, 90, 30, "#fffbe8"], [340, 104, 44, "#ffffff"], [450, 92, 28, "#fff8e0"], [256, 20, 70, "#ffffff"]];
  for (const [x, y, r, col] of spots) {
    const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, col);
    rg.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = rg;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  _goldEnvTex = tex;
  return tex;
}


// Book cover plane in GLB space (Y-up): fitted to the flat front cover of the sculpted book.
const BOOK_COVER = { cx: -0.10, cy: 0.19, cz: 0.3235, w: 0.40, h: 0.32, tiltX: -0.1595, tiltY: -0.0425 };

let _statueProto = null;
let _statueLoading = null;
const _statueSlots = [];

function prepareStatue(root) {
  // v1.4.1: the GLB carries its own baked antique-gold AO albedo + roughness maps,
  // buzz-cut hair, separate leather book with gilded pages and its own crest mesh.
  const env = goldEnvironmentTexture();
  let hasCrest = false;
  root.traverse((obj) => {
    if (obj.name === "bookCrest") hasCrest = true;
    if (!obj.isMesh) return;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const m of mats) {
      if (!m) continue;
      m.envMap = env;
      if (m.name === "bookLeather") {
        m.color.set(0x0c0c0e);
        m.roughness = 0.55;
        m.metalness = 0.05;
        m.envMapIntensity = 0.35;
      } else if (m.name === "bookCrest") {
        m.color.set(0xffd774);
        m.metalness = 0.9;
        m.roughness = 0.3;
        m.envMapIntensity = 1.4;
        m.alphaTest = 0.35;
        m.transparent = false;
        m.polygonOffset = true;
        m.polygonOffsetFactor = -2;
        m.side = THREE.DoubleSide;
      } else if (m.name === "bookPagesGold") {
        m.color.set(0xf0c24a);
        m.metalness = 0.95;
        m.roughness = 0.34;
        m.envMapIntensity = 1.0;
      } else if (m.name === "hairBronze") {
        m.metalness = 0.85;
        m.roughness = 1.0;
        m.envMapIntensity = 0.75;
      } else if (m.map) {
        // gold24k body: texture holds the bronze-shadow / 24k-highlight range
        m.color.set(0xffffff);
        m.metalness = 0.82;
        m.roughness = 1.0; // multiplied by the baked roughness map
        m.envMapIntensity = 0.95;
      } else {
        m.color.set(0xffc247);
        m.metalness = 0.9;
        m.roughness = 0.3;
        m.envMapIntensity = 1.1;
      }
      m.needsUpdate = true;
    }
    obj.castShadow = true;
    obj.receiveShadow = true;
  });
  if (hasCrest) return root;
  // Fallback (v1.4.0 GLB without a crest mesh): Gold Blackcard University crest plane
  const B = BOOK_COVER;
  const crest = new THREE.Mesh(
    new THREE.PlaneGeometry(0.25, 0.25),
    new THREE.MeshStandardMaterial({ map: getBlackcardCrestTexture(), transparent: true, alphaTest: 0.35, color: 0xffd774, roughness: 0.28, metalness: 0.95, envMap: env, envMapIntensity: 1.5, emissive: 0x6a4606, emissiveIntensity: 0.25, polygonOffset: true, polygonOffsetFactor: -2 })
  );
  crest.position.set(B.cx, B.cy - 0.005, B.cz);
  crest.lookAt(B.cx - B.tiltY, B.cy - 0.005 - B.tiltX, B.cz + 1);
  const n = new THREE.Vector3(-B.tiltY, -B.tiltX, 1).normalize();
  crest.position.addScaledVector(n, 0.006);
  crest.name = "bookCrest";
  root.add(crest);
  return root;
}

function placeStatueInSlot(slot) {
  if (!_statueProto) return;
  const inst = _statueProto.clone(true);
  // Normalize: feet at slot origin, ~2.9 world units tall, facing +Z
  const box = new THREE.Box3().setFromObject(inst);
  const size = new THREE.Vector3();
  box.getSize(size);
  const s = 2.9 / (size.y || 1);
  inst.scale.setScalar(s);
  const c = new THREE.Vector3();
  box.getCenter(c);
  inst.position.set(-c.x * s, -box.min.y * s, -c.z * s);
  slot.add(inst);
  slot.userData.goldenBoy = inst;
}

function loadGoldenBoyStatue(slot) {
  _statueSlots.push(slot);
  if (_statueProto) { placeStatueInSlot(slot); return; }
  if (!_statueLoading) {
    _statueLoading = new GLTFLoader().loadAsync("assets/tumnus-golden-boy.glb").then((gltf) => {
      _statueProto = prepareStatue(gltf.scene);
      for (const sl of _statueSlots) placeStatueInSlot(sl);
    }).catch((err) => { console.error("Golden Boy statue failed to load", err); });
  }
}

// --- ICONIC IAN TUMNUS STATUE FOUNTAIN (Centerpiece) ---
export function buildTumnusFountain(radius = 2.6) {
  const g = new THREE.Group();
  const stoneMat = stdMat(0xd6d2c7, 0.78, 0.06);
  const darkStoneMat = stdMat(0xa8a397, 0.84, 0.06);
  const waterMat = stdMat(0x0ea5e9, 0.12, 0.22, {
    emissive: 0x0284c7,
    emissiveIntensity: 0.62,
    transparent: true,
    opacity: 0.92,
  });
  const bronzeMat = stdMat(0x8e7d69, 0.56, 0.38);
  const scarfMat = stdMat(0x9e1f24, 0.68, 0.05);
  const umbMat = stdMat(0xeae6dc, 0.58, 0.08);

  // Outer basin rim
  const rim = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.28, 10, 28), stoneMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.42;
  rim.receiveShadow = true;
  g.add(rim);

  const basinWall = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius + 0.14, 0.46, 28), darkStoneMat);
  basinWall.position.y = 0.23;
  basinWall.receiveShadow = true;
  g.add(basinWall);

  // Shimmering animated water disc
  const water = new THREE.Mesh(new THREE.CylinderGeometry(radius - 0.14, radius - 0.14, 0.08, 28), waterMat);
  water.position.y = 0.39;
  water.userData.noBatch = true; // animated bob
  g.add(water);

  // Flower ring around basin base (single InstancedMesh!)
  const ringColors = [0xe11d48, 0xf59e0b, 0xa855f7, 0x38bdf8];
  const flTs = [];
  const flCols = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    flTs.push({ x: Math.cos(a) * (radius + 0.28), y: 0.16, z: Math.sin(a) * (radius + 0.28) });
    flCols.push(ringColors[i % ringColors.length]);
  }
  g.add(makeInstanced(_bloomGeo, _whiteMatForInst, flTs, flCols));

  // Center tiered pedestal
  const pedBase = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.88, 0.92, 16), stoneMat);
  pedBase.position.y = 0.65;
  pedBase.castShadow = true;
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 0.56, 0.26, 18), stoneMat);
  bowl.position.y = 1.18;
  const upperWater = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.06, 18), waterMat);
  upperWater.position.y = 1.30;
  const statuePlinth = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.54, 0.36, 14), darkStoneMat);
  statuePlinth.position.y = 1.48;
  g.add(pedBase, bowl, upperWater, statuePlinth);

  // --- 3D GOLDEN BOY TUMNUS STATUE (v1.4.0) ---
  // Mesh generated from Kyler's all-gold Mansion Tumnus Golden Boy image with
  // Hugging Face image-to-3D (tencent/Hunyuan3D-2), decimated to ~11.5k tris,
  // with 24k gold + matte black leather book materials baked into the GLB.
  const statueSlot = new THREE.Group();
  statueSlot.position.y = 1.66;
  statueSlot.userData.goldenBoy = null; // marks the slot so static batching leaves the PBR statue alone
  g.add(statueSlot);
  loadGoldenBoyStatue(statueSlot);


  // Animated water droplets (single InstancedMesh instead of 10 individual meshes!)
  const dropGeo = new THREE.SphereGeometry(0.06, 6, 5);
  const dropMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe });
  const dropCount = 10;
  const dropMesh = new THREE.InstancedMesh(dropGeo, dropMat, dropCount);
  dropMesh.userData.noBatch = true; // animated droplets
  const dropData = [];
  for (let i = 0; i < dropCount; i++) {
    dropData.push({ angle: (i / dropCount) * Math.PI * 2, phase: (i / dropCount) * Math.PI * 2 });
  }
  g.add(dropMesh);

  g.userData.update = g.userData.updateFountain = (time) => {
    water.position.y = 0.39 + Math.sin(time * 2.6) * 0.014;
    waterMat.emissiveIntensity = 0.54 + Math.sin(time * 3.1) * 0.12;
    for (let i = 0; i < dropCount; i++) {
      const dd = dropData[i];
      const p = (time * 1.4 + dd.phase) % 1;
      const r = 0.95 + p * (radius - 1.18);
      const y = 1.32 + Math.sin(p * Math.PI) * 0.34 - p * 0.92;
      _dummy.position.set(Math.cos(dd.angle) * r, y, Math.sin(dd.angle) * r);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.setScalar(1);
      _dummy.updateMatrix();
      dropMesh.setMatrixAt(i, _dummy.matrix);
    }
    dropMesh.instanceMatrix.needsUpdate = true;
  };

  return g;
}

// --- NARNIA-STYLE KINGSWAY LAMPPOST (for individual hole accents) ---
export function buildLamppost(withKingswaySign = false) {
  const g = new THREE.Group();
  const ironMat = stdMat(0x161a18, 0.45, 0.65);
  const glowMat = stdMat(0xffd275, 0.15, 0.05, { emissive: 0xffb336, emissiveIntensity: 1.4 });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.55, 8), ironMat);
  base.position.y = 0.275;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.10, 3.6, 8), ironMat);
  pole.position.y = 2.25;
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.06, 0.06), ironMat);
  bar.position.y = 3.82;
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.14, 0.48, 6), glowMat);
  glass.position.y = 4.24;
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.28, 6), ironMat);
  cap.position.y = 4.62;
  g.add(base, pole, bar, glass, cap);

  if (withKingswaySign) {
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 0.28, 0.05),
      new THREE.MeshBasicMaterial({ map: makeSignTexture("Kingsway") })
    );
    sign.position.set(-0.55, 3.35, 0);
    g.add(sign);
  }
  return g;
}

export function buildEstateTree(scale = 1.0) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 1.8, 7), stdMat(0x5a3e2b, 0.9, 0.02));
  trunk.position.y = 0.9;
  const foliage1 = new THREE.Mesh(new THREE.ConeGeometry(1.7, 3.4, 8), stdMat(0x23683f, 0.85, 0.02));
  foliage1.position.y = 3.1;
  const foliage2 = new THREE.Mesh(new THREE.ConeGeometry(1.3, 2.8, 8), stdMat(0x2e7f4d, 0.85, 0.02));
  foliage2.position.y = 4.9;
  g.add(trunk, foliage1, foliage2);
  g.scale.setScalar(scale);
  return g;
}

// ============================================================================
// GRAND HOLLOW-SQUARE KINGSWAY MANSION INNER COURTYARD (Instanced for 60 FPS!)
// Encloses all 12 holes (bounds X[-8.6,8.6] Z[-12.4,11.8]) inside a 44x44
// manicured garden courtyard surrounded on all 4 sides by classical colonnades.
// ============================================================================
export function buildWorldBackdrop(scene) {
  const g = new THREE.Group();
  g.name = "worldBackdrop";

  // --- Materials ---
  const lawnMat = stdMat(0x215836, 0.90, 0.02);
  const limestoneMat = stdMat(0xb8b4a8, 0.90, 0.03);
  const stuccoMat = stdMat(0xeae6dc, 0.72, 0.04);
  const trimMat = stdMat(0xdad4c6, 0.62, 0.06);
  const roofMat = stdMat(0x252d36, 0.80, 0.14);
  const darkIronMat = stdMat(0x161a18, 0.48, 0.62);
  const redDoorMat = stdMat(0x9e1f24, 0.42, 0.14);
  const brassMat = stdMat(0xb59457, 0.32, 0.78);
  const windowGlowMat = stdMat(0xffd27a, 0.22, 0.04, { emissive: 0xffa938, emissiveIntensity: 0.85 });
  const lampGlowMat = stdMat(0xffd882, 0.15, 0.05, { emissive: 0xffb336, emissiveIntensity: 1.45 });
  const hedgeMat = stdMat(0x183f28, 0.86, 0.02);
  const ivyMat = stdMat(0x1d5432, 0.86, 0.02);
  const pineMat = stdMat(0x1b5233, 0.88, 0.02);
  const trunkMat = stdMat(0x523927, 0.92, 0.02);

  // 1. Courtyard & outer estate lawn
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(180, 180), lawnMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.18;
  ground.receiveShadow = true;
  g.add(ground);

  // 2. Limestone courtyard perimeter promenade + cross walkways
  const R_IN = 22.0;    // Inner colonnade wall distance from (0,0)
  const WALK_R = 17.5;  // Limestone promenade center radius
  const walkGeoNS = new THREE.PlaneGeometry(38.5, 3.0);
  const walkGeoEW = new THREE.PlaneGeometry(3.0, 38.5);
  for (const s of [-1, 1]) {
    const wNS = new THREE.Mesh(walkGeoNS, limestoneMat);
    wNS.rotation.x = -Math.PI / 2;
    wNS.position.set(0, -0.16, s * WALK_R);
    wNS.receiveShadow = true;
    const wEW = new THREE.Mesh(walkGeoEW, limestoneMat);
    wEW.rotation.x = -Math.PI / 2;
    wEW.position.set(s * WALK_R, -0.16, 0);
    wEW.receiveShadow = true;
    g.add(wNS, wEW);
  }
  const crossNS = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 42), limestoneMat);
  crossNS.rotation.x = -Math.PI / 2;
  crossNS.position.set(0, -0.165, 0);
  const crossEW = new THREE.Mesh(new THREE.PlaneGeometry(42, 3.2), limestoneMat);
  crossEW.rotation.x = -Math.PI / 2;
  crossEW.position.set(0, -0.165, 0);
  g.add(crossNS, crossEW);

  // 3. Four Classical Mansion Wings forming a continuous Hollow Square
  // Each wing: inner face at +/- 22.0 (colonnade porch extends inward to +/- 19.6), body depth 7.5 (22..29.5)
  const WING_LEN = 45.0;
  const WING_H = 8.4;
  const WING_D = 7.5;
  const WALL_C = R_IN + WING_D * 0.5; // 25.75
  const PORCH_Z = R_IN - 2.2;         // 19.8 (where the colonnade columns stand)

  const wingWallGeo = new THREE.BoxGeometry(WING_LEN, WING_H, WING_D);
  const corniceGeo = new THREE.BoxGeometry(WING_LEN + 2.0, 0.55, WING_D + 3.2);
  const porchFloorGeo = new THREE.BoxGeometry(WING_LEN, 0.42, 2.8);
  const roofGeo = new THREE.BoxGeometry(WING_LEN + 1.4, 2.2, WING_D + 2.0);
  const roofTopGeo = new THREE.BoxGeometry(WING_LEN - 2.0, 1.35, WING_D - 1.6);

  // 4 wings: North (z=-), South (z=+), East (x=+), West (x=-)
  const wingSpecs = [
    { x: 0, z: -WALL_C, ry: 0, isNorth: true },
    { x: 0, z: WALL_C, ry: Math.PI, isNorth: false },
    { x: WALL_C, z: 0, ry: -Math.PI / 2, isNorth: false },
    { x: -WALL_C, z: 0, ry: Math.PI / 2, isNorth: false },
  ];

  const colShaftTs = [];
  const colBaseTs = [];
  const colCapTs = [];
  const winPaneTs = [];
  const winFrameTs = [];
  const ivyTs = [];
  const lampBaseTs = [];
  const lampPoleTs = [];
  const lampBarTs = [];
  const lampGlassTs = [];
  const lampCapTs = [];
  const hedgeTs = [];
  const topPotTs = [];
  const topS1Ts = [];
  const topS2Ts = [];
  const bedBorderTs = [];
  const bedSoilTs = [];
  const bedLeafTs = [];
  const bedBloomTs = [];
  const bedBloomCols = [];

  for (const w of wingSpecs) {
    const wg = new THREE.Group();
    wg.position.set(w.x, 0, w.z);
    wg.rotation.y = w.ry;

    // Main stucco wing body
    const body = new THREE.Mesh(wingWallGeo, stuccoMat);
    body.position.set(0, WING_H * 0.5, 0);
    body.receiveShadow = true;
    wg.add(body);

    // Colonnade porch floor (faces +Z in wing-local space = inward toward courtyard!)
    const pFloor = new THREE.Mesh(porchFloorGeo, trimMat);
    pFloor.position.set(0, 0.21, WING_D * 0.5 + 1.2);
    pFloor.receiveShadow = true;
    wg.add(pFloor);

    // Classical cornice overhanging the colonnade
    const cornice = new THREE.Mesh(corniceGeo, trimMat);
    cornice.position.set(0, WING_H + 0.24, 1.1);
    wg.add(cornice);

    // Stepped dark slate hipped roofline
    const roof1 = new THREE.Mesh(roofGeo, roofMat);
    roof1.position.set(0, WING_H + 1.55, 0.5);
    const roof2 = new THREE.Mesh(roofTopGeo, roofMat);
    roof2.position.set(0, WING_H + 3.25, 0.2);
    wg.add(roof1, roof2);

    // Iconic North Main Wing: Grand Portico, Crimson Red Double Doors & Limestone Steps
    if (w.isNorth) {
      // Triangular/stepped portico pediment
      const ped1 = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.9, 3.6), trimMat);
      ped1.position.set(0, WING_H + 0.95, WING_D * 0.5 + 1.2);
      const ped2 = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.95, 3.2), trimMat);
      ped2.position.set(0, WING_H + 1.85, WING_D * 0.5 + 1.1);
      const ped3 = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.85, 2.8), trimMat);
      ped3.position.set(0, WING_H + 2.7, WING_D * 0.5 + 1.0);
      wg.add(ped1, ped2, ped3);

      // Front steps descending into courtyard
      for (let st = 0; st < 3; st++) {
        const step = new THREE.Mesh(new THREE.BoxGeometry(6.8 + st * 0.6, 0.16, 0.55), trimMat);
        step.position.set(0, 0.34 - st * 0.14, WING_D * 0.5 + 2.75 + st * 0.5);
        wg.add(step);
      }

      // Crimson Red Double Front Doors
      const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(3.4, 4.1, 0.28), trimMat);
      doorFrame.position.set(0, 2.45, WING_D * 0.5 + 0.08);
      const doorL = new THREE.Mesh(new THREE.BoxGeometry(1.42, 3.72, 0.32), redDoorMat);
      doorL.position.set(-0.76, 2.30, WING_D * 0.5 + 0.14);
      const doorR = new THREE.Mesh(new THREE.BoxGeometry(1.42, 3.72, 0.32), redDoorMat);
      doorR.position.set(0.76, 2.30, WING_D * 0.5 + 0.14);
      const knobL = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), brassMat);
      knobL.position.set(-0.18, 2.15, WING_D * 0.5 + 0.34);
      const knobR = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), brassMat);
      knobR.position.set(0.18, 2.15, WING_D * 0.5 + 0.34);
      wg.add(doorFrame, doorL, doorR, knobL, knobR);

      // Warm entrance sconces flanking red double doors
      for (const s of [-1, 1]) {
        const sc = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.54, 0.22), lampGlowMat);
        sc.position.set(s * 2.25, 3.15, WING_D * 0.5 + 0.22);
        wg.add(sc);
      }

      // Prominent "Kingsway" street sign on right front lamppost
      const kSign = new THREE.Mesh(
        new THREE.BoxGeometry(1.45, 0.34, 0.06),
        new THREE.MeshBasicMaterial({ map: makeSignTexture("Kingsway") })
      );
      kSign.position.set(6.2, 3.35, WING_D * 0.5 + 4.4);
      wg.add(kSign);
    }

    g.add(wg);

    // Helper to convert wing-local (lx, ly, lz) -> world space
    const cosY = Math.cos(w.ry);
    const sinY = Math.sin(w.ry);
    const toWorld = (lx, ly, lz) => ({
      x: w.x + lx * cosY + lz * sinY,
      y: ly,
      z: w.z - lx * sinY + lz * cosY,
      ry: w.ry,
    });

    // Colonnade columns along the entire wing (12 columns per wing = 48 columns instanced!)
    const colXs = [-19.5, -16.0, -12.5, -9.0, -5.5, -2.5, 2.5, 5.5, 9.0, 12.5, 16.0, 19.5];
    for (const cx of colXs) {
      const pShaft = toWorld(cx, 4.35, WING_D * 0.5 + 2.15);
      colShaftTs.push(pShaft);
      colBaseTs.push(toWorld(cx, 0.52, WING_D * 0.5 + 2.15));
      colCapTs.push(toWorld(cx, 8.15, WING_D * 0.5 + 2.15));
    }

    // Glowing warm amber sunroom windows (ground + upper floor)
    const winXs = [-17.5, -14.0, -10.5, -7.0, -4.0, 4.0, 7.0, 10.5, 14.0, 17.5];
    for (const wx of winXs) {
      // Upper floor window
      winPaneTs.push(toWorld(wx, 6.25, WING_D * 0.5 + 0.08));
      winFrameTs.push(toWorld(wx, 6.25, WING_D * 0.5 + 0.04));
      // Ground floor window
      winPaneTs.push(toWorld(wx, 2.55, WING_D * 0.5 + 0.08));
      winFrameTs.push(toWorld(wx, 2.55, WING_D * 0.5 + 0.04));
    }
    if (!w.isNorth) {
      // Center arched/wide sunroom window on South/East/West wings
      winPaneTs.push(toWorld(0, 6.25, WING_D * 0.5 + 0.08));
      winFrameTs.push(toWorld(0, 6.25, WING_D * 0.5 + 0.04));
      winPaneTs.push(toWorld(0, 2.55, WING_D * 0.5 + 0.08));
      winFrameTs.push(toWorld(0, 2.55, WING_D * 0.5 + 0.04));
    } else {
      // Center upper window above red doors on North wing
      winPaneTs.push(toWorld(0, 6.25, WING_D * 0.5 + 0.08));
      winFrameTs.push(toWorld(0, 6.25, WING_D * 0.5 + 0.04));
    }

    // Climbing ivy clusters along the colonnade walls
    for (const ix of [-15.8, -8.8, 8.8, 15.8]) {
      for (let k = 0; k < 4; k++) {
        ivyTs.push({
          ...toWorld(ix + (k % 2 ? 0.35 : -0.35), 1.4 + k * 1.45, WING_D * 0.5 + 0.25),
          sx: 1.15, sy: 0.9, sz: 0.6,
        });
      }
    }

    // Narnia-style courtyard lampposts (3 per wing = 12 total)
    const lampXs = w.isNorth ? [-13.5, -6.8, 6.8, 13.5] : [-12.0, 0, 12.0];
    for (const lx of lampXs) {
      const lz = WING_D * 0.5 + 4.4;
      lampBaseTs.push(toWorld(lx, 0.275, lz));
      lampPoleTs.push(toWorld(lx, 2.25, lz));
      lampBarTs.push(toWorld(lx, 3.82, lz));
      lampGlassTs.push(toWorld(lx, 4.24, lz));
      lampCapTs.push(toWorld(lx, 4.62, lz));
    }

    // Manicured perimeter boxwood hedges & topiaries along the promenade
    for (const hx of [-14.0, -7.8, 7.8, 14.0]) {
      hedgeTs.push(toWorld(hx, 0.42, WING_D * 0.5 + 3.4));
    }
    for (const tx of [-17.2, -4.6, 4.6, 17.2]) {
      const tz = WING_D * 0.5 + 3.6;
      topPotTs.push(toWorld(tx, 0.28, tz));
      topS1Ts.push(toWorld(tx, 0.92, tz));
      topS2Ts.push(toWorld(tx, 1.52, tz));
    }

    // Perimeter courtyard flower beds
    const palette = w.isNorth
      ? [0x9e1f24, 0xf59e0b, 0x38bdf8]
      : [0xe11d48, 0xfacc15, 0xa855f7];
    for (const bx of [-10.8, 10.8]) {
      const bz = WING_D * 0.5 + 4.8;
      bedBorderTs.push(toWorld(bx, 0.08, bz));
      bedSoilTs.push(toWorld(bx, 0.11, bz));
      for (let bi = 0; bi < 6; bi++) {
        const off = -1.35 + (bi / 5) * 2.7;
        bedLeafTs.push({ ...toWorld(bx + off, 0.30, bz), sx: 1, sy: 0.7, sz: 1 });
        bedBloomTs.push(toWorld(bx + off, 0.46, bz));
        bedBloomCols.push(palette[bi % palette.length]);
      }
    }
  }

  // 4. Four Corner Pavilions (instanced: 2 draw calls)
  const cpTs = [], crTs = [];
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      cpTs.push({ x: sx * WALL_C, y: (WING_H + 1.2) * 0.5, z: sz * WALL_C });
      crTs.push({ x: sx * WALL_C, y: WING_H + 2.9, z: sz * WALL_C, ry: Math.PI / 4 });
    }
  }
  g.add(makeInstanced(new THREE.BoxGeometry(9.2, WING_H + 1.2, 9.2), stuccoMat, cpTs));
  g.add(makeInstanced(new THREE.ConeGeometry(7.2, 3.6, 4), roofMat, crTs));

  // Bake all instanced courtyard architecture & gardens (only ~18 draw calls total!)
  g.add(makeInstanced(new THREE.CylinderGeometry(0.32, 0.36, 7.6, 10), stuccoMat, colShaftTs));
  g.add(makeInstanced(new THREE.BoxGeometry(0.86, 0.36, 0.86), trimMat, colBaseTs));
  g.add(makeInstanced(new THREE.BoxGeometry(0.92, 0.34, 0.92), trimMat, colCapTs));

  g.add(makeInstanced(new THREE.BoxGeometry(1.75, 2.2, 0.14), windowGlowMat, winPaneTs));
  g.add(makeInstanced(new THREE.BoxGeometry(2.02, 2.48, 0.10), trimMat, winFrameTs));

  g.add(makeInstanced(new THREE.DodecahedronGeometry(0.56, 0), ivyMat, ivyTs));

  g.add(makeInstanced(new THREE.CylinderGeometry(0.16, 0.24, 0.55, 8), darkIronMat, lampBaseTs));
  g.add(makeInstanced(new THREE.CylinderGeometry(0.06, 0.10, 3.6, 8), darkIronMat, lampPoleTs));
  g.add(makeInstanced(new THREE.BoxGeometry(0.65, 0.06, 0.06), darkIronMat, lampBarTs));
  g.add(makeInstanced(new THREE.CylinderGeometry(0.22, 0.14, 0.48, 6), lampGlowMat, lampGlassTs));
  g.add(makeInstanced(new THREE.ConeGeometry(0.28, 0.28, 6), darkIronMat, lampCapTs));

  g.add(makeInstanced(new THREE.BoxGeometry(4.4, 0.84, 0.92), hedgeMat, hedgeTs));
  g.add(makeInstanced(_potGeo, _stoneMatShared, topPotTs));
  g.add(makeInstanced(_topSphere1Geo, hedgeMat, topS1Ts));
  g.add(makeInstanced(_topSphere2Geo, hedgeMat, topS2Ts));

  g.add(makeInstanced(new THREE.BoxGeometry(3.4, 0.22, 1.15), _stoneMatShared, bedBorderTs));
  g.add(makeInstanced(new THREE.BoxGeometry(3.15, 0.24, 0.92), _soilMatShared, bedSoilTs));
  g.add(makeInstanced(_leafGeo, _leafMatShared, bedLeafTs));
  g.add(makeInstanced(_bloomGeo, _whiteMatForInst, bedBloomTs, bedBloomCols));

  // 5. Outer estate pine trees rising behind the 4 wings (2 InstancedMeshes!)
  const treeTrunkTs = [];
  const treeConeTs = [];
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    const dist = 36 + (i % 3) * 6;
    const tx = Math.cos(a) * dist;
    const tz = Math.sin(a) * dist;
    const sc = 1.45 + (i % 4) * 0.32;
    treeTrunkTs.push({ x: tx, y: 1.8 * sc, z: tz, sx: sc, sy: sc, sz: sc });
    treeConeTs.push({ x: tx, y: 5.4 * sc, z: tz, sx: sc * 1.1, sy: sc * 1.35, sz: sc * 1.1 });
  }
  g.add(makeInstanced(new THREE.CylinderGeometry(0.28, 0.42, 3.6, 6), trunkMat, treeTrunkTs));
  g.add(makeInstanced(new THREE.ConeGeometry(2.6, 7.2, 7), pineMat, treeConeTs));

  // 6. Warm golden-twilight moon + soft stars
  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(4.6, 18, 14),
    new THREE.MeshBasicMaterial({ color: 0xfff1c9 })
  );
  moon.position.set(-42, 46, -70);
  g.add(moon);

  const starGeo = new THREE.BufferGeometry();
  const starPos = [];
  for (let i = 0; i < 120; i++) {
    const theta = (i * 2.39996) % (Math.PI * 2);
    const phi = 0.22 + ((i * 0.618) % 1) * 0.95;
    const r = 98;
    starPos.push(r * Math.sin(phi) * Math.cos(theta), r * Math.cos(phi) + 14, r * Math.sin(phi) * Math.sin(theta));
  }
  starGeo.setAttribute("position", new THREE.Float32BufferAttribute(starPos, 3));
  g.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xfff5d6, size: 0.55 })));

  scene.add(g);
  return g;
}


// Batched per-hole garden props: merges all flower beds, topiaries & hedges into <= 8 InstancedMeshes!
export function buildHoleGardenBatch(th) {
  const g = new THREE.Group();
  if (!th) return g;
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const borderTs = [], soilTs = [], leafTs = [], bloomTs = [], bloomCols = [];
  const potTs = [], s1Ts = [], s2Ts = [], hedgeBodyTs = [], hedgeTopTs = [];
  const fColors = th.flowerColors || [0xe11d48, 0xf59e0b, 0xa855f7];
  let idx = 0;

  for (const fb of th.flowerBeds || []) {
    const [bx, bz, w, d, ry = 0] = fb;
    borderTs.push({ x: bx, y: -0.04, z: bz, ry, sx: w + 0.28, sy: 0.24, sz: d + 0.28 });
    soilTs.push({ x: bx, y: -0.02, z: bz, ry, sx: w, sy: 0.26, sz: d });
    const cols = Math.max(3, Math.round(w * 2.0));
    const rows = Math.max(2, Math.round(d * 1.8));
    const cy = Math.cos(ry), sy = Math.sin(ry);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const lx = -w * 0.42 + (cols > 1 ? (c / (cols - 1)) * w * 0.84 : 0);
        const lz = -d * 0.34 + (rows > 1 ? (r / (rows - 1)) * d * 0.68 : 0);
        const wx = bx + lx * cy + lz * sy;
        const wz = bz - lx * sy + lz * cy;
        leafTs.push({ x: wx, y: 0.18, z: wz, sx: 1, sy: 0.68, sz: 1 });
        bloomTs.push({ x: wx, y: 0.34 + (idx % 2) * 0.05, z: wz });
        bloomCols.push(fColors[idx % fColors.length]);
        idx++;
      }
    }
  }

  for (const tp of th.topiaries || []) {
    const [tx, tz] = tp;
    potTs.push({ x: tx, y: 0.14, z: tz });
    s1Ts.push({ x: tx, y: 0.80, z: tz });
    s2Ts.push({ x: tx, y: 1.42, z: tz });
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      bloomTs.push({ x: tx + Math.cos(a) * 0.45, y: 0.81 + (i % 2) * 0.12, z: tz + Math.sin(a) * 0.45, sx: 0.7, sy: 0.7, sz: 0.7 });
      bloomCols.push(fColors[0]);
    }
  }

  for (const hg of th.hedges || []) {
    const [hx, hz, len, ry = 0] = hg;
    hedgeBodyTs.push({ x: hx, y: 0.27, z: hz, ry, sx: len, sy: 0.82, sz: 0.72 });
    const n = Math.max(3, Math.round(len * 1.4));
    const cy = Math.cos(ry), sy = Math.sin(ry);
    for (let i = 0; i < n; i++) {
      const lx = -len * 0.44 + (i / (n - 1)) * len * 0.88;
      hedgeTopTs.push({ x: hx + lx * cy, y: 0.68, z: hz - lx * sy, ry, sx: 1, sy: 0.58, sz: 0.88 });
    }
  }

  const hedgeMat = stdMat(th.hedgeColor || 0x1e5c35, 0.85, 0.02);
  if (borderTs.length) g.add(makeInstanced(unitBox, _stoneMatShared, borderTs));
  if (soilTs.length) g.add(makeInstanced(unitBox, _soilMatShared, soilTs));
  if (leafTs.length) g.add(makeInstanced(_leafGeo, _leafMatShared, leafTs));
  if (bloomTs.length) g.add(makeInstanced(_bloomGeo, _whiteMatForInst, bloomTs, bloomCols));
  if (potTs.length) g.add(makeInstanced(_potGeo, _stoneMatShared, potTs));
  if (s1Ts.length) g.add(makeInstanced(_topSphere1Geo, hedgeMat, s1Ts));
  if (s2Ts.length) g.add(makeInstanced(_topSphere2Geo, hedgeMat, s2Ts));
  if (hedgeBodyTs.length) g.add(makeInstanced(unitBox, hedgeMat, hedgeBodyTs));
  if (hedgeTopTs.length) g.add(makeInstanced(_hedgeBallGeo, hedgeMat, hedgeTopTs));
  return g;
}
