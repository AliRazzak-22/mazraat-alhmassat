import * as THREE from '../../vendor/three.module.js';
import { gradientMap } from './meshes.js';

let bakeMat = null;
export function bakeMaterial() {
  if (bakeMat) return bakeMat;
  bakeMat = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: gradientMap() });
  return bakeMat;
}

function paint(g, color, emissiveBoost) {
  const n = g.attributes.position.count;
  const arr = new Float32Array(n * 3);
  const c = color || new THREE.Color(0xffffff);
  const r = Math.min(1, c.r * (emissiveBoost || 1)), gg = Math.min(1, c.g * (emissiveBoost || 1)), b = Math.min(1, c.b * (emissiveBoost || 1));
  for (let i = 0; i < n; i++) { arr[i * 3] = r; arr[i * 3 + 1] = gg; arr[i * 3 + 2] = b; }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return g;
}

export function mergeGeos(list) {
  let pc = 0, vc = 0;
  const parts = [];
  for (const g of list) {
    const ng = g.index ? g.toNonIndexed() : g;
    if (!ng.attributes.normal) ng.computeVertexNormals();
    pc += ng.attributes.position.count;
    parts.push(ng);
  }
  const pos = new Float32Array(pc * 3), nor = new Float32Array(pc * 3), col = new Float32Array(pc * 3);
  let o = 0;
  for (const g of parts) {
    const p = g.attributes.position.array, n = g.attributes.normal.array;
    const c = g.attributes.color ? g.attributes.color.array : null;
    pos.set(p, o * 3); nor.set(n, o * 3);
    if (c) col.set(c, o * 3); else col.fill(1, o * 3, (o + g.attributes.position.count) * 3);
    o += g.attributes.position.count;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  out.computeBoundingSphere();
  for (const g of parts) if (!list.includes(g)) g.dispose();
  return out;
}

// flatten a builder group into one mesh (one draw call); `skip` names parts to keep separate
export function bake(group, opts = {}) {
  const keep = [];
  const list = [];
  group.updateMatrixWorld(true);
  group.traverse(o => {
    if (!o.isMesh) return;
    if (opts.skip && opts.skip(o)) return;
    const src = o.geometry;
    const g = src.clone();
    g.applyMatrix4(o.matrixWorld);
    const col = o.material && o.material.color ? o.material.color : new THREE.Color(0xffffff);
    const em = o.material && o.material.emissive && o.material.emissiveIntensity
      ? 1 + o.material.emissiveIntensity * 0.55 : 1;
    paint(g, col, em);
    list.push(g);
  });
  if (!list.length) return null;
  const geo = mergeGeos(list);
  for (const g of list) g.dispose();
  const m = new THREE.Mesh(geo, opts.material || bakeMaterial());
  m.castShadow = opts.cast !== false;
  m.receiveShadow = opts.receive !== false;
  m.position.copy(opts.position || new THREE.Vector3(0, 0, 0));
  if (opts.matrix) { m.position.set(0, 0, 0); m.matrixAutoUpdate = false; m.matrix.copy(opts.matrix); }
  return m;
}

// instance a baked geometry many times with per-instance transforms
export function instance(geo, matrices, opts = {}) {
  if (!geo || !matrices.length) return null;
  const im = new THREE.InstancedMesh(geo, opts.material || bakeMaterial(), matrices.length);
  for (let i = 0; i < matrices.length; i++) im.setMatrixAt(i, matrices[i]);
  im.instanceMatrix.needsUpdate = true;
  im.castShadow = opts.cast !== false;
  im.receiveShadow = opts.receive === true;
  im.frustumCulled = opts.cull !== false;
  if (opts.name) im.name = opts.name;
  return im;
}

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3();
export function transformMat(x, y, z, rx, ry, rz, sx, sy, sz) {
  _e.set(rx || 0, ry || 0, rz || 0);
  _q.setFromEuler(_e);
  _v.set(x, y, z);
  _s.set(sx === undefined ? 1 : sx, sy === undefined ? 1 : sy, sz === undefined ? 1 : sz);
  return new THREE.Matrix4().compose(_v, _q, _s);
}
