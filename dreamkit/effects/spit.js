/* Spit take (Comedy). Ported from the DreamKit effects library demo with the engine's port adapter. */
DK.register('spit', {
  label: "Spit take", genre: "Comedy",
  blurb: "Someone sprays their drink across the page: droplets fly, splats land, and the words they hit go soggy.",
  options: [{"key": "color", "label": "Drink", "values": ["coffee", "juice", "water", "wine"]}, {"key": "from", "label": "From", "values": ["left", "right"]}],
  create({ spec, marker, endMarker, dk }) {
    dk.font("https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;700&family=IBM+Plex+Mono:wght@500&family=Source+Serif+4:ital,opsz,wght@0,8..60,400;1,8..60,400&family=Inter:wght@400;500;600&display=swap");
    dk.style('dkx-spit', ":is(.dkx-spit, #scroller) .w{display:inline-block;transform-origin:50% 0}\n:is(.dkx-spit, #scroller) .w.wet{color:#4a3320}\n:is(.dkx-spit, #scroller) canvas.splats{position:absolute;left:0;width:100%;z-index:2;pointer-events:none;mix-blend-mode:multiply}\n:is(.dkx-spit, #scroller) canvas.spray{position:absolute;inset:0;z-index:3;width:100%;height:100%;pointer-events:none}\n");
    if (spec.text) marker.dataset.effectText = spec.text;
    if (spec.count) marker.dataset.count = spec.count;
    for (const [k, v] of Object.entries(spec)) if (!['effect', 'after', 'until', 'text', 'count'].includes(k) && typeof v === 'string') marker.dataset[k] = v;
    return dk.port({ cls: 'dkx-spit', maxMs: 14000, spec, snapshot: false, html: `
    
    <canvas class="spray" id="spray" aria-hidden="true"></canvas>
  `, build(env) {
      const { $, root } = env, stage = root, page = env.scroller, status = { textContent: '' };

const spray = $('spray'), pctx = spray.getContext('2d');
const soundBtn = $('sound'), markBtn = $('mark');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const markerEl = () => marker;
const COLORS = { coffee: [110, 68, 32], juice: [230, 140, 20], wine: [120, 20, 40], soda: [90, 50, 30] };
let fired = false, audio = null, anims = [], timers = [], raf = 0, W = 0, H = 0, dpr = 1, drops = [], splats = [], drips = [], sc = null, sctx = null, st0 = 0, col = COLORS.coffee;
const later = (fn, ms) => timers.push(setTimeout(fn, ms));
const rnd = (a, b) => a + Math.random() * (b - a);

// every word in its own box so it can wobble and sag on its own
(function wrap(el) {
  [...el.childNodes].forEach(n => {
    if (n.nodeType === 3) {
      const frag = document.createDocumentFragment();
      n.textContent.split(/(\s+)/).forEach(part => {
        if (!part) return;
        if (/^\s+$/.test(part)) frag.appendChild(document.createTextNode(part));
        else { const s = document.createElement('span'); s.className = 'w'; s.textContent = part; frag.appendChild(s); }
      });
      n.replaceWith(frag);
    } else if (n.nodeType === 1 && !n.classList.contains('fx')) wrap(n);
  });
})(page);
const words = [...page.querySelectorAll('.w')];

function size() {
  W = stage.clientWidth; H = stage.clientHeight; dpr = Math.min(2, devicePixelRatio || 1);
  spray.width = W * dpr; spray.height = H * dpr; pctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

// a stain: an uneven blob with a darker rim and a few tiny spots around it
function makeSplat(x, y, r, vx, vy) {
  const pts = [], n = 18;
  for (let i = 0; i < n; i++) pts.push(r * rnd(.75, 1.2));
  const ang = Math.atan2(vy, vx);
  const spots = Array.from({ length: Math.floor(rnd(2, 7)) }, () => { const a = ang + rnd(-.7, .7), d = r * rnd(1.4, 3.2); return [Math.cos(a) * d, Math.sin(a) * d, rnd(.8, 2.6)]; });
  const s = { x, y: y + (page.scrollTop - st0), r, pts, ang, stretch: rnd(1.1, 1.5), spots, born: performance.now() };
  splats.push(s);
  if (r > 6 && Math.random() < .5) drips.push({ x: x + rnd(-r * .4, r * .4), y: s.y + r * .6, len: 0, max: rnd(25, 90), v: rnd(8, 18), w: Math.max(1.6, r * .22), delay: rnd(300, 1200), born: performance.now() });
  soak(x, y, r);
}
function drawSplats(now) {
  sctx.clearRect(0, 0, W, H);
  const [r0, g0, b0] = col;
  for (const s of splats) {
    const grow = Math.min(1, (now - s.born) / 90);
    sctx.save(); sctx.translate(s.x, s.y); sctx.rotate(s.ang); sctx.scale(s.stretch, 1);
    sctx.beginPath();
    // smooth blob: curve through the midpoints between the uneven rim points
    const P = s.pts.map((rr, i) => { const a = i / s.pts.length * Math.PI * 2, R = rr * grow; return [Math.cos(a) * R, Math.sin(a) * R]; });
    const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const m0 = mid(P[P.length - 1], P[0]); sctx.moveTo(m0[0], m0[1]);
    P.forEach((p, i) => { const q = mid(p, P[(i + 1) % P.length]); sctx.quadraticCurveTo(p[0], p[1], q[0], q[1]); });
    sctx.closePath();
    const g = sctx.createRadialGradient(0, 0, 0, 0, 0, s.r * 1.2);
    g.addColorStop(0, `rgba(${r0},${g0},${b0},.36)`); g.addColorStop(.75, `rgba(${r0},${g0},${b0},.46)`); g.addColorStop(1, `rgba(${r0 * .7 | 0},${g0 * .7 | 0},${b0 * .7 | 0},.6)`);
    sctx.fillStyle = g; sctx.fill();
    sctx.strokeStyle = `rgba(${r0 * .6 | 0},${g0 * .6 | 0},${b0 * .6 | 0},.45)`; sctx.lineWidth = 1; sctx.stroke();
    sctx.restore();
    s.spots.forEach(([dx, dy, rr]) => { sctx.fillStyle = `rgba(${r0},${g0},${b0},.5)`; sctx.beginPath(); sctx.arc(s.x + dx * grow, s.y + dy * grow, rr, 0, Math.PI * 2); sctx.fill(); });
  }
  for (const d of drips) {
    const t = (now - d.born - d.delay) / 1000;
    if (t <= 0) continue;
    d.len = Math.min(d.max, d.v * t * (1 - Math.min(.7, t / 12)));
    const g = sctx.createLinearGradient(0, d.y, 0, d.y + d.len);
    g.addColorStop(0, `rgba(${r0},${g0},${b0},.4)`); g.addColorStop(1, `rgba(${r0},${g0},${b0},.55)`);
    sctx.strokeStyle = g; sctx.lineWidth = d.w; sctx.lineCap = 'round';
    sctx.beginPath(); sctx.moveTo(d.x, d.y); sctx.lineTo(d.x + Math.sin(d.len * .05) * 1.2, d.y + d.len); sctx.stroke();
    sctx.fillStyle = `rgba(${r0 * .8 | 0},${g0 * .8 | 0},${b0 * .8 | 0},.6)`;
    sctx.beginPath(); sctx.ellipse(d.x + Math.sin(d.len * .05) * 1.2, d.y + d.len, d.w * .8, d.w * 1.1, 0, 0, Math.PI * 2); sctx.fill();
  }
}

// words under a splat go soggy: wobble, then sag and smear
const soaked = new Set();
function soak(x, y, r) {
  const sr = stage.getBoundingClientRect();
  words.forEach(w => {
    if (soaked.has(w)) return;
    const b = w.getBoundingClientRect(), cx = b.left - sr.left + b.width / 2, cy = b.top - sr.top + b.height / 2;
    if (Math.hypot(cx - x, (cy - y) * 1.3) > r + b.width * .35 + 6) return;
    soaked.add(w);
    w.classList.add('wet');
    const sag = rnd(2, 6), stretch = rnd(1.08, 1.22), tilt = rnd(-3, 3);
    anims.push(w.animate([
      { transform: 'none', filter: 'none', textShadow: 'none' },
      { transform: 'rotate(-6deg) scale(1.05,.95)', offset: .1 },
      { transform: 'rotate(5deg) scale(.97,1.04)', offset: .22 },
      { transform: 'rotate(-3deg)', offset: .34 },
      { transform: 'rotate(2deg)', offset: .46 },
      { transform: `translateY(${sag * .5}px) rotate(${tilt * .5}deg) scaleY(${(1 + stretch) / 2})`, filter: 'blur(.3px)', offset: .7 },
      { transform: `translateY(${sag}px) rotate(${tilt}deg) scaleY(${stretch})`, filter: 'blur(.5px)', textShadow: `0 3px 1px rgba(${col.join(',')},.35), 0 8px 3px rgba(${col.join(',')},.2)` }
    ], { duration: 2600, delay: rnd(0, 120), easing: 'ease-out', fill: 'forwards' }));
  });
}

function frame(now) {
  pctx.clearRect(0, 0, W, H);
  const dt = 1 / 60;
  drops = drops.filter(d => {
    d.x += d.vx * dt; d.y += d.vy * dt; d.vy += 300 * dt; d.travel += Math.hypot(d.vx, d.vy) * dt;
    if (d.travel >= d.dist) { makeSplat(d.x, d.y, d.r, d.vx, d.vy); pat(d.r); return false; }
    const [r0, g0, b0] = col;
    pctx.strokeStyle = `rgba(${r0},${g0},${b0},.55)`; pctx.lineWidth = d.r * .9; pctx.lineCap = 'round';
    pctx.beginPath(); pctx.moveTo(d.x - d.vx * .03, d.y - d.vy * .03); pctx.lineTo(d.x, d.y); pctx.stroke();
    return true;
  });
  drawSplats(now);
  if (drops.length || drips.some(d => d.len < d.max) || now - t0 < 4000) raf = requestAnimationFrame(frame);
  else { raf = 0; status.textContent = 'Keep reading'; }
}
let t0 = 0;

// sound: the "pfft", then little pats as it lands
function noiseBuf(sec, shape) { const n = Math.floor(audio.sampleRate * sec), b = audio.createBuffer(1, n, audio.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * shape(i / n); return b; }
function pfft() {
  if (!audio) return;
  const t = audio.currentTime, n = audio.createBufferSource(), bp = audio.createBiquadFilter(), g = audio.createGain();
  n.buffer = noiseBuf(.5, x => Math.pow(1 - x, 1.5) * (x < .05 ? x / .05 : 1)); bp.type = 'bandpass'; bp.Q.value = .8; bp.frequency.setValueAtTime(2500, t); bp.frequency.exponentialRampToValueAtTime(900, t + .4);
  g.gain.value = .6; n.connect(bp).connect(g).connect(audio.destination); n.start(t);
  const o = audio.createOscillator(), og = audio.createGain(); o.type = 'square'; o.frequency.setValueAtTime(90, t); o.frequency.linearRampToValueAtTime(60, t + .25);
  og.gain.setValueAtTime(.05, t); og.gain.linearRampToValueAtTime(0, t + .25); o.connect(og).connect(audio.destination); o.start(t); o.stop(t + .26);
}
let lastPat = 0;
function pat(r) {
  if (!audio || r < 5) return;
  const now = performance.now(); if (now - lastPat < 30) return; lastPat = now;
  const t = audio.currentTime, n = audio.createBufferSource(), lp = audio.createBiquadFilter(), g = audio.createGain();
  n.buffer = noiseBuf(.05, x => Math.pow(1 - x, 4)); lp.type = 'lowpass'; lp.frequency.value = 1500 + r * 50; g.gain.value = .15 + r * .01;
  n.connect(lp).connect(g).connect(audio.destination); n.start(t);
}

function play() {
  if (fired) return;
  fired = true;
  env.done(5200);
  size();
  
  st0 = page.scrollTop;
  const m = markerEl();
  col = COLORS[m.dataset.color] || COLORS.coffee;
  const fromLeft = (m.dataset.from || 'left') !== 'right';
  sc = document.createElement('canvas'); sc.className = 'splats';
  sc.width = W * dpr; sc.height = H * dpr; sc.style.top = st0 + 'px'; sc.style.height = H + 'px';
  sctx = sc.getContext('2d'); sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  page.appendChild(sc);
  // the burst: big drops and fine mist in an arc from the edge, aimed across the middle of the page
  const ox = fromLeft ? -20 : W + 20, oy = H * rnd(.42, .55);
  const n = 70;
  for (let i = 0; i < n; i++) {
    const big = Math.random() < .3;
    const a = (fromLeft ? 0 : Math.PI) + rnd(-.5, .35) * (fromLeft ? 1 : -1);
    const v = rnd(700, 1300);
    drops.push({ x: ox, y: oy + rnd(-10, 10), vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120, r: big ? rnd(7, 14) : rnd(1.2, 4), dist: rnd(.2, .95) * W * 1.05, travel: 0 });
  }
  if (reduce) { drops.forEach(d => { const k = d.dist / Math.hypot(d.vx, d.vy); makeSplat(d.x + d.vx * k, d.y + d.vy * k, d.r, d.vx, d.vy); }); drops = []; drips.forEach(d => d.len = d.max); drawSplats(performance.now() + 1e5); status.textContent = 'Splashed'; return; }
  status.textContent = 'Pfffft';
  pfft();
  t0 = performance.now();
  raf = requestAnimationFrame(frame);
  // the page jiggles like jelly from the hit
  later(() => {
    anims.push(env.shake([
      { transform: 'none' }, { transform: `skewX(${fromLeft ? -3 : 3}deg) scale(1.01,.99)` }, { transform: `skewX(${fromLeft ? 2.2 : -2.2}deg) scale(.995,1.008)` },
      { transform: `skewX(${fromLeft ? -1.4 : 1.4}deg)` }, { transform: `skewX(${fromLeft ? .8 : -.8}deg)` }, { transform: `skewX(${fromLeft ? -.4 : .4}deg)` }, { transform: 'none' }
    ], { duration: 900, easing: 'ease-out' }));
    status.textContent = 'Splat';
  }, 160);
  later(() => { if (fired) status.textContent = 'Soggy'; }, 1600);
}

function settle() { timers.forEach(clearTimeout); timers = []; cancelAnimationFrame(raf); raf = 0; drops = []; if (W) pctx.clearRect(0, 0, W, H); }
function reset() {
  fired = false;
  cancelAnimationFrame(raf); raf = 0;
  timers.forEach(clearTimeout); timers = [];
  anims.forEach(a => a.cancel()); anims = [];
  drops = []; splats = []; drips = [];
  soaked.forEach(w => w.classList.remove('wet')); soaked.clear();
  if (sc) { sc.remove(); sc = null; }
  if (W) pctx.clearRect(0, 0, W, H);
  status.textContent = 'Waiting for the reader to reach the marked line';
}


      return { play() { audio = env.audio; play(); }, reset, release: typeof release === 'function' ? release : null, settle: typeof settle === 'function' ? settle : null };
    } });
  }
});
