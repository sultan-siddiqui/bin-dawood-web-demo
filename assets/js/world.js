/* The dot and everything it carries.
   Positions come from the page layout: any element can be a target, so the scene follows
   RTL, breakpoints and font sizes without separate numbers for each device. */
import * as THREE from 'three';
import { RoomEnvironment } from '../vendor/RoomEnvironment.js';
import { catalogue, loadLogos } from './models.js';

const FOV = 26, CAM = 11;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);
const back = (t) => 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2);

export async function createWorld(canvas, opts = {}) {
  const { base = './', only = null, dotColor = '#E82428', still = false } = opts;
  const stage = canvas.parentElement;
  const small = () => innerWidth < 760;

  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.02;
  renderer.shadowMap.enabled = !small();
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.03).texture;
  scene.environmentIntensity = 0.72;
  pm.dispose();
  const key = new THREE.DirectionalLight('#FFF6EA', 2.1);
  key.position.set(-3.5, 6, 7); key.castShadow = true;
  key.shadow.mapSize.set(1536, 1536); key.shadow.radius = 7; key.shadow.bias = -0.0006; key.shadow.normalBias = 0.03;
  Object.assign(key.shadow.camera, { left: -5, right: 5, top: 3.6, bottom: -3.6, near: 1, far: 18 });
  const rim = new THREE.DirectionalLight('#8FB0FF', 1.1); rim.position.set(5, 1, -4);
  scene.add(key, rim);
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 40);
  camera.position.z = CAM;

  const root = new THREE.Group(); scene.add(root);
  await Promise.all([document.fonts.load('84px "GE Dinar One"', 'حليب'), document.fonts.load('600 34px Poppins'), document.fonts.load('700 92px Poppins')]).catch(() => {});
  const logos = await loadLogos(base);

  const dot = new THREE.Mesh(new THREE.SphereGeometry(1, 72, 48), new THREE.MeshPhysicalMaterial({ color: dotColor, roughness: 0.24, clearcoat: 1, clearcoatRoughness: 0.12, envMapIntensity: 1.1 }));
  dot.castShadow = dot.receiveShadow = true;
  root.add(dot);

  let list = catalogue(logos);
  if (only) list = list.filter((c) => c[1] === only);
  const items = list.map(([name, cluster, make, size, slot], i) => {
    const holder = new THREE.Group(), model = make();
    holder.add(model); root.add(holder);
    const n = list.length, g = (i * 0.618034) % 1;
    return {
      name, cluster, holder, model, size, slot, i,
      a: (i / n) * Math.PI * 2 + (i % 3) * 0.16,
      r: only ? 1.34 + (i % 2) * 0.26 : 1.3 + (i % 3) * 0.26,
      y: (g - 0.5) * 1.75, tilt: 0.34 + ((i * 7) % 5) * 0.035,
      spin: new THREE.Vector3((g - 0.5) * 0.5, 0.25 + g * 0.3, (0.5 - g) * 0.4), phase: g * 6.28,
      push: new THREE.Vector2(),
    };
  });

  /* ---- layout → world ---- */
  let W = 1, H = 1, worldH = 1, worldW = 1;
  const orbitEl = stage.querySelector('[data-orbit]');
  const stopEl = stage.querySelector('[data-stop]');
  const clusterEls = Object.fromEntries([...stage.querySelectorAll('[data-cluster]')].map((e) => [e.dataset.cluster, e]));
  const T = { orbit: { x: 0, y: 0, s: 1 }, stop: { x: 0, y: 0, s: 0.05 }, clusters: {} };
  const toWorld = (el, out = {}) => {
    const s = stage.getBoundingClientRect(), r = el.getBoundingClientRect();
    out.x = ((r.left + r.width / 2 - s.left) / W - 0.5) * worldW;
    out.y = (0.5 - (r.top + r.height / 2 - s.top) / H) * worldH;
    out.w = (r.width / W) * worldW; out.h = (r.height / H) * worldH;
    out.s = Math.min(out.w, out.h);
    return out;
  };
  function measure() {
    W = stage.clientWidth || 1; H = stage.clientHeight || 1;
    worldH = 2 * CAM * Math.tan((FOV * Math.PI) / 360); worldW = (worldH * W) / H;
    camera.aspect = W / H; camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, small() ? 1.6 : 1.75));
    renderer.setSize(W, H, false);
    if (orbitEl) toWorld(orbitEl, T.orbit);
    if (stopEl) toWorld(stopEl, T.stop);
    for (const k in clusterEls) T.clusters[k] = toWorld(clusterEls[k], T.clusters[k] || {});
  }
  measure();
  const ro = new ResizeObserver(() => { measure(); if (still) frame(0); }); ro.observe(stage);

  /* ---- state ---- */
  const S = { burst: still ? 1 : 0, sort: 0, sortT: 0, mx: 0, my: 0, tx: 0, ty: 0, px: 9, py: 9, from: null, fly: 1, hover: null };
  addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    S.tx = e.clientX / innerWidth - 0.5; S.ty = e.clientY / innerHeight - 0.5;
    const r = stage.getBoundingClientRect();
    S.px = ((e.clientX - r.left) / W - 0.5) * worldW; S.py = (0.5 - (e.clientY - r.top) / H) * worldH;
  }, { passive: true });

  const v = new THREE.Vector3();
  function frame(t) {
    S.mx = lerp(S.mx, S.tx, 0.06); S.my = lerp(S.my, S.ty, 0.06);
    S.sort = still ? S.sortT : lerp(S.sort, S.sortT, 0.12);
    const p = S.sort, o = T.orbit, dotR = o.s * 0.5 * (only ? 0.42 : 0.42);

    /* the dot: logo → centre of the orbit → full stop of the next headline */
    const f = smooth(S.fly), d = smooth(clamp((p - 0.04) / 0.7));
    let dx = o.x, dy = o.y + Math.sin(t * 0.9) * 0.03 * o.s, ds = dotR * (0.94 + 0.06 * S.burst);
    if (S.from && S.fly < 1) { dx = lerp(S.from.x, dx, f); dy = lerp(S.from.y, dy, f); ds = lerp(S.from.r, ds, f); }
    if (!only) { dx = lerp(dx, T.stop.x, d); dy = lerp(dy, T.stop.y, d); ds = lerp(ds, T.stop.s / 2, d); }
    dot.position.set(dx, dy, lerp(0, -0.02, d)); dot.scale.setScalar(Math.max(ds, 0.0001)); dot.receiveShadow = d < 0.6;

    for (const it of items) {
      const b = clamp(S.burst * 1.7 - (it.i / items.length) * 0.7), bo = b <= 0 ? 0 : back(b);
      const ang = it.a + t * (only ? 0.16 : 0.11) + S.mx * 0.35;
      const R = dotR * it.r * 1.13 * bo;
      v.set(Math.cos(ang) * R, 0, Math.sin(ang) * R * 0.92);
      v.y = -v.z * Math.sin(it.tilt) + it.y * dotR * bo + Math.sin(t * 0.8 + it.phase) * 0.05 * o.s;
      const unit = o.s * 0.142 * it.size * Math.max(bo, 0) * (only ? 1.32 : 1);
      let x = o.x + v.x, y = o.y + v.y, z = v.z, s = unit;
      let rx = 0.18 + Math.sin(t * 0.5 + it.phase) * 0.16 + it.spin.x, ry = t * it.spin.y + it.phase, rz = it.spin.z;

      const c = T.clusters[it.cluster];
      if (c && p > 0.001) {
        const q = smooth(clamp((p * 1.35 - (it.i / items.length) * 0.35)));
        const [sx, sy, sz, sr] = it.slot, hov = S.hover === it.cluster ? 1 : 0;
        it.h = lerp(it.h || 0, hov, 0.1);
        const cx = c.x + sx * c.s * (1 + it.h * 0.12), cy = c.y + sy * c.s * (1 + it.h * 0.12) + Math.sin(t * 0.9 + it.phase) * 0.02 * c.s;
        x = lerp(x, cx, q); y = lerp(y, cy, q); z = lerp(z, sz * c.s * 0.35, q) + Math.sin(q * Math.PI) * 0.7;
        s = lerp(s, c.s * 0.3 * it.size * (1 + it.h * 0.08), q);
        const full = Math.PI * 2, back0 = ry - Math.round((ry - sr) / full) * full;
        rx = lerp(rx, 0.14 + S.my * 0.3, q); ry = lerp(back0, sr + S.mx * 0.5 + Math.sin(t * 0.5 + it.phase) * 0.12, q); rz = lerp(rz, 0, q);
      }
      /* items lean away from the pointer */
      const ddx = x - S.px, ddy = y - S.py, dist = Math.hypot(ddx, ddy), reach = 0.75;
      const k = dist < reach ? (1 - dist / reach) * 0.22 : 0;
      it.push.x = lerp(it.push.x, (ddx / (dist || 1)) * k, 0.09); it.push.y = lerp(it.push.y, (ddy / (dist || 1)) * k, 0.09);
      it.holder.position.set(x + it.push.x, y + it.push.y, z);
      it.holder.scale.setScalar(Math.max(s, 0.0001));
      it.holder.rotation.set(rx + it.push.y * 2, ry, rz - it.push.x * 2);
      it.holder.visible = s > 0.002;
    }
    camera.position.x = S.mx * 0.5; camera.position.y = -S.my * 0.35; camera.lookAt(0, 0, 0);
    renderer.render(scene, camera);
  }

  /* ---- run only while on screen ---- */
  let on = false, raf = 0, t0 = 0, tAcc = 0;
  const loop = (now) => {
    if (!on) return;
    const dt = Math.min((now - t0) / 1000, 0.05); t0 = now; tAcc += dt;
    if (S.run) S.burst = Math.min(1, S.burst + dt / 1.9);
    if (S.fly < 1) S.fly = Math.min(1, S.fly + dt / 1.05);
    if (S.run && S.fly >= 0.72 && !S.open) { S.open = true; }
    frame(tAcc); raf = requestAnimationFrame(loop);
  };
  const io = new IntersectionObserver(([e]) => {
    const next = e.isIntersecting && !still;
    if (next && !on) { on = true; t0 = performance.now(); raf = requestAnimationFrame(loop); } else if (!next) { on = false; cancelAnimationFrame(raf); }
  }, { rootMargin: '10%' });
  io.observe(stage);
  if (still) { renderer.compile(scene, camera); frame(1.2); }

  return {
    S, measure, items,
    /* rect: the logo dot on the loading screen, so the same dot carries on into the scene */
    start(rect) {
      measure();
      if (still) return;
      if (rect) {
        const s = stage.getBoundingClientRect();
        S.from = { x: ((rect.left + rect.width / 2 - s.left) / W - 0.5) * worldW, y: (0.5 - (rect.top + rect.height / 2 - s.top) / H) * worldH, r: (rect.width / 2 / H) * worldH };
        S.fly = 0; setTimeout(() => { S.run = true; }, 620);
      } else S.run = true;
    },
    sort(p) { S.sortT = p; if (still) frame(1.2); },
    hover(c) { S.hover = c; },
  };
}
