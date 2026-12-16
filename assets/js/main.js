/* BinDawood Holding: motion and interaction. GSAP, ScrollTrigger, SplitText and Lenis load before this file. */
const { gsap, ScrollTrigger, SplitText, Lenis } = window;
const html = document.documentElement, $ = (s, c = document) => c.querySelector(s), $$ = (s, c = document) => [...c.querySelectorAll(s)];
const ROOT = html.dataset.root, RTL = html.dir === 'rtl', STILL = html.classList.contains('no-motion');
const clamp = gsap.utils.clamp(0, 1), map = (v, a, b) => clamp((v - a) / (b - a)), smooth = (t) => t * t * (3 - 2 * t);
const onView = (el, cb, margin = '0px') => { const o = new IntersectionObserver(([e]) => cb(e.isIntersecting, o), { rootMargin: margin }); o.observe(el); return o; };
window.__bdh = true;
gsap.registerPlugin(ScrollTrigger, SplitText);
ScrollTrigger.config({ ignoreMobileResize: true });

/* ---------- smooth scroll ---------- */
let lenis = null;
if (!STILL) {
  lenis = new Lenis({ lerp: 0.11, wheelMultiplier: 1 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}
const go = (target) => (lenis ? lenis.scrollTo(target, { offset: -90 }) : target.scrollIntoView());

/* ---------- page changes: the dot covers the page, then returns to the logo ---------- */
const veil = $('.veil');
const logoDot = () => { const r = $('.logo img').getBoundingClientRect(); return [r.left + r.width * 0.196, r.top + r.height * 0.163]; };
function enter() {
  if (!html.classList.contains('is-entering')) return;
  const [x, y] = logoDot(), o = { r: Math.hypot(innerWidth, innerHeight) };
  gsap.set(veil, { visibility: 'visible', clipPath: `circle(${o.r}px at ${x}px ${y}px)` });
  html.classList.remove('is-entering');
  gsap.to(o, { r: 0, duration: STILL ? 0.01 : 0.95, ease: 'power3.inOut', onUpdate: () => { veil.style.clipPath = `circle(${o.r}px at ${x}px ${y}px)`; }, onComplete: () => gsap.set(veil, { clearProps: 'all' }) });
}
addEventListener('pageshow', (e) => { if (e.persisted) { gsap.set(veil, { clearProps: 'all' }); html.classList.remove('is-entering'); } });
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href]');
  if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target === '_blank') return;
  const url = new URL(a.href);
  if (url.origin !== location.origin || !/^http/.test(url.protocol)) return;
  if (url.pathname === location.pathname && url.hash) { const t = document.getElementById(url.hash.slice(1)); if (t) { e.preventDefault(); go(t); } return; }
  if (STILL) return;
  e.preventDefault();
  try { sessionStorage.setItem('bdh-go', '1'); } catch (_) { /* private mode */ }
  const x = e.clientX || innerWidth / 2, y = e.clientY || innerHeight / 2, o = { r: 0 }, R = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  veil.style.visibility = 'visible';
  gsap.to(o, { r: R, duration: 0.62, ease: 'power3.in', onUpdate: () => { veil.style.clipPath = `circle(${o.r}px at ${x}px ${y}px)`; }, onComplete: () => { location.href = a.href; } });
});

/* ---------- header and menu ---------- */
(() => {
  const hdr = $('.hdr'), burger = $('.burger'), menu = $('#menu');
  let last = 0, acc = 0;
  addEventListener('scroll', () => {
    const y = scrollY, d = y - last; last = y;
    acc = Math.sign(d) === Math.sign(acc) ? acc + d : d;
    if (y < 120 || acc < -50) hdr.classList.remove('is-up'); else if (acc > 120 && !html.classList.contains('menu-open')) { hdr.classList.add('is-up'); $$('.nav .open').forEach(close); }
  }, { passive: true });
  hdr.addEventListener('focusin', () => hdr.classList.remove('is-up'));
  const close = (li) => { li.classList.remove('open'); $('button', li).setAttribute('aria-expanded', 'false'); };
  const open = (li) => { $$('.nav .open').forEach((x) => x !== li && close(x)); li.classList.add('open'); $('button', li).setAttribute('aria-expanded', 'true'); };
  $$('.nav li').filter((li) => $('.drop', li)).forEach((li) => {
    li.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && open(li));
    li.addEventListener('pointerleave', (e) => e.pointerType === 'mouse' && close(li));
    $('button', li).addEventListener('click', (e) => { if (e.detail && matchMedia('(hover: hover)').matches) return open(li); li.classList.contains('open') ? close(li) : open(li); });
    li.addEventListener('focusout', (e) => !li.contains(e.relatedTarget) && close(li));
  });
  menu.inert = true;
  const toggle = (on) => {
    html.classList.toggle('menu-open', on); burger.setAttribute('aria-expanded', on); menu.inert = !on; $('#main').inert = on; $('.ftr').inert = on;
    on ? lenis?.stop() : lenis?.start();
    if (on && !STILL) gsap.fromTo('.menu > ul > li', { autoAlpha: 0, y: 34 }, { autoAlpha: 1, y: 0, duration: 0.6, ease: 'power3.out', stagger: 0.045, delay: 0.22 });
  };
  burger.addEventListener('click', () => toggle(!html.classList.contains('menu-open')));
  addEventListener('keydown', (e) => { if (e.key === 'Escape') { if (html.classList.contains('menu-open')) { toggle(false); burger.focus(); } $$('.nav .open').forEach(close); } });
  matchMedia('(min-width: 1181px)').addEventListener('change', (m) => m.matches && toggle(false));
})();

/* ---------- reveals ---------- */
const hiddenPanel = (el) => el.closest('.panel[hidden]');
function reveals() {
  if (STILL) return;
  $$('[data-split]').forEach((el) => {
    if (hiddenPanel(el)) return;
    SplitText.create(el, {
      type: 'lines', mask: 'lines', linesClass: 'ln', autoSplit: true,
      onSplit(s) { gsap.set(el, { visibility: 'visible' }); return gsap.from(s.lines, { yPercent: 115, duration: 1.05, ease: 'power4.out', stagger: 0.09, scrollTrigger: { trigger: el, start: 'top 90%', once: true } }); },
    });
  });
  const rise = $$('[data-rise]').filter((e) => !hiddenPanel(e));
  if (rise.length) gsap.set(rise, { y: 44, autoAlpha: 0 });
  ScrollTrigger.batch(rise, { start: 'top 92%', once: true, onEnter: (b) => gsap.to(b, { y: 0, autoAlpha: 1, duration: 0.95, ease: 'power3.out', stagger: 0.08, overwrite: true }) });
  $$('[data-iris]').forEach((el) => {
    const im = $('img', el), tl = gsap.timeline({ scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
    tl.to(el, { '--c': '75%', duration: 1.25, ease: 'power3.inOut', onComplete: () => { el.style.clipPath = 'none'; } });
    if (im) tl.fromTo(im, { scale: 1.35 }, { scale: 1, duration: 1.6, ease: 'power3.out', clearProps: 'transform' }, 0.1);
  });
  $$('[data-count]').forEach((el) => {
    const m = el.textContent.match(/^([^\d]*)([\d,.]+)(.*)$/); if (!m) return;
    const end = parseFloat(m[2].replace(/,/g, '')), dec = (m[2].split('.')[1] || '').length, o = { v: 0 }, final = el.textContent;
    const put = () => { el.textContent = m[1] + o.v.toLocaleString('en', { minimumFractionDigits: dec, maximumFractionDigits: dec }) + m[3]; };
    el.style.minWidth = el.offsetWidth + 'px';
    ScrollTrigger.create({ trigger: el, start: 'top 94%', once: true, onEnter: () => gsap.to(o, { v: end, duration: 1.7, ease: 'power3.out', onUpdate: put, onComplete: () => { el.textContent = final; el.style.minWidth = ''; } }) });
  });
  $$('.chart .bars').forEach((b) => { if (!hiddenPanel(b)) gsap.from($$('i', b), { scaleY: 0, duration: 1.1, ease: 'power3.out', stagger: 0.09, scrollTrigger: { trigger: b, start: 'top 82%', once: true } }); });
  $$('[data-say]').forEach((el) => {
    const s = SplitText.create(el, { type: 'words', wordsClass: 'w', ignore: '.pic' });
    gsap.to(s.words, { opacity: 1, ease: 'none', stagger: 0.1, scrollTrigger: { trigger: el, start: 'top 78%', end: 'bottom 52%', scrub: 0.4 } });
  });
  $$('[data-ph1]').forEach((h) => {
    const d = $('[data-bigdot]', h), im = $('img', d);
    gsap.from(d, { scale: 0, duration: 1.5, ease: 'power4.out', delay: 0.15 });
    gsap.to(im, { yPercent: 9, ease: 'none', scrollTrigger: { trigger: h, start: 'top top', end: 'bottom top', scrub: true } });
    gsap.to(d, { yPercent: 14, ease: 'none', scrollTrigger: { trigger: h, start: 'top top', end: 'bottom top', scrub: true } });
  });
}

/* ---------- the 3D world ---------- */
async function world() {
  const stage = $('[data-world]'); if (!stage) return;
  const id = stage.dataset.world, home = id === 'home', loading = html.classList.contains('is-loading');
  const ready = (async () => {
    const { createWorld } = await import('./world.js');
    return createWorld($('canvas', stage), { base: ROOT, only: home ? null : id, dotColor: stage.dataset.dot || '#E82428', still: STILL });
  })().catch((e) => { console.warn('3D scene unavailable', e); stage.classList.add('no-gl'); return null; });

  let dropped = Promise.resolve();
  if (loading) {
    const tl = gsap.timeline();
    tl.from('.ld-word', { autoAlpha: 0, scale: 0.94, transformOrigin: '50% 50%', duration: 0.6, ease: 'power3.out' })
      .from('.ld-dot', { attr: { cy: -60 }, duration: 1.05, ease: 'bounce.out' }, 0.12);
    dropped = tl.then();
  }
  const [w] = await Promise.all([Promise.race([ready, new Promise((r) => { setTimeout(() => r(null), 9000); })]), dropped]);
  if (loading) {
    const r = $('.ld-dot').getBoundingClientRect();
    w?.start(r);
    if (w) gsap.set('.ld-dot', { autoAlpha: 0 });
    gsap.to('.load', { autoAlpha: 0, duration: 0.55, ease: 'power2.out', onComplete: () => { $('.load').remove(); html.classList.remove('is-loading'); } });
    gsap.to(['.hdr', '.hero-copy'], { opacity: 1, duration: 0.6, delay: 0.5 });
    gsap.from('.hero-copy > *', { y: 46, autoAlpha: 0, duration: 1, ease: 'power3.out', stagger: 0.11, delay: 0.55 });
  } else {
    w?.start();
    if (home && !STILL) gsap.from('.hero-copy > *', { y: 46, autoAlpha: 0, duration: 1, ease: 'power3.out', stagger: 0.1 });
  }
  if (!home) return;
  if (STILL) { w?.sort(1); return; }
  $$('.four a', stage).forEach((a) => { a.addEventListener('pointerenter', () => w?.hover(a.dataset.seg)); a.addEventListener('pointerleave', () => w?.hover(null)); });
  const copy = $('.hero-copy', stage), four = $('.four', stage), h = $('h2', four), lab = $$('.four-grid b, .four-grid span', four);
  const run = (p) => {
    const out = map(p, 0.06, 0.26), inn = map(p, 0.4, 0.6);
    copy.style.opacity = html.classList.contains('is-loading') ? '' : 1 - out; copy.style.transform = `translateY(${-out * 70}px)`; copy.style.visibility = out >= 1 ? 'hidden' : '';
    four.style.visibility = inn > 0 ? 'visible' : 'hidden';
    h.style.opacity = inn; lab.forEach((l, i) => { const q = smooth(map(p, 0.52 + Math.floor(i / 2) * 0.035, 0.68 + Math.floor(i / 2) * 0.035)); l.style.opacity = q; l.style.transform = `translateY(${(1 - q) * 26}px)`; });
    $('.hint', stage).style.opacity = 1 - map(p, 0, 0.08);
    w?.sort(map(p, 0.1, 0.78));
  };
  ScrollTrigger.create({ trigger: '.hero', start: 'top top', end: 'bottom bottom', onUpdate: (s) => run(s.progress), onRefresh: (s) => s.progress > 0 && run(s.progress) });
}

/* ---------- a day with the group ---------- */
function day() {
  const el = $('[data-day]'); if (!el) return;
  const beats = $$('.beat', el), N = beats.length, lens = $('.lens', el), pics = $$('.lens > div', el), clock = $('.clock', el), dots = $$('.rail i', el), truck = $('.truck', el), wheels = $$('.wh', el), scene = $('.street svg', el);
  const min = beats.map((b) => { const [h, m] = b.dataset.time.split(':'); return h * 60 + +m; });
  const col = (k) => gsap.utils.interpolate(beats.map((b) => b.dataset[k])), A = col('a'), B = col('b');
  let cur = -1;
  const show = (i) => {
    if (i === cur) return; const prev = beats[cur]; cur = i;
    dots.forEach((d, j) => d.classList.toggle('on', j === i));
    beats.forEach((b, j) => { if (j !== i && b !== prev) gsap.set(b, { autoAlpha: 0 }); });
    if (prev) { gsap.killTweensOf([prev, ...prev.children]); gsap.to(prev, { autoAlpha: 0, duration: 0.22 }); }
    gsap.killTweensOf(beats[i]); gsap.set(beats[i], { autoAlpha: 1 });
    gsap.fromTo(beats[i].children, { y: 30, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.65, ease: 'power3.out', stagger: 0.07, delay: prev ? 0.1 : 0 });
  };
  const run = (p) => {
    const pos = Math.min(N - 1, Math.max(0, p * N - 0.5)), k = pos / (N - 1), i0 = Math.floor(pos), i1 = Math.min(N - 1, i0 + 1), f = pos - i0;
    el.style.setProperty('--a', A(k)); el.style.setProperty('--b', B(k)); el.style.setProperty('--t', beats[Math.round(pos)].dataset.t);
    el.style.setProperty('--night', gsap.utils.interpolate(+beats[i0].dataset.night, +beats[i1].dataset.night, f));
    const m = Math.round(gsap.utils.interpolate(min[i0], min[i1], f) / 5) * 5; clock.textContent = `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
    pics.forEach((x, i) => { if (i) x.style.clipPath = `circle(${smooth(map(pos, i - 0.72, i - 0.28)) * 72}% at 50% 50%)`; });
    const arc = Math.sin(p * Math.PI), dir = RTL ? -1 : 1;
    lens.style.transform = `translate(${(p - 0.5) * 9 * dir}%, ${((1 - arc) * 11 - 3) * (innerWidth > 900 ? 1 : 0.3)}%)`;
    const W = el.clientWidth, tw = truck.getBoundingClientRect().width, x = -tw + (W + tw) * p;
    /* Arabic: drive right to left, cab first. Mirroring sits inside the same transform so it cannot reverse the movement. */
    truck.style.transform = RTL ? `translateX(${W - x - tw}px) scaleX(-1)` : `translateX(${x}px)`;
    wheels.forEach((w) => { const c = w.firstElementChild; w.setAttribute('transform', `rotate(${(x * 2.4) % 360} ${c.getAttribute('cx')} 108)`); });
    scene.style.transform = `translateX(${RTL ? p * 120 - 130 : -p * 120 - 10}px)`;
    show(Math.round(pos));
  };
  run(0);
  ScrollTrigger.create({ trigger: el, start: 'top top', end: 'bottom bottom', scrub: true, onUpdate: (s) => run(s.progress), onRefresh: (s) => run(s.progress) });
}

/* ---------- the receipt ---------- */
function till() {
  const el = $('[data-till]'); if (!el) return;
  const paper = $('.paper', el), big = $('.till-big', el), cap = $('.till-cap', el), lines = $$('[data-v]', el);
  let cur = -1;
  const show = (i) => {
    if (i === cur || i < 0) return; cur = i; const l = lines[i];
    lines.forEach((x, j) => x.classList.toggle('on', j === i && x.tagName === 'LI'));
    big.textContent = l.dataset.v; cap.textContent = l.dataset.c;
    if (!STILL) gsap.fromTo([big, cap], { yPercent: 28, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.5, ease: 'power3.out', stagger: 0.05, overwrite: true });
  };
  if (STILL) return show(lines.length - 1);
  show(0);
  const run = (p) => {
    const r = map(p, 0.02, 0.88), head = 0.3, steps = lines.length * 3, q = head + (1 - head) * (Math.floor(r * steps) / steps + smooth((r * steps) % 1) / steps);
    paper.style.transform = `translateY(${(1 - Math.min(1, q)) * 100}%)`;
    const H = paper.offsetHeight; let a = 0; lines.forEach((l, i) => { if (l.offsetTop + l.offsetHeight <= q * H + 4) a = i; }); show(a);
  };
  ScrollTrigger.create({ trigger: el, start: 'top top', end: 'bottom bottom', onUpdate: (s) => run(s.progress), onRefresh: (s) => run(s.progress) });
}

/* ---------- dot map ---------- */
async function dotmap() {
  const box = $('[data-map]'); if (!box) return;
  const { default: GEO } = await import('./geo.js');
  const cv = $('canvas', box), x = cv.getContext('2d'), cities = JSON.parse(box.dataset.map);
  const L0 = 33.9, L1 = 57, B0 = 15.2, B1 = 32.9, px = (l) => (l - L0) / (L1 - L0), py = (b) => (B1 - b) / (B1 - B0);
  const inside = (r, X, Y) => { let c = false; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) { if (r[i + 1] > Y !== r[j + 1] > Y && X < ((r[j] - r[i]) * (Y - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) c = !c; } return c; };
  const pts = [], step = 0.4, O = [39.83, 21.42];
  for (let b = B0, row = 0; b < B1; b += step * 0.866, row++) for (let l = L0 + (row % 2) * step / 2; l < L1; l += step) {
    const sa = GEO.SAU.some((r) => inside(r, l, b)), other = !sa && Object.keys(GEO).some((k) => k !== 'SAU' && GEO[k].some((r) => inside(r, l, b)));
    if (sa || other) pts.push([px(l), py(b), sa, Math.hypot((l - O[0]) * 0.92, b - O[1])]);
  }
  const tip = document.createElement('div'); tip.className = 'tip'; tip.setAttribute('role', 'status'); box.append(tip);
  cities.forEach((c) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = `city ${c.l} ${c.f} ${c.b === 'franchise' || c.f === 'out' ? 'b' : ''}`;
    b.style.cssText = `left:${px(c.x) * 100}%;top:${py(c.y) * 100}%;--s:${c.s}px;transition-delay:${0.3 + Math.hypot(c.x - O[0], c.y - O[1]) * 0.12}s`;
    b.innerHTML = `<i></i><span dir="${html.dir}">${c.n}</span>`; b.setAttribute('aria-label', `${c.n}: ${box.dataset[c.b]}`);
    const on = () => { $$('.city.on', box).forEach((o) => o.classList.remove('on')); b.classList.add('on'); tip.dir = html.dir; tip.innerHTML = `<b>${c.n}</b>${box.dataset[c.b]}`; const bw = box.clientWidth, tw = tip.offsetWidth / 2 + 6; tip.style.left = `${Math.min(bw - tw, Math.max(tw, px(c.x) * bw))}px`; tip.style.top = `${py(c.y) * 100}%`; tip.classList.add('on'); };
    const off = () => { b.classList.remove('on'); tip.classList.remove('on'); };
    b.addEventListener('pointerenter', on); b.addEventListener('pointerleave', off); b.addEventListener('focus', on); b.addEventListener('blur', off); b.addEventListener('click', on);
    box.append(b);
  });
  let W = 0, H = 0, live = false, t0 = 0, raf = 0;
  const size = () => { const d = Math.min(devicePixelRatio || 1, 2); W = box.clientWidth; H = box.clientHeight; cv.width = W * d; cv.height = H * d; x.setTransform(d, 0, 0, d, 0, 0); draw(STILL ? 99 : (performance.now() - t0) / 1000); };
  function draw(t) {
    x.clearRect(0, 0, W, H); const r = Math.max(1.5, W * 0.0048), wave = t * 7.5, cyc = ((t - 2.6) % 5) * 5.4;
    for (const p of pts) {
      const seen = STILL ? 1 : clamp((wave - p[3]) / 2.4); if (!seen) continue;
      const g = STILL || t < 2.6 ? 0 : Math.max(0, 1 - Math.abs(cyc - p[3]) / 1.1) * (1 - Math.min(1, cyc / 17)), edge = STILL ? 0 : 1 - seen;
      x.beginPath(); x.arc(p[0] * W, p[1] * H, r * (p[2] ? 1 : 0.72) * (0.4 + seen * 0.6 + (p[2] ? g * 0.75 + edge * 0.8 : 0)), 0, 6.3);
      x.fillStyle = p[2] ? (edge > 0.25 ? '#e82428' : g > 0.3 ? '#4d62c4' : '#a9b8ea') : '#e3e9f8'; x.fill();
    }
  }
  const loop = () => { if (!live) return; draw((performance.now() - t0) / 1000); raf = requestAnimationFrame(loop); };
  new ResizeObserver(size).observe(box);
  onView(box, (v) => { if (STILL) { box.classList.add('seen'); return; } if (v && !t0) { t0 = performance.now(); box.classList.add('seen'); } if (v && !live) { live = true; loop(); } else if (!v) { live = false; cancelAnimationFrame(raf); } }, '-18% 0px');
}

/* ---------- closing photograph opens from the dot ---------- */
function call() {
  $$('[data-call]').forEach((el) => {
    const ph = $('.call-ph', el), inn = $('.call-in', el);
    const run = (p) => { const q = smooth(map(p, 0.04, 0.72)), R = Math.hypot(innerWidth, innerHeight) / 2; ph.style.setProperty('--o', `${Math.min(innerWidth, innerHeight) * 0.08 + q * R}px`); ph.style.setProperty('--i', map(q, 0.1, 0.5)); const t = map(p, 0.5, 0.78); inn.style.opacity = t; inn.style.transform = `translateY(${(1 - t) * 50}px)`; inn.style.visibility = t ? 'visible' : 'hidden'; };
    if (STILL) return run(1); run(0);
    ScrollTrigger.create({ trigger: el, start: 'top 20%', end: 'bottom bottom', onUpdate: (s) => run(s.progress), onRefresh: (s) => run(s.progress) });
  });
}

/* ---------- inner pages ---------- */
function story() {
  const el = $('[data-story]'); if (!el) return; const d = $('.story-dot div', el), li = $$('li', el);
  li.forEach((l, i) => ScrollTrigger.create({ trigger: l, start: 'top 58%', end: 'bottom 58%', onToggle: (s) => { if (!s.isActive) return; li.forEach((x) => x.classList.toggle('on', x === l)); d.textContent = l.dataset.year; d.style.setProperty('--k', i / (li.length - 1)); } }));
  li[0].classList.add('on');
}
function aisles() {
  const el = $('[data-aisles]'); if (!el || STILL) return; const track = $('.aisle-track', el), signs = $$('.sign', el), list = $$('.aisle', el);
  gsap.matchMedia().add('(min-width: 901px)', () => {
    const dist = () => track.scrollWidth - innerWidth, set = () => { el.style.height = `${dist() + innerHeight}px`; }; set();
    ScrollTrigger.addEventListener('refreshInit', set);
    const tw = gsap.to(track, { x: () => (RTL ? 1 : -1) * dist(), ease: 'none', scrollTrigger: { trigger: el, start: 'top top', end: 'bottom bottom', scrub: 0.5, invalidateOnRefresh: true } });
    const sw = signs.map((s) => gsap.quickTo(s, 'rotation', { duration: 1.1, ease: 'elastic.out(1,.4)' }));
    const tk = () => { const v = gsap.utils.clamp(-9, 9, (tw.scrollTrigger.getVelocity() || 0) / 260) * (RTL ? -1 : 1); sw.forEach((f) => f(v)); };
    gsap.ticker.add(tk);
    list.forEach((a) => { const r = $('.rnd', a), o = { containerAnimation: tw, trigger: a, scrub: true, start: RTL ? 'right left' : 'left right', end: RTL ? 'left right' : 'right left' }; if (!RTL) gsap.fromTo(r, { xPercent: 26 }, { xPercent: -26, ease: 'none', scrollTrigger: o }); });
    return () => { ScrollTrigger.removeEventListener('refreshInit', set); gsap.ticker.remove(tk); el.style.height = ''; };
  });
}
function tabs() {
  $$('[data-tabs]').forEach((box) => {
    const b = $$('[role="tab"]', box);
    const pick = (t) => {
      b.forEach((x) => { const on = x === t, p = document.getElementById(x.getAttribute('aria-controls')); x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; p.hidden = !on; });
      const p = document.getElementById(t.getAttribute('aria-controls'));
      if (!STILL) { const k = $$('li', p); if (k.length) { const r = $$('[data-rise]', p); if (r.length) gsap.set(r, { autoAlpha: 1, y: 0 }); gsap.fromTo(k, { y: 26, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.55, ease: 'power3.out', stagger: 0.035 }); } const i = $$('.bars i', p); if (i.length) gsap.fromTo(i, { scaleY: 0 }, { scaleY: 1, duration: 0.8, ease: 'power3.out', stagger: 0.06 }); }
      ScrollTrigger.refresh();
    };
    b.forEach((t, i) => { t.tabIndex = i ? -1 : 0; t.addEventListener('click', () => pick(t)); t.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; const n = b[(i + (RTL ? -d : d) + b.length) % b.length]; n.focus(); pick(n); }); });
  });
  $$('[data-filter]').forEach((f) => f.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; $$('button', f).forEach((x) => x.setAttribute('aria-pressed', x === b));
    const cards = $$('.news .card'); cards.forEach((c) => { c.hidden = !!b.dataset.f && c.dataset.tag !== b.dataset.f; const ph = $('[data-iris]', c); if (ph) ph.style.clipPath = 'none'; });
    if (!STILL) gsap.fromTo(cards.filter((c) => !c.hidden), { y: 26, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.5, stagger: 0.05, ease: 'power3.out' });
    ScrollTrigger.refresh();
  }));
}
function film() {
  $$('[data-film]').forEach((b) => {
    let d = false, sx = 0, sl = 0, v = 0, lx = 0;
    b.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') return; d = true; sx = lx = e.clientX; sl = b.scrollLeft; v = 0; gsap.killTweensOf(b); });
    addEventListener('pointermove', (e) => { if (!d) return; b.classList.add('drag'); b.scrollLeft = sl - (e.clientX - sx); v = e.clientX - lx; lx = e.clientX; });
    addEventListener('pointerup', () => { if (!d) return; d = false; b.classList.remove('drag'); gsap.to(b, { scrollLeft: b.scrollLeft - v * 14, duration: 0.9, ease: 'power3.out' }); });
    b.addEventListener('dragstart', (e) => e.preventDefault());
    if (!STILL) ScrollTrigger.create({ trigger: b, start: 'top 85%', once: true, onEnter: () => gsap.from($$('figure', b), { x: RTL ? -160 : 160, autoAlpha: 0, duration: 1.1, ease: 'power3.out', stagger: 0.08 }) });
  });
}
function pit() {
  const el = $('[data-pit]'); if (!el) return;
  const els = $$('.ball', el); let W = el.clientWidth, H = el.clientHeight, held = null, live = false, started = false, calm = 0;
  const R = () => Math.min(70, Math.max(27, Math.sqrt((W * H * 0.56) / els.length / Math.PI)));
  let base = R();
  const B = els.map((e, i) => ({ e, k: 0.82 + ((i * 37) % 10) / 28, r: 0, x: 0, y: 0, vx: 0, vy: 0, a: 0, i }));
  const size = () => B.forEach((b) => { b.r = base * b.k; b.e.style.width = b.e.style.height = `${b.r * 2}px`; });
  const place = () => B.forEach((b, i) => { b.x = b.r + ((i * 0.618034) % 1) * (W - b.r * 2); b.y = -b.r - i * base * 0.75; b.vx = (((i * 71) % 10) - 5) * 0.5; b.vy = 0; });
  const paint = () => B.forEach((b) => { b.e.style.transform = `translate3d(${b.x - b.r}px,${b.y - b.r}px,0) rotate(${b.a}rad)`; });
  const step = () => {
    let en = 0;
    for (const b of B) { if (b === held?.b) { b.vx = (held.x - b.x) * 0.35; b.vy = (held.y - b.y) * 0.35; } else b.vy += 0.42; b.vx *= 0.994; b.vy *= 0.996; b.x += b.vx; b.y += b.vy; }
    for (let it = 0; it < 5; it++) {
      for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) {
        const a = B[i], b = B[j], dx = b.x - a.x, dy = b.y - a.y, m = a.r + b.r, d2 = dx * dx + dy * dy; if (d2 >= m * m || !d2) continue;
        const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, o = (m - d) / 2, ha = a === held?.b ? 0 : 1, hb = b === held?.b ? 0 : 1;
        a.x -= nx * o * ha; a.y -= ny * o * ha; b.x += nx * o * hb; b.y += ny * o * hb;
        const rv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny; if (rv < 0) { const p = rv * (rv < -1.4 ? 0.68 : 0.5); a.vx += nx * p; a.vy += ny * p; b.vx -= nx * p; b.vy -= ny * p; }
      }
      for (const b of B) { if (b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx) * 0.5; } else if (b.x > W - b.r) { b.x = W - b.r; b.vx = -Math.abs(b.vx) * 0.5; } if (b.y > H - b.r) { b.y = H - b.r; b.vy = Math.abs(b.vy) < 1.2 ? 0 : -Math.abs(b.vy) * 0.42; b.vx *= 0.985; } }
    }
    for (const b of B) { b.a += (b.vx / b.r) * 0.6; b.a *= 0.994; en += Math.abs(b.vx) + Math.abs(b.vy); }
    calm = en < B.length * 0.5 && !held ? calm + 1 : 0;
  };
  const loop = () => { if (!live) return; step(); paint(); if (calm > 90) { live = false; return; } requestAnimationFrame(loop); };
  const wake = () => { calm = 0; if (!live && started) { live = true; loop(); } };
  size();
  if (STILL) { place(); for (let i = 0; i < 900; i++) step(); paint(); return; }
  place(); paint();
  onView(el, (v) => { if (v) { started = true; wake(); } else live = false; }, '-12% 0px');
  new ResizeObserver(() => { if (el.clientWidth === W) return; W = el.clientWidth; H = el.clientHeight; base = R(); size(); wake(); }).observe(el);
  const at = (e) => { const r = el.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  els.forEach((e, i) => e.addEventListener('pointerdown', (ev) => { if (ev.pointerType === 'mouse') ev.preventDefault(); held = { b: B[i], ...at(ev) }; wake(); }));
  addEventListener('pointermove', (e) => { const p = at(e); if (held) { held.x = p.x; held.y = p.y; } else if (e.pointerType === 'mouse' && started && p.x > 0 && p.y > 0 && p.x < W && p.y < H) { for (const b of B) { const dx = b.x - p.x, dy = b.y - p.y, d = Math.hypot(dx, dy); if (d < b.r + 16) { b.vx += (dx / (d || 1)) * 1.6 + e.movementX * 0.05; b.vy += (dy / (d || 1)) * 1.6 + e.movementY * 0.05; wake(); } } } });
  ['pointerup', 'pointercancel'].forEach((n) => addEventListener(n, () => { if (held) { held.b.vx = gsap.utils.clamp(-26, 26, held.b.vx); held.b.vy = gsap.utils.clamp(-26, 26, held.b.vy); } held = null; }));
}
function belt() {
  const el = $('[data-belt]'); if (!el || STILL) return; const row = $('.belt-items', el), line = $('.belt-line', el); row.append(...$$('figure', row).map((f) => { const c = f.cloneNode(true); c.setAttribute('aria-hidden', 'true'); return c; }));
  let x = 0, live = false, half = 0, y0 = scrollY; const m = () => { const f = $$('figure', row); half = f[f.length / 2].offsetLeft - f[0].offsetLeft; }; m(); new ResizeObserver(m).observe(row);
  gsap.ticker.add((t, dt) => { if (!live) return; const s = scrollY - y0; y0 = scrollY; x -= dt * 0.07 + Math.min(40, Math.abs(s) * 0.5); if (-x >= half) x += half; row.style.transform = `translateX(${x}px)`; line.style.setProperty('--bx', `${x % 50}px`); });
  onView(el, (v) => { live = v; y0 = scrollY; }, '10%');
}
function eco() {
  const el = $('[data-eco]'); if (!el || STILL) return;
  gsap.from($$('.tree', el), { scale: 0, transformOrigin: '50% 100%', duration: 0.7, ease: 'back.out(2)', stagger: 0.045, scrollTrigger: { trigger: el, start: 'top 72%', once: true } });
  gsap.fromTo($$('.orb', el), { strokeDasharray: 1, strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.4, stagger: 0.08, ease: 'power2.inOut', scrollTrigger: { trigger: el, start: 'top 72%', once: true } });
  gsap.from($$('.tk', el), { x: -330, duration: 1.5, ease: 'power3.out', stagger: -0.2, scrollTrigger: { trigger: el, start: 'top 62%', once: true } });
  const s = $('.sat', el), o = { a: 0 }; if (s) { const tw = gsap.to(o, { a: Math.PI * 2, duration: 5, ease: 'none', repeat: -1, paused: true, onUpdate: () => { const X = Math.cos(o.a) * 76, Y = Math.sin(o.a) * 30, c = Math.cos(-0.42), n = Math.sin(-0.42); s.setAttribute('cx', 160 + X * c - Y * n); s.setAttribute('cy', 90 + X * n + Y * c); } }); onView(el, (v) => (v ? tw.play() : tw.pause())); }
}
function form() {
  const f = $('[data-form]'); if (!f) return; const ok = $('.ok', f);
  const check = (i) => { const bad = !i.value.trim() ? f.dataset.req : i.type === 'email' && !/^\S+@\S+\.\S{2,}$/.test(i.value) ? f.dataset.mail : ''; let e = i.parentElement.querySelector('.err'); if (bad) { if (!e) { e = document.createElement('span'); e.className = 'err'; e.id = `${i.id}-e`; i.after(e); i.setAttribute('aria-describedby', e.id); } e.textContent = bad; } else e?.remove(); i.setAttribute('aria-invalid', !!bad); return !bad; };
  const inp = $$('input:not([type=radio]), textarea', f); inp.forEach((i) => { i.addEventListener('blur', () => i.value && check(i)); i.addEventListener('input', () => i.getAttribute('aria-invalid') === 'true' && check(i)); });
  f.addEventListener('submit', (e) => { e.preventDefault(); const bad = inp.filter((i) => !check(i)); if (bad.length) { bad[0].focus(); return; } ok.hidden = false; f.reset(); if (!STILL) gsap.from(ok, { y: 24, autoAlpha: 0, duration: 0.6, ease: 'power3.out' }); });
}
function extras() {
  const fd = $('.ftr-mark .fd');
  if (!STILL) {
    const drop = () => gsap.fromTo(fd, { attr: { cy: -30 } }, { attr: { cy: 8.48 }, duration: 1.5, ease: 'bounce.out', overwrite: true });
    gsap.set(fd, { attr: { cy: -60 } }); ScrollTrigger.create({ trigger: '.ftr-mark', start: 'top 82%', once: true, onEnter: drop }); fd.addEventListener('click', drop);
    const l = $('[data-drop]'); if (l) { gsap.from(l, { y: -innerHeight, duration: 1.6, ease: 'bounce.out', delay: 0.4 }); }
    const c = $('.cur'); if (c && matchMedia('(hover: hover) and (min-width: 901px)').matches) {
      const x = gsap.quickTo(c, 'x', { duration: 0.35, ease: 'power3' }), y = gsap.quickTo(c, 'y', { duration: 0.35, ease: 'power3' }), sx = gsap.quickTo(c, 'scaleX', { duration: 0.3 }), sy = gsap.quickTo(c, 'scaleY', { duration: 0.3 }), s = (v) => { sx(v); sy(v); }; let on = false;
      addEventListener('pointermove', (e) => { if (!on) { on = true; gsap.set(c, { x: e.clientX, y: e.clientY, opacity: 0.9 }); } x(e.clientX + 16); y(e.clientY + 18); s(e.target.closest?.('a, button, summary, .ball, .film-box') ? 1.9 : 1); }, { passive: true });
      html.addEventListener('pointerleave', () => { on = false; gsap.set(c, { opacity: 0 }); });
    }
  }
}

/* ---------- go ---------- */
enter();
world();
(document.fonts?.ready || Promise.resolve()).then(() => {
  document.body.classList.add('ready-fonts');
  day(); till(); call(); story(); aisles(); tabs(); film(); pit(); belt(); eco(); form(); extras(); reveals(); dotmap();
  ScrollTrigger.sort(); ScrollTrigger.refresh();
  if (location.hash) { const t = document.getElementById(decodeURIComponent(location.hash.slice(1))); if (t) setTimeout(() => go(t), 300); }
});
addEventListener('load', () => ScrollTrigger.refresh());
