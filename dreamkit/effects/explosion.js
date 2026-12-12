/* Explosion (Action). Ported from the DreamKit effects library demo with the engine's port adapter. */
DK.register('explosion', {
  label: "Explosion", genre: "Action",
  blurb: "A white flash, a shockwave that bends the lines, flying debris, and a scorch mark burned into the page.",
  options: [],
  create({ spec, marker, endMarker, dk }) {
    dk.font("https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;700&family=IBM+Plex+Mono:wght@500&family=Source+Serif+4:ital,opsz,wght@0,8..60,400;1,8..60,400&family=Inter:wght@400;500;600&display=swap");
    dk.style('dkx-explosion', ":is(.dkx-explosion, #scroller) /* the scorch is burned into the page,:is(.dkx-explosion, #scroller) so it scrolls with the words */\ncanvas.scorch{position:absolute;left:0;width:100%;z-index:2;pointer-events:none;mix-blend-mode:multiply}\n:is(.dkx-explosion, #scroller) canvas.glow{position:absolute;left:0;width:100%;z-index:3;pointer-events:none;mix-blend-mode:screen}\n:is(.dkx-explosion, #scroller) canvas.fx-air{position:absolute;inset:0;z-index:4;width:100%;height:100%;pointer-events:none}\n:is(.dkx-explosion, #scroller) .wave{position:absolute;z-index:5;left:0;top:0;width:10px;height:10px;border-radius:50%;pointer-events:none;opacity:0;\n  box-shadow:0 0 0 6px rgba(255,255,255,.25),0 0 40px 18px rgba(255,220,170,.25);border:2px solid rgba(255,255,255,.5);translate:-50% -50%}\n:is(.dkx-explosion, #scroller) .flash{position:absolute;inset:0;z-index:6;pointer-events:none;opacity:0;background:radial-gradient(circle at var(--x,50%) var(--y,50%),#fff 0,#fff 30%,#fff6e0 60%,#ffd9a0 100%)}\n");
    if (spec.text) marker.dataset.effectText = spec.text;
    if (spec.count) marker.dataset.count = spec.count;
    for (const [k, v] of Object.entries(spec)) if (!['effect', 'after', 'until', 'text', 'count'].includes(k) && typeof v === 'string') marker.dataset[k] = v;
    return dk.port({ cls: 'dkx-explosion', maxMs: 15000, spec, snapshot: false, html: `
    
    <canvas class="fx-air" id="air" aria-hidden="true"></canvas>
    <div class="wave" id="wave"></div>
    <div class="flash" id="flash"></div>
  `, build(env) {
      const { $, root } = env, stage = root, page = env.scroller, status = { textContent: '' };

const air = $('air'), actx = air.getContext('2d');
const wave = $('wave'), flash = $('flash');
const soundBtn = $('sound'), markBtn = $('mark');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const markerEl = () => marker;
let fired = false, audio = null, anims = [], timers = [], raf = 0, W = 0, H = 0, dpr = 1, parts = [];
let scorch = null, glow = null, sctx = null, gctx = null, grid = null, GW = 0, GH = 0, t0 = 0, P = null;
const later = (fn, ms) => timers.push(setTimeout(fn, ms));
const rnd = (a, b) => a + Math.random() * (b - a);

function size() {
  W = stage.clientWidth; H = stage.clientHeight; dpr = Math.min(2, devicePixelRatio || 1);
  air.width = W * dpr; air.height = H * dpr; actx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

// smooth value noise so the burn edge is ragged, not a circle
function noise2(seed) {
  const N = seed || 9, g = Array.from({ length: N * N }, () => Math.random());
  return (u, v) => {
    const x = u * (N - 1), y = v * (N - 1), xi = Math.min(N - 2, Math.floor(x)), yi = Math.min(N - 2, Math.floor(y)), fx = x - xi, fy = y - yi;
    const s = t => t * t * (3 - 2 * t), a = g[yi * N + xi], b = g[yi * N + xi + 1], c = g[(yi + 1) * N + xi], d = g[(yi + 1) * N + xi + 1];
    return (a + (b - a) * s(fx)) * (1 - s(fy)) + (c + (d - c) * s(fx)) * s(fy);
  };
}

// a low-res grid of burn times: each cell catches when the front reaches it, earlier near the centre
function buildGrid() {
  GW = 160; GH = Math.round(GW * H / W);
  const n1 = noise2(7), n2 = noise2(22), R = Math.hypot(W, H) * .5;
  grid = new Float32Array(GW * GH); const depth = new Float32Array(GW * GH);
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
    const x = (i + .5) / GW * W, y = (j + .5) / GH * H, u = i / GW, v = j / GH;
    const d = Math.hypot(x - P.x, y - P.y) / R;
    const n = n1(u, v) * .6 + n2(u, v) * .4;
    grid[j * GW + i] = d * 2.6 / (.6 + n * .9);  // seconds until the burn reaches it
    depth[j * GW + i] = Math.max(0, Math.min(.82, (1 - d / (.26 + n * .32)) * 1.5)); // how burned it ends up
  }
  grid.depth = depth;
}
const small = document.createElement('canvas'), smallG = document.createElement('canvas');
function drawBurn(t) {
  small.width = GW; small.height = GH; smallG.width = GW; smallG.height = GH;
  const s = small.getContext('2d'), g = smallG.getContext('2d');
  const si = s.createImageData(GW, GH), gi = g.createImageData(GW, GH);
  for (let k = 0; k < GW * GH; k++) {
    const age = t - grid[k], dep = grid.depth[k];
    if (age <= 0 || dep <= 0) continue;
    const a = Math.min(1, age / .6) * dep;
    // burned paper: amber at the fringe, brown, then char at the heart (multiply: lower is darker)
    const ramp = [[255, 255, 255], [226, 176, 108], [150, 92, 46], [92, 58, 34], [58, 40, 28]];
    const f = Math.min(.999, a) * (ramp.length - 1), i0 = Math.floor(f), fr = f - i0, c0 = ramp[i0], c1 = ramp[i0 + 1];
    si.data[k * 4] = c0[0] + (c1[0] - c0[0]) * fr; si.data[k * 4 + 1] = c0[1] + (c1[1] - c0[1]) * fr; si.data[k * 4 + 2] = c0[2] + (c1[2] - c0[2]) * fr; si.data[k * 4 + 3] = 255;
    // the glowing edge where the burn front is right now
    if (age < .6) { const e = 1 - age / .6; gi.data[k * 4] = 255; gi.data[k * 4 + 1] = 120 + 110 * e; gi.data[k * 4 + 2] = 30 + 60 * e * e; gi.data[k * 4 + 3] = 255 * e * Math.min(1, dep * 4); }
  }
  s.putImageData(si, 0, 0); g.putImageData(gi, 0, 0);
  sctx.clearRect(0, 0, W, H); sctx.fillStyle = '#fff'; sctx.fillRect(0, 0, W, H);
  sctx.imageSmoothingEnabled = true; sctx.filter = 'blur(1.2px)'; sctx.drawImage(small, 0, 0, W, H); sctx.filter = 'none';
  gctx.clearRect(0, 0, W, H); gctx.filter = 'blur(3px)'; gctx.drawImage(smallG, 0, 0, W, H); gctx.filter = 'none';
}

function frame(now) {
  const t = (now - t0) / 1000;
  if (t < 7) drawBurn(t);
  // embers and smoke rise from the burn
  if (t < 3.5) {
    for (let i = 0; i < 3; i++) { const a = rnd(0, Math.PI * 2), r = rnd(0, Math.min(W, H) * .35 * Math.min(1, t / 1.2)); parts.push({ x: P.x + Math.cos(a) * r, y: P.y + Math.sin(a) * r, vx: rnd(-20, 20), vy: rnd(-90, -30), life: 0, max: rnd(.6, 1.6), s: rnd(1, 2.4), kind: 'ember' }); }
    if (Math.random() < .35) parts.push({ x: P.x + rnd(-60, 60), y: P.y + rnd(-30, 30), vx: rnd(-15, 15), vy: rnd(-40, -15), life: 0, max: rnd(2, 3.5), s: rnd(20, 40), kind: 'smoke' });
  }
  actx.clearRect(0, 0, W, H);
  const dt = 1 / 60;
  parts = parts.filter(p => (p.life += dt) < p.max);
  for (const p of parts) {
    if (p.kind === 'spark') p.vy += 500 * dt;
    p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= .985; p.vy *= .985;
    const a = 1 - p.life / p.max;
    if (p.kind === 'smoke') {
      const r = p.s * (1 + p.life);
      const gr = actx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
      gr.addColorStop(0, `rgba(40,34,28,${a * .28})`); gr.addColorStop(1, 'rgba(40,34,28,0)');
      actx.fillStyle = gr; actx.beginPath(); actx.arc(p.x, p.y, r, 0, Math.PI * 2); actx.fill();
    } else {
      actx.fillStyle = p.kind === 'spark' ? `rgba(255,${200 + 55 * a | 0},${120 * a | 0},${a})` : `rgba(255,${120 + 80 * a | 0},30,${a})`;
      actx.fillRect(p.x, p.y, p.s, p.s);
    }
  }
  if (t < 8 || parts.length) raf = requestAnimationFrame(frame);
}

// sound: a deep boom with a crack on top, then the ringing
function noiseBuf(sec, shape) { const n = Math.floor(audio.sampleRate * sec), b = audio.createBuffer(1, n, audio.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * shape(i / n); return b; }
function rumble() {
  if (!audio) return;
  const t = audio.currentTime, n = audio.createBufferSource(), lp = audio.createBiquadFilter(), g = audio.createGain();
  n.buffer = noiseBuf(.25, x => x); lp.type = 'lowpass'; lp.frequency.value = 120; g.gain.value = .5;
  n.connect(lp).connect(g).connect(audio.destination); n.start(t);
}
function boom() {
  if (!audio) return;
  const t = audio.currentTime;
  const o = audio.createOscillator(), og = audio.createGain();
  o.frequency.setValueAtTime(90, t); o.frequency.exponentialRampToValueAtTime(22, t + 1.6);
  og.gain.setValueAtTime(.9, t); og.gain.exponentialRampToValueAtTime(.001, t + 2);
  o.connect(og).connect(audio.destination); o.start(t); o.stop(t + 2.05);
  const n = audio.createBufferSource(), lp = audio.createBiquadFilter(), g = audio.createGain();
  n.buffer = noiseBuf(3, x => Math.pow(1 - x, 2.2)); lp.type = 'lowpass'; lp.frequency.setValueAtTime(6000, t); lp.frequency.exponentialRampToValueAtTime(180, t + 1.2);
  g.gain.value = .8; n.connect(lp).connect(g).connect(audio.destination); n.start(t);
  const r = audio.createOscillator(), rg = audio.createGain();
  r.frequency.value = 4200;
  rg.gain.setValueAtTime(0, t + .2); rg.gain.linearRampToValueAtTime(.035, t + .6); rg.gain.exponentialRampToValueAtTime(.0005, t + 5);
  r.connect(rg).connect(audio.destination); r.start(t + .2); r.stop(t + 5);
}

function play() {
  if (fired) return;
  fired = true;
  env.done(6200);
  size();
  P = { x: W * rnd(.44, .56), y: H * rnd(.42, .52) };
  // the burn canvases sit inside the page at the spot the reader is looking at
  const st = page.scrollTop;
  scorch = document.createElement('canvas'); scorch.className = 'scorch';
  glow = document.createElement('canvas'); glow.className = 'glow';
  [scorch, glow].forEach(c => { c.width = W * dpr; c.height = H * dpr; c.style.top = st + 'px'; c.style.height = H + 'px'; page.appendChild(c); });
  sctx = scorch.getContext('2d'); gctx = glow.getContext('2d');
  sctx.setTransform(dpr, 0, 0, dpr, 0, 0); gctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  buildGrid();
  if (reduce) { drawBurn(9); gctx.clearRect(0, 0, W, H); status.textContent = 'Blast'; return; }

  status.textContent = 'Rumble';
  rumble();
  anims.push(env.shake([{ transform: 'none' }, { transform: 'translate(1px,-1px)' }, { transform: 'translate(-1px,1px)' }, { transform: 'none' }], { duration: 160, iterations: 1 }));

  later(() => {
    if (!fired) return;
    status.textContent = 'Blast';
    boom();
    flash.style.setProperty('--x', P.x + 'px'); flash.style.setProperty('--y', P.y + 'px');
    anims.push(flash.animate([
      { opacity: 1, filter: 'none' }, { opacity: 1, offset: .12 },
      { opacity: .85, filter: 'sepia(1) saturate(4) hue-rotate(-20deg)', offset: .3 },
      { opacity: 0, filter: 'sepia(1) saturate(4) hue-rotate(-30deg)' }
    ], { duration: 1100, easing: 'ease-out', fill: 'forwards' }));
    // shockwave ring
    wave.style.left = P.x + 'px'; wave.style.top = P.y + 'px';
    const R = Math.hypot(W, H) * 1.3;
    anims.push(wave.animate([{ width: '10px', height: '10px', opacity: 1 }, { width: R + 'px', height: R + 'px', opacity: 0 }], { duration: 750, easing: 'cubic-bezier(.1,.6,.3,1)' }));
    // the page lurches toward the reader and shakes hard
    const shake = [];
    for (let i = 0; i <= 24; i++) { const k = Math.pow(1 - i / 24, 2), a = 22 * k; shake.push({ transform: `translate(${rnd(-a, a).toFixed(1)}px,${rnd(-a, a).toFixed(1)}px) rotate(${rnd(-1.2, 1.2) * k}deg) scale(${1 + .05 * k})` }); }
    shake.push({ transform: 'none' });
    anims.push(env.shake(shake, { duration: 1500, easing: 'linear' }));
    // the senses: washed out and blurred, slowly coming back
    anims.push(page.animate([{ filter: 'blur(3px) brightness(1.4) saturate(.2)' }, { filter: 'blur(2px) brightness(1.15) saturate(.4)', offset: .4 }, { filter: 'blur(0) brightness(1) saturate(1)' }], { duration: 3400, easing: 'ease-in' }));
    // sparks thrown out
    for (let i = 0; i < 90; i++) { const a = rnd(0, Math.PI * 2), v = rnd(200, 700); parts.push({ x: P.x, y: P.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 100, life: 0, max: rnd(.4, 1.2), s: rnd(1.5, 3), kind: 'spark' }); }
    t0 = performance.now();
    raf = requestAnimationFrame(frame);
  }, 260);

  later(() => { if (fired) status.textContent = 'Ringing'; }, 1500);
  later(() => { if (fired) status.textContent = 'Keep reading'; }, 4200);
}

function settle() { timers.forEach(clearTimeout); timers = []; cancelAnimationFrame(raf); raf = 0; parts = []; if (W) actx.clearRect(0, 0, W, H); }
function reset() {
  fired = false;
  cancelAnimationFrame(raf); raf = 0; parts = [];
  timers.forEach(clearTimeout); timers = [];
  anims.forEach(a => a.cancel()); anims = [];
  if (scorch) { scorch.remove(); glow.remove(); scorch = glow = null; }
  if (W) actx.clearRect(0, 0, W, H);
  status.textContent = 'Waiting for the reader to reach the marked line';
}


      return { play() { audio = env.audio; play(); }, reset, release: typeof release === 'function' ? release : null, settle: typeof settle === 'function' ? settle : null };
    } });
  }
});
