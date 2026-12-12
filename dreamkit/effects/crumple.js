/* Crumple (Drama). Ported from the DreamKit effects library demo with the engine's port adapter. */
DK.register('crumple', {
  label: "Crumple", genre: "Drama",
  blurb: "A fist closes on the page: it crushes into a ball, is thrown, and comes back smoothed out with the creases still in it.",
  options: [{"key": "return", "label": "Comes back", "values": ["true", "false"]}],
  create({ spec, marker, endMarker, dk }) {
    dk.font("https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;700&family=IBM+Plex+Mono:wght@500&family=Source+Serif+4:ital,opsz,wght@0,8..60,400;1,8..60,400&family=Inter:wght@400;500;600&display=swap");
    dk.style('dkx-crumple', ":is(.dkx-crumple, #scroller) .ball{position:absolute;inset:0;z-index:2;pointer-events:none;transform-style:preserve-3d}\n:is(.dkx-crumple, #scroller) .tile{position:absolute;overflow:hidden;backface-visibility:visible;will-change:transform}\n:is(.dkx-crumple, #scroller) .tile .sh{position:absolute;inset:0;z-index:5;opacity:0}\n:is(.dkx-crumple, #scroller) canvas.creases{position:absolute;left:0;width:100%;z-index:2;pointer-events:none;mix-blend-mode:multiply}\n:is(.dkx-crumple, #scroller) canvas.grip{position:absolute;inset:0;z-index:3;width:100%;height:100%;pointer-events:none;opacity:0;mix-blend-mode:multiply}\n.dkx-crumple .tile .page{position:absolute;overflow:hidden}");
    if (spec.text) marker.dataset.effectText = spec.text;
    if (spec.count) marker.dataset.count = spec.count;
    for (const [k, v] of Object.entries(spec)) if (!['effect', 'after', 'until', 'text', 'count'].includes(k) && typeof v === 'string') marker.dataset[k] = v;
    return dk.port({ cls: 'dkx-crumple', maxMs: 16000, spec, snapshot: true, html: `
    
    <div class="ball" id="ball"></div>
    <canvas class="grip" id="grip" aria-hidden="true"></canvas>
  `, build(env) {
      const { $, root } = env, stage = root, page = env.scroller, status = { textContent: '' };

const ball = $('ball'), grip = $('grip'), gctx = grip.getContext('2d');
const soundBtn = $('sound'), markBtn = $('mark');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const markerEl = () => marker;
let fired = false, audio = null, anims = [], timers = [], W = 0, H = 0, dpr = 1, creases = null, creaseLines = [];
const later = (fn, ms) => timers.push(setTimeout(fn, ms));
const rnd = (a, b) => a + Math.random() * (b - a);

function size() {
  W = stage.clientWidth; H = stage.clientHeight; dpr = Math.min(2, devicePixelRatio || 1);
  grip.width = W * dpr; grip.height = H * dpr; gctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

// crease lines: jagged straight-ish folds, each drawn as a shadow with a highlight beside it
function makeLines() {
  creaseLines = [];
  for (let i = 0; i < 26; i++) {
    const a = rnd(0, Math.PI), cx = rnd(0, W), cy = rnd(0, H), L = rnd(80, 320);
    const pts = []; const n = 5;
    for (let k = 0; k <= n; k++) { const t = k / n - .5; pts.push([cx + Math.cos(a) * L * t + rnd(-6, 6), cy + Math.sin(a) * L * t + rnd(-6, 6)]); }
    creaseLines.push(pts);
  }
}
function drawCreases(c, strength) {
  c.clearRect(0, 0, W, H);
  creaseLines.forEach((pts, i) => {
    const s = strength * (i % 3 ? .7 : 1);
    [[0, 0, `rgba(90,70,40,${.28 * s})`, 1.4], [1.2, 1.2, `rgba(255,255,255,${.7 * s})`, 1]].forEach(([ox, oy, col, lw]) => {
      c.strokeStyle = col; c.lineWidth = lw; c.beginPath();
      pts.forEach((p, k) => k ? c.lineTo(p[0] + ox, p[1] + oy) : c.moveTo(p[0] + ox, p[1] + oy)); c.stroke();
    });
    // a soft shaded facet beside some creases
    if (i % 4 === 0) {
      const p0 = pts[0], p1 = pts[pts.length - 1], g = c.createLinearGradient(p0[0], p0[1] - 30, p0[0], p0[1] + 30);
      g.addColorStop(0, 'rgba(120,95,60,0)'); g.addColorStop(.5, `rgba(120,95,60,${.08 * s})`); g.addColorStop(1, 'rgba(120,95,60,0)');
      c.fillStyle = g; c.beginPath(); c.moveTo(p0[0], p0[1]); c.lineTo(p1[0], p1[1]); c.lineTo(p1[0] + 20, p1[1] + 40); c.lineTo(p0[0] + 20, p0[1] + 40); c.closePath(); c.fill();
    }
  });
}

// sound: paper crinkle, a throw, a soft landing
function noiseBuf(sec, shape) { const n = Math.floor(audio.sampleRate * sec), b = audio.createBuffer(1, n, audio.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * shape(i / n); return b; }
function crinkle(sec, v) {
  if (!audio) return;
  const t = audio.currentTime, n = audio.createBufferSource(), hp = audio.createBiquadFilter(), g = audio.createGain();
  n.buffer = noiseBuf(sec, x => (Math.random() < .08 ? 1 : .12) * Math.sin(x * Math.PI)); hp.type = 'highpass'; hp.frequency.value = 1800; g.gain.value = v;
  n.connect(hp).connect(g).connect(audio.destination); n.start(t);
}
function whoosh() {
  if (!audio) return;
  const t = audio.currentTime, n = audio.createBufferSource(), bp = audio.createBiquadFilter(), g = audio.createGain();
  n.buffer = noiseBuf(.35, x => Math.sin(x * Math.PI)); bp.type = 'bandpass'; bp.frequency.setValueAtTime(500, t); bp.frequency.exponentialRampToValueAtTime(1800, t + .3); g.gain.value = .25;
  n.connect(bp).connect(g).connect(audio.destination); n.start(t);
}
function tap(v) {
  if (!audio) return;
  const t = audio.currentTime, n = audio.createBufferSource(), lp = audio.createBiquadFilter(), g = audio.createGain();
  n.buffer = noiseBuf(.06, x => Math.pow(1 - x, 3)); lp.type = 'lowpass'; lp.frequency.value = 1400; g.gain.value = v;
  n.connect(lp).connect(g).connect(audio.destination); n.start(t);
}

function play() {
  if (fired) return;
  fired = true;
  env.done(markerEl().dataset.return === 'false' ? 5200 : 7600);
  size(); makeLines();
  const st = page.scrollTop;
  
  const comesBack = markerEl().dataset.return !== 'false';

  if (reduce) { status.textContent = 'Crumpled and smoothed'; leaveCreases(st); return; }
  page.style.overflowY = 'hidden';

  // grip: the page draws in and starts to wrinkle
  status.textContent = 'Her grip tightens';
  crinkle(.5, .25);
  drawCreases(gctx, 1);
  anims.push(grip.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, fill: 'forwards' }));
  anims.push(page.animate([{ transform: 'none' }, { transform: 'scale(.95) rotate(-.6deg)' }], { duration: 500, easing: 'ease-in', fill: 'forwards' }));

  // cut into tiles that will fold into the ball
  const cols = 6, rows = Math.round(cols * H / W * .9), tw = W / cols, th = H / rows;
  const R = Math.min(W, H) * .15, C = { x: W / 2, y: H / 2 };
  const tiles = [];
  later(() => {
    if (!fired) return;
    status.textContent = 'Crushed';
    crinkle(.9, .5);
    const frag = document.createDocumentFragment();
    const creaseURL = grip.toDataURL();
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const t = document.createElement('div'); t.className = 'tile';
      Object.assign(t.style, { left: i * tw + 'px', top: j * th + 'px', width: (tw + .8) + 'px', height: (th + .8) + 'px' });
      const pc = page.cloneNode(true); pc.style.position = 'absolute'; pc.removeAttribute('id'); pc.removeAttribute('tabindex'); pc.setAttribute('aria-hidden', 'true');
      Object.assign(pc.style, { width: W + 'px', height: H + 'px', left: -i * tw + 'px', top: -j * th + 'px', transform: 'none' });
      t.appendChild(pc);
      const gc = document.createElement('div');
      gc.style.cssText = `position:absolute;inset:0;z-index:4;mix-blend-mode:multiply;background:url(${creaseURL}) no-repeat ${-i * tw}px ${-j * th}px/${W}px ${H}px`;
      t.appendChild(gc);
      const sh = document.createElement('div'); sh.className = 'sh'; t.appendChild(sh);
      frag.appendChild(t);
      // where this piece ends up on the ball: wrap the grid round a sphere, front side facing the reader
      const u = (i + .5) / cols, v = (j + .5) / rows;
      const lon = (u - .5) * Math.PI * 1.6, lat = (v - .5) * Math.PI * .95;
      const rr = R * rnd(.8, 1.1);
      const px = C.x + Math.sin(lon) * Math.cos(lat) * rr, py = C.y + Math.sin(lat) * rr, pz = Math.cos(lon) * Math.cos(lat) * rr;
      const cx = i * tw + tw / 2, cy = j * th + th / 2;
      tiles.push({ t, pc, sh, dx: px - cx, dy: py - cy, dz: pz, rx: -lat * 57 + rnd(-35, 35), ry: lon * 57 + rnd(-35, 35), rz: rnd(-70, 70), s: rnd(.5, .68), lit: Math.random() });
    }
    // a lumpy paper core so the ball reads as solid between the folded pieces
    const core = document.createElement('div');
    core.style.cssText = `position:absolute;left:${C.x - R * 1.05}px;top:${C.y - R * 1.05}px;width:${R * 2.1}px;height:${R * 2.1}px;border-radius:46% 54% 50% 50% / 52% 46% 54% 48%;
      background:radial-gradient(circle at 35% 30%,#fffaf0,#e9dcc2 45%,#bfae8f 80%,#8f7d60);box-shadow:inset -10px -14px 24px rgba(70,50,25,.35),0 14px 30px rgba(0,0,0,.45);transform:translateZ(-${R * .4}px)`;
    ball.appendChild(core);
    anims.push(core.animate([{ transform: `translateZ(-${R * .4}px) scale(2.2)`, opacity: 0 }, { transform: `translateZ(-${R * .4}px) scale(1)`, opacity: 1 }], { duration: 650, delay: 150, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' }));
    tiles.core = core;
    ball.appendChild(frag);
    tiles.forEach(p => p.pc.scrollTop = st);
    page.style.visibility = 'hidden'; grip.style.opacity = 0; grip.getAnimations().forEach(a => a.cancel());
    tiles.forEach((p, k) => {
      const delay = Math.hypot(p.dx, p.dy) * .25 * rnd(.6, 1);
      p.t.style.transformOrigin = '50% 50%';
      p.a = p.t.animate([
        { transform: 'scale(.95)' },
        { transform: `translate3d(${p.dx * .55}px,${p.dy * .55}px,${p.dz * .4}px) rotateX(${p.rx * .5}deg) rotateY(${p.ry * .5}deg) rotateZ(${p.rz * .5}deg) scale(${.7})`, offset: .45 },
        { transform: `translate3d(${p.dx}px,${p.dy}px,${p.dz}px) rotateX(${p.rx}deg) rotateY(${p.ry}deg) rotateZ(${p.rz}deg) scale(${p.s})` }
      ], { duration: 650, delay, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' });
      anims.push(p.a);
      p.sh.style.background = p.lit > .5 ? `rgba(255,255,255,${(p.lit - .5) * .5})` : `rgba(60,40,20,${(.5 - p.lit) * .7})`;
      anims.push(p.sh.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 600, delay, fill: 'forwards' }));
    });
  }, 500);

  // throw it into the corner
  later(() => {
    if (!fired) return;
    status.textContent = 'Thrown away';
    whoosh();
    ball.style.transformOrigin = `${C.x}px ${C.y}px`;
    anims.push(ball.animate([
      { transform: 'none' },
      { transform: `translate(${-W * .05}px,${-H * .06}px) scale(1.05) rotate(-20deg)`, offset: .15 },
      { transform: `translate(${W * .42}px,${H * .05}px) scale(.62) rotate(260deg)`, offset: .7 },
      { transform: `translate(${W * .62}px,${H * .38}px) scale(.5) rotate(420deg)` }
    ], { duration: 750, easing: 'cubic-bezier(.3,.1,.5,1)', fill: 'forwards' }));
    later(() => tap(.35), 720); later(() => tap(.15), 880);
  }, 1500);

  if (!comesBack) return;

  // a beat on the empty desk, then it rolls back in and is pressed flat
  later(() => {
    if (!fired) return;
    status.textContent = 'She goes back for it';
    crinkle(.6, .2);
    ball.getAnimations().forEach(a => a.cancel());
    anims.push(ball.animate([
      { transform: `translate(${W * .62}px,${H * .38}px) scale(.5) rotate(420deg)` },
      { transform: `translate(${W * .2}px,${H * .12}px) scale(.85) rotate(120deg)`, offset: .6 },
      { transform: 'none' }
    ], { duration: 900, easing: 'cubic-bezier(.25,.8,.3,1)', fill: 'forwards' }));
  }, 3300);

  later(() => {
    if (!fired) return;
    status.textContent = 'Smoothed out';
    crinkle(1.1, .35);
    if (tiles.core) { tiles.core.getAnimations().forEach(a => a.cancel()); anims.push(tiles.core.animate([{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(1.8)' }], { duration: 500, fill: 'forwards' })); }
    tiles.forEach(p => {
      const cur = getComputedStyle(p.t).transform;
      p.t.getAnimations().forEach(a => a.cancel());
      const delay = (1 - Math.hypot(p.dx, p.dy) / Math.hypot(W, H)) * 200 * rnd(.6, 1);
      anims.push(p.t.animate([
        { transform: cur },
        { transform: `translate3d(${p.dx * .25}px,${p.dy * .25}px,${p.dz * .2}px) rotateX(${p.rx * .2}deg) rotateY(${p.ry * .2}deg) rotateZ(${p.rz * .15}deg) scale(.85)`, offset: .5 },
        { transform: 'scale(1.01)', offset: .85 },
        { transform: 'none' }
      ], { duration: 950, delay, easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'forwards' }));
      p.sh.getAnimations().forEach(a => a.cancel()); p.sh.style.opacity = 1;
      anims.push(p.sh.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 900, delay, fill: 'forwards' }));
    });
    later(() => {
      if (!fired) return;
      ball.innerHTML = '';
      page.getAnimations().forEach(a => a.cancel());
      page.style.visibility = ''; page.style.overflowY = '';
      leaveCreases(st);
      // hands pressing it flat
      anims.push(page.animate([{ transform: 'scale(1.006)' }, { transform: 'none' }], { duration: 300, easing: 'ease-out' }));
      tap(.2);
      status.textContent = 'Keep reading';
    }, 1250);
  }, 4300);
}

// the creases stay pressed into the page, a little softer than when it was crushed
function leaveCreases(st) {
  creases = document.createElement('canvas'); creases.className = 'creases';
  creases.width = W * dpr; creases.height = H * dpr; creases.style.top = st + 'px'; creases.style.height = H + 'px';
  const c = creases.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (!creaseLines.length) makeLines();
  drawCreases(c, .75);
  DK.scroller.appendChild(creases);
}

function settle() { timers.forEach(clearTimeout); timers = [];  }
function reset() {
  fired = false;
  timers.forEach(clearTimeout); timers = [];
  anims.forEach(a => a.cancel()); anims = [];
  ball.getAnimations().forEach(a => a.cancel());
  ball.innerHTML = '';
  if (creases) { creases.remove(); creases = null; }
  grip.style.opacity = 0; if (W) gctx.clearRect(0, 0, W, H);
  page.style.visibility = ''; page.style.overflowY = '';
  status.textContent = 'Waiting for the reader to reach the marked line';
}


      return { play() { audio = env.audio; play(); }, reset, release: typeof release === 'function' ? release : null, settle: typeof settle === 'function' ? settle : null };
    } });
  }
});
