import * as THREE from "../vendor/three.module.min.js";

function stdMat(color, roughness = 0.7, metalness = 0.08, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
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

// Create a canvas texture for vibrant mowed estate putting green stripes
export function createTurfTexture() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d");
  const stripeW = 32;
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 === 0 ? "#34b064" : "#299853";
    ctx.fillRect(0, i * stripeW, 256, stripeW);
  }
  for (let i = 0; i < 900; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    ctx.fillStyle = Math.random() > 0.5 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.045)";
    ctx.fillRect(x, y, 2, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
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

function makeSignTexture(text) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#111827";
  ctx.fillRect(0, 0, 256, 64);
  ctx.strokeStyle = "#f4c542";
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 248, 56);
  ctx.fillStyle = "#f9fafb";
  ctx.font = "bold 34px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 128, 34);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// --- ESTATE GARDEN PROPS ---

// Vibrant flower bed with stone garden edging + blooming flowers (roses, lavender, marigolds, hydrangeas)
export function buildFlowerBed(width = 3.2, depth = 1.2, colors = [0xe11d48, 0xf59e0b, 0xa855f7]) {
  const g = new THREE.Group();
  const stoneMat = stdMat(0xcbd5e1, 0.82, 0.06);
  const soilMat = stdMat(0x4a3222, 0.95, 0.02);
  const leafMat = stdMat(0x2d7a46, 0.82, 0.02);

  // Stone edging border
  const border = new THREE.Mesh(new THREE.BoxGeometry(width + 0.28, 0.24, depth + 0.28), stoneMat);
  border.position.y = 0.10;
  border.receiveShadow = true;
  g.add(border);

  // Rich garden soil
  const soil = new THREE.Mesh(new THREE.BoxGeometry(width, 0.26, depth), soilMat);
  soil.position.y = 0.12;
  g.add(soil);

  // Lush leafy mounds + colorful flower clusters
  const cols = Math.max(3, Math.round(width * 2.1));
  const rows = Math.max(2, Math.round(depth * 1.8));
  const flowerMats = colors.map((c) => stdMat(c, 0.55, 0.05, { emissive: c, emissiveIntensity: 0.14 }));

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const fx = -width * 0.42 + (cols > 1 ? (c / (cols - 1)) * width * 0.84 : 0) + ((r % 2) * 0.12 - 0.06);
      const fz = -depth * 0.36 + (rows > 1 ? (r / (rows - 1)) * depth * 0.72 : 0);
      const bush = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 6), leafMat);
      bush.scale.set(1.1, 0.7, 1.1);
      bush.position.set(fx, 0.30, fz);
      g.add(bush);

      const bloom = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.14, 0),
        flowerMats[(r * cols + c) % flowerMats.length]
      );
      bloom.position.set(fx, 0.46 + ((c + r) % 2) * 0.06, fz);
      g.add(bloom);
    }
  }
  return g;
}

// Manicured rounded topiary shrub in a stone garden planter (inspired by Kingsway ref!)
export function buildTopiary(hedgeColor = 0x2f7d44, accentFlower = 0xf43f5e) {
  const g = new THREE.Group();
  const stoneMat = stdMat(0xcbd5e1, 0.8, 0.06);
  const foliageMat = stdMat(hedgeColor, 0.82, 0.02);
  const bloomMat = stdMat(accentFlower, 0.5, 0.05, { emissive: accentFlower, emissiveIntensity: 0.12 });

  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.32, 0.52, 10), stoneMat);
  pot.position.y = 0.26;
  pot.castShadow = true;
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.44, 0.10, 10), stoneMat);
  rim.position.y = 0.52;
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.55, 6), stdMat(0x5c3d28, 0.9));
  stem.position.y = 0.78;
  const orb1 = new THREE.Mesh(new THREE.SphereGeometry(0.46, 12, 10), foliageMat);
  orb1.position.y = 1.05;
  orb1.castShadow = true;
  const orb2 = new THREE.Mesh(new THREE.SphereGeometry(0.30, 10, 8), foliageMat);
  orb2.position.y = 1.62;
  orb2.castShadow = true;
  g.add(pot, rim, stem, orb1, orb2);

  // Subtle flower blossoms tucked into topiary
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    const fl = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 6), bloomMat);
    fl.position.set(Math.cos(a) * 0.42, 1.08 + (i % 2) * 0.12, Math.sin(a) * 0.42);
    g.add(fl);
  }
  return g;
}

// Manicured boxwood garden hedgerow segment
export function buildGardenHedge(length = 3.2, hedgeColor = 0x2c7440) {
  const g = new THREE.Group();
  const matH = stdMat(hedgeColor, 0.85, 0.02);
  const base = new THREE.Mesh(new THREE.BoxGeometry(length, 0.72, 0.76), matH);
  base.position.y = 0.36;
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);
  // Rounded sculpted top puffs
  const count = Math.max(2, Math.round(length * 1.4));
  for (let i = 0; i < count; i++) {
    const px = -length * 0.42 + (count > 1 ? (i / (count - 1)) * length * 0.84 : 0);
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), matH);
    puff.scale.set(1.05, 0.62, 0.95);
    puff.position.set(px, 0.68, 0);
    g.add(puff);
  }
  return g;
}

// Ivy-draped stone estate garden arch (frames holes & walkways beautifully!)
export function buildGardenArch(span = 4.6, flowerColor = 0xf43f5e) {
  const g = new THREE.Group();
  const stoneMat = stdMat(0xd4dce4, 0.78, 0.06);
  const ivyMat = stdMat(0x276b3b, 0.82, 0.02);
  const bloomMat = stdMat(flowerColor, 0.5, 0.05, { emissive: flowerColor, emissiveIntensity: 0.16 });
  const half = span * 0.5;

  for (const s of [-1, 1]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.55, 3.0, 0.55), stoneMat);
    pillar.position.set(s * half, 1.5, 0);
    pillar.castShadow = true;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.22, 0.72), stoneMat);
    cap.position.set(s * half, 3.05, 0);
    g.add(pillar, cap);
  }

  const arch = new THREE.Mesh(new THREE.TorusGeometry(half, 0.24, 10, 22, Math.PI), stoneMat);
  arch.position.set(0, 3.05, 0);
  arch.castShadow = true;
  g.add(arch);

  // Ivy & roses draped along the arch
  for (let i = 0; i <= 8; i++) {
    const a = (i / 8) * Math.PI;
    const ix = Math.cos(a) * half;
    const iy = 3.05 + Math.sin(a) * half;
    const leaf = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), ivyMat);
    leaf.position.set(ix, iy, (i % 2 === 0 ? 0.18 : -0.18));
    g.add(leaf);
    if (i % 2 === 1) {
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.11, 7, 7), bloomMat);
      fl.position.set(ix, iy + 0.12, 0.28);
      g.add(fl);
    }
  }
  return g;
}

// Embedded Courtyard Stone & Gold Blackcard Crest Medallion
export function buildBlackcardMedallion(radius = 1.9) {
  const g = new THREE.Group();
  const ring = new THREE.Mesh(
    new THREE.CylinderGeometry(radius + 0.16, radius + 0.24, 0.08, 32),
    stdMat(0xd4af37, 0.32, 0.78)
  );
  ring.position.y = 0.02;
  const disc = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, 0.09, 32),
    new THREE.MeshStandardMaterial({
      map: getBlackcardCrestTexture(),
      roughness: 0.45,
      metalness: 0.15,
    })
  );
  disc.position.y = 0.03;
  disc.rotation.y = -Math.PI / 2;
  g.add(ring, disc);
  return g;
}

// Stately BlackcardU Kingsway Mansion (white 4-column facade, red door, warm amber windows, lush garden beds, NO fences)
export function buildKingswayMansion() {
  const g = new THREE.Group();
  const wallMat = stdMat(0xedf1f5, 0.70, 0.05);
  const trimMat = stdMat(0xffffff, 0.52, 0.06);
  const roofMat = stdMat(0x2c3847, 0.78, 0.12);
  const doorMat = stdMat(0xc41e24, 0.42, 0.12);
  const winGlow = stdMat(0xffc966, 0.22, 0.05, { emissive: 0xffae38, emissiveIntensity: 0.95 });
  const frameMat = stdMat(0x475569, 0.6, 0.15);
  const stepMat = stdMat(0xb0b8c2, 0.85, 0.05);
  const ivyMat = stdMat(0x256f3c, 0.82, 0.02);
  const bushMat = stdMat(0x348248, 0.84, 0.02);

  // Main 2-story house body
  const mainBody = new THREE.Mesh(new THREE.BoxGeometry(15.5, 8.2, 8.2), wallMat);
  mainBody.position.set(0, 4.4, 0);
  mainBody.castShadow = true;
  mainBody.receiveShadow = true;
  g.add(mainBody);

  // Side wing (right)
  const wing = new THREE.Mesh(new THREE.BoxGeometry(4.4, 6.8, 6.6), wallMat);
  wing.position.set(9.4, 3.7, -0.5);
  wing.castShadow = true;
  g.add(wing);

  // Porch deck + foundation
  const foundation = new THREE.Mesh(new THREE.BoxGeometry(16.2, 0.9, 11.4), stepMat);
  foundation.position.set(0, 0.45, 1.3);
  foundation.receiveShadow = true;
  g.add(foundation);

  // Stone front steps leading up to the Red Door
  for (let i = 0; i < 4; i++) {
    const st = new THREE.Mesh(new THREE.BoxGeometry(4.2 + i * 0.25, 0.22, 0.6), stepMat);
    st.position.set(0, 0.78 - i * 0.22, 7.1 + i * 0.55);
    st.receiveShadow = true;
    g.add(st);
  }

  // Upper enclosed sunroom overhanging the 4 columns
  const sunroom = new THREE.Mesh(new THREE.BoxGeometry(15.8, 3.2, 3.2), wallMat);
  sunroom.position.set(0, 6.9, 5.2);
  sunroom.castShadow = true;
  g.add(sunroom);

  // Cornice & roofline
  const cornice = new THREE.Mesh(new THREE.BoxGeometry(16.6, 0.55, 11.8), trimMat);
  cornice.position.set(0, 8.65, 1.4);
  g.add(cornice);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(12.2, 2.2, 4), roofMat);
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1.06, 1.0, 0.78);
  roof.position.set(0, 9.9, 1.2);
  g.add(roof);

  // Central cupola on roof
  const cupola = new THREE.Mesh(new THREE.BoxGeometry(4.0, 1.15, 2.6), trimMat);
  cupola.position.set(0, 10.6, 1.2);
  const cupolaRoof = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.28, 3.0), roofMat);
  cupolaRoof.position.set(0, 11.3, 1.2);
  g.add(cupola, cupolaRoof);

  // Blackcard University Crest Plaque mounted proudly above the mansion porch!
  const plaque = new THREE.Mesh(
    new THREE.CircleGeometry(1.15, 28),
    new THREE.MeshBasicMaterial({ map: getBlackcardCrestTexture(), transparent: true })
  );
  plaque.position.set(0, 9.0, 7.38);
  g.add(plaque);

  // 4 Iconic Tall White Columns
  const colXs = [-6.4, -2.35, 2.35, 6.4];
  for (const cx of colXs) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.44, 5.6, 16), trimMat);
    col.position.set(cx, 3.6, 6.4);
    col.castShadow = true;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.32, 1.05), trimMat);
    cap.position.set(cx, 6.45, 6.4);
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.36, 1.05), trimMat);
    base.position.set(cx, 1.05, 6.4);
    g.add(col, cap, base);
  }

  // Iconic Red Front Door + porch lanterns
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(2.3, 3.3, 0.28), trimMat);
  doorFrame.position.set(0, 2.55, 4.15);
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.75, 2.95, 0.32), doorMat);
  door.position.set(0, 2.42, 4.20);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), stdMat(0xf4c542, 0.25, 0.85));
  knob.position.set(0.62, 2.25, 4.40);
  g.add(doorFrame, door, knob);

  for (const s of [-1, 1]) {
    const lantern = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.42, 0.24), winGlow);
    lantern.position.set(s * 1.48, 3.15, 4.35);
    g.add(lantern);
  }

  // Warm glowing amber multi-pane upper sunroom windows
  for (const wx of [-4.4, -0.8, 0.8, 4.4]) {
    const w = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.95, 0.16), winGlow);
    w.position.set(wx, 6.85, 6.82);
    g.add(w);
    const mV = new THREE.Mesh(new THREE.BoxGeometry(0.10, 1.98, 0.20), frameMat);
    mV.position.set(wx, 6.85, 6.84);
    const mH = new THREE.Mesh(new THREE.BoxGeometry(2.54, 0.10, 0.20), frameMat);
    mH.position.set(wx, 6.85, 6.84);
    g.add(mV, mH);
  }

  // Ground-floor glowing windows
  for (const wx of [-4.3, 4.3]) {
    const w = new THREE.Mesh(new THREE.BoxGeometry(1.9, 2.1, 0.16), winGlow);
    w.position.set(wx, 2.75, 4.18);
    g.add(w);
  }
  for (const wy of [2.6, 5.2]) {
    const w = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.65, 0.16), winGlow);
    w.position.set(9.4, wy, 2.86);
    g.add(w);
  }

  // Climbing green ivy on right side
  const ivyClusters = [
    [7.5, 2.2, 4.2, 0.9], [7.8, 3.4, 4.1, 1.0], [8.2, 4.7, 3.6, 0.95],
    [8.8, 5.6, 3.0, 0.85], [7.4, 4.5, 4.1, 0.75], [9.9, 4.3, 2.9, 0.8]
  ];
  for (const [ix, iy, iz, ir] of ivyClusters) {
    const iv = new THREE.Mesh(new THREE.DodecahedronGeometry(ir, 1), ivyMat);
    iv.position.set(ix, iy, iz);
    iv.scale.set(1.1, 0.9, 0.5);
    g.add(iv);
  }

  // Sculpted rounded boxwood bushes & vibrant rose/hydrangea beds framing the front steps!
  const bushes = [
    [-4.2, 0.8, 7.6, 0.95], [-5.5, 0.7, 8.0, 0.85], [-3.2, 0.7, 8.4, 0.78],
    [4.2, 0.8, 7.6, 0.95], [5.5, 0.7, 8.0, 0.85], [3.2, 0.7, 8.4, 0.78],
    [-6.9, 0.75, 7.2, 0.9], [6.9, 0.75, 7.2, 0.9],
  ];
  for (const [bx, by, bz, br] of bushes) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(br, 12, 10), bushMat);
    b.scale.set(1.15, 0.85, 1.05);
    b.position.set(bx, by, bz);
    b.castShadow = true;
    g.add(b);
  }

  // Estate garden flower beds flanking the mansion front steps
  const bedL = buildFlowerBed(4.4, 1.3, [0xe11d48, 0xf59e0b, 0xec4899]);
  bedL.position.set(-5.2, 0, 9.6);
  const bedR = buildFlowerBed(4.4, 1.3, [0xa855f7, 0x38bdf8, 0xf43f5e]);
  bedR.position.set(5.2, 0, 9.6);
  g.add(bedL, bedR);

  return g;
}

// Iconic Ian Tumnus Statue Fountain (stone basin + shimmering water + faun with red scarf, parcel & umbrella)
export function buildTumnusFountain(radius = 2.6) {
  const g = new THREE.Group();
  const stoneMat = stdMat(0xcbd5e1, 0.76, 0.08);
  const darkStone = stdMat(0x94a3b8, 0.80, 0.08);
  const bronzeMat = stdMat(0xb5a78f, 0.46, 0.35);
  const scarfMat = stdMat(0xc81e1e, 0.52, 0.08);
  const parcelMat = stdMat(0xa17040, 0.74, 0.04);
  const umbrellaMat = stdMat(0xe5e7eb, 0.62, 0.08);
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    emissive: 0x0369a1,
    emissiveIntensity: 0.72,
    roughness: 0.12,
    metalness: 0.25,
    transparent: true,
    opacity: 0.92,
  });

  const rim = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.28, 12, 28), stoneMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.52;
  rim.castShadow = true;
  rim.receiveShadow = true;
  g.add(rim);

  const basinWall = new THREE.Mesh(new THREE.CylinderGeometry(radius + 0.15, radius + 0.28, 0.55, 24), darkStone);
  basinWall.position.y = 0.27;
  basinWall.receiveShadow = true;
  g.add(basinWall);

  const water = new THREE.Mesh(new THREE.CylinderGeometry(radius - 0.08, radius - 0.08, 0.08, 24), waterMat);
  water.position.y = 0.46;
  g.add(water);

  // Garden flower ring tucked around fountain base
  const petalColors = [0xf43f5e, 0xa855f7, 0xf59e0b, 0x38bdf8];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const fl = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.14, 0),
      stdMat(petalColors[i % petalColors.length], 0.55, 0.04)
    );
    fl.position.set(Math.cos(a) * (radius + 0.28), 0.16, Math.sin(a) * (radius + 0.28));
    g.add(fl);
  }

  // Central carved pedestal
  const pedBase = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.98, 0.95, 14), stoneMat);
  pedBase.position.y = 0.72;
  const pedBowl = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 0.55, 0.36, 16), stoneMat);
  pedBowl.position.y = 1.32;
  const pedTop = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.68, 0.45, 14), darkStone);
  pedTop.position.y = 1.68;
  g.add(pedBase, pedBowl, pedTop);

  // Sculpted Ian Tumnus Faun Statue atop pedestal!
  const statue = new THREE.Group();
  statue.position.y = 1.90;

  const furStone = stdMat(0x96826a, 0.72, 0.22);
  for (const s of [-1, 1]) {
    const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.10, 0.14, 8), darkStone);
    hoof.position.set(s * 0.13, 0.07, 0.02);
    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.07, 0.42, 8), furStone);
    shin.position.set(s * 0.13, 0.34, -0.02);
    shin.rotation.x = 0.18;
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.44, 10), furStone);
    thigh.position.set(s * 0.14, 0.70, 0.03);
    thigh.rotation.x = -0.14;
    statue.add(hoof, shin, thigh);
  }

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.20, 0.62, 12), bronzeMat);
  torso.position.y = 1.18;
  statue.add(torso);

  const lArm = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.50, 8), bronzeMat);
  lArm.position.set(-0.28, 1.18, 0.12);
  lArm.rotation.z = 0.42;
  lArm.rotation.x = -0.35;
  const rArm = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.50, 8), bronzeMat);
  rArm.position.set(0.26, 1.15, 0.10);
  rArm.rotation.z = -0.25;
  rArm.rotation.x = -0.45;
  statue.add(lArm, rArm);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 14, 12), bronzeMat);
  head.position.set(0, 1.66, 0.03);
  statue.add(head);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.198, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.48), darkStone);
  hair.position.set(0, 1.69, 0.02);
  statue.add(hair);

  // Iconic Red Scarf
  const scarfNeck = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.06, 8, 16), scarfMat);
  scarfNeck.rotation.x = Math.PI / 2;
  scarfNeck.position.set(0, 1.48, 0.03);
  const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.85, 0.06), scarfMat);
  scarfTail.position.set(-0.15, 1.06, 0.18);
  scarfTail.rotation.z = 0.08;
  statue.add(scarfNeck, scarfTail);

  // Brown twine-tied parcel
  const parcel = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.28, 0.14), parcelMat);
  parcel.position.set(0.06, 1.06, 0.25);
  parcel.rotation.z = -0.08;
  const twineH = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.03, 0.16), stdMat(0xe7e5e4, 0.8));
  twineH.position.copy(parcel.position);
  twineH.rotation.copy(parcel.rotation);
  const twineV = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.30, 0.16), stdMat(0xe7e5e4, 0.8));
  twineV.position.copy(parcel.position);
  twineV.rotation.copy(parcel.rotation);
  statue.add(parcel, twineH, twineV);

  // Signature Umbrella angled up-left!
  const umbGroup = new THREE.Group();
  umbGroup.position.set(-0.36, 1.45, 0.12);
  umbGroup.rotation.z = 0.62;
  const umbPole = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.15, 8), darkStone);
  const umbCanopy = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.42, 10), umbrellaMat);
  umbCanopy.position.y = 0.42;
  umbGroup.add(umbPole, umbCanopy);
  statue.add(umbGroup);

  g.add(statue);

  // Animated water jet droplets around the pedestal
  const drops = [];
  const dropGeo = new THREE.SphereGeometry(0.065, 6, 6);
  const dropMat = new THREE.MeshBasicMaterial({ color: 0xcffafe, transparent: true, opacity: 0.88 });
  for (let i = 0; i < 16; i++) {
    const d = new THREE.Mesh(dropGeo, dropMat);
    const angle = (i / 8) * Math.PI * 2;
    d.userData = { angle, phase: (i % 8) / 8 + (i >= 8 ? 0.5 : 0) };
    g.add(d);
    drops.push(d);
  }

  g.userData.update = (t) => {
    water.position.y = 0.46 + Math.sin(t * 2.6) * 0.018;
    for (const d of drops) {
      const p = (t * 0.9 + d.userData.phase) % 1;
      const r = 0.52 + p * (radius - 0.85);
      const y = 1.42 + Math.sin(p * Math.PI) * 0.72 - p * 0.92;
      d.position.set(Math.cos(d.userData.angle) * r, y, Math.sin(d.userData.angle) * r);
      const sc = Math.sin(p * Math.PI);
      d.scale.setScalar(Math.max(0.2, sc));
    }
  };

  return g;
}

// Narnia-style warm lamppost (optional "Kingsway" sign)
export function buildLamppost(withKingswaySign = false) {
  const g = new THREE.Group();
  const ironMat = stdMat(0x181c22, 0.45, 0.65);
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

// Lush estate garden tree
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

// Build golden-twilight enchanted estate garden backdrop (rich & readable, NO fences!)
export function buildWorldBackdrop(scene) {
  const g = new THREE.Group();

  // Lush open estate garden lawn (NO fences!)
  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(145, 48),
    stdMat(0x245d3a, 0.90, 0.02)
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.18;
  ground.receiveShadow = true;
  g.add(ground);

  // Crushed-limestone circular garden promenade + cross walkways
  const limestoneMat = stdMat(0xa8aeb6, 0.92, 0.02);
  const pathRing = new THREE.Mesh(new THREE.RingGeometry(15.2, 19.5, 44), limestoneMat);
  pathRing.rotation.x = -Math.PI / 2;
  pathRing.position.y = -0.16;
  g.add(pathRing);

  const walk1 = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 48), limestoneMat);
  walk1.rotation.x = -Math.PI / 2;
  walk1.position.set(0, -0.165, -2);
  const walk2 = new THREE.Mesh(new THREE.PlaneGeometry(46, 3.4), limestoneMat);
  walk2.rotation.x = -Math.PI / 2;
  walk2.position.set(0, -0.165, -2);
  g.add(walk1, walk2);

  // Warm golden-twilight crescent/full moon + soft stars
  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(4.4, 20, 16),
    new THREE.MeshBasicMaterial({ color: 0xfff1c9 })
  );
  moon.position.set(-40, 44, -68);
  g.add(moon);

  const starGeo = new THREE.BufferGeometry();
  const starPos = [];
  for (let i = 0; i < 140; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI * 0.36;
    const r = 95;
    starPos.push(
      Math.sin(phi) * Math.cos(theta) * r,
      Math.cos(phi) * r * 0.65 + 16,
      Math.sin(phi) * Math.sin(theta) * r
    );
  }
  starGeo.setAttribute("position", new THREE.Float32BufferAttribute(starPos, 3));
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xfef3c7, size: 0.5, transparent: true, opacity: 0.68 }));
  g.add(stars);

  // Perimeter estate trees & distant flower clusters (open grounds, NO fences)
  const treeCoords = [
    [-28, -26, 1.3], [28, -26, 1.25], [-34, -8, 1.15], [34, -6, 1.2],
    [-30, 18, 1.1], [30, 20, 1.3], [-18, -34, 1.4], [18, -34, 1.35],
    [-24, 30, 1.1], [24, 30, 1.2], [0, 36, 1.15]
  ];
  for (const [tx, tz, sc] of treeCoords) {
    const tr = buildEstateTree(sc);
    tr.position.set(tx, -0.18, tz);
    g.add(tr);
  }

  scene.add(g);
  return g;
}
