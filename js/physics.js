// Rock-solid sub-stepped 2D/3D mini-golf physics + trajectory bounce predictor
export const BALL_RADIUS = 0.16;
export const CUP_RADIUS = 0.40;
export const MAX_SHOT_SPEED = 16.5;

export function getMoverRect(mover, time) {
  const cx = mover.x + Math.sin(time * mover.speed + (mover.phase || 0)) * (mover.ampX || 0);
  const cz = mover.z + Math.cos(time * mover.speed + (mover.phase || 0)) * (mover.ampZ || 0);
  return { cx, cz, hw: mover.w * 0.5, hd: mover.d * 0.5 };
}

// v1.4.3: optional polygon surfaces ({ poly: [[x, z], ...] }) for corner patches that
// axis-aligned rects can't cover (e.g. inside a diagonal corner rail).
export function pointInPoly(pts, x, z) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i][0], zi = pts[i][1];
    const xj = pts[j][0], zj = pts[j][1];
    // Treat points on an edge as inside
    const cross = (x - xi) * (zj - zi) - (z - zi) * (xj - xi);
    if (Math.abs(cross) < 1e-9 && x >= Math.min(xi, xj) - 1e-9 && x <= Math.max(xi, xj) + 1e-9 && z >= Math.min(zi, zj) - 1e-9 && z <= Math.max(zi, zj) + 1e-9) return true;
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

export function sampleSurface(hole, x, z) {
  let found = null;
  // Priority: boost / sand / ramp over base turf
  for (const s of hole.surfaces) {
    let inside;
    if (s.poly) {
      inside = pointInPoly(s.poly, x, z);
    } else {
      const hw = s.w * 0.5;
      const hd = s.d * 0.5;
      inside = x >= s.x - hw && x <= s.x + hw && z >= s.z - hd && z <= s.z + hd;
    }
    if (inside) {
      if (!found || (s.type !== "turf" && found.type === "turf")) {
        found = s;
      }
    }
  }
  if (!found) return { onCourse: false, y: 0, type: "oob", slope: [0, 0], boostDir: null };

  let y = found.y || 0;
  if (found.type === "ramp" && typeof found.zStart === "number" && typeof found.zEnd === "number") {
    const t = Math.max(0, Math.min(1, (z - found.zStart) / (found.zEnd - found.zStart)));
    y = found.yStart + (found.yEnd - found.yStart) * t;
  }
  return {
    onCourse: true,
    y,
    type: found.type,
    slope: found.slope || [0, 0],
    boostDir: found.boostDir || null,
  };
}

function resolveSegment(ball, x1, z1, x2, z2, restitution = 0.74) {
  const dx = x2 - x1;
  const dz = z2 - z1;
  const lenSq = dx * dx + dz * dz;
  if (lenSq < 1e-8) return null;
  const t = Math.max(0, Math.min(1, ((ball.x - x1) * dx + (ball.z - z1) * dz) / lenSq));
  const cx = x1 + t * dx;
  const cz = z1 + t * dz;
  const rx = ball.x - cx;
  const rz = ball.z - cz;
  const distSq = rx * rx + rz * rz;
  if (distSq < BALL_RADIUS * BALL_RADIUS && distSq > 1e-10) {
    const dist = Math.sqrt(distSq);
    const nx = rx / dist;
    const nz = rz / dist;
    const pen = BALL_RADIUS - dist;
    ball.x += nx * pen;
    ball.z += nz * pen;
    const vn = ball.vx * nx + ball.vz * nz;
    if (vn < 0) {
      ball.vx -= (1 + restitution) * vn * nx;
      ball.vz -= (1 + restitution) * vn * nz;
      return Math.abs(vn);
    }
  }
  return null;
}

function resolveCircle(ball, cx, cz, radius, restitution = 0.78, minBounceSpeed = 0) {
  const rx = ball.x - cx;
  const rz = ball.z - cz;
  const minDist = radius + BALL_RADIUS;
  const distSq = rx * rx + rz * rz;
  if (distSq < minDist * minDist && distSq > 1e-10) {
    const dist = Math.sqrt(distSq);
    const nx = rx / dist;
    const nz = rz / dist;
    ball.x = cx + nx * minDist;
    ball.z = cz + nz * minDist;
    const vn = ball.vx * nx + ball.vz * nz;
    if (vn < 0) {
      ball.vx -= (1 + restitution) * vn * nx;
      ball.vz -= (1 + restitution) * vn * nz;
      if (minBounceSpeed > 0) {
        const sp = Math.hypot(ball.vx, ball.vz);
        if (sp < minBounceSpeed) {
          ball.vx = nx * minBounceSpeed;
          ball.vz = nz * minBounceSpeed;
        }
      }
      return Math.abs(vn);
    }
  }
  return null;
}

function resolveAABB(ball, cx, cz, hw, hd, restitution = 0.82) {
  const closestX = Math.max(cx - hw, Math.min(ball.x, cx + hw));
  const closestZ = Math.max(cz - hd, Math.min(ball.z, cz + hd));
  const rx = ball.x - closestX;
  const rz = ball.z - closestZ;
  const distSq = rx * rx + rz * rz;
  if (distSq < BALL_RADIUS * BALL_RADIUS) {
    let nx = 0, nz = 0, pen = 0;
    if (distSq > 1e-10) {
      const dist = Math.sqrt(distSq);
      nx = rx / dist;
      nz = rz / dist;
      pen = BALL_RADIUS - dist;
    } else {
      // Inside box fallback: push out along nearest edge
      const px = hw - Math.abs(ball.x - cx);
      const pz = hd - Math.abs(ball.z - cz);
      if (px < pz) {
        nx = ball.x >= cx ? 1 : -1;
        pen = px + BALL_RADIUS;
      } else {
        nz = ball.z >= cz ? 1 : -1;
        pen = pz + BALL_RADIUS;
      }
    }
    ball.x += nx * pen;
    ball.z += nz * pen;
    const vn = ball.vx * nx + ball.vz * nz;
    if (vn < 0) {
      ball.vx -= (1 + restitution) * vn * nx;
      ball.vz -= (1 + restitution) * vn * nz;
      return Math.abs(vn);
    }
  }
  return null;
}

export function stepBall(ball, hole, dt, time, events) {
  const SUBSTEPS = 8;
  const h = Math.min(dt, 0.05) / SUBSTEPS;

  for (let s = 0; s < SUBSTEPS; s++) {
    const surf = sampleSurface(hole, ball.x, ball.z);

    if (!surf.onCourse) {
      events.oob = true;
      return;
    }

    // Slope acceleration
    ball.vx += surf.slope[0] * h;
    ball.vz += surf.slope[1] * h;

    // Boost pad impulse
    if (surf.type === "boost" && surf.boostDir) {
      ball.vx += surf.boostDir[0] * h * 2.6;
      ball.vz += surf.boostDir[1] * h * 2.6;
      if (!ball._boostCooldown || time - ball._boostCooldown > 0.35) {
        ball._boostCooldown = time;
        events.boost = true;
      }
    }

    // Rolling friction
    const speed = Math.hypot(ball.vx, ball.vz);
    if (speed > 0.0001) {
      const friction = surf.type === "sand" ? 7.8 : 1.75;
      const drag = surf.type === "sand" ? 1.8 : 0.38;
      const decel = (friction + drag * speed) * h;
      const newSpeed = Math.max(0, speed - decel);
      const scale = newSpeed / speed;
      ball.vx *= scale;
      ball.vz *= scale;
    }

    // Clamp max velocity
    const curSp = Math.hypot(ball.vx, ball.vz);
    if (curSp > MAX_SHOT_SPEED * 1.25) {
      const k = (MAX_SHOT_SPEED * 1.25) / curSp;
      ball.vx *= k;
      ball.vz *= k;
    }

    // Integrate
    ball.x += ball.vx * h;
    ball.z += ball.vz * h;

    // Collide with static walls
    for (const w of hole.walls) {
      const hit = resolveSegment(ball, w[0], w[1], w[2], w[3], 0.74);
      if (hit !== null && hit > 0.55) {
        events.wallHit = Math.max(events.wallHit || 0, hit);
      }
    }

    // Collide with bumpers
    for (const b of hole.bumpers) {
      const rest = b.bouncy ? 1.24 : 0.76;
      const minSp = b.bouncy ? 4.8 : 0;
      const hit = resolveCircle(ball, b.x, b.z, b.r, rest, minSp);
      if (hit !== null) {
        if (b.bouncy) events.bumperHit = true;
        else if (hit > 0.55) events.wallHit = Math.max(events.wallHit || 0, hit);
      }
    }

    // Collide with moving obstacles
    for (const m of hole.movers) {
      const r = getMoverRect(m, time);
      const hit = resolveAABB(ball, r.cx, r.cz, r.hw, r.hd, 0.85);
      if (hit !== null && hit > 0.4) {
        events.wallHit = Math.max(events.wallHit || 0, hit);
      }
    }

    // Cup capture check
    const dxCup = hole.cup[0] - ball.x;
    const dzCup = hole.cup[1] - ball.z;
    const distCup = Math.hypot(dxCup, dzCup);
    const spNow = Math.hypot(ball.vx, ball.vz);
    if (distCup < CUP_RADIUS * 1.15) {
      // Gentle gravity lip pull into cup
      if (spNow < 7.8) {
        const pull = (1 - distCup / (CUP_RADIUS * 1.15)) * 12.0 * h;
        ball.vx += (dxCup / (distCup + 0.001)) * pull;
        ball.vz += (dzCup / (distCup + 0.001)) * pull;
      }
      if (distCup < CUP_RADIUS * 0.74 && spNow < 6.4) {
        events.sunk = true;
        ball.vx = 0;
        ball.vz = 0;
        ball.x = hole.cup[0];
        ball.z = hole.cup[1];
        return;
      }
    }

    // Update elevation
    const postSurf = sampleSurface(hole, ball.x, ball.z);
    if (postSurf.onCourse) {
      ball.y = postSurf.y;
    }
  }

  // Stop threshold on flat surface
  const finalSurf = sampleSurface(hole, ball.x, ball.z);
  const flat = Math.hypot(finalSurf.slope[0], finalSurf.slope[1]) < 0.1;
  const finalSp = Math.hypot(ball.vx, ball.vz);
  if (flat && finalSp < 0.11) {
    ball.vx = 0;
    ball.vz = 0;
  }
}

// Compute live glowing dotted trajectory preview with first wall/bumper bounce!
export function computeAimTrajectory(hole, startX, startZ, dirX, dirZ, power, time) {
  const sim = {
    x: startX,
    z: startZ,
    vx: dirX * power * MAX_SHOT_SPEED,
    vz: dirZ * power * MAX_SHOT_SPEED,
    y: sampleSurface(hole, startX, startZ).y,
  };
  const points = [{ x: sim.x, y: sim.y, z: sim.z }];
  let bounces = 0;
  const stepDt = 0.016;
  const maxSteps = Math.round(14 + power * 24);

  for (let i = 0; i < maxSteps; i++) {
    const prevVx = sim.vx;
    const prevVz = sim.vz;
    const ev = {};
    stepBall(sim, hole, stepDt, time, ev);
    if (ev.wallHit || ev.bumperHit) {
      bounces++;
    }
    if (i % 2 === 0) {
      points.push({ x: sim.x, y: sim.y, z: sim.z });
    }
    if (ev.oob || ev.sunk || bounces >= 2 || Math.hypot(sim.vx, sim.vz) < 0.35) break;
    // Detect direction flip even on gentle bounce
    if (prevVx * sim.vx + prevVz * sim.vz < 0) bounces++;
  }
  return points;
}
