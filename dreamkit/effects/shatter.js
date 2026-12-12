/* Shatter (Action). Ported from the DreamKit effects library demo with the engine's port adapter. */
DK.register('shatter', {
  label: "Shatter", genre: "Action",
  blurb: "The page is struck like glass: it cracks, holds, then bursts toward the reader in pieces cut from the page itself.",
  options: [],
  create({ spec, marker, endMarker, dk }) {
    dk.font("https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;700&family=IBM+Plex+Mono:wght@500&family=Source+Serif+4:ital,opsz,wght@0,8..60,400;1,8..60,400&family=Inter:wght@400;500;600&display=swap");
    dk.style('dkx-shatter', ".dkx-shatter .shade{position:absolute;inset:0;z-index:2;pointer-events:none;opacity:0;background:radial-gradient(70% 60% at var(--x,50%) var(--y,45%),rgba(5,8,14,.55),rgba(5,8,14,.85))}\n.dkx-shatter svg.cracks{position:absolute;inset:0;z-index:3;width:100%;height:100%;pointer-events:none;overflow:visible}\n.dkx-shatter .crk-d{fill:none;stroke:rgba(20,26,34,.75);stroke-width:1.2;stroke-linecap:round;stroke-linejoin:round}\n.dkx-shatter .crk-l{fill:none;stroke:rgba(255,255,255,.95);stroke-width:.8;stroke-linecap:round;stroke-linejoin:round}\n.dkx-shatter .shards{position:absolute;inset:0;z-index:4;pointer-events:none;transform-style:preserve-3d}\n.dkx-shatter .shard{position:absolute;inset:0;overflow:hidden;backface-visibility:visible;will-change:transform}\n.dkx-shatter .shard .sheen{position:absolute;inset:0;z-index:5}\n.dkx-shatter canvas.dust{position:absolute;inset:0;z-index:5;width:100%;height:100%;pointer-events:none}\n.dkx-shatter .flash{position:absolute;inset:0;z-index:6;pointer-events:none;opacity:0;background:radial-gradient(circle at var(--x,50%) var(--y,45%),#fff 0,rgba(230,240,255,.8) 12%,rgba(200,220,255,.2) 40%,transparent 65%)}\n.dkx-shatter .shard .page{position:absolute;inset:0;overflow:hidden}");
    if (spec.text) marker.dataset.effectText = spec.text;
    if (spec.count) marker.dataset.count = spec.count;
    for (const [k, v] of Object.entries(spec)) if (!['effect', 'after', 'until', 'text', 'count'].includes(k) && typeof v === 'string') marker.dataset[k] = v;
    return dk.port({ cls: 'dkx-shatter', maxMs: 14000, spec, snapshot: true, html: `
    
    <div class="shade" id="shade"></div>
    <svg class="cracks" id="cracks" aria-hidden="true"></svg>
    <div class="shards" id="shards"></div>
    <canvas class="dust" id="dust" aria-hidden="true"></canvas>
    <div class="flash" id="flash"></div>
  `, build(env) {
      const { $, root } = env, stage = root, page = env.scroller, status = { textContent: '' };

const shade = $('shade'), cracks = $('cracks');
const shardsEl = $('shards'), flash = $('flash');
const cv = $('dust'), ctx = cv.getContext('2d');
const soundBtn = $('sound'), markBtn = $('mark');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const markerEl = () => marker;
const NS = 'http://www.w3.org/2000/svg';
let fired = false, audio = null, anims = [], timers = [], raf = 0, W = 0, H = 0, dpr = 1, parts = [];
const later = (fn, ms) => timers.push(setTimeout(fn, ms));
const rnd = (a, b) => a + Math.random() * (b - a);

function size() {
  W = stage.clientWidth; H = stage.clientHeight; dpr = Math.min(2, devicePixelRatio || 1);
  cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  cracks.setAttribute('viewBox', `0 0 ${W} ${H}`);
}

// the break pattern: rays out from the hit, cut by uneven rings
function pattern(P) {
  const nR = 13, rays = [];
  for (let i = 0; i < nR; i++) rays.push(i / nR * Math.PI * 2 + rnd(-.18, .18));
  rays.sort((a, b) => a - b);
  const far = Math.hypot(W, H) * 1.1;
  const rings = [rnd(26, 40), rnd(70, 95), rnd(130, 170), rnd(220, 280), far];
  // each ray gets its own wobble on every ring so the cuts look broken, not drawn
  const pt = (ri, k) => {
    if (k < 0) return [P.x, P.y];
    const r = rings[k] * (k === rings.length - 1 ? 1 : rnd(.85, 1.15)), a = rays[ri % nR];
    return [P.x + Math.cos(a) * r, P.y + Math.sin(a) * r];
  };
  const grid = rays.map((_, i) => rings.map((_, k) => pt(i, k)));
  const cells = [];
  for (let i = 0; i < nR; i++) {
    const j = (i + 1) % nR;
    for (let k = 0; k < rings.length; k++) {
      const poly = k === 0 ? [[P.x, P.y], grid[i][0], grid[j][0]] : [grid[i][k - 1], grid[i][k], grid[j][k], grid[j][k - 1]];
      cells.push({ poly, k, i });
    }
  }
  return { rays, rings, grid, cells, nR };
}

function jag(a, b, n) {
  const pts = [a];
  for (let s = 1; s < n; s++) { const t = s / n; pts.push([a[0] + (b[0] - a[0]) * t + rnd(-2.5, 2.5), a[1] + (b[1] - a[1]) * t + rnd(-2.5, 2.5)]); }
  pts.push(b);
  return 'M' + pts.map(p => p.map(v => v.toFixed(1)).join(',')).join(' L');
}

function drawCracks(P, pat) {
  cracks.innerHTML = '';
  const paths = [];
  const add = (d, delay, dur) => {
    ['crk-d', 'crk-l'].forEach((c, i) => {
      const p = document.createElementNS(NS, 'path'); p.setAttribute('class', c); p.setAttribute('d', d);
      if (i) p.setAttribute('transform', 'translate(.7,-.7)');
      cracks.appendChild(p);
      const L = p.getTotalLength(); p.style.strokeDasharray = L; p.style.strokeDashoffset = L;
      anims.push(p.animate([{ strokeDashoffset: L }, { strokeDashoffset: 0 }], { duration: dur, delay, easing: 'cubic-bezier(.1,.7,.3,1)', fill: 'forwards' }));
    });
  };
  // radial cracks reach the third ring after the first hit
  pat.rays.forEach((_, i) => {
    const reach = 2 + (Math.random() < .5 ? 1 : 0);
    let prev = [P.x, P.y];
    for (let k = 0; k <= reach; k++) { const q = pat.grid[i][k]; add(jag(prev, q, 4), k * 40, 140); prev = q; }
  });
  // ring cracks between rays, inner rings only
  for (let k = 0; k < 2; k++) pat.rays.forEach((_, i) => { if (Math.random() < .8) add(jag(pat.grid[i][k], pat.grid[(i + 1) % pat.nR][k], 3), 120 + k * 60, 120); });
  // a bright star where it hit
  const c = document.createElementNS(NS, 'circle'); c.setAttribute('cx', P.x); c.setAttribute('cy', P.y); c.setAttribute('r', 6); c.setAttribute('fill', 'rgba(255,255,255,.9)'); c.setAttribute('stroke', 'rgba(20,26,34,.6)');
  cracks.appendChild(c);
}

function frame() {
  ctx.clearRect(0, 0, W, H);
  const dt = 1 / 60;
  parts = parts.filter(p => (p.life += dt) < p.max && p.y < H + 20);
  for (const p of parts) {
    p.vy += 600 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
    const tw = .5 + .5 * Math.sin(p.life * 30 + p.ph);
    ctx.fillStyle = `rgba(230,240,255,${(1 - p.life / p.max) * (.4 + .6 * tw)})`;
    ctx.fillRect(p.x, p.y, p.s, p.s);
  }
  raf = requestAnimationFrame(frame);
}

// sound
function noiseBuf(sec, shape) { const n = Math.floor(audio.sampleRate * sec), b = audio.createBuffer(1, n, audio.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * shape(i / n); return b; }
function thump(v) {
  if (!audio) return;
  const t = audio.currentTime, o = audio.createOscillator(), g = audio.createGain();
  o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(35, t + .25);
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + .35);
  o.connect(g).connect(audio.destination); o.start(t); o.stop(t + .36);
}
function crack() {
  if (!audio) return;
  const t = audio.currentTime, n = audio.createBufferSource(), hp = audio.createBiquadFilter(), g = audio.createGain();
  n.buffer = noiseBuf(.25, x => Math.pow(1 - x, 3) * (Math.random() < .3 ? 1 : .3)); hp.type = 'highpass'; hp.frequency.value = 2500; g.gain.value = .35;
  n.connect(hp).connect(g).connect(audio.destination); n.start(t);
}
function smash() {
  if (!audio) return;
  const t = audio.currentTime;
  thump(.7);
  const n = audio.createBufferSource(), hp = audio.createBiquadFilter(), g = audio.createGain();
  n.buffer = noiseBuf(1.6, x => Math.pow(1 - x, 2) * (Math.random() < .25 ? 1 : .35)); hp.type = 'highpass'; hp.frequency.value = 1800; g.gain.value = .45;
  n.connect(hp).connect(g).connect(audio.destination); n.start(t);
  for (let i = 0; i < 26; i++) {
    const o = audio.createOscillator(), og = audio.createGain(), tt = t + .05 + Math.random() * 1.1;
    o.frequency.value = rnd(3000, 7500);
    og.gain.setValueAtTime(.02, tt); og.gain.exponentialRampToValueAtTime(.0003, tt + rnd(.05, .18));
    o.connect(og).connect(audio.destination); o.start(tt); o.stop(tt + .2);
  }
  const w = audio.createBufferSource(), lp = audio.createBiquadFilter(), wg = audio.createGain();
  w.buffer = noiseBuf(2.4, x => 1); lp.type = 'lowpass'; lp.frequency.value = 500;
  wg.gain.setValueAtTime(0, t); wg.gain.linearRampToValueAtTime(.18, t + .3); wg.gain.linearRampToValueAtTime(0, t + 2.4);
  w.connect(lp).connect(wg).connect(audio.destination); w.start(t);
}

function hitAt(P, big) {
  flash.style.setProperty('--x', P.x + 'px'); flash.style.setProperty('--y', P.y + 'px');
  anims.push(flash.animate([{ opacity: big ? 1 : .8 }, { opacity: 0 }], { duration: big ? 300 : 180, easing: 'ease-out' }));
  const s = big ? 14 : 7;
  anims.push(env.shake([{ transform: `translate(${rnd(-s, s)}px,${rnd(-s, s)}px)` }, { transform: `translate(${rnd(-s, s) * .4}px,${rnd(-s, s) * .4}px)` }, { transform: 'none' }], { duration: big ? 320 : 200, easing: 'ease-out' }));
}

function play() {
  if (fired) return;
  fired = true;
  env.done(5600);
  size();
  const P = { x: W * rnd(.42, .58), y: H * rnd(.36, .5) };
  shade.style.setProperty('--x', P.x + 'px'); shade.style.setProperty('--y', P.y + 'px');
  const pat = pattern(P);
  if (reduce) { drawCracks(P, pat); anims.forEach(a => a.finish()); status.textContent = 'Cracked'; return; }

  // first hit: the glass holds
  status.textContent = 'It holds';
  page.style.overflowY = 'hidden';
  hitAt(P, false); thump(.45); crack();
  drawCracks(P, pat);

  // second hit: the page breaks into pieces cut from itself
  later(() => {
    if (!fired) return;
    status.textContent = 'It gives';
    hitAt(P, true); smash();
    const st = page.scrollTop;
    const frag = document.createDocumentFragment();
    const pieces = pat.cells.map(c => {
      const s = document.createElement('div'); s.className = 'shard';
      s.style.clipPath = `polygon(${c.poly.map(p => `${p[0].toFixed(1)}px ${p[1].toFixed(1)}px`).join(',')})`;
      const pc = page.cloneNode(true); pc.style.position = 'absolute'; pc.removeAttribute('id'); pc.removeAttribute('tabindex'); pc.setAttribute('aria-hidden', 'true');
      s.appendChild(pc);
      const sh = document.createElement('div'); sh.className = 'sheen';
      const ang = rnd(0, 360) | 0;
      sh.style.background = `linear-gradient(${ang}deg,rgba(255,255,255,0) 30%,rgba(255,255,255,.55) 48%,rgba(200,225,255,.15) 52%,rgba(255,255,255,0) 70%)`;
      sh.style.opacity = 0;
      s.appendChild(sh);
      frag.appendChild(s);
      return { s, pc, sh, c };
    });
    shardsEl.appendChild(frag);
    pieces.forEach(p => p.pc.scrollTop = st);
    cracks.style.opacity = 0;
    shade.style.opacity = 1;

    pieces.forEach(({ s, sh, c }) => {
      const cx = c.poly.reduce((a, p) => a + p[0], 0) / c.poly.length, cy = c.poly.reduce((a, p) => a + p[1], 0) / c.poly.length;
      const dx = cx - P.x, dy = cy - P.y, d = Math.hypot(dx, dy) || 1;
      const ux = dx / d, uy = dy / d;
      const delay = c.k * 50 + rnd(0, 70);
      const dur = rnd(1300, 1800) + c.k * 150;
      // pieces near the hit fly at the reader; the outer ones mostly break away and fall
      const z = c.k <= 1 ? rnd(260, 420) : c.k === 2 ? rnd(160, 280) : rnd(40, 140);
      const spread = rnd(40, 120) + d * .25;
      const fall = 160 + c.k * 90;
      const rr = c.k >= 3 ? 40 : 90;
      const rx = rnd(-rr, rr), ry = rnd(-rr, rr), rz = rnd(-50, 50);
      s.style.transformOrigin = `${cx}px ${cy}px`;
      anims.push(s.animate([
        { transform: 'translate3d(0,0,0)', opacity: 1 },
        { transform: `translate3d(${ux * spread * .35}px,${uy * spread * .35}px,${z * .5}px) rotateX(${rx * .35}deg) rotateY(${ry * .35}deg) rotateZ(${rz * .35}deg)`, opacity: 1, offset: .3 },
        { transform: `translate3d(${ux * spread * .8}px,${uy * spread * .8 + fall * .55}px,${z * .85}px) rotateX(${rx * .8}deg) rotateY(${ry * .8}deg) rotateZ(${rz * .8}deg)`, opacity: 1, offset: .72 },
        { transform: `translate3d(${ux * spread}px,${uy * spread + fall}px,${z}px) rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(${rz}deg)`, opacity: 0 }
      ], { duration: dur, delay, easing: 'cubic-bezier(.2,.6,.5,1)', fill: 'forwards' }));
      anims.push(sh.animate([{ opacity: 0 }, { opacity: 1, offset: .25 }, { opacity: .2, offset: .5 }, { opacity: .9, offset: .75 }, { opacity: 0 }], { duration: dur, delay, fill: 'forwards' }));
    });

    // fine glass dust falling after
    for (let i = 0; i < 160; i++) { const a = rnd(0, Math.PI * 2), v = rnd(40, 420); parts.push({ x: P.x + rnd(-30, 30), y: P.y + rnd(-30, 30), vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120, life: 0, max: rnd(.8, 2.2), s: rnd(1, 2.6), ph: rnd(0, 6) }); }
    raf = requestAnimationFrame(frame);

    // the page underneath comes back from the dark
    later(() => anims.push(shade.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 1500, easing: 'ease-out', fill: 'forwards' })), 1500);
    later(() => {
      if (!fired) return;
      shardsEl.innerHTML = ''; page.style.overflowY = '';
      cancelAnimationFrame(raf); raf = 0; ctx.clearRect(0, 0, W, H);
      status.textContent = 'Keep reading';
    }, 3600);
  }, 900);
}

function reset() {
  fired = false;
  cancelAnimationFrame(raf); raf = 0; parts = [];
  timers.forEach(clearTimeout); timers = [];
  anims.forEach(a => a.cancel()); anims = [];
  shardsEl.innerHTML = ''; cracks.innerHTML = ''; cracks.style.opacity = '';
  shade.style.opacity = 0;
  if (W) ctx.clearRect(0, 0, W, H);
  page.style.overflowY = '';
  status.textContent = 'Waiting for the reader to reach the marked line';
}


      return { play() { audio = env.audio; play(); }, reset, release: typeof release === 'function' ? release : null, settle: typeof settle === 'function' ? settle : null };
    } });
  }
});
