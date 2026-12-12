/* Dragon fire (Fantasy). Ported from the DreamKit effects library demo with the engine's port adapter. */
DK.register('dragonfire', {
  label: "Dragon fire", genre: "Fantasy",
  blurb: "A dragon swoops over the page and its fire burns the page away.",
  options: [],
  create({ spec, marker, endMarker, dk }) {
    dk.style('dkx-dragonfire', ".dkx-dragonfire .under{position:absolute;inset:0;z-index:0}\n.dkx-dragonfire .under canvas{position:absolute;inset:0;width:100%;height:100%;background:#080202}\n.dkx-dragonfire .under .copy{position:absolute;left:0;right:0;bottom:clamp(18px,5vh,40px);text-align:center;color:#f6d9b8;font:700 clamp(20px,3.6vw,30px)/1.2 Cinzel,Georgia,serif;letter-spacing:.04em;text-shadow:0 0 18px rgba(255,90,20,.6);opacity:0;padding:0 16px}\n.dkx-dragonfire .heat{position:absolute;inset:0;z-index:2;pointer-events:none;opacity:0;background:linear-gradient(0deg,rgba(255,110,20,.75) 0%,rgba(255,80,10,.25) 35%,rgba(255,60,0,0) 70%);mix-blend-mode:multiply}\n.dkx-dragonfire svg.sky{position:absolute;inset:0;z-index:6;width:100%;height:100%;pointer-events:none;overflow:visible}\n.dkx-dragonfire #shadow{mix-blend-mode:multiply}\n.dkx-dragonfire canvas.char{position:absolute;inset:0;z-index:3;width:100%;height:100%;pointer-events:none}\n.dkx-dragonfire canvas.fire{position:absolute;inset:0;z-index:4;width:100%;height:100%;pointer-events:none}\n.dkx-dragonfire .flash{position:absolute;inset:0;z-index:5;background:#ffb060;opacity:0;pointer-events:none;mix-blend-mode:screen}");
    return dk.port({ cls: 'dkx-dragonfire', maxMs: 28000, spec, html: `
    <div class="under" aria-hidden="true"><canvas class="blaze" id="blaze"></canvas></div>
    
    <div class="heat" id="heat"></div>
    <svg class="sky" id="sky" aria-hidden="true">
      <defs><filter id="shadowblur" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="9"/></filter></defs>
      <g id="shadow" opacity="0" filter="url(#shadowblur)"><use href="#dragonbody" fill="#000"/></g>
      <g id="flyer" opacity="0"><use href="#dragonbody"/></g>
      <g style="display:none"><g id="dragonbody">
        <g class="farwing"><path d="M-6 -10 C10 -60 40 -118 78 -140 C80 -110 96 -92 120 -74 C100 -70 88 -56 92 -40 C74 -46 58 -34 54 -22 C34 -26 16 -18 -6 -10Z" fill="#1c0907" stroke="#ff6a1a" stroke-opacity=".25" stroke-width="1.2"/></g>
        <path d="M188 22 C160 20 120 12 80 8 C70 14 50 16 30 14 C10 12 -20 10 -40 4 C-60 -2 -78 -10 -96 -20 C-106 -26 -114 -28 -122 -26 L-146 -22 L-128 -16 L-142 -6 L-118 -10 C-108 -6 -92 4 -74 10 C-54 18 -24 22 4 24 C30 26 60 26 84 22 C120 26 160 30 188 22Z" fill="#120605" stroke="#ff6a1a" stroke-opacity=".45" stroke-width="1.2"/>
        <path d="M-118 -24 L-112 -36 L-108 -24 M-104 -26 L-96 -38 L-94 -24" fill="#120605" stroke="#ff6a1a" stroke-opacity=".4" stroke-width="1"/>
        <circle cx="-118" cy="-21" r="1.8" fill="#ffd060"/>
        <path d="M20 22 L14 40 L4 44 M44 24 L40 42 L30 46" stroke="#120605" stroke-width="5" stroke-linecap="round" fill="none"/>
        <g class="nearwing"><path d="M-12 -6 C4 -70 30 -150 72 -184 C76 -146 96 -120 126 -96 C102 -92 92 -74 96 -54 C76 -62 58 -48 54 -32 C30 -38 12 -26 -12 -6Z" fill="#160706" stroke="#ff6a1a" stroke-opacity=".4" stroke-width="1.3"/>
          <path d="M-8 -10 L72 -184 M-6 -10 L126 -96 M-4 -10 L96 -54 M-2 -8 L54 -32" stroke="#2c0d08" stroke-width="2.2" fill="none"/></g>
      </g></g>
    </svg>
    <canvas class="char" id="char" aria-hidden="true"></canvas>
    <canvas class="fire" id="fire" aria-hidden="true"></canvas>
    <div class="flash" id="flash"></div>
  `, build(env) {
      const { $, root } = env, stage = root, page = env.scroller, status = { textContent: '' };

const heat = $('heat');
const flash = $('flash');
const blaze = $('blaze'), bctx = blaze.getContext('2d');
let bparts = [];
const charC = $('char'), cctx = charC.getContext('2d');
const fireC = $('fire'), fctx = fireC.getContext('2d');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
let fired = false, audio = null, anims = [], timers = [], raf = 0, t0 = 0, last = 0;
let W = 0, H = 0, dpr = 1, GW = 0, GH = 0, noise = null, ign = null, edge = [], parts = [], el = 0, burning = false;
const small = document.createElement('canvas'), sctx = small.getContext('2d');
const maskC = document.createElement('canvas'), mctx = maskC.getContext('2d');
const emberC = document.createElement('canvas'), ectx = emberC.getContext('2d');
const later = (fn, ms) => timers.push(setTimeout(fn, ms));
const rnd = (a, b) => a + Math.random() * (b - a);

// smooth value noise for a ragged, natural burn edge
function makeNoise(w, h) {
  const out = new Float32Array(w * h);
  let amp = 1, total = 0;
  for (let o = 0; o < 4; o++) {
    const cell = [24, 12, 6, 3][o], gw = Math.ceil(w / cell) + 2, gh = Math.ceil(h / cell) + 2, g = new Float32Array(gw * gh);
    for (let i = 0; i < g.length; i++) g[i] = Math.random();
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const fx = x / cell, fy = y / cell, ix = Math.floor(fx), iy = Math.floor(fy), tx = fx - ix, ty = fy - iy;
      const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
      const a = g[iy * gw + ix], b = g[iy * gw + ix + 1], c = g[(iy + 1) * gw + ix], d = g[(iy + 1) * gw + ix + 1];
      out[y * w + x] += amp * ((a * (1 - sx) + b * sx) * (1 - sy) + (c * (1 - sx) + d * sx) * sy);
    }
    total += amp; amp *= .5;
  }
  for (let i = 0; i < out.length; i++) out[i] /= total;
  return out;
}

function setup() {
  dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  W = stage.clientWidth; H = stage.clientHeight;
  [charC, fireC, blaze].forEach(c => { c.width = W * dpr; c.height = H * dpr; });
  cctx.setTransform(dpr, 0, 0, dpr, 0, 0); fctx.setTransform(dpr, 0, 0, dpr, 0, 0); bctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  GW = 150; GH = Math.round(GW * H / W);
  small.width = maskC.width = emberC.width = GW; small.height = maskC.height = emberC.height = GH;
  noise = makeNoise(GW, GH);
  ign = new Float32Array(GW * GH).fill(1e9);
  SPREAD = Math.max(5.5, Math.max(GW, GH) / 22); // tall phone screens burn at the same pace as the demo
}

// fire spreads out from wherever the breath landed; the noise makes the edge ragged
let SPREAD = 5.5; // grid cells per second: slow enough to read the words before they go
function igniteAt(px, py, t) {
  const gx = px / W * GW, gy = py / H * GH;
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
    const i = y * GW + x, d = Math.hypot(x - gx, (y - gy) * 1.1), when = t + d / SPREAD + noise[i] * 3.2;
    if (when < ign[i]) ign[i] = when;
  }
}

function renderBurn() {
  const img = sctx.createImageData(GW, GH), mask = mctx.createImageData(GW, GH), em = ectx.createImageData(GW, GH), d = img.data, m = mask.data, ed = em.data;
  edge = [];
  let left = 0;
  for (let i = 0; i < GW * GH; i++) {
    const k = i * 4, gap = ign[i] - el;
    if (gap > 0) left++;
    // the page itself: gone where it has burned, with a soft edge
    m[k + 3] = gap <= 0 ? 0 : gap < .1 ? Math.round(gap / .1 * 255) : 255;
    if (gap > 0 && gap < 1.1) {
      // scorch ahead of the fire: brown, then black right at the edge
      const s2 = 1 - gap / 1.1;
      d[k] = 40 - 30 * s2; d[k + 1] = 22 - 18 * s2; d[k + 2] = 10 - 8 * s2; d[k + 3] = Math.round(255 * Math.min(1, s2 * s2 * 1.25));
    }
    if (gap > -.3 && gap < .12) {
      const hot = Math.max(0, 1 - Math.abs(gap + .05) / .25);
      ed[k] = 255; ed[k + 1] = Math.round(110 + 120 * hot); ed[k + 2] = Math.round(20 + 80 * hot); ed[k + 3] = Math.round(255 * hot);
      if (gap > -.15 && gap < .05) edge.push(i);
    }
  }
  sctx.putImageData(img, 0, 0); mctx.putImageData(mask, 0, 0); ectx.putImageData(em, 0, 0);
  cctx.clearRect(0, 0, W, H);
  cctx.imageSmoothingEnabled = true;
  cctx.drawImage(small, 0, 0, W, H);
  cctx.globalCompositeOperation = 'lighter';
  cctx.filter = 'blur(3px)'; cctx.drawImage(emberC, 0, 0, W, H);
  cctx.filter = 'blur(.6px)'; cctx.drawImage(emberC, 0, 0, W, H);
  cctx.filter = 'none';
  cctx.globalCompositeOperation = 'source-over';
  const url = `url(${maskC.toDataURL()})`;
  page.style.webkitMaskImage = url; page.style.maskImage = url;
  return left;
}

function spawnFromFront(n) {
  for (let i = 0; i < n; i++) {
    if (!edge.length) return;
    const c = edge[Math.floor(Math.random() * edge.length)], gx = c % GW, gy = Math.floor(c / GW);
    const x = (gx + Math.random()) / GW * W, y = (gy + Math.random()) / GH * H;
    const r = Math.random();
    if (r < .62) parts.push({ k: 'flame', x, y, vx: rnd(-12, 12), vy: rnd(-90, -40), s: rnd(10, 26), life: 0, max: rnd(.45, .9) });
    else if (r < .78) parts.push({ k: 'spark', x, y, vx: rnd(-50, 50), vy: rnd(-220, -90), s: rnd(1, 2.4), life: 0, max: rnd(.7, 1.6) });
    else if (r < .9) parts.push({ k: 'ash', x, y, vx: rnd(-20, 20), vy: rnd(-60, -20), s: rnd(2, 6), rot: rnd(0, 6), vr: rnd(-3, 3), life: 0, max: rnd(2, 4) });
    else parts.push({ k: 'smoke', x, y, vx: rnd(-10, 10), vy: rnd(-50, -25), s: rnd(20, 40), life: 0, max: rnd(1.8, 3.2) });
  }
}

function drawParts(dt, el) {
  fctx.clearRect(0, 0, W, H);
  for (const p of parts) {
    p.life += dt;
    p.x += (p.vx + Math.sin(el * 3 + p.y * .02) * 14) * dt; p.y += p.vy * dt;
    if (p.k === 'spark') p.vy += 40 * dt;
    if (p.rot !== undefined) p.rot += p.vr * dt;
  }
  parts = parts.filter(p => p.life < p.max);
  fctx.globalCompositeOperation = 'source-over';
  for (const p of parts) if (p.k === 'smoke') {
    const k = p.life / p.max, s = p.s * (1 + k * 1.8), g = fctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, s);
    g.addColorStop(0, `rgba(40,34,30,${(.28 * (1 - k)).toFixed(3)})`); g.addColorStop(1, 'rgba(40,34,30,0)');
    fctx.fillStyle = g; fctx.beginPath(); fctx.arc(p.x, p.y, s, 0, 6.283); fctx.fill();
  }
  for (const p of parts) if (p.k === 'ash') {
    const k = p.life / p.max;
    fctx.save(); fctx.translate(p.x, p.y); fctx.rotate(p.rot); fctx.scale(1, Math.abs(Math.cos(p.rot * 1.3)) + .2);
    fctx.fillStyle = `rgba(${k < .2 ? '255,140,60' : '120,112,104'},${(1 - k).toFixed(3)})`; fctx.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * .66);
    fctx.restore();
  }
  fctx.globalCompositeOperation = 'lighter';
  for (const p of parts) {
    if (p.k === 'flame') {
      const k = p.life / p.max, s = p.s * (1 - k * .55), g = fctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, s);
      g.addColorStop(0, `rgba(255,${Math.round(220 - 120 * k)},${Math.round(120 - 110 * k)},${(.55 * (1 - k)).toFixed(3)})`);
      g.addColorStop(.5, `rgba(255,${Math.round(110 - 60 * k)},20,${(.3 * (1 - k)).toFixed(3)})`);
      g.addColorStop(1, 'rgba(200,40,0,0)');
      fctx.fillStyle = g; fctx.beginPath(); fctx.ellipse(p.x, p.y, s * .7, s, 0, 0, 6.283); fctx.fill();
    } else if (p.k === 'spark') {
      const k = p.life / p.max;
      fctx.fillStyle = `rgba(255,${Math.round(200 - 100 * k)},80,${(1 - k).toFixed(3)})`;
      fctx.fillRect(p.x, p.y, p.s, p.s);
    }
  }
  fctx.globalCompositeOperation = 'source-over';
}

// the dragon's path: in from the top right, a long swoop down and across, out to the left
const PASS = { start: 1.5, dur: 4.2 };
let shadowPass = 1e9, done = false;
const bez = (a, b, c, d, t) => { const u = 1 - t; return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d; };
function flightAt(t) {
  const P = [[W * 1.35, -H * .25], [W * .85, H * .25], [W * .25, H * .6], [-W * .55, H * .35]];
  const x = bez(P[0][0], P[1][0], P[2][0], P[3][0], t), y = bez(P[0][1], P[1][1], P[2][1], P[3][1], t);
  const x2 = bez(P[0][0], P[1][0], P[2][0], P[3][0], Math.min(1, t + .01)), y2 = bez(P[0][1], P[1][1], P[2][1], P[3][1], Math.min(1, t + .01));
  return [x, y, Math.atan2(y2 - y, x2 - x) + Math.PI];
}
const flyer = $('flyer'), shadow = $('shadow');
function placeDragon(g, x, y, ang, sc, flap) {
  g.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(ang * 180 / Math.PI).toFixed(1)}) scale(${sc.toFixed(3)})`);
}
// the fire behind the page: big flames from the bottom, burning on after the page is gone
function drawBlaze(dt, strength) {
  const g = bctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#070201'); g.addColorStop(.55, '#240703'); g.addColorStop(1, '#5a1405');
  bctx.globalCompositeOperation = 'source-over'; bctx.fillStyle = g; bctx.fillRect(0, 0, W, H);
  const n = Math.round(12 * strength);
  for (let i = 0; i < n; i++) bparts.push({ x: rnd(-30, W + 30), y: H + rnd(0, 40), vx: rnd(-14, 14), vy: rnd(-340, -150), s: rnd(48, 115) * (W / 680 + .3), life: 0, max: rnd(1, 2), ember: false });
  if (Math.random() < .7 * strength) bparts.push({ x: rnd(0, W), y: H, vx: rnd(-30, 30), vy: rnd(-200, -90), s: rnd(1.2, 2.6), life: 0, max: rnd(2, 4), ember: true });
  bctx.globalCompositeOperation = 'lighter';
  for (const p of bparts) {
    p.life += dt; p.x += (p.vx + Math.sin(p.y * .015 + p.life * 3) * 22) * dt; p.y += p.vy * dt;
    const k = p.life / p.max;
    if (p.ember) { bctx.fillStyle = `rgba(255,${Math.round(190 - 90 * k)},70,${(1 - k).toFixed(3)})`; bctx.fillRect(p.x, p.y, p.s, p.s); continue; }
    const s = p.s * (1 - k * .6), gr = bctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, s);
    gr.addColorStop(0, `rgba(255,${Math.round(200 - 140 * k)},${Math.round(90 - 85 * k)},${(.34 * (1 - k)).toFixed(3)})`);
    gr.addColorStop(.55, `rgba(230,${Math.round(80 - 50 * k)},10,${(.18 * (1 - k)).toFixed(3)})`);
    gr.addColorStop(1, 'rgba(160,20,0,0)');
    bctx.fillStyle = gr; bctx.beginPath(); bctx.ellipse(p.x, p.y, s * .62, s, 0, 0, 6.283); bctx.fill();
  }
  bparts = bparts.filter(p => p.life < p.max && p.y > -80);
  bctx.globalCompositeOperation = 'source-over';
}

function frame(now) {
  el = (now - t0) / 1000;
  const dt = Math.min(.05, (now - (last || now)) / 1000); last = now;
  const sc = W / 470;
  // a shadow sweeps over first
  if (el > shadowPass && el < shadowPass + 1) {
    const k = (el - shadowPass) / 1, x = W * 1.5 - k * W * 2.2, y = H * (.1 + .3 * k);
    shadow.setAttribute('opacity', .55); placeDragon(shadow, x + 30, y + 50, -.25, sc * 1.6, 0);
  }
  // the pass
  const k = (el - PASS.start) / PASS.dur;
  if (k >= 0 && k <= 1) {
    const [x, y, ang] = flightAt(k), flap = Math.sin(el * 9);
    flyer.setAttribute('opacity', 1); shadow.setAttribute('opacity', .4);
    placeDragon(flyer, x, y, ang, sc, flap); placeDragon(shadow, x + 40, y + 70, ang, sc * 1.05, flap);
    document.querySelectorAll('.nearwing').forEach(w => w.setAttribute('transform', `rotate(${(flap * 26).toFixed(1)} -10 -8) scale(1 ${(1 - Math.max(0, flap) * .35).toFixed(3)})`));
    document.querySelectorAll('.farwing').forEach(w => w.setAttribute('transform', `rotate(${(-flap * 18).toFixed(1)} -6 -10)`));
    // breath from the jaws, aimed down and ahead onto the page
    if (k > .18 && k < .82) {
      const cs = Math.cos(ang), sn = Math.sin(ang), mx = x + (-140 * cs - (-14) * sn) * sc, my = y + (-140 * sn + (-14) * cs) * sc;
      const hx = mx - W * .08 + Math.sin(el * 7) * 10, hy = my + H * .2;
      for (let i = 0; i < 22; i++) {
        const t2 = Math.random();
        parts.push({ k: 'flame', x: mx + (hx - mx) * t2 * .3, y: my + (hy - my) * t2 * .3, vx: (hx - mx) * rnd(1.4, 2.4), vy: (hy - my) * rnd(1.4, 2.4), s: rnd(12, 30) * sc * 1.2, life: 0, max: rnd(.35, .6) });
      }
      if (!burning) { burning = true; status.textContent = 'Dragon fire'; }
      igniteAt(hx, hy, el + .25);
    }
  } else if (k > 1) { flyer.setAttribute('opacity', 0); if (el > shadowPass + 1) shadow.setAttribute('opacity', 0); }
  else if (!(el > shadowPass && el < shadowPass + 1)) shadow.setAttribute('opacity', 0);
  if (burning) {
    const left = renderBurn();
    spawnFromFront(Math.min(26, Math.round(edge.length / 12)));
    if (!left && !done) { done = true; reveal(); }
  }
  if (burning) drawBlaze(dt, done ? 1 : .8);
  drawParts(dt, el);
  if (fired) raf = requestAnimationFrame(frame);
}

// sound
function noiseBuf(dur) {
  const rate = audio.sampleRate, buf = audio.createBuffer(1, Math.floor(rate * dur), rate), d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const s = audio.createBufferSource(); s.buffer = buf; return s;
}
function rumble(at, dur, vol) {
  if (!audio) return;
  const t = audio.currentTime + at, n = noiseBuf(dur), lp = audio.createBiquadFilter(), g = audio.createGain();
  lp.type = 'lowpass'; lp.frequency.value = 110;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + dur * .7); g.gain.linearRampToValueAtTime(0, t + dur);
  n.connect(lp).connect(g).connect(audio.destination); n.start(t);
}
function roar(at) {
  if (!audio) return;
  const t = audio.currentTime + at;
  const o = audio.createOscillator(), lfo = audio.createOscillator(), lg = audio.createGain(), lp = audio.createBiquadFilter(), g = audio.createGain();
  o.type = 'sawtooth'; o.frequency.setValueAtTime(70, t); o.frequency.linearRampToValueAtTime(110, t + .5); o.frequency.linearRampToValueAtTime(48, t + 2.2);
  lfo.frequency.value = 23; lg.gain.value = 18; lfo.connect(lg).connect(o.frequency);
  lp.type = 'lowpass'; lp.frequency.setValueAtTime(400, t); lp.frequency.linearRampToValueAtTime(1300, t + .4); lp.frequency.linearRampToValueAtTime(300, t + 2.2);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.4, t + .25); g.gain.linearRampToValueAtTime(0, t + 2.3);
  o.connect(lp).connect(g).connect(audio.destination); o.start(t); lfo.start(t); o.stop(t + 2.4); lfo.stop(t + 2.4);
  const n = noiseBuf(2.2), bp = audio.createBiquadFilter(), ng = audio.createGain();
  bp.type = 'bandpass'; bp.frequency.value = 900; bp.Q.value = .6;
  ng.gain.setValueAtTime(0, t); ng.gain.linearRampToValueAtTime(.35, t + .3); ng.gain.linearRampToValueAtTime(0, t + 2.2);
  n.connect(bp).connect(ng).connect(audio.destination); n.start(t);
}
function whoosh(at) {
  if (!audio) return;
  const t = audio.currentTime + at, n = noiseBuf(1.2), lp = audio.createBiquadFilter(), g = audio.createGain();
  lp.type = 'lowpass'; lp.frequency.setValueAtTime(300, t); lp.frequency.linearRampToValueAtTime(3000, t + .3); lp.frequency.linearRampToValueAtTime(500, t + 1.2);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.7, t + .15); g.gain.exponentialRampToValueAtTime(.001, t + 1.2);
  n.connect(lp).connect(g).connect(audio.destination); n.start(t);
}
function crackle(at, dur) {
  if (!audio) return;
  const t = audio.currentTime + at, rate = audio.sampleRate, buf = audio.createBuffer(1, Math.floor(rate * dur), rate), d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() < .0025 ? (Math.random() * 2 - 1) : (Math.random() * 2 - 1) * .05;
  const s = audio.createBufferSource(); s.buffer = buf;
  const hp = audio.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 700;
  const g = audio.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.9, t + .6); g.gain.linearRampToValueAtTime(.9, t + dur - 1.5); g.gain.linearRampToValueAtTime(0, t + dur);
  s.connect(hp).connect(g).connect(audio.destination); s.start(t);
  rumble(at, dur, .3);
}

function reveal() {
  env.done(4200);
  status.textContent = 'Only the fire is left';
  whoosh(0);
  anims.push(heat.animate([{ opacity: .8 }, { opacity: 0 }], { duration: 2000, fill: 'forwards' }));
}

function play() {
  if (fired) return;
  fired = true;
  setup();
  page.style.overflowY = 'hidden';
  if (reduce) { env.done(3000); page.style.visibility = 'hidden'; burning = true; done = true; raf = requestAnimationFrame(frame); return; }
  status.textContent = 'Something passes overhead';
  rumble(0, 1.6, .3);
  t0 = performance.now(); last = 0; parts = []; burning = false; done = false; shadowPass = .3;
  later(() => whoosh(0), 400);
  later(() => { status.textContent = 'It comes back'; roar(0); }, 1300);
  later(() => { whoosh(0); crackle(.2, 40); anims.push(heat.animate([{ opacity: 0 }, { opacity: .8 }], { duration: 1500, fill: 'forwards' })); anims.push(flash.animate([{ opacity: 0 }, { opacity: .6 }, { opacity: 0 }], { duration: 700 })); anims.push(env.shake([{ transform: 'none' }, { transform: 'translate(-6px,4px)' }, { transform: 'translate(5px,-4px)' }, { transform: 'none' }], { duration: 380 })); }, 2100);
  later(() => { if (!done) status.textContent = 'The page burns slowly'; }, 5200);
  raf = requestAnimationFrame(frame);
}

function reset() {
  fired = false;
  cancelAnimationFrame(raf);
  timers.forEach(clearTimeout); timers = [];
  anims.forEach(a => a.cancel()); anims = [];
  parts = []; burning = false; done = true; shadowPass = 1e9; flyer.setAttribute('opacity', 0); shadow.setAttribute('opacity', 0);
  cctx.clearRect(0, 0, W, H); fctx.clearRect(0, 0, W, H);
  page.style.webkitMaskImage = ''; page.style.maskImage = ''; page.style.visibility = ''; page.style.overflowY = '';
  bparts = []; bctx.clearRect(0, 0, W, H);
  status.textContent = 'Waiting for the reader to reach the marked line';
}


      return { play() { audio = env.audio; play(); }, reset, release: typeof release === 'function' ? release : null };
    } });
  }
});
