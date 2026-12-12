/* Frost (Fantasy). Ported from the DreamKit effects library demo with the engine's port adapter. */
DK.register('frost', {
  label: "Frost", genre: "Fantasy",
  blurb: "Frost creeps in from the corners, the words freeze, and the glass cracks.",
  options: [],
  create({ spec, marker, endMarker, dk }) {
    dk.style('dkx-frost', "#article .fw{display:inline-block;transition:color 1.2s ease,text-shadow 1.2s ease}\n#article .fw.frozen{color:#3f6f9c;text-shadow:0 0 1px #fff,0 0 6px rgba(235,246,255,.95),0 0 14px rgba(170,210,245,.6)}\n.dkx-frost .cold{position:absolute;inset:0;z-index:2;pointer-events:none;opacity:0;background:radial-gradient(90% 80% at 50% 45%,#d4e6f6 0%,#a9c8e6 60%,#7ea4cc 100%);mix-blend-mode:multiply}\n.dkx-frost canvas.ice{position:absolute;inset:0;z-index:3;width:100%;height:100%;pointer-events:none}\n.dkx-frost canvas.haze{position:absolute;inset:0;z-index:3;width:100%;height:100%;pointer-events:none;filter:blur(8px)}\n.dkx-frost canvas.glint{position:absolute;inset:0;z-index:4;width:100%;height:100%;pointer-events:none}\n.dkx-frost svg.crack{position:absolute;inset:0;z-index:5;width:100%;height:100%;pointer-events:none}");
    return dk.port({ cls: 'dkx-frost', maxMs: 20000, spec, html: `
    
    <div class="cold" id="cold"></div>
    <canvas class="haze" id="haze" aria-hidden="true"></canvas>
    <canvas class="ice" id="ice" aria-hidden="true"></canvas>
    <canvas class="glint" id="glint" aria-hidden="true"></canvas>
    <svg class="crack" id="crack" aria-hidden="true"></svg>
  `, build(env) {
      const { $, root } = env, stage = root, page = env.scroller, status = { textContent: '' };

const cold = $('cold');
const iceC = $('ice'), ictx = iceC.getContext('2d');
const hazeC = $('haze'), hctx = hazeC.getContext('2d');
const glintC = $('glint'), gctx = glintC.getContext('2d');
const crack = $('crack');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const SPEED = 42; // pixels per second the frost advances
let fired = false, audio = null, anims = [], timers = [], raf = 0, t0 = 0, last = 0, W = 0, H = 0, dpr = 1;
let segs = [], words = [], glints = [], originals = new Map(), seeds = [];
const later = (fn, ms) => timers.push(setTimeout(fn, ms));
const rnd = (a, b) => a + Math.random() * (b - a);

function setup() {
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  W = stage.clientWidth; H = stage.clientHeight;
  [iceC, hazeC, glintC].forEach(c => { c.width = W * dpr; c.height = H * dpr; });
  [ictx, hctx, gctx].forEach(c => c.setTransform(dpr, 0, 0, dpr, 0, 0));
  crack.setAttribute('viewBox', `0 0 ${W} ${H}`);
}

// frost ferns: a stem with side branches at about 60 degrees, each branch growing its own smaller branches
function grow(x, y, ang, len, width, depth, t0) {
  let px = x, py = y, t = t0, a = ang;
  const step = 7;
  for (let d = 0; d < len; d += step) {
    a += rnd(-.12, .12);
    const nx = px + Math.cos(a) * step, ny = py + Math.sin(a) * step, dt = step / SPEED;
    segs.push({ x1: px, y1: py, x2: nx, y2: ny, t0: t, t1: t + dt, w: width * (1 - d / len * .6), done: 0 });
    if (depth > 0 && d > 10 && Math.random() < .55) {
      const side = Math.random() < .5 ? -1 : 1, bl = (len - d) * rnd(.28, .55);
      if (bl > 12) grow(nx, ny, a + side * rnd(.9, 1.2), bl, width * .62, depth - 1, t + dt);
    }
    px = nx; py = ny; t += dt;
    if (px < -40 || py < -40 || px > W + 40 || py > H + 40) break;
  }
}

function buildFrost() {
  segs = [];
  const corners = [[0, 0, Math.PI / 4], [W, 0, Math.PI * 3 / 4], [0, H, -Math.PI / 4], [W, H, -Math.PI * 3 / 4]];
  seeds = [];
  corners.forEach(([x, y, a]) => {
    seeds.push([x, y, 0]);
    for (let i = 0; i < 5; i++) grow(x, y, a + rnd(-.55, .55), rnd(.45, .62) * Math.hypot(W, H) * .5, rnd(1.4, 2.2), 3, rnd(0, .5));
  });
  // a few starting along the edges, a little later
  for (let i = 0; i < 8; i++) {
    const side = i % 4, f = rnd(.25, .75), d0 = rnd(.6, 1.6);
    const [x, y, a] = side === 0 ? [W * f, 0, Math.PI / 2] : side === 1 ? [W, H * f, Math.PI] : side === 2 ? [W * f, H, -Math.PI / 2] : [0, H * f, 0];
    seeds.push([x, y, d0]);
    for (let k = 0; k < 2; k++) grow(x, y, a + rnd(-.6, .6), rnd(.22, .36) * Math.min(W, H), rnd(1.1, 1.7), 3, d0);
  }
  segs.sort((a, b) => a.t0 - b.t0);
}

function prepareWords() {
  words = [];
  [...document.querySelectorAll('#article p')].filter(p => { const r = p.getBoundingClientRect(); return r.bottom > -40 && r.top < innerHeight + 40; }).forEach(p => {
    originals.set(p, p.innerHTML);
    const nodes = [...p.childNodes]; p.textContent = '';
    for (const n of nodes) {
      if (n.nodeType !== 3) { p.appendChild(n); continue; }
      n.textContent.split(/(\s+)/).forEach(part => {
        if (!part) return;
        if (/^\s+$/.test(part)) { p.appendChild(document.createTextNode(part)); return; }
        const w = document.createElement('span'); w.className = 'fw'; w.textContent = part; p.appendChild(w);
      });
    }
  });
  const s = stage.getBoundingClientRect();
  page.querySelectorAll('.fw').forEach(w => {
    const r = w.getBoundingClientRect(), x = r.left - s.left + r.width / 2, y = r.top - s.top + r.height / 2;
    if (y < -40 || y > H + 40) return;
    // a word freezes when the nearest frost front reaches it
    let when = 1e9;
    seeds.forEach(([sx, sy, d0]) => { when = Math.min(when, d0 + Math.hypot(x - sx, y - sy) / SPEED * 1.05); });
    words.push({ w, when: when + rnd(0, .5), done: false, x, y });
  });
}

let crackAt = 1e9, crackDone = false, lastTick = 0;
function frame(now) {
  const el = (now - t0) / 1000, dt = Math.min(.05, (now - (last || now)) / 1000); last = now;
  // draw only the new part of each growing crystal, on top of what is already there
  ictx.lineCap = 'round';
  for (const s of segs) {
    if (s.t0 > el) break;
    const k = Math.min(1, (el - s.t0) / (s.t1 - s.t0));
    if (k <= s.done) continue;
    const x0 = s.x1 + (s.x2 - s.x1) * s.done, y0 = s.y1 + (s.y2 - s.y1) * s.done, x1 = s.x1 + (s.x2 - s.x1) * k, y1 = s.y1 + (s.y2 - s.y1) * k;
    ictx.strokeStyle = 'rgba(255,255,255,.85)'; ictx.lineWidth = s.w;
    ictx.beginPath(); ictx.moveTo(x0, y0); ictx.lineTo(x1, y1); ictx.stroke();
    ictx.strokeStyle = 'rgba(190,225,255,.16)'; ictx.lineWidth = s.w * 2.6;
    ictx.beginPath(); ictx.moveTo(x0, y0); ictx.lineTo(x1, y1); ictx.stroke();
    if (Math.random() < .25) { const g = hctx.createRadialGradient(x1, y1, 0, x1, y1, 26); g.addColorStop(0, 'rgba(240,248,255,.045)'); g.addColorStop(1, 'rgba(240,248,255,0)'); hctx.fillStyle = g; hctx.beginPath(); hctx.arc(x1, y1, 26, 0, 6.283); hctx.fill(); }
    if (k >= 1 && Math.random() < .04) glints.push({ x: x1, y: y1, life: 0, max: rnd(.6, 1.4), s: rnd(3, 7) });
    s.done = k;
    if (now - lastTick > 45) { lastTick = now; tick(); }
  }
  let frozen = 0;
  for (const w of words) {
    if (!w.done && el > w.when) { w.done = true; w.w.classList.add('frozen'); if (Math.random() < .3) glints.push({ x: w.x + rnd(-10, 10), y: w.y, life: 0, max: rnd(.6, 1.2), s: rnd(4, 8) }); }
    if (w.done) frozen++;
  }
  if (!crackDone && words.length && frozen === words.length && crackAt === 1e9) crackAt = el + 1;
  if (!crackDone && el > crackAt) { crackDone = true; snap(); }
  if (Math.random() < .3 && el > 2) { const s = segs[Math.floor(Math.random() * segs.length)]; if (s && s.done >= 1) glints.push({ x: s.x2, y: s.y2, life: 0, max: rnd(.6, 1.4), s: rnd(3, 6) }); }
  gctx.clearRect(0, 0, W, H);
  for (const g of glints) {
    g.life += dt;
    const k = g.life / g.max, a = Math.sin(k * Math.PI), s = g.s * a;
    gctx.strokeStyle = `rgba(255,255,255,${(a * .95).toFixed(3)})`; gctx.lineWidth = 1;
    gctx.beginPath(); gctx.moveTo(g.x - s, g.y); gctx.lineTo(g.x + s, g.y); gctx.moveTo(g.x, g.y - s); gctx.lineTo(g.x, g.y + s); gctx.stroke();
    gctx.fillStyle = `rgba(255,255,255,${a.toFixed(3)})`; gctx.beginPath(); gctx.arc(g.x, g.y, 1.2, 0, 6.283); gctx.fill();
  }
  glints = glints.filter(g => g.life < g.max);
  raf = requestAnimationFrame(frame);
}

function snap() {
  status.textContent = 'The ice cracks';
  crackSound();
  let x = W * rnd(.05, .15), y = H * rnd(.25, .4), d = `M${x.toFixed(1)} ${y.toFixed(1)}`, a = rnd(.15, .4);
  const pts = [[x, y]];
  while (x < W + 20) { a += rnd(-.5, .5); a = Math.max(-.6, Math.min(.9, a)); x += Math.cos(a) * rnd(14, 30); y += Math.sin(a) * rnd(14, 30); d += ` L${x.toFixed(1)} ${y.toFixed(1)}`; pts.push([x, y]); }
  let branches = '';
  for (let i = 2; i < pts.length - 2; i += 3) { const [bx, by] = pts[i], ba = rnd(-2.6, 2.6); let ex = bx, ey = by, bd = `M${bx.toFixed(1)} ${by.toFixed(1)}`; for (let j = 0; j < 4; j++) { ex += Math.cos(ba + rnd(-.4, .4)) * rnd(8, 18); ey += Math.sin(ba + rnd(-.4, .4)) * rnd(8, 18); bd += ` L${ex.toFixed(1)} ${ey.toFixed(1)}`; } branches += `<path d="${bd}"/>`; }
  crack.innerHTML = `<g fill="none" stroke-linecap="round" stroke-linejoin="round">
    <path d="${d}" stroke="rgba(30,60,90,.55)" stroke-width="3.2" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="1" class="cr"/>
    <path d="${d}" stroke="#ffffff" stroke-width="1.2" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="1" class="cr" transform="translate(-1 -1)"/>
    <g stroke="rgba(255,255,255,.85)" stroke-width=".9" opacity="0" class="br">${branches}</g></g>`;
  crack.querySelectorAll('.cr').forEach(p => anims.push(p.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 260, easing: 'cubic-bezier(.2,.9,.3,1)', fill: 'forwards' })));
  anims.push(crack.querySelector('.br').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, delay: 220, fill: 'forwards' }));
  anims.push(env.shake([{ transform: 'none' }, { transform: 'translate(-4px,2px)' }, { transform: 'translate(3px,-2px)' }, { transform: 'none' }], { duration: 220 }));
}

// sound
function noise(dur) {
  const rate = audio.sampleRate, buf = audio.createBuffer(1, Math.floor(rate * dur), rate), d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const s = audio.createBufferSource(); s.buffer = buf; return s;
}
function wind(dur) {
  if (!audio) return;
  const t = audio.currentTime, n = noise(dur), bp = audio.createBiquadFilter(), g = audio.createGain();
  bp.type = 'bandpass'; bp.Q.value = 6;
  for (let i = 0; i < dur; i += .5) bp.frequency.linearRampToValueAtTime(380 + Math.sin(i * 1.3) * 160 + Math.random() * 80, t + i);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.18, t + 2); g.gain.linearRampToValueAtTime(.12, t + dur - 1); g.gain.linearRampToValueAtTime(0, t + dur);
  n.connect(bp).connect(g).connect(audio.destination); n.start(t);
}
function tick() {
  if (!audio || Math.random() < .5) return;
  const t = audio.currentTime, o = audio.createOscillator(), g = audio.createGain(), f = rnd(3000, 7000);
  o.frequency.value = f; g.gain.setValueAtTime(.012, t); g.gain.exponentialRampToValueAtTime(.0004, t + .03);
  o.connect(g).connect(audio.destination); o.start(t); o.stop(t + .035);
}
function chimes(at) {
  if (!audio) return;
  const t = audio.currentTime + at;
  [1318.5, 1568, 1975.5, 2349.3, 1760, 2637].forEach((f, i) => { const o = audio.createOscillator(), g = audio.createGain(), tt = t + i * .55 + Math.random() * .2; o.frequency.value = f; g.gain.setValueAtTime(0, tt); g.gain.linearRampToValueAtTime(.025, tt + .01); g.gain.exponentialRampToValueAtTime(.0004, tt + 2.4); o.connect(g).connect(audio.destination); o.start(tt); o.stop(tt + 2.5); });
}
function crackSound() {
  if (!audio) return;
  const t = audio.currentTime, n = noise(.35), hp = audio.createBiquadFilter(), g = audio.createGain();
  hp.type = 'highpass'; hp.frequency.value = 1200; g.gain.setValueAtTime(.7, t); g.gain.exponentialRampToValueAtTime(.001, t + .35);
  n.connect(hp).connect(g).connect(audio.destination); n.start(t);
  const o = audio.createOscillator(), og = audio.createGain();
  o.frequency.setValueAtTime(2400, t); o.frequency.exponentialRampToValueAtTime(300, t + .25);
  og.gain.setValueAtTime(.1, t); og.gain.exponentialRampToValueAtTime(.001, t + .3);
  o.connect(og).connect(audio.destination); o.start(t); o.stop(t + .32);
}

function play() {
  if (fired) return;
  fired = true;
  env.done(13500);
  setup();
  page.style.overflowY = 'hidden';
  buildFrost();
  prepareWords();
  if (reduce) {
    cold.style.opacity = .7; words.forEach(w => w.w.classList.add('frozen'));
    ictx.strokeStyle = 'rgba(255,255,255,.8)'; ictx.lineCap = 'round';
    segs.forEach(s => { ictx.lineWidth = s.w; ictx.beginPath(); ictx.moveTo(s.x1, s.y1); ictx.lineTo(s.x2, s.y2); ictx.stroke(); });
    return;
  }
  status.textContent = 'The cold gets in';
  wind(20); chimes(1.5);
  anims.push(cold.animate([{ opacity: 0 }, { opacity: .55 }], { duration: 3000, easing: 'ease-out', fill: 'forwards' }));
  later(() => { status.textContent = 'Frost creeps in from the corners'; }, 900);
  later(() => { status.textContent = 'The words freeze'; }, 4500);
  t0 = performance.now(); last = 0; crackAt = 1e9; crackDone = false;
  raf = requestAnimationFrame(frame);
}

function reset() {
  fired = false;
  cancelAnimationFrame(raf); raf = 0;
  timers.forEach(clearTimeout); timers = [];
  anims.forEach(a => a.cancel()); anims = [];
  [ictx, hctx, gctx].forEach(c => c.clearRect(0, 0, W, H));
  crack.innerHTML = ''; segs = []; glints = []; words = [];
  originals.forEach((html, p) => { p.innerHTML = html; }); originals.clear();
  page.style.overflowY = '';
  status.textContent = 'Waiting for the reader to reach the marked line';
}


      return { play() { audio = env.audio; play(); }, reset, release: typeof release === 'function' ? release : null };
    } });
  }
});
