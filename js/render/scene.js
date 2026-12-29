import * as THREE from '../../vendor/three.module.js';
import { clamp, lerp, damp } from '../core/util.js';
import { textures, mat } from './meshes.js';
import { riverGeometry, getRiverCurves, WATER_Y } from './geo.js';

export const CAM = {
  tx: 0, tz: 0, view: 40, viewTarget: 40,
  minView: 16, maxView: 82,
  tilt: 0.95,
  shakeT: 0, shakeAmp: 0, offX: 0, offZ: 0
};

let renderer, scene, camera, sun, hemi, sunTarget, skyMesh, groundMesh;
const waterMats = [];
const particleSystems = [];
let quality = 'med';

export const Q = {
  low: { pr: 1, shadow: 0, trees: 300, grass: 260, motes: 50 },
  med: { pr: 1.3, shadow: 1024, trees: 620, grass: 520, motes: 110 },
  high: { pr: 2, shadow: 2048, trees: 1100, grass: 900, motes: 200 }
};

export const state = { tod: 0.22, night: 0, rain: 0, sunColor: new THREE.Color(), fog: new THREE.Color(0xcfe6ea) };

export function detectQuality() {
  const c = navigator.hardwareConcurrency || 4;
  const mobile = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);
  const mem = navigator.deviceMemory || (mobile ? 4 : 8);
  if (mobile && (c <= 4 || mem <= 4)) return 'low';
  if (mobile) return 'med';
  return c >= 8 ? 'high' : 'med';
}

export function init(canvas) {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = false;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.NoToneMapping;

  scene = new THREE.Scene();
  /* linear fog tuned to the orthographic rig: the camera sits ~90 units from the
     ground, so an exponential fog would veil the whole farm. near/far are moved
     by weather in update() instead. */
  scene.fog = new THREE.Fog(0x9fc4d8, 96, 340);

  camera = new THREE.OrthographicCamera(-20, 20, 12, -12, 0.1, 500);
  camera.position.set(0, 60, 40);
  camera.lookAt(0, 0, 0);

  hemi = new THREE.HemisphereLight(0xbfe4ff, 0x4a6b3a, 0.85);
  scene.add(hemi);
  sun = new THREE.DirectionalLight(0xfff0d0, 1.6);
  sunTarget = new THREE.Object3D();
  sun.target = sunTarget;
  scene.add(sun, sunTarget);
  scene.add(new THREE.AmbientLight(0x9fb8d0, 0.32));

  buildSky();
  buildWater();
  textures();
  setQuality(detectQuality());
  resize();
  window.addEventListener('resize', resize, { passive: true });
  window.addEventListener('orientationchange', () => setTimeout(resize, 220), { passive: true });
  return { renderer, scene, camera };
}

export function getRenderer() { return renderer; }
export function getScene() { return scene; }
export function getCamera() { return camera; }

function buildSky() {
  const g = new THREE.SphereGeometry(240, 24, 16);
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      top: { value: new THREE.Color(0x6fb6dd) }, bot: { value: new THREE.Color(0xd8eef6) },
      glow: { value: new THREE.Color(0xffd9a0) }, sunDir: { value: new THREE.Vector3(0, 1, 0) }
    },
    vertexShader: `varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      varying vec3 vP; uniform vec3 top; uniform vec3 bot; uniform vec3 glow; uniform vec3 sunDir;
      void main(){
        vec3 d = normalize(vP);
        float h = clamp(d.y*1.15+0.12, 0.0, 1.0);
        vec3 c = mix(bot, top, pow(h, 0.7));
        c += glow * pow(max(dot(d, normalize(sunDir)), 0.0), 12.0) * 0.7;
        c = mix(c, bot, smoothstep(0.4, 0.0, abs(d.y))*0.3);
        gl_FragColor = vec4(c, 1.0);
      }`
  });
  skyMesh = new THREE.Mesh(g, m);
  skyMesh.frustumCulled = false;
  scene.add(skyMesh);
}

function buildWater() {
  for (const rv of getRiverCurves()) {
    const m = new THREE.ShaderMaterial({
      /* fog: false — a ShaderMaterial must carry three's fog uniforms itself, so
         the river mixes the scene fog by hand from the uniforms below. */
      transparent: true, fog: false, side: THREE.DoubleSide,
      uniforms: {
        t: { value: 0 }, deep: { value: new THREE.Color(0x123f52) }, shallow: { value: new THREE.Color(0x48a3ae) },
        foam: { value: new THREE.Color(0xdff6fb) }, night: { value: 0 },
        fogColor: { value: new THREE.Color(0x9fc4d8) }, fogNear: { value: 96 }, fogFar: { value: 340 }
      },
      vertexShader: `
        varying vec2 vUv;
        varying float vDepth;
        uniform float t;
        void main(){
          vUv = uv;
          vec3 p = position;
          p.y += sin(uv.x*3.0 + t*1.7)*0.045 + sin(uv.y*7.0 - t*2.2)*0.025;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          vDepth = -mv.z;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `
        varying vec2 vUv;
        varying float vDepth;
        uniform float t; uniform vec3 deep; uniform vec3 shallow; uniform vec3 foam; uniform float night;
        uniform vec3 fogColor; uniform float fogNear; uniform float fogFar;
        void main(){
          float across = clamp(min(vUv.y, 1.0 - vUv.y) * 2.0, 0.0, 1.0);
          float flow = vUv.x * 5.0 - t * 0.5;
          vec3 c = mix(shallow, deep, smoothstep(0.0, 1.0, across));
          float l1 = pow(abs(sin(flow * 3.0 + sin(vUv.y * 9.0 + t * 0.8) * 1.2)), 12.0);
          float l2 = pow(abs(sin(flow * 7.0 - t * 1.3 + cos(vUv.y * 14.0) * 2.0)), 16.0);
          c += foam * (l1 * 0.55 + l2 * 0.4) * (1.0 - night * 0.6);
          c = mix(foam * 0.72, c, smoothstep(0.0, 0.22, across));
          c *= mix(1.0, 0.45, night);
          float a = 0.94;
          float ff = smoothstep(fogNear, fogFar, vDepth);
          c = mix(c, fogColor, ff);
          a *= 1.0 - ff * 0.35;
          gl_FragColor = vec4(c, a);
        }`
    });
    const mesh = new THREE.Mesh(riverGeometry(rv), m);
    mesh.renderOrder = 1;
    scene.add(mesh);
    waterMats.push(m);
    scene.add(new THREE.Mesh(riverGeometry(rv, { width: rv.width + 1.6, y: WATER_Y - 0.6 }), mat(0x16323c)));
    scene.add(new THREE.Mesh(riverGeometry(rv, { width: rv.width + 3.0, y: -0.05 }), mat(0x8a7048, { map: textures().soil })));
  }
}

export function buildGround() {
  if (groundMesh) return groundMesh;
  const g = new THREE.PlaneGeometry(560, 700, 1, 1);
  g.rotateX(-Math.PI / 2);
  groundMesh = new THREE.Mesh(g, mat(0xa8c09a, { map: textures().forest }));
  groundMesh.position.set(0, -0.04, 68);
  groundMesh.receiveShadow = true;
  scene.add(groundMesh);
  return groundMesh;
}

export function setQuality(q) {
  if (!Q[q]) q = 'med';
  quality = q;
  if (!renderer) return quality;
  const cfg = Q[q];
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, cfg.pr));
  renderer.shadowMap.enabled = cfg.shadow > 0;
  sun.castShadow = cfg.shadow > 0;
  if (cfg.shadow > 0) {
    sun.shadow.mapSize.set(cfg.shadow, cfg.shadow);
    sun.shadow.camera.near = 1; sun.shadow.camera.far = 220;
    sun.shadow.camera.left = -30; sun.shadow.camera.right = 30;
    sun.shadow.camera.top = 30; sun.shadow.camera.bottom = -30;
    sun.shadow.bias = -0.0015;
    sun.shadow.normalBias = 0.04;
    sun.shadow.radius = 2.4;
  }
  return quality;
}
export function getQuality() { return quality; }

function resize() {
  if (!renderer) return;
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  const aspect = w / h;
  const v = CAM.view * (aspect < 1 ? 1.5 : 1);
  camera.left = -v * aspect / 2; camera.right = v * aspect / 2;
  camera.top = v / 2; camera.bottom = -v / 2;
  camera.updateProjectionMatrix();
}

export function setView(v) { CAM.viewTarget = clamp(v, CAM.minView, CAM.maxView); }
export function zoomBy(d) { setView(CAM.viewTarget * (1 + d)); }
export function getView() { return CAM.viewTarget; }
export function clampTarget(x, z) { return [clamp(x, -72, 72), clamp(z, -62, 214)]; }
export function panBy(dx, dz) {
  const k = CAM.view / Math.max(300, window.innerHeight);
  CAM.tx = clamp(CAM.tx + dx * k, -72, 72);
  CAM.tz = clamp(CAM.tz + dz * k, -62, 214);
}
export function focusOn(x, z) { const [a, b] = clampTarget(x, z); CAM.tx = a; CAM.tz = b; }
export function nudge(dx, dz) { CAM.offX += dx; CAM.offZ += dz; }
export function shake(a = 0.3) { CAM.shakeAmp = Math.max(CAM.shakeAmp, a); CAM.shakeT = 0.5; }

const _v = new THREE.Vector3();
export function screenToGround(clientX, clientY, groundY = 0) {
  const w = window.innerWidth, h = window.innerHeight;
  const ndc = _v.set((clientX / w) * 2 - 1, -(clientY / h) * 2 + 1, 0.5).unproject(camera);
  const dir = ndc.sub(camera.position).normalize();
  const t = (camera.position.y - groundY) / (dir.y || -1e-6);
  return { x: camera.position.x + dir.x * t, z: camera.position.z + dir.z * t };
}

const KEY = [
  { t: 0.00, sun: 0xffb070, sky: 0x2a3550, fog: 0x4a4a66, hi: 0.40, si: 0.30, night: 0.85 },
  { t: 0.10, sun: 0xffc090, sky: 0x7a90b8, fog: 0xd8a888, hi: 0.60, si: 0.80, night: 0.35 },
  { t: 0.20, sun: 0xfff0cc, sky: 0x8fc4e0, fog: 0xcfe6ea, hi: 0.82, si: 1.40, night: 0.05 },
  { t: 0.42, sun: 0xfff8e8, sky: 0x8fd0e8, fog: 0xd6ecf0, hi: 0.92, si: 1.62, night: 0 },
  { t: 0.62, sun: 0xfff0d0, sky: 0x86c8e0, fog: 0xd0e4e8, hi: 0.86, si: 1.45, night: 0.02 },
  { t: 0.76, sun: 0xffb070, sky: 0x6a88b0, fog: 0xe0a070, hi: 0.62, si: 0.95, night: 0.25 },
  { t: 0.88, sun: 0x6f80b8, sky: 0x222e48, fog: 0x39445e, hi: 0.34, si: 0.34, night: 0.78 },
  { t: 1.00, sun: 0xffb070, sky: 0x2a3550, fog: 0x4a4a66, hi: 0.40, si: 0.30, night: 0.85 }
];
const _c1 = new THREE.Color(), _c2 = new THREE.Color(), _c3 = new THREE.Color(), _c4 = new THREE.Color();
const _sky = new THREE.Color(), _fog = new THREE.Color();

function keyAt(t) {
  t = ((t % 1) + 1) % 1;
  for (let i = 0; i < KEY.length - 1; i++) {
    const a = KEY[i], b = KEY[i + 1];
    if (t >= a.t && t <= b.t) {
      const f = (t - a.t) / (b.t - a.t);
      _sky.setHex(a.sky).lerp(_c1.setHex(b.sky), f);
      _fog.setHex(a.fog).lerp(_c2.setHex(b.fog), f);
      return {
        sun: _c3.setHex(a.sun).lerp(_c4.setHex(b.sun), f),
        sky: _sky, fogc: _fog,
        hi: lerp(a.hi, b.hi, f), si: lerp(a.si, b.si, f), night: lerp(a.night, b.night, f)
      };
    }
  }
  return { sun: _c3.setHex(0xffffff), sky: _sky.setHex(0x8fd0e8), fogc: _fog.setHex(0xcfe6ea), hi: 0.9, si: 1.6, night: 0 };
}

/* ── colour grade ───────────────────────────────────────────────
   Two fixed layers above the canvas. Style writes are throttled to
   ~10 Hz because the day cycle runs in minutes and every write
   invalidates the compositor. */
let gWarm = null, gCool = null, gAt = -1;
function bump(t, c, w) { const d = Math.abs(t - c); return clamp(1 - Math.min(d, 1 - d) / w, 0, 1); }
function grade(k, rain, tod, elapsed) {
  if (gWarm === null) { gWarm = document.getElementById('g-warm'); gCool = document.getElementById('g-cool'); }
  if (!gWarm || !gCool) return;
  if (elapsed - gAt < 0.1) return;
  gAt = elapsed;
  const gold = Math.max(bump(tod, 0.09, 0.10), bump(tod, 0.77, 0.10));
  const night = clamp(k.night, 0, 1);
  gWarm.style.opacity = (gold * 0.9 * (1 - rain * 0.65)).toFixed(3);
  gCool.style.opacity = (night * 0.86 + rain * 0.14).toFixed(3);
}

export function update(dt, elapsed) {
  CAM.view = damp(CAM.view, CAM.viewTarget, 9, dt);
  resize();

  let sx = 0, sy = 0;
  if (CAM.shakeT > 0) {
    CAM.shakeT -= dt;
    const a = CAM.shakeAmp * Math.min(1, Math.max(0, CAM.shakeT) / 0.5);
    sx = (Math.random() - 0.5) * a; sy = (Math.random() - 0.5) * a;
    if (CAM.shakeT <= 0) CAM.shakeAmp = 0;
  }
  CAM.offX = damp(CAM.offX, 0, 5, dt); CAM.offZ = damp(CAM.offZ, 0, 5, dt);
  const D = 90;
  camera.position.set(CAM.tx + CAM.offX + sx, Math.sin(CAM.tilt) * D, CAM.tz + CAM.offZ + Math.cos(CAM.tilt) * D + sy);
  camera.lookAt(CAM.tx + CAM.offX, 0.5, CAM.tz + CAM.offZ);

  const k = keyAt(state.tod);
  const rain = state.rain;
  sun.color.copy(k.sun);
  sun.intensity = k.si * (1 - rain * 0.5);
  hemi.intensity = k.hi * (1 - rain * 0.25);
  hemi.color.setHex(rain > 0.4 ? 0x8a9ab0 : 0xbfe4ff);
  const fogC = _fog.copy(k.fogc).lerp(_c1.setHex(0x6a7684), rain * 0.55);
  scene.fog.color.copy(fogC);
  const veil = clamp(rain * 0.5 + k.night * 0.42, 0, 0.8);
  scene.fog.near = lerp(96, 34, veil);
  scene.fog.far = lerp(340, 150, veil);
  state.night = k.night;
  state.sunColor.copy(k.sun);
  state.fog.copy(fogC);
  grade(k, rain, state.tod, elapsed);

  if (skyMesh) {
    const u = skyMesh.material.uniforms;
    const elev = Math.sin(state.tod * Math.PI * 2 - Math.PI / 2);
    u.top.value.copy(k.sky).multiplyScalar(1 - rain * 0.4);
    u.bot.value.copy(fogC);
    u.glow.value.copy(k.sun);
    u.sunDir.value.set(Math.cos(state.tod * 6.283) * 0.6, Math.max(0.06, elev), Math.sin(state.tod * 6.283) * 0.4).normalize();
  }
  const sunA = state.tod * Math.PI * 2 - Math.PI / 2;
  sunTarget.position.set(CAM.tx, 0.5, CAM.tz);
  /* a high rig: at 30° elevation every tree threw a 2× height shadow across the
     whole farm, which read as stripes rather than light */
  sun.position.set(CAM.tx + Math.cos(sunA) * 34, 46 + Math.max(6, Math.sin(sunA) * 30), CAM.tz + 18);
  if (quality !== 'low' && sun.shadow.camera) sun.shadow.camera.updateProjectionMatrix();

  for (const m of waterMats) {
    m.uniforms.t.value = elapsed;
    m.uniforms.night.value = k.night;
    m.uniforms.fogColor.value.copy(fogC);
    m.uniforms.fogNear.value = scene.fog.near;
    m.uniforms.fogFar.value = scene.fog.far;
  }
  for (const p of particleSystems) {
    p.material.uniforms.t.value = elapsed;
    if (p.userData.opts.mode === 1) p.material.uniforms.rain.value = rain;
    p.visible = p.visibleFlag !== false;
  }

  renderer.render(scene, camera);
}

export function render() { if (renderer) renderer.render(scene, camera); }
export function stats() {
  if (!renderer) return null;
  const i = renderer.info;
  return { calls: i.render.calls, tris: i.render.triangles, geo: i.memory.geometries, tex: i.memory.textures, frame: i.render.frame };
}

export function setTimeOfDay(t) { state.tod = ((t % 1) + 1) % 1; }
export function setRain(v) { state.rain = clamp(v, 0, 1); }
export function setParticleVisible(p, on) { if (p) p.visibleFlag = on; }

function dotTexture(color) {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, color); g.addColorStop(0.35, color.replace(/[\d.]+\)$/, '0.55)')); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

const P_VERT = `
attribute vec4 seed;
uniform float t; uniform float size; uniform float mode; uniform float rain;
varying float vA;
void main(){
  vec3 p = position;
  float s = seed.x, ph = seed.y * 6.2831, sp = 0.4 + seed.z;
  if (mode < 0.5) {
    p.x += sin(t*0.5*sp + ph)*2.0 + sin(t*0.17 + ph*3.0)*1.2;
    p.y += sin(t*0.7*sp + ph*2.0)*0.7 + 0.7;
    p.z += cos(t*0.42*sp + ph)*2.0;
    vA = (0.3 + 0.7*abs(sin(t*1.7*sp + ph))) * (1.0 - rain);
  } else if (mode < 1.5) {
    p.y -= mod(t*(16.0+sp*8.0) + ph*13.0, 30.0);
    p.x += sin(t*0.6 + ph)*0.6;
    vA = rain;
  } else if (mode < 2.5) {
    p.x += sin(t*0.35*sp + ph)*3.0;
    p.y -= mod(t*(0.6*sp+0.25) + ph*7.0, 20.0);
    p.z += cos(t*0.28*sp + ph)*3.0;
    vA = 0.75;
  } else {
    p.y += sin(t*0.9*sp + ph)*0.6 + 0.6;
    p.x += sin(t*0.4 + ph*2.0)*1.5;
    vA = 0.4 + 0.6*(0.5+0.5*sin(t*2.0*sp + ph));
  }
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_PointSize = size * (0.6 + seed.w * 0.8);
  gl_Position = projectionMatrix * mv;
}`;
const P_FRAG = `
uniform sampler2D map; uniform vec3 color; varying float vA;
void main(){
  vec4 tex = texture2D(map, gl_PointCoord);
  gl_FragColor = vec4(color, tex.a * vA);
  if (gl_FragColor.a < 0.015) discard;
}`;

export function addParticles(opts) {
  const n = Math.max(1, opts.count | 0);
  const pos = new Float32Array(n * 3), sd = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    pos[i * 3] = (Math.random() - 0.5) * opts.spread;
    pos[i * 3 + 1] = (opts.y0 || 0) + Math.random() * (opts.yRange || 4);
    pos[i * 3 + 2] = (Math.random() - 0.5) * opts.spread;
    sd[i * 4] = Math.random(); sd[i * 4 + 1] = Math.random(); sd[i * 4 + 2] = Math.random(); sd[i * 4 + 3] = Math.random();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('seed', new THREE.BufferAttribute(sd, 4));
  const m = new THREE.ShaderMaterial({
    uniforms: {
      t: { value: 0 }, size: { value: opts.size || 18 }, mode: { value: opts.mode },
      rain: { value: 0 }, map: { value: opts.texture || dotTexture('rgba(255,255,255,1)') },
      color: { value: new THREE.Color(opts.color || 0xffffff) }
    },
    vertexShader: P_VERT, fragmentShader: P_FRAG,
    transparent: true, depthWrite: false,
    blending: opts.blending || THREE.AdditiveBlending
  });
  const p = new THREE.Points(g, m);
  p.frustumCulled = false;
  p.userData.opts = opts;
  p.position.set(opts.cx || 0, 0, opts.cz || 0);
  scene.add(p);
  particleSystems.push(p);
  return p;
}

export { WATER_Y };
