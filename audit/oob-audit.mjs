// Geometric audit: flood-fill the ball-reachable area of every hole (bounded by wall segments,
// inflated by ball radius) and flag reachable ball-centre positions that are off-surface (false OOB),
// plus interior points with no rendered turf underneath (exposed dark lawn).
import { HOLES } from "../js/holes.js";
import { sampleSurface, BALL_RADIUS } from "../js/physics.js";

const STEP = 0.025;
const WALL_T = 0.28;
const args = process.argv.slice(2);
const MAP = args.includes("--map");

function segDist(px, pz, x1, z1, x2, z2) {
  const dx = x2 - x1, dz = z2 - z1;
  const l2 = dx * dx + dz * dz;
  const t = l2 < 1e-12 ? 0 : Math.max(0, Math.min(1, ((px - x1) * dx + (pz - z1) * dz) / l2));
  return Math.hypot(px - (x1 + t * dx), pz - (z1 + t * dz));
}
function wallDist(h, x, z) {
  let m = Infinity;
  for (const w of h.walls) m = Math.min(m, segDist(x, z, w[0], w[1], w[2], w[3]));
  return m;
}
function inBumper(h, x, z, pad = 0) {
  return h.bumpers.some(b => Math.hypot(x - b.x, z - b.z) < b.r + pad);
}
// rendered turf coverage (footprints in XZ)
function renderedCovers(h, x, z) {
  for (const s of h.surfaces) {
    if (s.type === "turf" && (h.id === 3 || h.id === 12) && s.w > 10) {
      const pts = h.id === 3
        ? [[-3.2, 10.8], [3.2, 10.8], [5.7, 5.2], [5.7, -5.2], [3.2, -10.8], [-3.2, -10.8], [-5.7, -5.2], [-5.7, 5.2]]
        : [[-3.4, 11.8], [3.4, 11.8], [5.7, 6.2], [5.7, -3.5], [2.3, -4.4], [-2.3, -4.4], [-5.7, -3.5], [-5.7, 6.2]];
      if (pip(pts, x, z)) return true;
      continue;
    }
    if (s.poly) { if (pip(s.poly, x, z)) return true; continue; }
    if (Math.abs(x - s.x) <= s.w / 2 && Math.abs(z - s.z) <= s.d / 2) return true;
  }
  return false;
}
function pip(pts, x, z) {
  let c = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, zi] = pts[i], [xj, zj] = pts[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
  }
  return c;
}

export function auditHole(h) {
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (const w of h.walls) { minX = Math.min(minX, w[0], w[2]); maxX = Math.max(maxX, w[0], w[2]); minZ = Math.min(minZ, w[1], w[3]); maxZ = Math.max(maxZ, w[1], w[3]); }
  minX -= 3; maxX += 3; minZ -= 3; maxZ += 3;
  const nx = Math.ceil((maxX - minX) / STEP), nz = Math.ceil((maxZ - minZ) / STEP);
  const X = i => minX + (i + 0.5) * STEP, Z = j => minZ + (j + 0.5) * STEP;
  // reachable flood fill for ball centres: blocked where dist to wall < BALL_RADIUS or inside bumper (+r)
  const blocked = new Uint8Array(nx * nz), seen = new Uint8Array(nx * nz);
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const x = X(i), z = Z(j);
    if (wallDist(h, x, z) < BALL_RADIUS - 1e-6 || inBumper(h, x, z, BALL_RADIUS)) blocked[i * nz + j] = 1;
  }
  const q = [];
  const si = Math.floor((h.start[0] - minX) / STEP), sj = Math.floor((h.start[1] - minZ) / STEP);
  q.push([si, sj]); seen[si * nz + sj] = 1;
  let leak = false;
  const reach = [];
  while (q.length) {
    const [i, j] = q.pop();
    reach.push([i, j]);
    if (i === 0 || j === 0 || i === nx - 1 || j === nz - 1) leak = true;
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const a = i + di, b = j + dj;
      if (a < 0 || b < 0 || a >= nx || b >= nz) continue;
      const k = a * nz + b;
      if (seen[k] || blocked[k]) continue;
      seen[k] = 1; q.push([a, b]);
    }
  }
  const falseOOB = [];
  for (const [i, j] of reach) {
    const x = X(i), z = Z(j);
    if (!sampleSurface(h, x, z).onCourse) falseOOB.push([x, z]);
  }
  // interior (visual) region: flood from tee through cells with dist to wall centreline > ~0 (inside rails),
  // using a thin barrier so we include the strip between ball centre limit and the rail inner face.
  const b2 = new Uint8Array(nx * nz), s2 = new Uint8Array(nx * nz);
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    if (wallDist(h, X(i), Z(j)) < STEP * 0.75) b2[i * nz + j] = 1;
  }
  const q2 = [[si, sj]]; s2[si * nz + sj] = 1;
  const exposed = [];
  let interiorCount = 0;
  while (q2.length) {
    const [i, j] = q2.pop();
    const x = X(i), z = Z(j);
    interiorCount++;
    if (!inBumper(h, x, z, 0) && wallDist(h, x, z) >= WALL_T / 2 - 0.01 && !renderedCovers(h, x, z)) exposed.push([x, z]);
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const a = i + di, b = j + dj;
      if (a < 0 || b < 0 || a >= nx || b >= nz) continue;
      const k = a * nz + b;
      if (s2[k] || b2[k]) continue;
      s2[k] = 1; q2.push([a, b]);
    }
  }
  const bbox = pts => pts.length ? [Math.min(...pts.map(p => p[0])), Math.max(...pts.map(p => p[0])), Math.min(...pts.map(p => p[1])), Math.max(...pts.map(p => p[1]))].map(v => +v.toFixed(2)) : null;
  const res = { id: h.id, name: h.name, reachable: reach.length, leak, falseOOB: falseOOB.length, falseOOBbox: bbox(falseOOB), exposedLawn: exposed.length, exposedBox: bbox(exposed) };
  if (MAP && (falseOOB.length || exposed.length)) {
    const fo = new Set(falseOOB.map(([x, z]) => `${Math.round((x - minX) / STEP)},${Math.round((z - minZ) / STEP)}`));
    const ex = new Set(exposed.map(([x, z]) => `${Math.round((x - minX) / STEP)},${Math.round((z - minZ) / STEP)}`));
    const lines = [];
    for (let j = nz - 1; j >= 0; j -= 4) {
      let line = "";
      for (let i = 0; i < nx; i += 2) {
        let ch = " ";
        for (let a = i; a < i + 2; a++) for (let b = j - 3; b <= j; b++) {
          if (a >= nx || b < 0) continue;
          const k = a * nz + b;
          const key = `${a},${b}`;
          if (fo.has(key)) ch = "X";
          else if (ch !== "X" && ex.has(key)) ch = "e";
          else if (ch === " " && b2[k]) ch = "#";
          else if (ch === " " && s2[k]) ch = ".";
        }
        line += ch;
      }
      lines.push(line);
    }
    res.map = lines.join("\n");
  }
  return res;
}

if (args.includes("--run") || true) {
  let bad = 0;
  for (const h of HOLES) {
    const r = auditHole(h);
    const { map, ...rest } = r;
    console.log(JSON.stringify(rest));
    if (map) console.log(map);
    if (r.falseOOB || r.exposedLawn || r.leak) bad++;
  }
  console.log(bad ? `FAIL: ${bad} hole(s) with issues` : "PASS: 12/12 holes clean");
}
