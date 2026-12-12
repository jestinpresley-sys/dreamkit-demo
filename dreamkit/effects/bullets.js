/* Bullet holes (Thriller). Ported from the DreamKit effects library demo with the engine's port adapter. */
DK.register('bullets', {
  label: "Bullet holes", genre: "Thriller",
  blurb: "Shots punch through the page in bursts, light spills through the holes, and a shadow passes behind them.",
  options: [{"key": "shots", "label": "Shots per burst", "values": ["1,3,2", "3", "2,2", "1,1,1,4"]}],
  create({ spec, marker, endMarker, dk }) {
    dk.font("https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;700&family=IBM+Plex+Mono:wght@500&family=Source+Serif+4:ital,opsz,wght@0,8..60,400;1,8..60,400&family=Inter:wght@400;500;600&display=swap");
    dk.style('dkx-bullets', ":is(.dkx-bullets, #scroller) svg.holes{position:absolute;left:0;top:0;width:100%;pointer-events:none;z-index:2;overflow:visible}\n:is(.dkx-bullets, #scroller) .bloom{mix-blend-mode:screen}\n:is(.dkx-bullets, #scroller) canvas.debris{position:absolute;inset:0;z-index:3;width:100%;height:100%;pointer-events:none}\n:is(.dkx-bullets, #scroller) .flash{position:absolute;inset:0;z-index:4;pointer-events:none;opacity:0;background:radial-gradient(circle at var(--x,50%) var(--y,50%),#fff 0,rgba(255,240,200,.85) 18%,rgba(255,220,150,.25) 50%,transparent 75%)}\n:is(.dkx-bullets, #scroller) .dark{position:absolute;left:0;top:0;width:100%;z-index:1;pointer-events:none;opacity:0;background:rgba(18,12,6,.45)}\n");
    if (spec.text) marker.dataset.effectText = spec.text;
    if (spec.count) marker.dataset.count = spec.count;
    for (const [k, v] of Object.entries(spec)) if (!['effect', 'after', 'until', 'text', 'count'].includes(k) && typeof v === 'string') marker.dataset[k] = v;
    return dk.port({ cls: 'dkx-bullets', maxMs: 20000, spec, snapshot: false, html: `
    
    <canvas class="debris" id="debris" aria-hidden="true"></canvas>
    <div class="flash" id="flash"></div>
  `, build(env) {
      const { $, root } = env, stage = root, page = env.scroller, status = { textContent: '' };

const flash = $('flash');
const cv = $('debris'), ctx = cv.getContext('2d');
const soundBtn = $('sound'), markBtn = $('mark');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const markerEl = () => marker;
const NS = 'http://www.w3.org/2000/svg';
let dark = null, fired = false, audio = null, anims = [], timers = [], raf = 0, W = 0, H = 0, dpr = 1, parts = [], svg = null, holes = [];
const later = (fn, ms) => timers.push(setTimeout(fn, ms));
const rnd = (a, b) => a + Math.random() * (b - a);
const el = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent.appendChild(e); return e; };

function size() {
  W = stage.clientWidth; H = stage.clientHeight; dpr = Math.min(2, devicePixelRatio || 1);
  cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
function makeSvg() {
  svg = document.createElementNS(NS, 'svg'); svg.setAttribute('class', 'holes');
  svg.style.height = page.scrollHeight + 'px';
  const defs = el('defs', {}, svg);
  const grad = (id, stops) => { const g = el('radialGradient', { id }, defs); stops.forEach(([o, c]) => el('stop', { offset: o, 'stop-color': c }, g)); };
  grad('light', [['0', '#ffffff'], ['.45', '#fff6d6'], ['.8', '#ffd78a'], ['1', '#9a6a2c']]);
  grad('scorch', [['0', 'rgba(35,20,8,.75)'], ['.35', 'rgba(60,35,12,.45)'], ['.7', 'rgba(90,60,25,.15)'], ['1', 'rgba(90,60,25,0)']]);
  grad('bloom', [['0', 'rgba(255,245,215,.95)'], ['.35', 'rgba(255,225,160,.45)'], ['1', 'rgba(255,220,150,0)']]);
  dark = document.createElement('div'); dark.className = 'dark'; dark.style.height = page.scrollHeight + 'px';
  page.appendChild(dark);
  page.appendChild(svg);
}

// one hole: scorch, splits, curled flaps, the hole itself full of light, and a bloom
function hole(x, y) {
  const r = rnd(9, 13), g = el('g', {}, svg);
  el('circle', { cx: x, cy: y, r: r * 3.1, fill: 'url(#scorch)' }, g);
  // splits running out through the paper
  const cracks = el('g', { stroke: '#3a2614', 'stroke-linecap': 'round', fill: 'none', opacity: .75 }, g);
  const n = Math.floor(rnd(5, 8));
  for (let i = 0; i < n; i++) {
    let a = i / n * Math.PI * 2 + rnd(-.3, .3), d = r * .9, px = x + Math.cos(a) * d, py = y + Math.sin(a) * d;
    const len = rnd(14, 52), pts = [`${px.toFixed(1)},${py.toFixed(1)}`];
    while (d < r + len) { d += rnd(4, 8); a += rnd(-.35, .35); pts.push(`${(x + Math.cos(a) * d).toFixed(1)},${(y + Math.sin(a) * d).toFixed(1)}`); }
    const pl = el('polyline', { points: pts.join(' '), 'stroke-width': rnd(.7, 1.3).toFixed(2) }, cracks);
    const L = pl.getTotalLength(); pl.style.strokeDasharray = L; pl.style.strokeDashoffset = L;
    anims.push(pl.animate([{ strokeDashoffset: L }, { strokeDashoffset: 0 }], { duration: rnd(90, 180), easing: 'ease-out', fill: 'forwards' }));
  }
  // torn flaps pushed out toward the reader
  const flaps = el('g', {}, g);
  const fn = Math.floor(rnd(4, 7));
  for (let i = 0; i < fn; i++) {
    const a = i / fn * Math.PI * 2 + rnd(-.4, .4), w = rnd(.35, .6), L = r * rnd(1.4, 2.1);
    const p1 = [x + Math.cos(a - w) * r * .9, y + Math.sin(a - w) * r * .9], p2 = [x + Math.cos(a + w) * r * .9, y + Math.sin(a + w) * r * .9], tip = [x + Math.cos(a) * L, y + Math.sin(a) * L];
    el('polygon', { points: [p1, tip, p2].map(p => p.map(v => v.toFixed(1)).join(',')).join(' '), fill: '#f1e4c8', stroke: 'rgba(60,35,12,.55)', 'stroke-width': .6 }, flaps);
    el('polygon', { points: [p1, [(p1[0] + tip[0] * 2) / 3, (p1[1] + tip[1] * 2) / 3], p2].map(p => p.map(v => v.toFixed(1)).join(',')).join(' '), fill: 'rgba(80,50,20,.35)' }, flaps);
  }
  // the hole, ragged, full of light from the other side
  const pts = [];
  for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2, k = rnd(.72, 1.12); pts.push(`${(x + Math.cos(a) * r * k).toFixed(1)},${(y + Math.sin(a) * r * k).toFixed(1)}`); }
  const lightG = el('g', {}, g);
  el('polygon', { points: pts.join(' '), fill: 'url(#light)', stroke: '#2a1808', 'stroke-width': 1 }, lightG);
  const bloom = el('circle', { cx: x, cy: y, r: r * 5, fill: 'url(#bloom)', class: 'bloom' }, lightG);
  g.style.transformOrigin = `${x}px ${y}px`;
  anims.push(flaps.animate([{ transform: 'scale(.4)', opacity: .3 }, { transform: 'scale(1.08)', opacity: 1, offset: .6 }, { transform: 'scale(1)', opacity: 1 }], { duration: 160, easing: 'ease-out' }));
  flaps.style.transformOrigin = `${x}px ${y}px`;
  anims.push(bloom.animate([{ opacity: 1, transform: 'scale(1.8)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 300, easing: 'ease-out' }));
  bloom.style.transformOrigin = `${x}px ${y}px`;
  holes.push({ x, y, lightG });
}

// paper bits and dust burst from each hit, in screen space
function burstAt(sx, sy) {
  for (let i = 0; i < 26; i++) {
    const a = rnd(0, Math.PI * 2), v = rnd(80, 380);
    parts.push({ x: sx, y: sy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, life: 0, max: rnd(.5, 1.2), s: rnd(1.5, 4), rot: rnd(0, 6), vr: rnd(-12, 12), kind: Math.random() < .6 ? 'chip' : 'dust' });
  }
}
function frame() {
  ctx.clearRect(0, 0, W, H);
  const dt = 1 / 60;
  parts = parts.filter(p => (p.life += dt) < p.max);
  for (const p of parts) {
    p.vy += 520 * dt; p.vx *= .97; p.vy *= .97; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
    const a = 1 - p.life / p.max;
    if (p.kind === 'chip') {
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      ctx.fillStyle = `rgba(232,216,184,${a})`; ctx.fillRect(-p.s, -p.s * .5, p.s * 2, p.s);
      ctx.fillStyle = `rgba(70,45,20,${a * .6})`; ctx.fillRect(-p.s, p.s * .3, p.s * 2, p.s * .2);
      ctx.restore();
    } else {
      ctx.fillStyle = `rgba(150,130,100,${a * .35})`;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.s * (1 + p.life * 3), 0, Math.PI * 2); ctx.fill();
    }
  }
  raf = requestAnimationFrame(frame);
}

// sound
function noiseBuf(sec, shape) { const n = Math.floor(audio.sampleRate * sec), b = audio.createBuffer(1, n, audio.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * shape(i / n); return b; }
function bang() {
  if (!audio) return;
  const t = audio.currentTime;
  const n = audio.createBufferSource(), lp = audio.createBiquadFilter(), g = audio.createGain();
  n.buffer = noiseBuf(.45, x => Math.pow(1 - x, 6)); lp.type = 'lowpass'; lp.frequency.setValueAtTime(5000, t); lp.frequency.exponentialRampToValueAtTime(600, t + .3);
  g.gain.value = .55; n.connect(lp).connect(g).connect(audio.destination); n.start(t);
  const o = audio.createOscillator(), og = audio.createGain();
  o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(40, t + .18);
  og.gain.setValueAtTime(.5, t); og.gain.exponentialRampToValueAtTime(.001, t + .25);
  o.connect(og).connect(audio.destination); o.start(t); o.stop(t + .26);
  const s = audio.createBufferSource(), hp = audio.createBiquadFilter(), sg = audio.createGain();
  s.buffer = noiseBuf(.12, x => Math.pow(1 - x, 3)); hp.type = 'highpass'; hp.frequency.value = 2500; sg.gain.value = .25;
  s.connect(hp).connect(sg).connect(audio.destination); s.start(t + .01);
}
function ring(sec) {
  if (!audio) return;
  const t = audio.currentTime, o = audio.createOscillator(), g = audio.createGain();
  o.frequency.value = 3900;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.025, t + .2); g.gain.exponentialRampToValueAtTime(.0005, t + sec);
  o.connect(g).connect(audio.destination); o.start(t); o.stop(t + sec);
}
function step() {
  if (!audio) return;
  const t = audio.currentTime, n = audio.createBufferSource(), lp = audio.createBiquadFilter(), g = audio.createGain();
  n.buffer = noiseBuf(.12, x => Math.pow(1 - x, 4)); lp.type = 'lowpass'; lp.frequency.value = 350; g.gain.value = .35;
  n.connect(lp).connect(g).connect(audio.destination); n.start(t);
}

function shoot() {
  // somewhere in the visible part of the page, kept off the edges
  const sx = rnd(.12, .88) * W, sy = rnd(.12, .85) * H;
  const x = sx, y = page.scrollTop + sy;
  hole(x, y);
  burstAt(sx, sy);
  flash.style.setProperty('--x', sx + 'px'); flash.style.setProperty('--y', sy + 'px');
  anims.push(flash.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120, easing: 'ease-out' }));
  anims.push(env.shake([{ transform: `translate(${rnd(-9, 9)}px,${rnd(-7, 7)}px)` }, { transform: `translate(${rnd(-4, 4)}px,${rnd(-3, 3)}px)` }, { transform: 'none' }], { duration: 170, easing: 'ease-out' }));
  bang();
  dark.style.opacity = Math.min(1, holes.length * .2);
}

function play() {
  if (fired) return;
  fired = true;
  size(); makeSvg();
  const groups = (markerEl().dataset.shots || '1,3,2').split(',').map(n => Math.max(1, parseInt(n, 10) || 1));
  if (reduce) {
    groups.reduce((a, b) => a + b, 0) && Array.from({ length: groups.reduce((a, b) => a + b, 0) }, () => hole(rnd(.12, .88) * W, page.scrollTop + rnd(.12, .85) * H));
    dark.style.opacity = .6; status.textContent = 'Shots fired'; return;
  }
  page.style.overflowY = 'hidden';
  dark.style.transition = 'opacity .2s';
  raf = requestAnimationFrame(frame);
  status.textContent = 'Shots';
  let t = 0;
  groups.forEach((n, gi) => {
    for (let i = 0; i < n; i++) { later(() => { if (fired) shoot(); }, t); t += rnd(110, 170); }
    t += gi === 0 ? 900 : 700;
  });
  later(() => ring(3.2), t - 500);
  // quiet, then a shadow passes behind the holes from right to left
  later(() => {
    if (!fired) return;
    page.style.overflowY = '';
    status.textContent = 'Quiet';
  }, t + 200);
  later(() => {
    if (!fired) return;
    status.textContent = 'Someone is still out there';
    const sorted = holes.slice().sort((a, b) => b.x - a.x), span = Math.max(1, sorted[0].x - sorted[sorted.length - 1].x);
    sorted.forEach(h => {
      const d = (sorted[0].x - h.x) / span * 1600;
      anims.push(h.lightG.animate([{ opacity: 1 }, { opacity: .12, offset: .4 }, { opacity: .12, offset: .6 }, { opacity: 1 }], { duration: 700, delay: d, easing: 'ease-in-out' }));
    });
    [0, 650, 1300, 1950].forEach(d => later(step, d));
  }, t + 1800);
  later(() => { if (fired) { cancelAnimationFrame(raf); raf = 0; ctx.clearRect(0, 0, W, H); status.textContent = 'Keep reading'; } }, t + 4300);
  env.done(t + 4600);
}

function settle() { timers.forEach(clearTimeout); timers = []; cancelAnimationFrame(raf); raf = 0; parts = []; if (W) ctx.clearRect(0, 0, W, H); if (dark) { dark.remove(); dark = null; } page.style.overflowY = ''; }
function reset() {
  fired = false;
  cancelAnimationFrame(raf); raf = 0; parts = [];
  timers.forEach(clearTimeout); timers = [];
  anims.forEach(a => a.cancel()); anims = [];
  if (svg) { svg.remove(); svg = null; } holes = [];
  if (W) ctx.clearRect(0, 0, W, H);
  if (dark) { dark.remove(); dark = null; }
  page.style.overflowY = '';
  status.textContent = 'Waiting for the reader to reach the marked line';
}


      return { play() { audio = env.audio; play(); }, reset, release: typeof release === 'function' ? release : null, settle: typeof settle === 'function' ? settle : null };
    } });
  }
});
