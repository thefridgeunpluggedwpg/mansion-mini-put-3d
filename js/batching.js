// v1.4.2: static draw-call batching.
// Merges every static Mesh / InstancedMesh under a root into one mesh per
// material signature (vertex colours carry per-instance / material colours), so the
// courtyard, mansion and hole scenery render in a handful of draw calls.
import * as THREE from "../vendor/three.module.min.js";
import { mergeGeometries } from "../vendor/BufferGeometryUtils.js";

const _m = new THREE.Matrix4();
const _im = new THREE.Matrix4();
const _c = new THREE.Color();

function isUnderSkipped(obj, root, skipRoots) {
  for (let p = obj; p && p !== root.parent; p = p.parent) {
    if (skipRoots.has(p) || p.userData.noBatch) return true;
    if (p !== obj && !p.visible) return true;
  }
  return false;
}

function materialKey(mat) {
  return [
    mat.type,
    mat.map ? mat.map.uuid : "-",
    mat.emissive ? mat.emissive.getHexString() + "@" + (mat.emissiveIntensity ?? 1).toFixed(2) : "-",
    mat.transparent ? "t" + mat.opacity : "o",
    mat.alphaTest || 0,
    mat.side,
    mat.depthWrite === false ? "ndw" : "dw",
    mat.fog === false ? "nofog" : "fog",
  ].join("|");
}

function bakeGeometry(src, matrix, color, useColor) {
  let g = src.index ? src.toNonIndexed() : src.clone();
  for (const name of Object.keys(g.attributes)) {
    if (name !== "position" && name !== "normal" && name !== "uv") g.deleteAttribute(name);
  }
  if (!g.attributes.normal) g.computeVertexNormals();
  const n = g.attributes.position.count;
  if (!g.attributes.uv) g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  g.clearGroups();
  // Negative determinant flips winding; fix so faces stay front-facing.
  if (matrix.determinant() < 0) {
    for (const name of ["position", "normal", "uv"]) {
      const a = g.attributes[name];
      const it = a.itemSize;
      for (let i = 0; i < a.count; i += 3) {
        for (let k = 0; k < it; k++) {
          const t = a.array[i * it + k];
          a.array[i * it + k] = a.array[(i + 2) * it + k];
          a.array[(i + 2) * it + k] = t;
        }
      }
    }
  }
  g.applyMatrix4(matrix);
  if (useColor) {
    const col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { col[i * 3] = color.r; col[i * 3 + 1] = color.g; col[i * 3 + 2] = color.b; }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  }
  return g;
}

/**
 * Merge static meshes under root. skipRoots: Set of objects (and their subtrees) to leave alone.
 * Materials that are not Lambert/Basic/Phong (e.g. the statue's PBR) are left alone.
 */
export function batchStaticMeshes(root, skipRoots = new Set()) {
  root.updateMatrixWorld(true);
  const rootInv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const buckets = new Map();
  const remove = [];

  root.traverse((obj) => {
    if (!obj.isMesh || obj.isSkinnedMesh) return;
    if (Array.isArray(obj.material)) return;
    const mat = obj.material;
    if (!(mat.isMeshLambertMaterial || mat.isMeshBasicMaterial || mat.isMeshPhongMaterial)) return;
    if (isUnderSkipped(obj, root, skipRoots)) return;
    // ancestors hidden?
    for (let p = obj.parent; p; p = p.parent) { if (!p.visible && p !== root.parent) return; if (p === root) break; }

    const key = materialKey(mat);
    let b = buckets.get(key);
    if (!b) { b = { mat, geoms: [], sources: [] }; buckets.set(key, b); }
    const baseColor = mat.color ? mat.color : new THREE.Color(1, 1, 1);

    if (obj.isInstancedMesh) {
      for (let i = 0; i < obj.count; i++) {
        obj.getMatrixAt(i, _im);
        _m.multiplyMatrices(obj.matrixWorld, _im).premultiply(rootInv);
        _c.copy(baseColor);
        if (obj.instanceColor) { obj.getColorAt(i, _tmp); _c.multiply(_tmp); }
        b.geoms.push({ geo: obj.geometry, matrix: _m.clone(), color: _c.clone() });
      }
    } else {
      _m.multiplyMatrices(rootInv, obj.matrixWorld);
      b.geoms.push({ geo: obj.geometry, matrix: _m.clone(), color: baseColor.clone() });
    }
    b.sources.push(obj);
    remove.push(obj);
  });

  let merged = 0, removed = 0;
  for (const b of buckets.values()) {
    if (b.sources.length < 2) continue; // nothing to gain
    const useColor = b.mat.isMeshLambertMaterial || b.mat.isMeshPhongMaterial || b.mat.isMeshBasicMaterial;
    const geoms = b.geoms.map((e) => bakeGeometry(e.geo, e.matrix, e.color, useColor));
    const mergedGeo = mergeGeometries(geoms, false);
    if (!mergedGeo) continue;
    const mat = b.mat.clone();
    if (useColor) { mat.vertexColors = true; if (mat.color) mat.color.set(0xffffff); }
    const mesh = new THREE.Mesh(mergedGeo, mat);
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    mesh.matrixAutoUpdate = false;
    mesh.name = "batched";
    root.add(mesh);
    merged++;
    for (const s of b.sources) {
      s.removeFromParent();
      removed++;
    }
  }
  return { merged, removed };
}
const _tmp = new THREE.Color();

// Merge the direct Mesh children of one node (which move rigidly with it) by material signature.
function mergeDirectChildren(node) {
  const kids = node.children.filter((o) => o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && !Array.isArray(o.material) && !o.userData.noBatch && o.visible
    && (o.material.isMeshLambertMaterial || o.material.isMeshBasicMaterial || o.material.isMeshPhongMaterial));
  if (kids.length < 2) return 0;
  const buckets = new Map();
  for (const o of kids) {
    const key = materialKey(o.material);
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push(o);
  }
  let removed = 0;
  for (const list of buckets.values()) {
    if (list.length < 2) continue;
    const geoms = list.map((o) => {
      o.updateMatrix();
      return bakeGeometry(o.geometry, o.matrix, o.material.color || new THREE.Color(1, 1, 1), true);
    });
    const mergedGeo = mergeGeometries(geoms, false);
    if (!mergedGeo) continue;
    const mat = list[0].material.clone();
    mat.vertexColors = true;
    if (mat.color) mat.color.set(0xffffff);
    const mesh = new THREE.Mesh(mergedGeo, mat);
    mesh.name = "rigidBatched";
    mesh.renderOrder = list[0].renderOrder;
    node.add(mesh);
    for (const o of list) { node.remove(o); removed++; }
  }
  return removed;
}

/** Recursively merge rigid sibling meshes (e.g. character parts attached to one joint, flag parts). */
export function batchRigidSiblings(root, skipRoots = new Set()) {
  let removed = 0;
  const visit = (node, isRoot = false) => {
    if (skipRoots.has(node) || ("goldenBoy" in node.userData)) return;
    if (!isRoot && node.userData.noBatch) return;
    removed += mergeDirectChildren(node);
    for (const c of [...node.children]) visit(c);
  };
  visit(root, true);
  return removed;
}
