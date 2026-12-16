/* Every product in the 3D world is modelled here in code: no downloads, no licences. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from '../vendor/RoundedBoxGeometry.js';

const cache = new Map();
const mat = (color, o = {}) => {
  const key = color + JSON.stringify(o);
  if (!cache.has(key)) cache.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.42, metalness: 0, ...o }));
  return cache.get(key);
};
const mesh = (g, m, x = 0, y = 0, z = 0) => {
  const o = new THREE.Mesh(g, m);
  o.position.set(x, y, z);
  o.castShadow = o.receiveShadow = true;
  return o;
};
const rbox = (w, h, d, r = 0.05, s = 4) => new RoundedBoxGeometry(w, h, d, s, r);
const group = (...kids) => { const g = new THREE.Group(); kids.forEach((k) => g.add(k)); return g; };

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
const loadImg = (src) => new Promise((res) => {
  const i = new Image();
  i.onload = () => res(i);
  i.onerror = () => res(null);
  i.src = src;
});
function fit(x, img, cx, cy, maxW, maxH) {
  if (!img) return;
  const s = Math.min(maxW / img.width, maxH / img.height);
  x.drawImage(img, cx - (img.width * s) / 2, cy - (img.height * s) / 2, img.width * s, img.height * s);
}
const face = (w, h, tex, rough = 0.5) => new THREE.Mesh(
  new THREE.PlaneGeometry(w, h),
  new THREE.MeshStandardMaterial({ map: tex, roughness: rough, transparent: true }),
);

/* ---------- produce ---------- */
function peel() {
  return canvasTex(256, 256, (x, w, h) => {
    x.fillStyle = '#808080'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) {
      x.fillStyle = `rgba(${Math.random() > 0.5 ? '40,40,40' : '190,190,190'},.35)`;
      x.beginPath(); x.arc(Math.random() * w, Math.random() * h, Math.random() * 1.6 + 0.5, 0, 7); x.fill();
    }
  });
}
function leaf(len = 0.3) {
  const s = new THREE.Shape();
  s.moveTo(0, 0); s.quadraticCurveTo(len * 0.5, len * 0.45, len, 0); s.quadraticCurveTo(len * 0.5, -len * 0.45, 0, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.015, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 1 });
  return mesh(g, mat('#3F9B35'));
}
export function orange() {
  const t = peel(); t.repeat.set(3, 2); t.wrapS = t.wrapT = THREE.RepeatWrapping;
  const b = mesh(new THREE.SphereGeometry(0.46, 40, 28), new THREE.MeshStandardMaterial({ color: '#FF8410', roughness: 0.5, bumpMap: t, bumpScale: 0.8 }));
  b.scale.y = 0.95;
  const stem = mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.08, 8), mat('#5C7A2C'), 0, 0.45, 0);
  const l = leaf(0.36); l.position.set(0.02, 0.45, 0); l.rotation.set(-0.5, 0.3, 0.35);
  return group(b, stem, l);
}
function lathe(points, color, o) {
  const curve = new THREE.SplineCurve(points.map((p) => new THREE.Vector2(p[0], p[1])));
  return mesh(new THREE.LatheGeometry(curve.getPoints(48), 44), mat(color, o));
}
export function apple() {
  const b = lathe([[0.001, -0.36], [0.14, -0.42], [0.34, -0.3], [0.46, 0], [0.43, 0.24], [0.26, 0.38], [0.1, 0.34], [0.001, 0.24]], '#79B93A', { roughness: 0.28 });
  const stem = mesh(new THREE.CylinderGeometry(0.016, 0.026, 0.24, 8), mat('#6A4A2B'), 0.02, 0.38, 0); stem.rotation.z = -0.2;
  const l = leaf(0.28); l.position.set(0.05, 0.42, 0); l.rotation.set(-0.4, -0.2, 0.3);
  return group(b, stem, l);
}
export function lemon() {
  const b = lathe([[0.001, -0.52], [0.07, -0.47], [0.2, -0.36], [0.34, -0.12], [0.35, 0.08], [0.24, 0.32], [0.09, 0.44], [0.05, 0.5], [0.001, 0.51]], '#FFD21F', { roughness: 0.42 });
  b.rotation.z = 1.1;
  return group(b);
}

/* ---------- retail ---------- */
export function bag(logo, body, ink) {
  const w = 0.78, h = 0.9, d = 0.36;
  const g = group();
  const geo = new THREE.BoxGeometry(w, h, d, 1, 1, 1);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) { p.setX(i, p.getX(i) * 0.9); p.setZ(i, p.getZ(i) * 0.92); }
  geo.computeVertexNormals();
  g.add(mesh(geo, mat(body, { roughness: 0.62, side: THREE.DoubleSide })));
  const inner = mesh(new THREE.BoxGeometry(w * 0.94, 0.02, d * 0.86), mat('#0D1436', { roughness: 0.9 }), 0, h / 2 + 0.002, 0);
  g.add(inner);
  const t = canvasTex(512, 590, (x, W, H) => fit(x, logo, W / 2, H * 0.52, W * 0.78, H * 0.5));
  const f = face(w * 0.94, h * 0.94, t, 0.6); f.position.z = d / 2 + 0.004; f.rotation.x = 0.012;
  const f2 = f.clone(); f2.position.z = -d / 2 - 0.004; f2.rotation.y = Math.PI;
  g.add(f, f2);
  [1, -1].forEach((s) => {
    const a = mesh(new THREE.TorusGeometry(0.17, 0.016, 10, 30, Math.PI), mat(ink, { roughness: 0.5 }), 0, h / 2 - 0.02, s * d * 0.42);
    a.scale.y = 1.35; g.add(a);
  });
  return g;
}
export function milk() {
  const w = 0.5, h = 0.66;
  const draw = canvasTex(256, 338, (x, W, H) => {
    x.fillStyle = '#FFFFFF'; x.fillRect(0, 0, W, H);
    x.fillStyle = '#2F6BFF'; x.beginPath(); x.moveTo(0, H * 0.62);
    x.bezierCurveTo(W * 0.3, H * 0.48, W * 0.6, H * 0.78, W, H * 0.58); x.lineTo(W, H); x.lineTo(0, H); x.fill();
    x.fillStyle = '#273B8F'; x.textAlign = 'center';
    x.font = '84px "GE Dinar One"'; x.fillText('حليب', W / 2, H * 0.32);
    x.font = '600 34px Poppins'; x.fillText('MILK', W / 2, H * 0.47);
  });
  const side = new THREE.MeshStandardMaterial({ map: draw, roughness: 0.45 });
  const white = mat('#FFFFFF', { roughness: 0.45 });
  const body = mesh(new THREE.BoxGeometry(w, h, w), [side, side, white, white, side, side]);
  const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, 0.2); s.closePath();
  const roof = mesh(new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }), mat('#2F6BFF'), 0, h / 2, -w / 2);
  const crimp = mesh(new THREE.BoxGeometry(0.03, 0.1, w), mat('#E7EDFF'), 0, h / 2 + 0.22, 0);
  const cap = mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.06, 24), mat('#E82428', { roughness: 0.3 }), 0.14, h / 2 + 0.12, 0.04);
  cap.rotation.z = -0.68;
  const g = group(body, roof, crimp, cap); g.children.forEach((c) => { c.position.y -= 0.1; });
  return g;
}
export function capsule() {
  const r = 0.17, l = 0.3;
  const half = (c, s) => {
    const a = mesh(new THREE.CylinderGeometry(r, r, l, 32, 1, true), mat(c, { roughness: 0.16 }), 0, (s * l) / 2, 0);
    const b = mesh(new THREE.SphereGeometry(r, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), mat(c, { roughness: 0.16 }), 0, s * l, 0);
    if (s < 0) b.rotation.x = Math.PI;
    return [a, b];
  };
  const g = group(...half('#1FA25B', 1), ...half('#FFFFFF', -1)); g.rotation.z = 0.8;
  return group(g);
}
export function medbox() {
  const t = canvasTex(360, 256, (x, W, H) => {
    x.fillStyle = '#FFF'; x.fillRect(0, 0, W, H);
    x.fillStyle = '#1FA25B'; x.fillRect(0, H * 0.76, W, H * 0.24);
    const s = 34, cx = W * 0.5, cy = H * 0.38;
    x.beginPath(); x.roundRect(cx - s * 0.5, cy - s * 1.6, s, s * 3.2, 8); x.roundRect(cx - s * 1.6, cy - s * 0.5, s * 3.2, s, 8); x.fill();
  });
  const g = group(mesh(rbox(0.8, 0.56, 0.26, 0.025), mat('#FFFFFF')));
  const f = face(0.74, 0.5, t); f.position.z = 0.132; const b = f.clone(); b.position.z = -0.132; b.rotation.y = Math.PI;
  g.add(f, b); return g;
}
export function cup() {
  const body = lathe([[0.001, -0.42], [0.2, -0.42], [0.22, -0.38], [0.27, 0.05], [0.31, 0.36]], '#FFFFFF', { roughness: 0.5 });
  const sleeve = mesh(new THREE.CylinderGeometry(0.297, 0.25, 0.34, 40, 1, true), mat('#E82428', { roughness: 0.6 }), 0, -0.02, 0);
  const lid = mesh(new THREE.CylinderGeometry(0.3, 0.335, 0.09, 40), mat('#16225C', { roughness: 0.35 }), 0, 0.4, 0);
  const lid2 = mesh(new THREE.CylinderGeometry(0.24, 0.27, 0.05, 40), mat('#16225C', { roughness: 0.35 }), 0, 0.46, 0);
  return group(body, sleeve, lid, lid2);
}

/* ---------- distribution ---------- */
export function carton(dot = true) {
  const g = group(mesh(rbox(0.82, 0.62, 0.62, 0.02), mat('#D9A66B', { roughness: 0.85 })));
  g.add(mesh(new THREE.BoxGeometry(0.826, 0.626, 0.13), mat('#F1D9B4', { roughness: 0.5 })));
  if (dot) { const d = mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.01, 32), mat('#E82428'), 0.2, -0.08, 0.316); d.rotation.x = Math.PI / 2; g.add(d); }
  return g;
}
export function truck(logoWhite) {
  const blue = mat('#273B8F', { roughness: 0.3 }), dark = mat('#0D1436', { roughness: 0.5 });
  const g = group(
    mesh(rbox(1.02, 0.56, 0.46, 0.03), blue, 0.2, 0.12, 0),
    mesh(rbox(0.36, 0.5, 0.45, 0.07), mat('#E82428', { roughness: 0.28 }), -0.55, 0.07, 0),
    mesh(rbox(0.12, 0.2, 0.4, 0.03), mat('#BFD6FF', { roughness: 0.08 }), -0.69, 0.17, 0),
    mesh(new THREE.BoxGeometry(1.42, 0.06, 0.36), dark, -0.02, -0.19, 0),
  );
  const t = canvasTex(512, 256, (x, W, H) => fit(x, logoWhite, W / 2, H / 2, W * 0.66, H * 0.7));
  [1, -1].forEach((s) => { const f = face(0.96, 0.48, t); f.position.set(0.2, 0.12, s * 0.234); if (s < 0) f.rotation.y = Math.PI; g.add(f); });
  const wg = new THREE.CylinderGeometry(0.115, 0.115, 0.09, 28), hg = new THREE.CylinderGeometry(0.05, 0.05, 0.095, 18);
  [-0.52, 0.28, 0.54].forEach((x) => [0.2, -0.2].forEach((z) => {
    const w = mesh(wg, dark, x, -0.24, z), h = mesh(hg, mat('#DDE4F7'), x, -0.24, z); w.rotation.x = h.rotation.x = Math.PI / 2; g.add(w, h);
  }));
  return g;
}
export function brick(color, nx = 3, nz = 2) {
  const u = 0.2, g = group(mesh(rbox(nx * u, 0.22, nz * u, 0.014, 2), mat(color, { roughness: 0.22 })));
  const s = new THREE.CylinderGeometry(0.06, 0.06, 0.06, 22);
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) g.add(mesh(s, mat(color, { roughness: 0.22 }), (i - (nx - 1) / 2) * u, 0.135, (j - (nz - 1) / 2) * u));
  return g;
}
export function bricks() {
  const a = brick('#E82428', 4, 2), b = brick('#FFC42E', 3, 2), c = brick('#2F6BFF', 2, 2);
  b.position.set(0.06, 0.22, 0); b.rotation.y = 0.35; c.position.set(-0.02, 0.44, 0); c.rotation.y = -0.2;
  const g = group(a, b, c); g.children.forEach((k) => { k.position.y -= 0.2; }); return g;
}
export function suitcase() {
  const c = mat('#12A594', { roughness: 0.32 }), d = mat('#0B6F64', { roughness: 0.5 });
  const g = group(mesh(rbox(0.62, 0.84, 0.28, 0.08, 5), c));
  for (let i = -2; i <= 2; i++) g.add(mesh(rbox(0.03, 0.66, 0.3, 0.012, 2), d, i * 0.1, 0, 0));
  const h = mesh(new THREE.TorusGeometry(0.11, 0.018, 8, 24, Math.PI), mat('#0D1436'), 0, 0.42, 0); h.scale.y = 1.3; g.add(h);
  [-0.2, 0.2].forEach((x) => g.add(mesh(new THREE.SphereGeometry(0.045, 16, 12), mat('#0D1436'), x, -0.45, 0)));
  return g;
}

/* ---------- technology ---------- */
export function phone(logo) {
  const t = canvasTex(420, 860, (x, W, H) => {
    x.beginPath(); x.roundRect(0, 0, W, H, 54); x.clip();
    x.fillStyle = '#F4F6FC'; x.fillRect(0, 0, W, H);
    x.fillStyle = '#273B8F'; x.fillRect(0, 0, W, 250);
    if (logo) fit(x, logo, W / 2, 96, 190, 90);
    x.fillStyle = '#FFF'; x.beginPath(); x.roundRect(30, 165, W - 60, 56, 28); x.fill();
    x.fillStyle = '#B9C2DE'; x.beginPath(); x.arc(64, 193, 10, 0, 7); x.fill(); x.fillRect(88, 187, 170, 12);
    const cols = ['#FF8410', '#79B93A', '#FFD21F', '#E82428', '#2F6BFF', '#C98544'];
    for (let i = 0; i < 6; i++) {
      const cx = 30 + (i % 2) * 190, cy = 280 + Math.floor(i / 2) * 172;
      x.fillStyle = '#FFF'; x.beginPath(); x.roundRect(cx, cy, 170, 154, 24); x.fill();
      x.fillStyle = cols[i]; x.beginPath(); x.arc(cx + 85, cy + 58, 34, 0, 7); x.fill();
      x.fillStyle = '#DDE3F3'; x.fillRect(cx + 22, cy + 112, 70, 12);
      x.fillStyle = '#E82428'; x.beginPath(); x.arc(cx + 138, cy + 120, 16, 0, 7); x.fill();
    }
  });
  const g = group(mesh(rbox(0.5, 1, 0.07, 0.034, 6), mat('#0D1436', { roughness: 0.25, metalness: 0.4 })));
  const f = face(0.455, 0.935, t, 0.22); f.position.z = 0.037; g.add(f);
  const b = mesh(rbox(0.17, 0.17, 0.03, 0.014), mat('#1C2858', { roughness: 0.3 }), 0.12, 0.36, -0.04); g.add(b);
  return g;
}
function heartShape(s) {
  const h = new THREE.Shape();
  h.moveTo(0, -0.5 * s); h.bezierCurveTo(-0.9 * s, 0.1 * s, -0.5 * s, 0.75 * s, 0, 0.3 * s); h.bezierCurveTo(0.5 * s, 0.75 * s, 0.9 * s, 0.1 * s, 0, -0.5 * s);
  return h;
}
export function heart() {
  const g = group(mesh(rbox(0.82, 0.58, 0.2, 0.09, 6), mat('#6D3FD0', { roughness: 0.3 })));
  const tail = mesh(new THREE.ConeGeometry(0.12, 0.24, 4), mat('#6D3FD0', { roughness: 0.3 }), -0.18, -0.35, 0); tail.rotation.z = Math.PI + 0.25; tail.scale.z = 0.6; g.add(tail);
  const h = mesh(new THREE.ExtrudeGeometry(heartShape(0.3), { depth: 0.04, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 3 }), mat('#FFFFFF', { roughness: 0.3 }), 0, -0.02, 0.09);
  g.add(h); return g;
}
export function card() {
  const t = canvasTex(560, 350, (x, W, H) => {
    x.beginPath(); x.roundRect(0, 0, W, H, 34); x.clip();
    const gr = x.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#E82428'); gr.addColorStop(1, '#8E1230'); x.fillStyle = gr; x.fillRect(0, 0, W, H);
    x.fillStyle = 'rgba(255,255,255,.14)'; x.beginPath(); x.arc(W * 0.86, H * 0.1, 190, 0, 7); x.fill();
    x.fillStyle = '#FFF'; x.font = '700 92px Poppins'; x.fillText('11M+', 42, 160); x.font = '400 30px Poppins'; x.fillText('loyalty members', 46, 212);
    x.globalAlpha = 0.8; for (let i = 0; i < 4; i++) { x.beginPath(); x.arc(58 + i * 34, 286, 10, 0, 7); x.fill(); }
  });
  const g = group(mesh(rbox(0.94, 0.59, 0.035, 0.016, 4), mat('#B5162C', { roughness: 0.3 })));
  const f = face(0.93, 0.58, t, 0.25); f.position.z = 0.0185; g.add(f); return g;
}
export function play() {
  const g = group(mesh(rbox(0.6, 0.6, 0.2, 0.09, 6), mat('#B79BFF', { roughness: 0.3 })));
  const s = new THREE.Shape(); s.moveTo(-0.1, -0.15); s.lineTo(0.16, 0); s.lineTo(-0.1, 0.15); s.closePath();
  g.add(mesh(new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 3 }), mat('#FFFFFF'), 0, 0, 0.09));
  return g;
}

/* ---------- manufacturing ---------- */
export function croissant() {
  /* one curved, tapering roll with stepped layers */
  const rings = 120, seg = 36, layers = 7, pos = [], col = [], idx = [], A = new THREE.Color('#8F4A14'), B = new THREE.Color('#E0A052'), c = new THREE.Color();
  for (let i = 0; i <= rings; i++) {
    const t = i / rings - 0.5, a = t * 2.75, taper = Math.pow(Math.max(0, Math.cos(t * Math.PI)), 0.62), f = (Math.abs(t) * 2 * layers * 0.5 + 0.5) % 1, r = taper * (0.23 - f * 0.052) + 0.012;
    for (let j = 0; j <= seg; j++) {
      const b = (j / seg) * Math.PI * 2, rr = r * (1 + 0.02 * Math.sin(b * 3 + i * 0.3)), q = 0.38 + Math.cos(b) * rr;
      pos.push(Math.sin(a) * q, -Math.cos(a) * q + 0.26, Math.sin(b) * rr * 0.95);
      c.copy(B).lerp(A, Math.pow(f, 1.6) * 0.85 + 0.08); col.push(c.r, c.g, c.b);
      if (i < rings && j < seg) { const k = i * (seg + 1) + j; idx.push(k, k + 1, k + seg + 1, k + 1, k + seg + 2, k + seg + 1); }
    }
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  return group(mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, side: THREE.DoubleSide })));
}
export function donut() {
  const g = group(mesh(new THREE.TorusGeometry(0.31, 0.155, 24, 60), mat('#D99A4E', { roughness: 0.6 })));
  const ice = new THREE.TorusGeometry(0.31, 0.162, 24, 80), p = ice.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getY(i), p.getX(i)), z = p.getZ(i), lim = 0.005 + Math.sin(a * 7) * 0.028;
    if (z < lim) { const rr = Math.hypot(p.getX(i), p.getY(i)), k = rr > 0.31 ? 0.96 : 1.04; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, Math.max(z, lim) - 0.02); }
  }
  ice.computeVertexNormals(); g.add(mesh(ice, mat('#5A2E1C', { roughness: 0.2 })));
  const sp = new THREE.CapsuleGeometry(0.011, 0.045, 4, 8), c = ['#FFC42E', '#FFFFFF', '#E82428', '#79A8FF'];
  for (let i = 0; i < 34; i++) {
    const a = i * 2.399, b = (((i * 37) % 100) / 100 - 0.5) * 1.5, r = 0.31 + Math.sin(b) * 0.165, s = mesh(sp, mat(c[i % 4]));
    s.position.set(Math.cos(a) * r, Math.sin(a) * r, Math.cos(b) * 0.168); s.rotation.set(1.2 * Math.sin(i), 0, i * 1.7); s.castShadow = false; g.add(s);
  }
  return g;
}
export function cheese() {
  const s = new THREE.Shape(); s.moveTo(-0.5, -0.28); s.lineTo(0.5, 0); s.absarc(0.5, 0, 0.001, 0, 0.1); s.lineTo(-0.5, 0.28); s.quadraticCurveTo(-0.6, 0, -0.5, -0.28);
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.36, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 3 }); geo.rotateX(-Math.PI / 2); geo.center();
  const g = group(mesh(geo, mat('#FFC53D', { roughness: 0.5 })));
  const hole = mat('#E09A12', { roughness: 0.7 });
  [[-0.3, 0.2, 0.05, 0.08], [0.02, 0.2, -0.04, 0.055], [-0.12, 0.2, 0.13, 0.04]].forEach(([x, y, z, r]) => { const h = mesh(new THREE.SphereGeometry(r, 20, 14), hole, x, y - 0.005, z); h.scale.y = 0.12; g.add(h); });
  [[-0.3, 0.03, 0.095], [-0.05, -0.08, 0.07], [0.12, 0.08, 0.045], [-0.44, -0.11, 0.045], [-0.1, 0.11, 0.035]].forEach(([x, y, r]) => {
    const zf = 0.178 - x * 0.28; const h = mesh(new THREE.SphereGeometry(r, 20, 14), hole, x, y, zf); h.scale.z = 0.12; h.rotation.y = 0.273; g.add(h);
  });
  return g;
}
export function loaf() {
  const b = mesh(new THREE.CapsuleGeometry(0.19, 0.66, 12, 32), mat('#B8712F', { roughness: 0.78 })); b.rotation.z = Math.PI / 2; b.scale.set(0.86, 1, 1.12);
  const g = group(b);
  for (let i = -1; i <= 1; i++) { const s = mesh(new THREE.CapsuleGeometry(0.05, 0.22, 6, 18), mat('#F0D2A2', { roughness: 0.95 }), i * 0.25, 0.128, 0.03); s.rotation.set(1.35, 0, 0.75); s.scale.set(0.8, 1, 0.8); g.add(s); }
  return g;
}

export async function loadLogos(base) {
  const [color, white, danube, bd] = await Promise.all(['logo.svg', 'logo-white.svg', 'danube.svg', 'bindawood.svg'].map((f) => loadImg(base + 'assets/img/brand/' + f)));
  return { color, white, danube, bd };
}

/* name, cluster, builder, size, cluster slot [x, y, z, rotation] */
export function catalogue(L) {
  return [
    ['bag', 'retail', () => bag(L.color, '#FFFFFF', '#273B8F'), 1.5, [-0.14, 0.1, 0, 0.3]],
    ['bag2', 'retail', () => bag(L.danube, '#F0E9F7', '#935FA1'), 1.12, [0.29, 0.08, -0.5, -0.4]],
    ['orange', 'retail', orange, 0.82, [-0.36, -0.27, 0.6, 0.2]],
    ['apple', 'retail', apple, 0.78, [0.36, -0.28, 0.5, 0]],
    ['lemon', 'retail', lemon, 0.7, [0.04, -0.36, 0.75, 0.4]],
    ['milk', 'retail', milk, 1.0, [0.2, -0.2, 0.2, -0.5]],
    ['capsule', 'retail', capsule, 0.8, [-0.42, 0.28, 0.3, 0.2]],
    ['medbox', 'retail', medbox, 0.82, [0.4, 0.42, 0, -0.35]],
    ['truck', 'distribution', () => truck(L.white), 1.75, [-0.02, 0.02, 0.4, 0.5]],
    ['carton', 'distribution', () => carton(true), 1.05, [0.27, 0.36, -0.4, -0.5]],
    ['carton2', 'distribution', () => carton(false), 0.8, [-0.02, 0.38, -0.3, 0.4]],
    ['suitcase', 'distribution', suitcase, 1.15, [-0.36, 0.28, -0.2, 0.45]],
    ['bricks', 'distribution', bricks, 0.95, [0.28, -0.32, 0.5, 0.5]],
    ['cup', 'distribution', cup, 0.86, [-0.32, -0.3, 0.4, 0]],
    ['phone', 'technology', () => phone(L.white), 1.85, [0, 0.04, 0.1, -0.35]],
    ['heart', 'technology', heart, 1.0, [0.31, 0.3, 0.5, -0.3]],
    ['card', 'technology', card, 1.15, [-0.22, -0.28, 0.9, 0.35]],
    ['play', 'technology', play, 0.78, [-0.33, 0.28, 0, 0.5]],
    ['croissant', 'manufacturing', croissant, 1.35, [-0.14, 0.24, 0, 0.3]],
    ['cheese', 'manufacturing', cheese, 1.15, [0.22, -0.06, 0.4, -0.5]],
    ['donut', 'manufacturing', donut, 1.1, [-0.26, -0.24, 0.5, 0.45]],
    ['loaf', 'manufacturing', loaf, 1.05, [0.24, 0.38, -0.3, -0.35]],
  ];
}
