/* Burned photo (Drama). Ported from the DreamKit effects library demo with the engine's port adapter. */
DK.register('photo', {
  label: "Burned photo", genre: "Drama",
  blurb: "An old photograph drops onto the page, catches at one corner, and burns away to ash.",
  options: [{"key": "caption", "label": "Caption on the back", "type": "text"}, {"key": "corner", "label": "Catches at", "values": ["bottom-right", "bottom-left", "top-right", "top-left"]}],
  create({ spec, marker, endMarker, dk }) {
    dk.font("https://fonts.googleapis.com/css2?family=Caveat:wght@600&family=Space+Grotesk:wght@500;700&family=IBM+Plex+Mono:wght@500&family=Source+Serif+4:ital,opsz,wght@0,8..60,400;1,8..60,400&family=Inter:wght@400;500;600&display=swap");
    dk.style('dkx-photo', ".dkx-photo .dim{position:absolute;inset:0;z-index:2;pointer-events:none;opacity:0;background:radial-gradient(80% 70% at 50% 50%,rgba(30,18,8,.25),rgba(20,12,5,.6))}\n.dkx-photo .pw{position:absolute;z-index:3;left:50%;top:50%;pointer-events:none;opacity:0}\n.dkx-photo .photo{position:absolute;inset:0;background:#f6f1e4;padding:5.5% 5.5% 19%;box-shadow:0 1px 0 rgba(0,0,0,.08);-webkit-mask-repeat:no-repeat;mask-repeat:no-repeat}\n.dkx-photo .photo svg{display:block;width:100%;height:100%}\n.dkx-photo .photo .cap{position:absolute;left:0;right:0;bottom:3.5%;text-align:center;font:600 clamp(17px,4.6vw,22px)/1 'Caveat',cursive;color:#3a3a5a}\n.dkx-photo .photo canvas{position:absolute;inset:0;width:100%;height:100%;mix-blend-mode:multiply}\n.dkx-photo .pw .shadow{position:absolute;inset:0;box-shadow:0 18px 40px rgba(0,0,0,.35),0 4px 10px rgba(0,0,0,.25);-webkit-mask-repeat:no-repeat;mask-repeat:no-repeat}\n.dkx-photo .pw canvas.glow{position:absolute;inset:-20%;width:140%;height:140%;mix-blend-mode:screen}\n.dkx-photo canvas.air{position:absolute;inset:0;z-index:4;width:100%;height:100%;pointer-events:none}\n");
    if (spec.text) marker.dataset.effectText = spec.text;
    if (spec.count) marker.dataset.count = spec.count;
    for (const [k, v] of Object.entries(spec)) if (!['effect', 'after', 'until', 'text', 'count'].includes(k) && typeof v === 'string') marker.dataset[k] = v;
    return dk.port({ cls: 'dkx-photo', maxMs: 26000, spec, snapshot: false, html: `
    
    <div class="dim" id="dim"></div>
    <div class="pw" id="pw">
      <div class="shadow" id="pshadow"></div>
      <div class="photo" id="photo">
        <svg viewBox="0 0 300 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a6a52"/><stop offset=".5" stop-color="#d9a066"/><stop offset=".72" stop-color="#f2c98a"/></linearGradient>
            <linearGradient id="sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a07a55"/><stop offset="1" stop-color="#4e3a2a"/></linearGradient>
            <radialGradient id="sun" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff3d6"/><stop offset=".6" stop-color="#ffd99a" stop-opacity=".8"/><stop offset="1" stop-color="#ffd99a" stop-opacity="0"/></radialGradient>
            <filter id="age"><feTurbulence baseFrequency=".9" numOctaves="2" seed="5" result="g"/><feColorMatrix in="g" type="matrix" values="0 0 0 0 .3  0 0 0 0 .22  0 0 0 0 .14  0 0 0 .18 0" result="gr"/><feComposite in="gr" in2="SourceGraphic" operator="in" result="gm"/><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="gm"/></feMerge></filter>
            <radialGradient id="vig" cx=".5" cy=".5" r=".75"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#2a1a0c" stop-opacity=".55"/></radialGradient>
          </defs>
          <g filter="url(#age)">
            <rect width="300" height="300" fill="url(#sky)"/>
            <circle cx="208" cy="168" r="46" fill="url(#sun)"/>
            <rect y="178" width="300" height="122" fill="url(#sea)"/>
            <g stroke="#f2cf98" stroke-opacity=".5" stroke-width="1.4">
              <line x1="170" y1="186" x2="246" y2="186"/><line x1="182" y1="194" x2="236" y2="194"/><line x1="192" y1="203" x2="226" y2="203"/><line x1="198" y1="214" x2="220" y2="214"/>
            </g>
            <!-- pier running out to sea -->
            <path d="M0 156 L150 170 L150 175 L0 166 Z" fill="#3a2818"/>
            <g fill="#2e1f12">
              <rect x="12" y="160" width="4" height="40"/><rect x="40" y="163" width="4" height="34"/><rect x="68" y="165" width="3.5" height="28"/><rect x="95" y="167" width="3" height="22"/><rect x="120" y="169" width="2.5" height="17"/><rect x="142" y="171" width="2" height="12"/>
            </g>
            <path d="M0 148 L150 166 L150 168 L0 151 Z" fill="#2e1f12"/>
            <!-- two people, close together, laughing -->
            <g fill="#24180e">
              <ellipse cx="102" cy="212" rx="13" ry="15"/>
              <path d="M82 300 C82 262 86 236 102 230 C118 236 124 262 124 300 Z"/>
              <ellipse cx="136" cy="206" rx="12.5" ry="14.5" transform="rotate(-10 136 206)"/>
              <path d="M114 300 C114 258 120 230 136 224 C153 230 160 258 160 300 Z"/>
              <path d="M118 236 C128 228 140 230 146 238 L144 244 C136 238 126 238 120 244 Z"/>
              <path d="M129 196 C133 188 146 190 147 200 C144 194 136 192 129 196 Z"/>
            </g>
            <rect width="300" height="300" fill="url(#vig)"/>
          </g>
        </svg>
        <div class="cap" id="cap"></div>
        <canvas id="scorch"></canvas>
      </div>
      <canvas class="glow" id="glow"></canvas>
    </div>
    <canvas class="air" id="air" aria-hidden="true"></canvas>
  `, build(env) {
      const { $, root } = env, stage = root, page = env.scroller, status = { textContent: '' };

const dim = $('dim'), pw = $('pw'), photo = $('photo'), pshadow = $('pshadow');
const cap = $('cap');
const scorch = $('scorch'), sctx = scorch.getContext('2d');
const glow = $('glow'), gctx = glow.getContext('2d');
const air = $('air'), actx = air.getContext('2d');
const soundBtn = $('sound'), markBtn = $('mark');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const markerEl = () => marker;
let fired = false, audio = null, anims = [], timers = [], raf = 0, W = 0, H = 0, PW = 0, PH = 0, ANG = -4, t0 = 0, parts = [], fire = null;
let T = null, GW = 0, GH = 0;
const later = (fn, ms) => timers.push(setTimeout(fn, ms));
const rnd = (a, b) => a + Math.random() * (b - a);
const sm = document.createElement('canvas'), ss = document.createElement('canvas'), sg = document.createElement('canvas');

function noise2(N) {
  const g = Array.from({ length: N * N }, () => Math.random());
  return (u, v) => {
    const x = u * (N - 1), y = v * (N - 1), xi = Math.min(N - 2, Math.floor(x)), yi = Math.min(N - 2, Math.floor(y)), fx = x - xi, fy = y - yi;
    const s = t => t * t * (3 - 2 * t), a = g[yi * N + xi], b = g[yi * N + xi + 1], c = g[(yi + 1) * N + xi], d = g[(yi + 1) * N + xi + 1];
    return (a + (b - a) * s(fx)) * (1 - s(fy)) + (c + (d - c) * s(fx)) * s(fy);
  };
}

function layout() {
  W = stage.clientWidth; H = stage.clientHeight;
  PW = Math.min(W * .66, 300); PH = PW * 1.2;
  Object.assign(pw.style, { width: PW + 'px', height: PH + 'px', marginLeft: -PW / 2 + 'px', marginTop: -PH / 2 + 'px' });
  const dpr = Math.min(2, devicePixelRatio || 1);
  air.width = W * dpr; air.height = H * dpr; actx.setTransform(dpr, 0, 0, dpr, 0, 0);
  scorch.width = Math.round(PW / 2); scorch.height = Math.round(PH / 2);
  glow.width = Math.round(PW * 1.4 / 2); glow.height = Math.round(PH * 1.4 / 2);
}

// when each spot of the photo catches: soonest near the lit corner, and faster along the edges
function buildField(corner) {
  GW = 48; GH = Math.round(GW * 1.2);
  const n1 = noise2(7), n2 = noise2(15);
  const cx = corner.includes('right') ? 1 : 0, cy = corner.includes('bottom') ? 1 : 0;
  T = new Float32Array(GW * GH);
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
    const u = (i + .5) / GW, v = (j + .5) / GH, n = n1(u, v) * .6 + n2(u, v) * .4;
    const fromCorner = Math.hypot((u - cx) * 1, (v - cy) * 1.2) / 1.56;
    const edge = Math.min(u, 1 - u, (v) * 1.2, (1 - v) * 1.2) * 2;
    const tCorner = fromCorner * 6.5;
    const tEdge = 1.6 + fromCorner * 3.2 + edge * 5.5;
    T[j * GW + i] = .3 + Math.min(tCorner, tEdge) * (.65 + n * .7);
  }
}
function sampleT(u, v) {
  const gx = Math.max(0, Math.min(GW - 1.001, u * GW - .5)), gy = Math.max(0, Math.min(GH - 1.001, v * GH - .5));
  const i = Math.floor(gx), j = Math.floor(gy), fx = gx - i, fy = gy - j;
  const a = T[j * GW + i], b = T[j * GW + i + 1], c = T[(j + 1) * GW + i], d = T[(j + 1) * GW + i + 1];
  return (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy;
}

// photo space (u, v) to stage pixels, following the photo's tilt
function toStage(u, v) {
  const a = ANG * Math.PI / 180, x = (u - .5) * PW, y = (v - .5) * PH;
  return [W / 2 + x * Math.cos(a) - y * Math.sin(a), H / 2 + x * Math.sin(a) + y * Math.cos(a)];
}

function drawBurn(t) {
  const MW = scorch.width, MH = scorch.height;
  sm.width = MW; sm.height = MH;
  const mctx = sm.getContext('2d'), mi = mctx.createImageData(MW, MH);
  const si = sctx.createImageData(MW, MH);
  const GWd = glow.width, GHd = glow.height, gi = gctx.createImageData(GWd, GHd);
  let any = false;
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const F = t - sampleT((x + .5) / MW, (y + .5) / MH), k = (y * MW + x) * 4;
    // still paper where it has not burned yet, with a soft cut at the burn line
    const a = Math.max(0, Math.min(1, -F / .07));
    mi.data[k + 3] = 255 * a;
    if (a > 0) any = true;
    // the print browns and darkens ahead of the fire
    if (F > -1.1 && F < 0) { const s = Math.pow(1 + F / 1.1, 2.2); si.data[k] = 255 - s * 175; si.data[k + 1] = 255 - s * 205; si.data[k + 2] = 255 - s * 230; si.data[k + 3] = 255; }
    else { si.data[k] = si.data[k + 1] = si.data[k + 2] = 255; si.data[k + 3] = 255; }
  }
  // the glow lives on a larger canvas so it can spill past the paper
  for (let y = 0; y < GHd; y++) for (let x = 0; x < GWd; x++) {
    const u = (x + .5) / GWd * 1.4 - .2, v = (y + .5) / GHd * 1.4 - .2;
    if (u < 0 || v < 0 || u > 1 || v > 1) continue;
    const F = t - sampleT(u, v), k = (y * GWd + x) * 4;
    if (F > -.08 && F < .35) {
      const e = F < 0 ? 1 + F / .08 : 1 - F / .35;
      gi.data[k] = 255; gi.data[k + 1] = 120 + 110 * e; gi.data[k + 2] = 30 + 50 * e * e; gi.data[k + 3] = 255 * Math.pow(e, 1.3);
    }
  }
  mctx.putImageData(mi, 0, 0);
  const url = sm.toDataURL();
  [photo, pshadow].forEach(el => { el.style.webkitMaskImage = el.style.maskImage = `url(${url})`; el.style.webkitMaskSize = el.style.maskSize = '100% 100%'; });
  sctx.putImageData(si, 0, 0);
  sg.width = GWd; sg.height = GHd; sg.getContext('2d').putImageData(gi, 0, 0);
  gctx.clearRect(0, 0, GWd, GHd); gctx.filter = 'blur(1.5px)'; gctx.drawImage(sg, 0, 0); gctx.filter = 'none';
  return any;
}

function frame(now) {
  const t = (now - t0) / 1000;
  const any = drawBurn(t);
  // flames and ash come from points along the burn line
  if (any) for (let s = 0; s < 70; s++) {
    const u = Math.random(), v = Math.random(), F = t - sampleT(u, v);
    if (F > -.06 && F < .06) {
      const [x, y] = toStage(u, v);
      if (Math.random() < .55) parts.push({ x, y, vx: rnd(-8, 8), vy: rnd(-70, -35), life: 0, max: rnd(.25, .55), s: rnd(4, 9), kind: 'flame' });
      else if (Math.random() < .25) parts.push({ x, y, vx: rnd(-15, 15), vy: rnd(-45, -20), life: 0, max: rnd(1.6, 3), s: rnd(2, 5), kind: 'ash', rot: rnd(0, 6), vr: rnd(-4, 4) });
      else if (Math.random() < .3) parts.push({ x, y, vx: rnd(-25, 25), vy: rnd(-110, -50), life: 0, max: rnd(.4, .9), s: rnd(1, 1.8), kind: 'spark' });
    }
  }
  actx.clearRect(0, 0, W, H);
  const dt = 1 / 60;
  parts = parts.filter(p => (p.life += dt) < p.max);
  for (const p of parts) {
    p.x += p.vx * dt; p.y += p.vy * dt;
    const a = 1 - p.life / p.max;
    if (p.kind === 'flame') {
      const r = p.s * (.6 + a * .6), g = actx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
      g.addColorStop(0, `rgba(255,240,180,${a * .9})`); g.addColorStop(.4, `rgba(255,150,40,${a * .7})`); g.addColorStop(1, 'rgba(255,80,20,0)');
      actx.fillStyle = g; actx.beginPath(); actx.ellipse(p.x, p.y, r * .6, r * 1.2, 0, 0, Math.PI * 2); actx.fill();
    } else if (p.kind === 'spark') {
      actx.fillStyle = `rgba(255,${190 + 60 * a | 0},90,${a})`; actx.fillRect(p.x, p.y, p.s, p.s);
    } else {
      p.vx += Math.sin(p.life * 4 + p.rot) * 8 * dt; p.rot += p.vr * dt;
      actx.save(); actx.translate(p.x, p.y); actx.rotate(p.rot);
      actx.fillStyle = `rgba(60,55,50,${a * .8})`; actx.fillRect(-p.s, -p.s * .4, p.s * 2, p.s * .8);
      actx.restore();
    }
  }
  if (any || parts.length) raf = requestAnimationFrame(frame);
  else { raf = 0; finish(); }
}

function finish() { env.done(1800);
  stopFire();
  anims.push(dim.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 1400, fill: 'forwards' }));
  pw.style.opacity = 0;
  status.textContent = 'Gone. Keep reading';
}

// sound: the strike of the flame catching, then a soft crackle while it burns
function noiseBuf(sec, shape) { const n = Math.floor(audio.sampleRate * sec), b = audio.createBuffer(1, n, audio.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * shape(i / n); return b; }
function catchSound() {
  if (!audio) return;
  const t = audio.currentTime, n = audio.createBufferSource(), bp = audio.createBiquadFilter(), g = audio.createGain();
  n.buffer = noiseBuf(.6, x => Math.sin(x * Math.PI) * (1 - x)); bp.type = 'bandpass'; bp.frequency.setValueAtTime(400, t); bp.frequency.exponentialRampToValueAtTime(1600, t + .5); g.gain.value = .3;
  n.connect(bp).connect(g).connect(audio.destination); n.start(t);
}
function startFire() {
  if (!audio || fire) return;
  const t = audio.currentTime, n = audio.createBufferSource(), hp = audio.createBiquadFilter(), g = audio.createGain();
  n.buffer = noiseBuf(3, () => Math.random() < .015 ? 1 : .06); n.loop = true; hp.type = 'highpass'; hp.frequency.value = 1200;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.35, t + 1);
  const r = audio.createBufferSource(), lp = audio.createBiquadFilter(), rg = audio.createGain();
  r.buffer = noiseBuf(3, () => 1); r.loop = true; lp.type = 'lowpass'; lp.frequency.value = 300; rg.gain.value = .12;
  n.connect(hp).connect(g); r.connect(lp).connect(rg).connect(g); g.connect(audio.destination); n.start(t); r.start(t);
  fire = { stop: () => { try { g.gain.setTargetAtTime(0, audio.currentTime, .4); n.stop(audio.currentTime + 2); r.stop(audio.currentTime + 2); } catch (e) {} } };
}
function stopFire() { if (fire) { fire.stop(); fire = null; } }

function play() {
  if (fired) return;
  fired = true;
  layout();
  const m = markerEl();
  cap.textContent = m.dataset.caption || '';
  buildField(m.dataset.corner || 'bottom-right');
  ANG = rnd(-6, -2);
  pw.style.transform = `rotate(${ANG}deg)`;
  if (reduce) { status.textContent = 'Burned'; return; }

  status.textContent = 'An old photograph';
  anims.push(dim.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 900, fill: 'forwards' }));
  pw.style.opacity = 1;
  anims.push(pw.animate([
    { transform: `translateY(-40px) rotate(${ANG - 6}deg) scale(1.08)`, opacity: 0 },
    { transform: `translateY(0) rotate(${ANG}deg) scale(1)`, opacity: 1 }
  ], { duration: 900, easing: 'cubic-bezier(.2,.8,.25,1)' }));
  // give the reader a moment to look at it before it catches
  later(() => {
    if (!fired) return;
    status.textContent = 'It catches';
    catchSound(); startFire();
    t0 = performance.now();
    raf = requestAnimationFrame(frame);
    later(() => { if (fired && raf) status.textContent = 'Burning'; }, 1200);
  }, 2000);
}

function reset() {
  fired = false;
  cancelAnimationFrame(raf); raf = 0; parts = [];
  timers.forEach(clearTimeout); timers = [];
  anims.forEach(a => a.cancel()); anims = [];
  stopFire();
  pw.style.opacity = 0;
  [photo, pshadow].forEach(el => { el.style.webkitMaskImage = el.style.maskImage = ''; });
  sctx.clearRect(0, 0, scorch.width, scorch.height); gctx.clearRect(0, 0, glow.width, glow.height);
  if (W) actx.clearRect(0, 0, W, H);
  status.textContent = 'Waiting for the reader to reach the marked line';
}


      return { play() { audio = env.audio; play(); }, reset, release: typeof release === 'function' ? release : null, settle: typeof settle === 'function' ? settle : null };
    } });
  }
});
