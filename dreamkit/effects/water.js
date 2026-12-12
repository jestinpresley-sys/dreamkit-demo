/* Water damage (Drama). Ported from the DreamKit effects library demo with the engine's port adapter. */
DK.register('water', {
  label: "Water damage", genre: "Drama",
  blurb: "Drops land and soak through: tide rings spread, the paper buckles, and the ink runs.",
  options: [{"key": "drops", "label": "Drops", "values": ["3", "2", "4", "5"]}],
  create({ spec, marker, endMarker, dk }) {
    dk.font("https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;700&family=IBM+Plex+Mono:wght@500&family=Source+Serif+4:ital,opsz,wght@0,8..60,400;1,8..60,400&family=Inter:wght@400;500;600&display=swap");
    dk.style('dkx-water', ".dkx-water /* the wet copy of the page: buckled,.dkx-water darker,.dkx-water ink soft and blue-grey; only shown where the paper is wet */\n.wet{position:absolute;inset:0;z-index:2;pointer-events:none;overflow:hidden;-webkit-mask-repeat:no-repeat;mask-repeat:no-repeat}\n.dkx-water .marks{position:absolute;left:0;top:0;width:100%;z-index:3;pointer-events:none}\n.dkx-water .marks canvas{position:absolute;left:0;top:0;width:100%;height:100%}\n.dkx-water .marks .tide{mix-blend-mode:multiply}\n.dkx-water .marks .run{mix-blend-mode:multiply}\n.dkx-water .wet .page{position:absolute;inset:0;overflow:hidden;color:#34364a;filter:url(#soak);\n  background:radial-gradient(120% 80% at 0% 0%,rgba(90,80,60,.10),transparent 60%),linear-gradient(180deg,#ddd2ba,#d3c6aa)}\n.dkx-water .wet .page p.big{color:#2a2c40}");
    if (spec.text) marker.dataset.effectText = spec.text;
    if (spec.count) marker.dataset.count = spec.count;
    for (const [k, v] of Object.entries(spec)) if (!['effect', 'after', 'until', 'text', 'count'].includes(k) && typeof v === 'string') marker.dataset[k] = v;
    return dk.port({ cls: 'dkx-water', maxMs: 30000, spec, snapshot: true, html: `
    
    <div class="wet" id="wet"></div>
    <div class="marks" id="marks"><canvas class="tide" id="tide"></canvas><canvas class="run" id="run"></canvas></div>
  <svg width="0" height="0" style="position:absolute" aria-hidden="true">
  <filter id="soak" x="-5%" y="-5%" width="110%" height="115%">
    <feTurbulence type="fractalNoise" baseFrequency="0.012 0.02" numOctaves="2" seed="7" result="n"/>
    <feDisplacementMap id="soakWarp" in="SourceGraphic" in2="n" scale="0" xChannelSelector="R" yChannelSelector="G" result="warped"/>
    <feGaussianBlur id="soakRun" in="warped" stdDeviation="0.4 0.4" result="soft"/>
    <feOffset in="soft" dy="0" id="soakDrop" result="down"/>
    <feMerge><feMergeNode in="down"/><feMergeNode in="soft"/></feMerge>
  </filter>
</svg>`, build(env) {
      const { $, root } = env, stage = root, page = env.scroller, status = { textContent: '' };

const wet = $('wet'), marks = $('marks');
const tide = $('tide'), tctx = tide.getContext('2d');
const run = $('run'), rctx = run.getContext('2d');
const warp = $('soakWarp'), soften = $('soakRun'), drop = $('soakDrop');
const soundBtn = $('sound'), markBtn = $('mark');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const markerEl = () => marker;
let fired = false, audio = null, timers = [], raf = 0, W = 0, H = 0, dpr = 1, clone = null, st0 = 0, t0 = 0;
let seeds = [], GW = 0, GH = 0, streaks = [], rings = [];
const later = (fn, ms) => timers.push(setTimeout(fn, ms));
const rnd = (a, b) => a + Math.random() * (b - a);
const small = document.createElement('canvas'), smallT = document.createElement('canvas');

function size() {
  W = stage.clientWidth; H = stage.clientHeight; dpr = Math.min(2, devicePixelRatio || 1);
  marks.style.height = H + 'px';
  [tide, run].forEach(c => { c.width = W * dpr; c.height = H * dpr; c.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0); });
}

function noise2(N) {
  const g = Array.from({ length: N * N }, () => Math.random());
  return (u, v) => {
    const x = u * (N - 1), y = v * (N - 1), xi = Math.min(N - 2, Math.floor(x)), yi = Math.min(N - 2, Math.floor(y)), fx = x - xi, fy = y - yi;
    const s = t => t * t * (3 - 2 * t), a = g[yi * N + xi], b = g[yi * N + xi + 1], c = g[(yi + 1) * N + xi], d = g[(yi + 1) * N + xi + 1];
    return (a + (b - a) * s(fx)) * (1 - s(fy)) + (c + (d - c) * s(fx)) * s(fy);
  };
}

// how far each spot of paper is from each drop, as a share of how far that drop's water can reach.
// The edges come from a smooth field, so they stay smooth at any size.
let qs = [], F = null;
function buildGrid() {
  GW = 96; GH = Math.round(GW * H / W);
  const n1 = noise2(8), n2 = noise2(19);
  qs = seeds.map(() => new Float32Array(GW * GH));
  F = new Float32Array(GW * GH);
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
    const x = (i + .5) / GW * W, y = (j + .5) / GH * H, n = n1(i / GW, j / GH) * .65 + n2(i / GW, j / GH) * .35;
    seeds.forEach((s, k) => {
      const dx = x - s.x, dy = (y - s.y) * .85, d = Math.hypot(dx, dy) / (.55 + n * .9);
      qs[k][j * GW + i] = Math.pow(d / s.R, 1.6);
    });
  }
}
// F > 0 is wet; the bigger it is, the longer it has been wet
function field(t) {
  const ps = seeds.map(s => Math.max(0, Math.min(1, (t - s.t) / s.dur)));
  for (let k = 0; k < F.length; k++) { let f = -1; for (let s = 0; s < seeds.length; s++) if (ps[s] > 0) f = Math.max(f, ps[s] - qs[s][k]); F[k] = f; }
}
function sampleF(x, y) {
  const gx = Math.max(0, Math.min(GW - 1.001, x / W * GW - .5)), gy = Math.max(0, Math.min(GH - 1.001, y / H * GH - .5));
  const i = Math.floor(gx), j = Math.floor(gy), fx = gx - i, fy = gy - j;
  const a = F[j * GW + i], b = F[j * GW + i + 1], c = F[(j + 1) * GW + i], d = F[(j + 1) * GW + i + 1];
  return (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy;
}

function drawWet(t) {
  field(t);
  const HW = Math.round(W / 2), HH = Math.round(H / 2);
  small.width = smallT.width = HW; small.height = smallT.height = HH;
  const m = small.getContext('2d'), tt = smallT.getContext('2d');
  const mi = m.createImageData(HW, HH), ti = tt.createImageData(HW, HH);
  for (let y = 0; y < HH; y++) for (let x = 0; x < HW; x++) {
    const f = sampleF(x * 2 + 1, y * 2 + 1), k = (y * HW + x) * 4;
    if (f > -0.03) {
      // soft inside, crisp at the edge
      mi.data[k + 3] = 255 * Math.max(0, Math.min(1, (f + .004) / .05));
      // tide line: a thin brown band right at the edge
      const band = Math.exp(-Math.pow((f - .004) / .009, 2));
      if (band > .02) { ti.data[k] = 118; ti.data[k + 1] = 84; ti.data[k + 2] = 44; ti.data[k + 3] = 175 * band; }
    }
  }
  m.putImageData(mi, 0, 0); tt.putImageData(ti, 0, 0);
  const url = small.toDataURL();
  wet.style.webkitMaskImage = wet.style.maskImage = `url(${url})`;
  wet.style.webkitMaskSize = wet.style.maskSize = `${W}px ${H}px`;
  tctx.clearRect(0, 0, W, H); tctx.imageSmoothingEnabled = true; tctx.filter = 'blur(.6px)'; tctx.drawImage(smallT, 0, 0, W, H); tctx.filter = 'none';
  // drop rings
  for (const r of rings) {
    const a = t - r.t; if (a < 0 || a > 1.2) continue;
    tctx.strokeStyle = `rgba(90,80,70,${(1 - a / 1.2) * .5})`; tctx.lineWidth = 1.5;
    tctx.beginPath(); tctx.arc(r.x, r.y, 6 + a * 40, 0, Math.PI * 2); tctx.stroke();
  }
}

// ink streaks crawling down from wet words
function spawnStreak(t) {
  for (let tries = 0; tries < 20; tries++) {
    const x = rnd(0, W), y = rnd(0, H * .8);
    if (sampleF(x, y) > .12) {
      // only start under actual words
      const el = document.elementFromPoint(stage.getBoundingClientRect().left + x, stage.getBoundingClientRect().top + y);
      if (!el || el.tagName !== 'P') continue;
      streaks.push({ x, y, len: 0, max: rnd(30, 110), v: rnd(10, 26), w: rnd(1, 2.4), wob: rnd(0, 6) });
      return;
    }
  }
}
function drawStreaks(dt) {
  rctx.clearRect(0, 0, W, H);
  for (const s of streaks) {
    // a streak slows as it leaves the wet paper
    const onWet = s.y + s.len < H && sampleF(s.x, s.y + s.len) > 0;
    if (s.len < s.max) s.len += s.v * dt * (onWet ? 1 : .25);
    const g = rctx.createLinearGradient(0, s.y, 0, s.y + s.len);
    g.addColorStop(0, 'rgba(60,64,100,.05)'); g.addColorStop(.5, 'rgba(60,64,100,.32)'); g.addColorStop(1, 'rgba(50,54,92,.55)');
    rctx.strokeStyle = g; rctx.lineWidth = s.w; rctx.lineCap = 'round';
    rctx.beginPath(); rctx.moveTo(s.x, s.y);
    for (let y = 0; y <= s.len; y += 4) rctx.lineTo(s.x + Math.sin((s.y + y) * .08 + s.wob) * 1.2, s.y + y);
    rctx.stroke();
    rctx.fillStyle = 'rgba(48,52,90,.55)';
    rctx.beginPath(); rctx.ellipse(s.x + Math.sin((s.y + s.len) * .08 + s.wob) * 1.2, s.y + s.len, s.w * 1.1, s.w * 1.5, 0, 0, Math.PI * 2); rctx.fill();
  }
}

// keep the wet layer and marks lined up with the words while the reader scrolls
function sync() {
  if (!clone) return;
  clone.scrollTop = page.scrollTop;
  const off = -(page.scrollTop - st0);
  wet.style.webkitMaskPosition = wet.style.maskPosition = `0 ${off}px`;
  marks.style.transform = `translateY(${off}px)`;
}
page.addEventListener('scroll', sync, { passive: true });

let last = 0, lastMask = 0, nextStreak = 0;
function frame(now) {
  const t = (now - t0) / 1000, dt = Math.min(.05, (now - last) / 1000); last = now;
  const end = Math.max(...seeds.map(s => s.t + s.dur)) + 1;
  if (t < end + .5 && now - lastMask > 50) { drawWet(t); lastMask = now; }
  // the paper buckles and the ink softens as it soaks
  const k = Math.min(1, t / end);
  warp.setAttribute('scale', (2 + 12 * k).toFixed(2));
  soften.setAttribute('stdDeviation', `${(.3 + .6 * k).toFixed(2)} ${(.4 + 1.6 * k).toFixed(2)}`);
  drop.setAttribute('dy', (1.5 * k).toFixed(2));
  if (t > 1.6 && t < end + 2 && now > nextStreak) { spawnStreak(t); nextStreak = now + rnd(220, 520); }
  drawStreaks(dt);
  if (t < end + 8) raf = requestAnimationFrame(frame);
  else { raf = 0; status.textContent = 'Dried. Keep reading'; }
}

// sound: soft drops, and the paper giving as it soaks
function plink() {
  if (!audio) return;
  const t = audio.currentTime, o = audio.createOscillator(), g = audio.createGain();
  o.type = 'sine'; o.frequency.setValueAtTime(rnd(900, 1300), t); o.frequency.exponentialRampToValueAtTime(rnd(1800, 2400), t + .06);
  g.gain.setValueAtTime(.08, t); g.gain.exponentialRampToValueAtTime(.0005, t + .18);
  o.connect(g).connect(audio.destination); o.start(t); o.stop(t + .2);
  const n = audio.createBufferSource(), len = Math.floor(audio.sampleRate * .05), b = audio.createBuffer(1, len, audio.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
  const lp = audio.createBiquadFilter(), ng = audio.createGain(); lp.type = 'lowpass'; lp.frequency.value = 1200; ng.gain.value = .2;
  n.buffer = b; n.connect(lp).connect(ng).connect(audio.destination); n.start(t);
}

function play() {
  if (fired) return;
  fired = true;
  size();
  st0 = page.scrollTop;
  const n = Math.max(1, parseInt(markerEl().dataset.drops || '3', 10));
  env.done((n * 1.2 + 7.5) * 1000 + 2500);
  seeds = Array.from({ length: n }, (_, i) => ({
    x: W * rnd(.25, .75), y: H * rnd(.25, .65), t: i * rnd(.8, 1.2) + .1,
    R: Math.min(W, H) * rnd(.28, .42), dur: rnd(4.5, 6.5)
  }));
  rings = seeds.map(s => ({ x: s.x, y: s.y, t: s.t }));
  buildGrid();
  clone = page.cloneNode(true); clone.style.position = 'absolute'; clone.removeAttribute('id'); clone.removeAttribute('tabindex'); clone.setAttribute('aria-hidden', 'true');
  wet.appendChild(clone); clone.scrollTop = page.scrollTop;
  sync();
  if (reduce) {
    drawWet(99); warp.setAttribute('scale', 12); soften.setAttribute('stdDeviation', '.8 1.8');
    status.textContent = 'Soaked'; return;
  }
  status.textContent = 'The first drop';
  seeds.forEach((s, i) => later(() => { plink(); if (i === seeds.length - 1) status.textContent = 'Soaking through'; }, s.t * 1000));
  later(() => { if (fired) status.textContent = 'The ink runs'; }, 3200);
  t0 = performance.now(); last = t0; nextStreak = t0 + 1600;
  raf = requestAnimationFrame(frame);
}

function reset() {
  fired = false;
  cancelAnimationFrame(raf); raf = 0;
  timers.forEach(clearTimeout); timers = [];
  if (clone) { clone.remove(); clone = null; }
  wet.style.webkitMaskImage = wet.style.maskImage = '';
  marks.style.transform = '';
  streaks = []; rings = []; seeds = [];
  if (W) { tctx.clearRect(0, 0, W, H); rctx.clearRect(0, 0, W, H); }
  warp.setAttribute('scale', 0); soften.setAttribute('stdDeviation', '.4 .4'); drop.setAttribute('dy', 0);
  status.textContent = 'Waiting for the reader to reach the marked line';
}


      return { play() { audio = env.audio; play(); }, reset, release: typeof release === 'function' ? release : null, settle: typeof settle === 'function' ? settle : null };
    } });
  }
});
