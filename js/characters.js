import * as THREE from "../vendor/three.module.min.js";

export const CHARACTERS = [
  {
    id: "penguin",
    name: "Penguin",
    tagline: "Classic Tuxedo Putter",
    accent: 0x38bdf8,
    accentHex: "#38bdf8",
    putterColor: 0xdbeafe,
  },
  {
    id: "cool-penguin",
    name: "Cool Penguin",
    tagline: "Ray-Bans & Ice-Cold Nerves",
    accent: 0x22d3ee,
    accentHex: "#22d3ee",
    putterColor: 0x1e293b,
  },
  {
    id: "vampire",
    name: "Stefan Aarnio",
    tagline: "Vampire of Kingsway",
    accent: 0xef4444,
    accentHex: "#ef4444",
    putterColor: 0x991b1b,
  },
  {
    id: "johnny",
    name: "Carpenter Johnny",
    tagline: "Hammer-Putter Legend",
    accent: 0xf97316,
    accentHex: "#f97316",
    putterColor: 0x92400e,
  },
  {
    id: "piledriver",
    name: "Mr. Piledriver",
    tagline: "Heavy-Hitting Powerhouse",
    accent: 0xfacc15,
    accentHex: "#facc15",
    putterColor: 0xca8a04,
  },
  {
    id: "turtle",
    name: "The Turtle",
    tagline: "Upright in a Sharp Suit",
    accent: 0x22c55e,
    accentHex: "#22c55e",
    putterColor: 0x15803d,
  },
  {
    id: "lyin-ryan",
    name: "The Lyin' Ryan",
    tagline: "Courageous Oz Lion",
    accent: 0xf59e0b,
    accentHex: "#f59e0b",
    putterColor: 0xd97706,
  },
  {
    id: "twin-turtle",
    name: "The Twin Turtle",
    tagline: "Rainbow Scarf Putter",
    accent: 0xec4899,
    accentHex: "#ec4899",
    putterColor: 0xdb2777,
  },
];

const RAINBOW = [0xe11d2e, 0xf97316, 0xfacc15, 0x22c55e, 0x2563eb, 0x8b5cf6];

// Bold rainbow scarf wrapped around the neck with two striped hanging tails down the front.
function addRainbowScarf(root) {
  const scarf = new THREE.Group();
  const stripeH = 0.034;
  const nStripes = RAINBOW.length;
  const baseY = 1.055;
  for (let i = 0; i < nStripes; i++) {
    const ring = new THREE.Mesh(
      new THREE.CylinderGeometry(0.128, 0.132, stripeH * 0.98, 16, 1, true),
      mat(RAINBOW[i], 0.62, 0.03, { side: THREE.DoubleSide })
    );
    ring.position.set(0, baseY + i * stripeH + stripeH * 0.5, 0.05);
    ring.scale.set(1.0, 1.0, 1.12);
    scarf.add(ring);
  }
  // Chunky rolled knot at the front
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.062, 10, 8), mat(RAINBOW[5], 0.6, 0.03));
  knot.position.set(0.01, 1.13, 0.2);
  knot.scale.set(1.25, 0.95, 0.8);
  scarf.add(knot);

  // Two striped hanging tails: front-left and front-right/side
  const tails = [
    { x: -0.055, z: 0.215, lean: -0.07, rot: -0.12 },
    { x: 0.075, z: 0.21, lean: 0.05, rot: 0.18 },
  ];
  tails.forEach((t, ti) => {
    const segH = 0.058;
    for (let i = 0; i < nStripes; i++) {
      const col = RAINBOW[(i + ti * 3) % nStripes];
      const seg = new THREE.Mesh(new THREE.BoxGeometry(0.078, segH * 0.98, 0.03), mat(col, 0.62, 0.03));
      const y = 1.10 - i * segH;
      seg.position.set(t.x + t.lean * i * segH * 6, y, t.z + 0.012 * Math.sin(i * 0.9));
      seg.rotation.z = t.rot;
      scarf.add(seg);
    }
    // Fringe tip
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.014, 0.03), mat(0xfbf7ee, 0.7, 0.02));
    tip.position.set(t.x + t.lean * (nStripes - 0.3) * segH * 6, 1.10 - nStripes * segH + 0.004, t.z + 0.012 * Math.sin((nStripes - 1) * 0.9));
    tip.rotation.z = t.rot;
    scarf.add(tip);
  });
  root.add(scarf);
}

// Oversized flamboyant bright magenta/gold-rimmed retro cat-eye shades.
function addCatEyeShades(head) {
  const g = new THREE.Group();
  const frameMat = mat(0xf2c14e, 0.28, 0.75);
  const lensMat = mat(0xe0218a, 0.18, 0.25, { transparent: true, opacity: 0.9, emissive: 0x9d0f5c, emissiveIntensity: 0.35 });
  const lensShape = new THREE.Shape();
  lensShape.moveTo(-0.082, -0.028);
  lensShape.quadraticCurveTo(-0.09, 0.04, -0.05, 0.046);
  lensShape.lineTo(0.05, 0.05);
  lensShape.quadraticCurveTo(0.1, 0.07, 0.104, 0.03);
  lensShape.quadraticCurveTo(0.096, -0.04, 0.03, -0.052);
  lensShape.quadraticCurveTo(-0.05, -0.06, -0.082, -0.028);
  const lensGeo = new THREE.ExtrudeGeometry(lensShape, { depth: 0.012, bevelEnabled: false });
  const rimGeo = new THREE.ExtrudeGeometry(lensShape, { depth: 0.008, bevelEnabled: false });
  for (const s of [-1, 1]) {
    const rim = new THREE.Mesh(rimGeo, frameMat);
    rim.scale.set(s * 1.16, 1.2, 1);
    rim.position.set(s * 0.1, 0.04, 0.2);
    const lens = new THREE.Mesh(lensGeo, lensMat);
    lens.scale.set(s, 1, 1);
    lens.position.set(s * 0.1, 0.04, 0.207);
    g.add(rim, lens);
    // Upswept cat-eye wing tip
    const wing = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.06, 4), frameMat);
    wing.position.set(s * 0.222, 0.088, 0.196);
    wing.rotation.z = s * -0.85;
    g.add(wing);
    // Temple arm back to the side of the head
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.014, 0.2), frameMat);
    arm.position.set(s * 0.2, 0.052, 0.1);
    arm.rotation.y = s * 0.12;
    g.add(arm);
  }
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.014, 0.012), frameMat);
  bridge.position.set(0, 0.058, 0.212);
  g.add(bridge);
  head.add(g);
}

function mat(color, roughness = 0.55, metalness = 0.08, extras = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extras });
}

function addPutter(parent, charId, putterId = "standard") {
  const g = new THREE.Group();
  let shaftColor = 0xd4d4d8;
  let headColor = 0xe4e4e7;
  let metal = 0.72;
  if (putterId === "gold") {
    shaftColor = 0xf4c542;
    headColor = 0xf59e0b;
    metal = 0.88;
  } else if (putterId === "obsidian") {
    shaftColor = 0x1e293b;
    headColor = 0x0f172a;
    metal = 0.8;
  } else if (putterId === "royal") {
    shaftColor = 0xd4af37;
    headColor = 0x10b981;
    metal = 0.78;
  }

  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.24, 8), mat(0x18181b, 0.85, 0.05));
  grip.position.y = 0.86;
  g.add(grip);

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.82, 8), mat(shaftColor, 0.3, metal));
  shaft.position.y = 0.44;
  g.add(shaft);

  if (charId === "johnny" && putterId === "standard") {
    // Carpenter Johnny's iconic hammer putter!
    const hWood = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.84, 8), mat(0xb45309, 0.7, 0.05));
    hWood.position.y = 0.45;
    g.add(hWood);
    const hHead = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.095, 0.095), mat(0x9ca3af, 0.35, 0.8));
    hHead.position.set(0.03, 0.05, 0);
    g.add(hHead);
    const claw = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.06, 0.075), mat(0x6b7280, 0.35, 0.8));
    claw.position.set(-0.09, 0.07, 0);
    claw.rotation.z = 0.35;
    g.add(claw);
  } else {
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.07, 0.09), mat(headColor, 0.28, metal));
    head.position.set(0.07, 0.04, 0);
    g.add(head);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.074, 0.094), mat(0xf4c542, 0.3, 0.85));
    stripe.position.set(0.07, 0.04, 0);
    g.add(stripe);
  }

  // v1.4.1: Johnny's hammer head lives in its own group so it can be turned 180 deg
  // around the shaft when the golfer stands on the other side of the ball, keeping
  // the flat striking face (+X end of the head) pointed toward the hole.
  if (charId === "johnny" && putterId === "standard") {
    const hg = new THREE.Group();
    hg.name = "hammerHead";
    for (const c of [...g.children]) {
      if (c.geometry && c.geometry.type === "BoxGeometry") hg.add(c);
    }
    g.add(hg);
    g.userData.hammerHead = hg;
  }

  // v1.4.1: rotate the head 90 deg around the shaft so the blade runs heel-to-toe
  // across the stance (local Z, toward/away from the golfer) and its flat striking
  // face points along local X, i.e. square to the ball along the putt line.
  // Johnny's hammer strikes with the flat end of its head, which already lies on X.
  if (!(charId === "johnny" && putterId === "standard")) {
    for (const c of g.children) {
      if (c.geometry && c.geometry.type === "BoxGeometry") c.rotation.y += Math.PI / 2;
    }
  }

  g.position.set(0.36, 0, 0.14);
  g.rotation.z = -0.18;
  parent.add(g);
  return g;
}

function addRayBans(headGroup, y = 0.03, z = 0.21, scale = 1.0) {
  const sg = new THREE.Group();
  const frameMat = mat(0x09090b, 0.2, 0.25);
  const lensMat = mat(0x0f172a, 0.08, 0.7, { emissive: 0x0ea5e9, emissiveIntensity: 0.14 });
  const pinMat = mat(0xf8fafc, 0.2, 0.8);

  // Wayfarer chunky frames
  const lFrame = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.095, 0.035), frameMat);
  lFrame.position.set(-0.09, 0, 0);
  const rFrame = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.095, 0.035), frameMat);
  rFrame.position.set(0.09, 0, 0);
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.032, 0.03), frameMat);
  bridge.position.set(0, 0.02, 0);
  const lLens = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.068, 0.038), lensMat);
  lLens.position.set(-0.09, -0.004, 0.004);
  const rLens = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.068, 0.038), lensMat);
  rLens.position.set(0.09, -0.004, 0.004);
  // Iconic silver corner rivets
  const lPin = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.012, 0.042), pinMat);
  lPin.position.set(-0.155, 0.028, 0.003);
  const rPin = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.012, 0.042), pinMat);
  rPin.position.set(0.155, 0.028, 0.003);
  // Arms
  const lArm = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.028, 0.20), frameMat);
  lArm.position.set(-0.165, 0.02, -0.10);
  const rArm = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.028, 0.20), frameMat);
  rArm.position.set(0.165, 0.02, -0.10);

  sg.add(lFrame, rFrame, bridge, lLens, rLens, lPin, rPin, lArm, rArm);
  sg.position.set(0, y, z);
  sg.scale.setScalar(scale);
  headGroup.add(sg);
}

function buildPenguinBase(withRayBans) {
  const root = new THREE.Group();
  const blackMat = mat(0x141820, 0.5, 0.08);
  const whiteMat = mat(0xf8fafc, 0.55, 0.04);
  const orangeMat = mat(0xf97316, 0.45, 0.08);

  // Feet
  for (const s of [-1, 1]) {
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.24), orangeMat);
    foot.position.set(s * 0.13, 0.03, 0.05);
    root.add(foot);
  }
  // Plump tuxedo body
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.34, 18, 16), blackMat);
  body.scale.set(1.0, 1.32, 0.92);
  body.position.y = 0.52;
  root.add(body);

  // White belly
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 14), whiteMat);
  belly.scale.set(0.92, 1.24, 0.62);
  belly.position.set(0, 0.49, 0.15);
  root.add(belly);

  // Bowtie (classic mansion touch)
  const tieMat = mat(withRayBans ? 0x06b6d4 : 0xdc2626, 0.45, 0.1);
  const bowL = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.09, 4), tieMat);
  bowL.rotation.z = -Math.PI / 2;
  bowL.position.set(-0.045, 0.85, 0.27);
  const bowR = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.09, 4), tieMat);
  bowR.rotation.z = Math.PI / 2;
  bowR.position.set(0.045, 0.85, 0.27);
  root.add(bowL, bowR);

  // Flippers
  for (const s of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 10), blackMat);
    wing.scale.set(0.45, 2.2, 0.9);
    wing.position.set(s * 0.34, 0.58, 0.02);
    wing.rotation.z = s * 0.28;
    root.add(wing);
  }

  // Head
  const head = new THREE.Group();
  head.position.set(0, 1.04, 0.02);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 14), blackMat);
  head.add(skull);
  const cheekL = new THREE.Mesh(new THREE.SphereGeometry(0.088, 10, 10), whiteMat);
  cheekL.scale.set(1.0, 0.92, 0.55);
  cheekL.position.set(-0.085, -0.04, 0.195);
  const cheekR = new THREE.Mesh(new THREE.SphereGeometry(0.088, 10, 10), whiteMat);
  cheekR.scale.set(1.0, 0.92, 0.55);
  cheekR.position.set(0.085, -0.04, 0.195);
  head.add(cheekL, cheekR);

  // Beak
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.18, 6), orangeMat);
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, -0.04, 0.27);
  head.add(beak);

  if (withRayBans) {
    addRayBans(head, 0.045, 0.255, 1.08);
  } else {
    const eyeMat = mat(0x09090b, 0.1, 0.2);
    const glintMat = mat(0xffffff, 0.1, 0.1, { emissive: 0xffffff, emissiveIntensity: 0.5 });
    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), eyeMat);
      eye.position.set(s * 0.085, 0.045, 0.21);
      const glint = new THREE.Mesh(new THREE.SphereGeometry(0.013, 6, 6), glintMat);
      glint.position.set(s * 0.092, 0.055, 0.242);
      head.add(eye, glint);
    }
  }

  root.add(head);
  return root;
}

function buildVampire() {
  const root = new THREE.Group();
  const suitMat = mat(0x111318, 0.5, 0.12);
  const crimsonMat = mat(0x991b1b, 0.45, 0.1);
  const paleMat = mat(0xe5e7eb, 0.55, 0.04);
  const hairMat = mat(0x0b0c10, 0.35, 0.2);
  const goldMat = mat(0xf4c542, 0.25, 0.85);

  // Legs
  for (const s of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.065, 0.55, 10), suitMat);
    leg.position.set(s * 0.12, 0.275, 0);
    root.add(leg);
  }
  // Torso (sharp black suit + crimson vest)
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.20, 0.56, 12), suitMat);
  torso.position.y = 0.82;
  root.add(torso);
  const vest = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.44, 0.12), crimsonMat);
  vest.position.set(0, 0.83, 0.16);
  root.add(vest);
  const pin = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.035, 0.02), goldMat);
  pin.position.set(-0.11, 0.94, 0.21);
  root.add(pin);

  // Dramatic Vampire Cape (black outside, red lining inside) + high collar
  const capeOut = new THREE.Mesh(new THREE.ConeGeometry(0.46, 1.05, 10, 1, true, Math.PI * 0.6, Math.PI * 1.8), mat(0x09090b, 0.6, 0.1, { side: THREE.DoubleSide }));
  capeOut.position.set(0, 0.62, -0.08);
  root.add(capeOut);
  const capeIn = new THREE.Mesh(new THREE.ConeGeometry(0.43, 1.01, 10, 1, true, Math.PI * 0.62, Math.PI * 1.76), mat(0xb91c1c, 0.5, 0.08, { side: THREE.DoubleSide }));
  capeIn.position.set(0, 0.62, -0.06);
  root.add(capeIn);
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.17, 0.24, 10, 1, true, Math.PI * 0.55, Math.PI * 1.9), mat(0x18181b, 0.5, 0.1, { side: THREE.DoubleSide }));
  collar.position.set(0, 1.18, -0.03);
  root.add(collar);

  // Arms
  for (const s of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.055, 0.48, 8), suitMat);
    arm.position.set(s * 0.28, 0.80, 0.05);
    arm.rotation.z = s * 0.18;
    root.add(arm);
  }

  // Head
  const head = new THREE.Group();
  head.position.set(0, 1.28, 0.02);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.20, 16, 14), paleMat);
  skull.scale.set(0.95, 1.1, 0.98);
  head.add(skull);

  // Slicked-back dark hair with widow's peak
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.21, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat);
  hair.position.set(0, 0.04, -0.02);
  head.add(hair);
  const peak = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.10, 4), hairMat);
  peak.rotation.x = Math.PI;
  peak.position.set(0, 0.13, 0.17);
  head.add(peak);

  // Glowing vampire eyes + white fangs
  const eyeMat = mat(0xef4444, 0.15, 0.2, { emissive: 0xdc2626, emissiveIntensity: 0.7 });
  const fangMat = mat(0xffffff, 0.2, 0.1);
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), eyeMat);
    eye.position.set(s * 0.072, 0.02, 0.18);
    const fang = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.045, 5), fangMat);
    fang.rotation.x = Math.PI;
    fang.position.set(s * 0.038, -0.085, 0.185);
    head.add(eye, fang);
  }
  root.add(head);
  return root;
}

function buildJohnny() {
  const root = new THREE.Group();
  const skinMat = mat(0xe6b89c, 0.6, 0.03);
  const greyTeeMat = mat(0x6b7280, 0.75, 0.04);
  const khakiMat = mat(0xc2a878, 0.75, 0.04);
  const bootMat = mat(0x5c3a21, 0.65, 0.08);
  const redHatMat = mat(0xdc2626, 0.55, 0.06);
  const pitViperMat = mat(0x0284c7, 0.12, 0.75, { emissive: 0x0ea5e9, emissiveIntensity: 0.35 });

  // Boots & khaki legs
  for (const s of [-1, 1]) {
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.12, 0.22), bootMat);
    boot.position.set(s * 0.12, 0.06, 0.03);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.48, 10), khakiMat);
    leg.position.set(s * 0.12, 0.34, 0);
    root.add(boot, leg);
  }
  // Tool belt
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.23, 0.08, 12), bootMat);
  belt.position.y = 0.59;
  root.add(belt);
  // Grey T-shirt torso
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.21, 0.50, 12), greyTeeMat);
  torso.position.y = 0.86;
  root.add(torso);
  // Arms
  for (const s of [-1, 1]) {
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.18, 8), greyTeeMat);
    sleeve.position.set(s * 0.29, 0.99, 0.02);
    sleeve.rotation.z = s * 0.24;
    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.055, 0.34, 8), skinMat);
    forearm.position.set(s * 0.33, 0.78, 0.05);
    forearm.rotation.z = s * 0.14;
    root.add(sleeve, forearm);
  }

  // Head
  const head = new THREE.Group();
  head.position.set(0, 1.29, 0.02);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.19, 16, 14), skinMat);
  head.add(skull);

  // Blue Pit Viper wraparound shades!
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.10, 0.08), pitViperMat);
  visor.position.set(0, 0.02, 0.17);
  const frameTop = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.022, 0.09), mat(0x0f172a, 0.3, 0.4));
  frameTop.position.set(0, 0.072, 0.17);
  head.add(visor, frameTop);

  // Iconic Red Cowboy Hat!
  const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.38, 0.04, 18), redHatMat);
  hatBrim.scale.set(1.0, 1.0, 1.18);
  hatBrim.position.set(0, 0.14, 0);
  const hatCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.20, 0.20, 14), redHatMat);
  hatCrown.position.set(0, 0.25, -0.01);
  const hatBand = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.205, 0.04, 14), mat(0x1f2937, 0.6, 0.2));
  hatBand.position.set(0, 0.17, -0.01);
  head.add(hatBrim, hatCrown, hatBand);

  root.add(head);
  return root;
}

function buildPiledriver() {
  const root = new THREE.Group();
  const skinMat = mat(0xdca984, 0.55, 0.04);
  const singletMat = mat(0x18181b, 0.55, 0.12);
  const goldMat = mat(0xfacc15, 0.25, 0.85);
  const redMat = mat(0xdc2626, 0.5, 0.1);

  // Heavy boots & thick legs
  for (const s of [-1, 1]) {
    const boot = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.11, 0.22, 10), singletMat);
    boot.position.set(s * 0.15, 0.11, 0.02);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.095, 0.38, 10), skinMat);
    leg.position.set(s * 0.15, 0.38, 0);
    root.add(boot, leg);
  }
  // Massive broad chest
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.24, 0.58, 14), singletMat);
  torso.position.y = 0.84;
  root.add(torso);
  // Gold Championship Belt!
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.265, 0.265, 0.11, 14), goldMat);
  belt.position.y = 0.59;
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.06), goldMat);
  buckle.position.set(0, 0.59, 0.25);
  root.add(belt, buckle);

  // Muscular shoulders & arms
  for (const s of [-1, 1]) {
    const delt = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), skinMat);
    delt.position.set(s * 0.36, 1.02, 0);
    const bicep = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.09, 0.42, 10), skinMat);
    bicep.position.set(s * 0.40, 0.78, 0.04);
    bicep.rotation.z = s * 0.14;
    const wrist = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.09, 10), redMat);
    wrist.position.set(s * 0.42, 0.62, 0.05);
    root.add(delt, bicep, wrist);
  }

  // Head with red bandana, shades & handlebar stache
  const head = new THREE.Group();
  head.position.set(0, 1.30, 0.02);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.195, 16, 14), skinMat);
  head.add(skull);
  const bandana = new THREE.Mesh(new THREE.SphereGeometry(0.205, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.45), redMat);
  bandana.position.y = 0.03;
  head.add(bandana);
  const knot = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.18, 6), redMat);
  knot.position.set(0, 0.06, -0.22);
  knot.rotation.x = -0.8;
  head.add(knot);
  addRayBans(head, 0.01, 0.19, 0.92);
  const stache = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.045, 0.05), mat(0x27272a, 0.7, 0.05));
  stache.position.set(0, -0.07, 0.18);
  head.add(stache);

  root.add(head);
  return root;
}

function buildTurtle(twin = false) {
  const root = new THREE.Group();
  const suitMat = mat(0x1e293b, 0.5, 0.12);
  const shirtMat = mat(0xf8fafc, 0.55, 0.04);
  const tieMat = mat(0xdc2626, 0.45, 0.08);
  const greenMat = mat(0x4d7c0f, 0.6, 0.06);
  const shellMat = mat(0x3f6212, 0.65, 0.08);
  const shellRimMat = mat(0xca8a04, 0.55, 0.15);

  // Upright dress shoes & suit pants
  for (const s of [-1, 1]) {
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.21), mat(0x09090b, 0.35, 0.2));
    shoe.position.set(s * 0.12, 0.04, 0.03);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.48, 10), suitMat);
    leg.position.set(s * 0.12, 0.31, 0);
    root.add(shoe, leg);
  }
  // Tailored suit jacket
  const jacket = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.54, 14), suitMat);
  jacket.position.y = 0.80;
  root.add(jacket);
  // Crisp white shirt V & red tie
  const shirt = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.34, 0.08), shirtMat);
  shirt.position.set(0, 0.87, 0.19);
  const tie = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.30, 0.095), tieMat);
  tie.position.set(0, 0.84, 0.20);
  root.add(shirt, tie);

  // Iconic Turtle Shell protruding out the back of the suit!
  const shell = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 14), shellMat);
  shell.scale.set(0.95, 1.15, 0.72);
  shell.position.set(0, 0.80, -0.18);
  const shellRim = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.045, 8, 18), shellRimMat);
  shellRim.scale.set(0.95, 1.12, 1.0);
  shellRim.position.set(0, 0.80, -0.11);
  root.add(shell, shellRim);

  // Suit arms + green turtle hands
  for (const s of [-1, 1]) {
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.40, 8), suitMat);
    sleeve.position.set(s * 0.29, 0.82, 0.05);
    sleeve.rotation.z = s * 0.22;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), greenMat);
    hand.position.set(s * 0.34, 0.61, 0.08);
    root.add(sleeve, hand);
  }

  // Turtle neck & head
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.10, 0.16, 10), greenMat);
  neck.position.set(0, 1.13, 0.05);
  root.add(neck);
  const head = new THREE.Group();
  head.position.set(0, 1.28, 0.09);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.175, 16, 14), greenMat);
  skull.scale.set(1.0, 0.88, 1.22);
  head.add(skull);
  const eyeMat = mat(0x09090b, 0.1, 0.2);
  const whiteEye = mat(0xffffff, 0.2, 0.05);
  for (const s of [-1, 1]) {
    const ew = new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 10), whiteEye);
    ew.position.set(s * 0.095, 0.04, 0.14);
    const ep = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 8), eyeMat);
    ep.position.set(s * 0.098, 0.04, 0.175);
    head.add(ew, ep);
  }
  if (twin) {
    addRainbowScarf(root);
    addCatEyeShades(head);
  }
  root.add(head);
  return root;
}

function buildLyinRyan() {
  const root = new THREE.Group();
  const furMat = mat(0xd99b43, 0.72, 0.04);
  const bellyMat = mat(0xf3d39b, 0.75, 0.03);
  const maneMat = mat(0xa16207, 0.82, 0.04);
  const maneLight = mat(0xc27816, 0.8, 0.04);
  const goldMat = mat(0xfacc15, 0.25, 0.85);
  const crimsonMat = mat(0xdc2626, 0.5, 0.1);

  // Paws & legs
  for (const s of [-1, 1]) {
    const paw = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), furMat);
    paw.scale.set(1.0, 0.6, 1.35);
    paw.position.set(s * 0.14, 0.06, 0.04);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.085, 0.44, 10), furMat);
    leg.position.set(s * 0.14, 0.30, 0);
    root.add(paw, leg);
  }
  // Lion torso + lighter belly
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.30, 16, 14), furMat);
  torso.scale.set(0.96, 1.18, 0.90);
  torso.position.y = 0.78;
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 12), bellyMat);
  belly.scale.set(0.9, 1.05, 0.55);
  belly.position.set(0, 0.75, 0.16);
  root.add(torso, belly);

  // Oz "Courage" Medal on chest!
  const ribbon = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.12, 0.03), crimsonMat);
  ribbon.position.set(0, 0.94, 0.26);
  const medal = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.025, 14), goldMat);
  medal.rotation.x = Math.PI / 2;
  medal.position.set(0, 0.87, 0.275);
  root.add(ribbon, medal);

  // Lion arms
  for (const s of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.065, 0.44, 8), furMat);
    arm.position.set(s * 0.31, 0.82, 0.05);
    arm.rotation.z = s * 0.24;
    root.add(arm);
  }

  // Swishy lion tail with dark tuft
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.55, 8), furMat);
  tail.position.set(0, 0.52, -0.34);
  tail.rotation.x = -0.85;
  const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), maneMat);
  tuft.position.set(0, 0.34, -0.56);
  root.add(tail, tuft);

  // Head + HUGE fluffy Wizard-of-Oz Cowardly Lion Mane!
  const head = new THREE.Group();
  head.position.set(0, 1.28, 0.03);
  const face = new THREE.Mesh(new THREE.SphereGeometry(0.19, 16, 14), furMat);
  head.add(face);
  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 10), bellyMat);
  snout.scale.set(1.15, 0.8, 1.0);
  snout.position.set(0, -0.05, 0.16);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), mat(0x3f2314, 0.4, 0.1));
  nose.position.set(0, -0.015, 0.245);
  head.add(snout, nose);

  // Fluffy layered mane ring
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const tuftM = new THREE.Mesh(
      new THREE.SphereGeometry(0.115, 10, 8),
      i % 2 === 0 ? maneMat : maneLight
    );
    tuftM.position.set(Math.cos(a) * 0.22, Math.sin(a) * 0.21, -0.04);
    head.add(tuftM);
  }
  const maneBack = new THREE.Mesh(new THREE.SphereGeometry(0.25, 12, 10), maneMat);
  maneBack.position.set(0, 0.02, -0.10);
  head.add(maneBack);

  // Cute round ears + tiny Oz royal crown
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), furMat);
    ear.position.set(s * 0.16, 0.19, 0.03);
    head.add(ear);
  }
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.065, 0.09, 6), goldMat);
  crown.position.set(0, 0.29, 0.02);
  head.add(crown);

  // Expressive eyes
  const eyeMat = mat(0x1c1917, 0.15, 0.1);
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 8), eyeMat);
    eye.position.set(s * 0.075, 0.04, 0.175);
    head.add(eye);
  }

  root.add(head);
  return root;
}

export function buildCharacterMesh(charId, putterId = "standard") {
  let g;
  switch (charId) {
    case "penguin": g = buildPenguinBase(false); break;
    case "cool-penguin": g = buildPenguinBase(true); break;
    case "vampire": g = buildVampire(); break;
    case "johnny": g = buildJohnny(); break;
    case "piledriver": g = buildPiledriver(); break;
    case "turtle": g = buildTurtle(); break;
    case "lyin-ryan": g = buildLyinRyan(); break;
    case "twin-turtle": g = buildTurtle(true); break;
    default: g = buildPenguinBase(false);
  }
  const putter = addPutter(g, charId, putterId);
  g.userData.putter = putter;
  installJointRig(g, charId);
  g.traverse((obj) => {
    if (obj.isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });
  return g;
}

export function getCharacterMeta(charId) {
  return CHARACTERS.find((c) => c.id === charId) || CHARACTERS[0];
}

// ---------------------------------------------------------------------------
// v1.4.0: connected hierarchical joint rig for every playable character.
// root -> hips -> torso -> head
// torso -> leftShoulder -> leftElbow -> leftHand
// torso -> rightShoulder -> rightElbow -> rightHand
// putterPivot (child of root, driven by the hands)
// Existing sculpted parts are re-parented into the joints with attach(), so the
// rest pose is pixel-identical to v1.3.1 and the joints rotate the real limbs.
// ---------------------------------------------------------------------------
const RIG_DIMS = {
  "penguin":      { hips: 0.34, chest: 0.80, neck: 1.00, shX: 0.30, shY: 0.80 },
  "cool-penguin": { hips: 0.34, chest: 0.80, neck: 1.00, shX: 0.30, shY: 0.80 },
  "vampire":      { hips: 0.55, chest: 1.00, neck: 1.22, shX: 0.24, shY: 1.02 },
  "johnny":       { hips: 0.58, chest: 1.02, neck: 1.24, shX: 0.25, shY: 1.05 },
  "piledriver":   { hips: 0.57, chest: 1.02, neck: 1.25, shX: 0.30, shY: 1.06 },
  "turtle":       { hips: 0.55, chest: 1.00, neck: 1.20, shX: 0.24, shY: 1.00 },
  "twin-turtle":  { hips: 0.55, chest: 1.00, neck: 1.20, shX: 0.24, shY: 1.00 },
  "lyin-ryan":    { hips: 0.52, chest: 1.00, neck: 1.22, shX: 0.25, shY: 1.02 },
};

const _rigBox = new THREE.Box3();
const _rigC = new THREE.Vector3();
const _rigV = new THREE.Vector3();

export function installJointRig(g, charId) {
  const d = RIG_DIMS[charId] || RIG_DIMS.penguin;
  const putter = g.userData.putter;

  // Joints are positioned in root space; nested joints store local offsets.
  const hips = new THREE.Group(); hips.name = "hips"; hips.position.set(0, d.hips, 0);
  const torso = new THREE.Group(); torso.name = "torso"; torso.position.set(0, d.chest - d.hips, 0);
  const head = new THREE.Group(); head.name = "head"; head.position.set(0, d.neck - d.chest, 0);
  const mk = (n, px, py, pz) => { const j = new THREE.Group(); j.name = n; j.position.set(px, py, pz); return j; };
  const leftShoulder = mk("leftShoulder", 0, 0, 0);
  const rightShoulder = mk("rightShoulder", 0, 0, 0);
  leftShoulder.position.set(-d.shX, d.shY - d.chest, 0.02);
  rightShoulder.position.set(d.shX, d.shY - d.chest, 0.02);
  const armLen = 0.24;
  const leftElbow = mk("leftElbow", 0, 0, 0); leftElbow.position.set(-0.035, -armLen, 0.01);
  const rightElbow = mk("rightElbow", 0, 0, 0); rightElbow.position.set(0.035, -armLen, 0.01);
  const leftHand = mk("leftHand", 0, 0, 0); leftHand.position.set(-0.02, -armLen * 0.85, 0.02);
  const rightHand = mk("rightHand", 0, 0, 0); rightHand.position.set(0.02, -armLen * 0.85, 0.02);

  g.add(hips);
  hips.add(torso);
  torso.add(head, leftShoulder, rightShoulder);
  leftShoulder.add(leftElbow); leftElbow.add(leftHand);
  rightShoulder.add(rightElbow); rightElbow.add(rightHand);
  g.updateMatrixWorld(true);

  const parts = g.children.filter((c) => c !== hips && c !== putter);
  for (const part of parts) {
    _rigBox.setFromObject(part);
    _rigBox.getCenter(_rigC);
    const cy = _rigC.y, cx = _rigC.x;
    const ax = Math.abs(cx);
    let target;
    if (part.type === "Group" && part.position.y > 0.95) {
      target = head; // head group (skull, hair, shades, mane...)
    } else if (cy < d.hips + 0.02 && _rigBox.max.y < d.hips + 0.12) {
      target = hips; // legs, feet, boots
    } else if (ax > 0.2 && cy > d.hips + 0.02 && _rigBox.max.y < d.shY + 0.2 && part.type === "Mesh") {
      // arm segment: upper arm -> shoulder, forearm/hand -> elbow
      const side = cx < 0 ? "L" : "R";
      const isUpper = cy > d.shY - 0.27;
      if (side === "L") target = isUpper ? leftShoulder : leftElbow;
      else target = isUpper ? rightShoulder : rightElbow;
      // a single-piece limb (penguin flipper, vampire arm) hangs from the shoulder
      if (!isUpper && (_rigBox.max.y - _rigBox.min.y) > 0.42) target = side === "L" ? leftShoulder : rightShoulder;
    } else {
      target = torso;
    }
    target.attach(part);
  }

  // Putter pivot at the grip, so the club swings about the hands.
  const putterPivot = new THREE.Group();
  putterPivot.name = "putterPivot";
  g.add(putterPivot);
  if (putter) {
    putterPivot.position.copy(putter.position);
    // grip top is ~0.86 up the shaft, tilted by putter.rotation.z
    const gripLocal = new THREE.Vector3(0, 0.86, 0).applyEuler(putter.rotation);
    putterPivot.position.add(gripLocal);
    putterPivot.rotation.y = 0;
    g.updateMatrixWorld(true);
    putterPivot.attach(putter);
  }

  const rig = {
    root: g, hips, torso, head,
    leftShoulder, leftElbow, leftHand,
    rightShoulder, rightElbow, rightHand,
    putterPivot,
    rest: {},
  };
  for (const k of ["hips", "torso", "head", "leftShoulder", "leftElbow", "leftHand", "rightShoulder", "rightElbow", "rightHand", "putterPivot"]) {
    rig.rest[k] = { p: rig[k].position.clone(), r: rig[k].rotation.clone() };
  }
  rig.state = { swing: 0, cel: 0, strokeT: -1, power: 0, followSide: 1 };
  g.userData.rig = rig;
  g.userData.putterPivot = putterPivot;
  return rig;
}

// v1.4.0 putting animation. Writes joint rotations directly (no allocations).
// input: { t, power (0..1 drag-back), aiming, strokeT (s since release, <0 none), sunk, sunkT, walking, ballLocalAngle }
export function animateGolferRig(g, dt, input) {
  const rig = g && g.userData.rig;
  if (!rig) return;
  const st = rig.state;
  const R = rig.rest;
  const t = input.t;

  // Stroke timeline: 0-0.16s downswing from backswing through impact, 0.16-0.42s follow-through hold/extend,
  // 0.42-1.0s ease back to address.
  let swingTarget;
  let follow = 0;
  if (input.strokeT >= 0 && input.strokeT < 1.0) {
    const s = input.strokeT;
    const back = Math.max(0.18, st.power) * 0.95;
    if (s < 0.16) {
      const k = s / 0.16;
      swingTarget = back * (1 - k) - 0.85 * k * k;
    } else if (s < 0.42) {
      const k = (s - 0.16) / 0.26;
      swingTarget = -0.85 - 0.25 * Math.sin(k * Math.PI * 0.5);
      follow = 1;
    } else {
      const k = (s - 0.42) / 0.58;
      const e = k * k * (3 - 2 * k);
      swingTarget = -1.10 * (1 - e);
      follow = 1 - e;
    }
    st.swing = swingTarget; // crisp: no lag during the strike
  } else {
    swingTarget = input.aiming ? Math.min(1, input.power) * 0.95 : 0;
    // smooth ease (also used when a drag is cancelled)
    st.swing += (swingTarget - st.swing) * (1 - Math.exp(-(input.aiming ? 18 : 9) * dt));
  }
  if (input.aiming) st.power = input.power;

  const celTarget = input.sunk ? 1 : 0;
  st.cel += (celTarget - st.cel) * (1 - Math.exp(-7 * dt));
  const cel = st.cel;
  const sw = st.swing;
  const back = Math.max(0, sw);
  const thru = Math.max(0, -sw);

  // Idle breathing
  const breath = Math.sin(t * 2.2);

  // Hips: slight crouch bob + twist with the swing
  rig.hips.position.y = R.hips.p.y + breath * 0.006;
  rig.hips.rotation.y = R.hips.r.y + sw * 0.16;
  rig.hips.rotation.z = R.hips.r.z;

  // Torso: leans over the ball a touch, twists with backswing / follow-through, breathes
  rig.torso.rotation.x = R.torso.r.x + 0.06 + breath * 0.012 - cel * 0.12;
  rig.torso.rotation.y = R.torso.r.y + sw * 0.30;
  rig.torso.rotation.z = R.torso.r.z + thru * 0.06;
  rig.torso.scale.y = 1 + breath * 0.008;

  // Head: looks down at the ball at address; tracks the rolling ball after the strike; lifts on celebration
  let headYaw = 0;
  if (input.strokeT >= 0.16 || (input.watching && !input.sunk)) {
    headYaw = Math.max(-0.9, Math.min(0.9, input.ballLocalAngle || 0));
  }
  rig.head.rotation.x = R.head.r.x + 0.22 * (1 - follow) - cel * 0.35;
  rig.head.rotation.y = R.head.r.y + headYaw * (input.sunk ? 0 : 1);

  // Arms: shoulders swing the putter; elbows bend slightly on the backswing; celebration raises both arms.
  // v1.4.1: the putting swing travels along the putt line (golfer's local X),
  // not toward/away from the ball. dir = +1 when local +X points back down the line.
  const dir = input.swingDir || 1;
  const armSwing = sw * 0.85 * dir;
  rig.rightShoulder.rotation.x = R.rightShoulder.r.x;
  rig.leftShoulder.rotation.x = R.leftShoulder.r.x;
  rig.rightShoulder.rotation.z = R.rightShoulder.r.z + armSwing - cel * 2.35;
  rig.leftShoulder.rotation.z = R.leftShoulder.r.z + armSwing + cel * 2.35;
  rig.rightShoulder.rotation.y = R.rightShoulder.r.y;
  rig.leftShoulder.rotation.y = R.leftShoulder.r.y;

  rig.rightElbow.rotation.x = R.rightElbow.r.x - cel * 0.3;
  rig.leftElbow.rotation.x = R.leftElbow.r.x - cel * 0.3;
  rig.rightElbow.rotation.z = R.rightElbow.r.z - back * 0.35 * dir;
  rig.leftElbow.rotation.z = R.leftElbow.r.z - back * 0.35 * dir;
  rig.rightHand.rotation.x = R.rightHand.r.x;
  rig.leftHand.rotation.x = R.leftHand.r.x;
  rig.rightHand.rotation.z = R.rightHand.r.z + thru * 0.25 * dir;
  rig.leftHand.rotation.z = R.leftHand.r.z + thru * 0.25 * dir;

  // Putter: swings about the grip along the putt line (rotation about local Z);
  // backswing (sw > 0) carries the head back down the line, follow-through (sw < 0)
  // sends it toward the hole. On celebration it is raised overhead with the arms.
  rig.putterPivot.rotation.x = R.putterPivot.r.x - cel * 2.4;
  rig.putterPivot.rotation.z = R.putterPivot.r.z + sw * dir + cel * 0.5;
  // Hammer: flat striking face must lead toward the hole (opposite the backswing)
  const hh = g.userData.putter && g.userData.putter.userData.hammerHead;
  if (hh) hh.rotation.y = dir > 0 ? Math.PI : 0;
}
