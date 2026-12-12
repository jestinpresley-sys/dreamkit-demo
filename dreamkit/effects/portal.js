/* Portal (Fantasy). Ported from the DreamKit effects library demo with the engine's port adapter. */
DK.register('portal', {
  label: "Portal", genre: "Fantasy",
  blurb: "The words spiral into the middle of the page and it tears open onto another world.",
  options: [],
  create({ spec, marker, endMarker, dk }) {
    dk.style('dkx-portal', ".dkx-portal .world{position:absolute;inset:-4%;z-index:0}\n.dkx-portal .world svg{width:100%;height:100%;display:block}\n#article .w{white-space:nowrap}\n#article .c{display:inline-block}\n#article .c.gone{visibility:hidden}\n.dkx-portal .tint{position:absolute;inset:0;z-index:2;pointer-events:none;opacity:0;background:radial-gradient(circle at 50% 46%,rgba(110,80,220,.35),rgba(20,16,40,.5) 70%);mix-blend-mode:multiply}\n.dkx-portal .swarm{position:absolute;inset:0;z-index:3;pointer-events:none}\n.dkx-portal .swarm span{position:absolute;left:0;top:0;font:16px/1 Lora,Georgia,serif;color:#1b2150;will-change:transform,opacity;transform-origin:50% 50%}\n.dkx-portal canvas.rim{position:absolute;inset:0;z-index:4;width:100%;height:100%;pointer-events:none}");
    return dk.port({ cls: 'dkx-portal', maxMs: 17000, spec, html: `
    <div class="world under" id="world" aria-hidden="true">
      <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b1236"/><stop offset=".45" stop-color="#3b1f6e"/><stop offset=".75" stop-color="#c0608e"/><stop offset="1" stop-color="#f6c38c"/></linearGradient>
          <radialGradient id="moon" cx="40%" cy="40%" r="60%"><stop offset="0" stop-color="#fff7ea"/><stop offset=".8" stop-color="#e9d6f0"/><stop offset="1" stop-color="#c9b4e6"/></radialGradient>
          <radialGradient id="moonglow"><stop offset="0" stop-color="#f3e6ff" stop-opacity=".5"/><stop offset="1" stop-color="#f3e6ff" stop-opacity="0"/></radialGradient>
          <filter id="aur" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="6"/></filter>
          <filter id="soft"><feGaussianBlur stdDeviation="1.2"/></filter>
        </defs>
        <rect width="400" height="300" fill="url(#sky)"/>
        <g id="stars" fill="#fff"></g>
        <g filter="url(#aur)" opacity=".75" style="mix-blend-mode:screen">
          <path d="M-20 70 C60 30 120 110 200 60 C270 20 330 90 420 40" stroke="#5ef2c3" stroke-width="18" fill="none"/>
          <path d="M-20 100 C80 60 150 130 230 90 C300 60 350 120 420 80" stroke="#7aa6ff" stroke-width="12" fill="none" opacity=".7"/>
        </g>
        <circle cx="290" cy="78" r="70" fill="url(#moonglow)"/>
        <circle cx="290" cy="78" r="30" fill="url(#moon)"/>
        <circle cx="282" cy="72" r="5" fill="#d9c6e8" opacity=".6"/><circle cx="300" cy="88" r="3.5" fill="#d9c6e8" opacity=".5"/>
        <circle cx="120" cy="56" r="9" fill="url(#moon)" opacity=".9"/>
        <path d="M0 230 L40 200 L80 214 L130 176 L180 210 L230 188 L280 214 L330 182 L400 206 V300 H0Z" fill="#4a2a6a" opacity=".85"/>
        <path d="M0 252 L60 228 L110 240 L170 216 L230 244 L300 222 L360 238 L400 230 V300 H0Z" fill="#2b1846"/>
        <g>
          <path d="M150 150 C170 138 230 138 250 150 C240 170 220 196 200 204 C180 196 160 170 150 150Z" fill="#1d1033"/>
          <path d="M152 150 C175 142 225 142 248 150" stroke="#9ff0d0" stroke-width="1.4" fill="none" opacity=".7"/>
          <path d="M168 146 l4 -14 l4 14 M182 146 l5 -20 l5 20 M218 146 l4 -16 l4 16" fill="#1d1033"/>
          <circle cx="189" cy="130" r="5" fill="#9ff0d0" opacity=".25" filter="url(#soft)"/>
          <path d="M236 160 C238 190 236 230 238 300" stroke="#e6f7ff" stroke-width="1.4" opacity=".8" fill="none"/>
          <path d="M236 160 C238 190 236 230 238 300" stroke="#bfe9ff" stroke-width="5" opacity=".2" fill="none" filter="url(#soft)"/>
        </g>
        <g fill="#1d1033"><path d="M70 120 C78 114 98 114 104 120 C98 132 88 138 86 140 C82 136 74 130 70 120Z"/><path d="M320 140 C326 136 340 136 344 140 C340 148 334 152 332 152 C330 150 324 146 320 140Z"/></g>
        <rect width="400" height="300" fill="#f6c38c" opacity=".06"/>
      </svg>
    </div>
    
    <div class="tint" id="tint"></div>
    <div class="swarm" id="swarm"></div>
    <canvas class="rim" id="rim" aria-hidden="true"></canvas>
  `, build(env) {
      const { $, root } = env, stage = root, page = env.scroller, status = { textContent: '' };

const tint = $('tint');
const swarm = $('swarm');
const world = $('world');
const rim = $('rim'), ctx = rim.getContext('2d');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
let fired = false, audio = null, anims = [], timers = [], raf = 0, t0 = 0, last = 0, W = 0, H = 0, dpr = 1, cx = 0, cy = 0, Rmax = 0;
let hole = 0, glow = 0, sparks = [], original = new Map();
const later = (fn, ms) => timers.push(setTimeout(fn, ms));
const rnd = (a, b) => a + Math.random() * (b - a);

// stars for the other world
let seed = 3; const sr = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
let st = ''; for (let i = 0; i < 70; i++) st += `<circle cx="${(sr() * 400).toFixed(1)}" cy="${(sr() * 150).toFixed(1)}" r="${(sr() * 1 + .3).toFixed(2)}" opacity="${(sr() * .6 + .3).toFixed(2)}"/>`;
$('stars').innerHTML = st;

function splitLetters(p) {
  const nodes = [...p.childNodes];
  p.textContent = '';
  for (const n of nodes) {
    if (n.nodeType !== 3) { p.appendChild(n); continue; }
    n.textContent.split(/(\s+)/).forEach(part => {
      if (!part) return;
      if (/^\s+$/.test(part)) { p.appendChild(document.createTextNode(part)); return; }
      const w = document.createElement('span'); w.className = 'w';
      for (const ch of part) { const c = document.createElement('span'); c.className = 'c'; c.textContent = ch; w.appendChild(c); }
      p.appendChild(w);
    });
  }
}

function setup() {
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  W = stage.clientWidth; H = stage.clientHeight;
  rim.width = W * dpr; rim.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  cx = W / 2; cy = H * .46; Rmax = Math.min(W, H) * .4;
}

function setHole(r) {
  const m = r <= 0 ? 'none' : `radial-gradient(circle at ${cx}px ${cy}px, transparent ${r.toFixed(1)}px, rgba(0,0,0,.55) ${(r + 5).toFixed(1)}px, #000 ${(r + 16).toFixed(1)}px)`;
  page.style.webkitMaskImage = m; page.style.maskImage = m;
}

function frame(now) {
  const el = (now - t0) / 1000, dt = Math.min(.05, (now - (last || now)) / 1000); last = now;
  ctx.clearRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'lighter';
  // spiral arms of light turning inward
  const arms = 5, spin = el * 1.6, outer = Math.max(hole, 0) + 30 + glow * Rmax * .5;
  for (let a = 0; a < arms; a++) {
    for (let i = 0; i < 46; i++) {
      const t = i / 46, rad = Math.max(hole, 2) + t * (outer - Math.max(hole, 2)) * 1.4, ang = spin + a * 2 * Math.PI / arms + t * 3.6;
      const x = cx + Math.cos(ang) * rad, y = cy + Math.sin(ang) * rad * .96, al = glow * (1 - t) * .5;
      if (al <= .01) continue;
      const g = ctx.createRadialGradient(x, y, 0, x, y, 9 + t * 10);
      g.addColorStop(0, `rgba(${a % 2 ? '180,150,255' : '120,235,255'},${al.toFixed(3)})`); g.addColorStop(1, 'rgba(100,120,255,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 9 + t * 10, 0, 6.283); ctx.fill();
    }
  }
  // the burning ring at the edge of the hole
  if (hole > 1) {
    for (let k = 0; k < 3; k++) {
      ctx.beginPath(); ctx.arc(cx, cy, hole + 2 + k * 2, 0, 6.283);
      ctx.strokeStyle = ['rgba(235,250,255,.9)', 'rgba(120,230,255,.5)', 'rgba(170,120,255,.35)'][k];
      ctx.lineWidth = [2.2, 7, 16][k]; ctx.stroke();
    }
    if (Math.random() < .9) for (let i = 0; i < 3; i++) { const a = Math.random() * 6.283; sparks.push({ a, r: hole + rnd(0, 18), va: rnd(1.5, 3.4), vr: rnd(-8, 8), s: rnd(.8, 2.2), life: 0, max: rnd(.6, 1.4) }); }
  } else if (glow > 0) {
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, 30 + glow * 60);
    g.addColorStop(0, `rgba(240,240,255,${(glow * .9).toFixed(3)})`); g.addColorStop(.4, `rgba(150,110,255,${(glow * .5).toFixed(3)})`); g.addColorStop(1, 'rgba(90,60,200,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, 30 + glow * 60, 0, 6.283); ctx.fill();
  }
  for (const s of sparks) {
    s.life += dt; s.a += s.va * dt; s.r += s.vr * dt;
    const k = s.life / s.max, x = cx + Math.cos(s.a) * s.r, y = cy + Math.sin(s.a) * s.r;
    ctx.fillStyle = `rgba(220,245,255,${(1 - k).toFixed(3)})`; ctx.fillRect(x, y, s.s, s.s);
  }
  sparks = sparks.filter(s => s.life < s.max);
  ctx.globalCompositeOperation = 'source-over';
  world.style.transform = `scale(${(1.08 - .08 * Math.min(1, hole / Rmax)).toFixed(4)}) rotate(${(Math.sin(el * .3) * .6).toFixed(2)}deg)`;
  raf = requestAnimationFrame(frame);
}

// letters inside the reach of the pull tear loose and spiral into the center
function pullLetters(reach, max) {
  const s = stage.getBoundingClientRect();
  const letters = [...page.querySelectorAll('.c:not(.gone)')].map(c => {
    const r = c.getBoundingClientRect(), x = r.left - s.left + r.width / 2, y = r.top - s.top + r.height / 2;
    return { c, r, x, y, d: Math.hypot(x - cx, y - cy) };
  }).filter(o => o.d < reach && /\S/.test(o.c.textContent)).sort((a, b) => a.d - b.d).slice(0, max);
  letters.forEach((o, i) => {
    const el = document.createElement('span');
    el.textContent = o.c.textContent;
    el.style.fontSize = getComputedStyle(o.c).fontSize; el.style.fontStyle = getComputedStyle(o.c).fontStyle;
    swarm.appendChild(el);
    o.c.classList.add('gone');
    const a0 = Math.atan2(o.y - cy, o.x - cx), frames = [];
    for (let k = 0; k <= 8; k++) {
      const t = k / 8, rad = o.d * (1 - t) ** 1.4, ang = a0 + t * Math.PI * 2.4;
      frames.push({ transform: `translate(${(cx + Math.cos(ang) * rad - o.r.width / 2).toFixed(1)}px, ${(cy + Math.sin(ang) * rad - o.r.height / 2).toFixed(1)}px) rotate(${(t * 540).toFixed(0)}deg) scale(${(1 - t * .9).toFixed(2)})`, opacity: t > .8 ? (1 - t) * 5 : 1 });
    }
    anims.push(el.animate(frames, { duration: rnd(1300, 2100), delay: i * 9, easing: 'cubic-bezier(.4,0,.8,.6)', fill: 'forwards' }));
  });
}

// sound
function noise(dur) {
  const rate = audio.sampleRate, buf = audio.createBuffer(1, Math.floor(rate * dur), rate), d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const s = audio.createBufferSource(); s.buffer = buf; return s;
}
function suction(at, dur) {
  if (!audio) return;
  const t = audio.currentTime + at, n = noise(dur), bp = audio.createBiquadFilter(), g = audio.createGain();
  bp.type = 'bandpass'; bp.Q.value = 2.5; bp.frequency.setValueAtTime(200, t); bp.frequency.exponentialRampToValueAtTime(2400, t + dur * .8);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.35, t + dur * .7); g.gain.linearRampToValueAtTime(0, t + dur);
  n.connect(bp).connect(g).connect(audio.destination); n.start(t);
  const o = audio.createOscillator(), og = audio.createGain(), lp = audio.createBiquadFilter();
  o.type = 'sawtooth'; o.frequency.setValueAtTime(40, t); o.frequency.exponentialRampToValueAtTime(110, t + dur);
  lp.type = 'lowpass'; lp.frequency.value = 400;
  og.gain.setValueAtTime(0, t); og.gain.linearRampToValueAtTime(.2, t + dur * .8); og.gain.linearRampToValueAtTime(0, t + dur);
  o.connect(lp).connect(og).connect(audio.destination); o.start(t); o.stop(t + dur);
}
function open(at) {
  if (!audio) return;
  const t = audio.currentTime + at, n = noise(2), lp = audio.createBiquadFilter(), g = audio.createGain();
  lp.type = 'lowpass'; lp.frequency.setValueAtTime(2500, t); lp.frequency.exponentialRampToValueAtTime(150, t + 2);
  g.gain.setValueAtTime(.6, t); g.gain.exponentialRampToValueAtTime(.001, t + 2);
  n.connect(lp).connect(g).connect(audio.destination); n.start(t);
  [392, 493.9, 587.3, 740, 880, 1174.7].forEach((f, i) => { const o = audio.createOscillator(), og = audio.createGain(), tt = t + .2 + i * .16; o.type = 'sine'; o.frequency.value = f; og.gain.setValueAtTime(0, tt); og.gain.linearRampToValueAtTime(.05, tt + .03); og.gain.exponentialRampToValueAtTime(.0005, tt + 3); o.connect(og).connect(audio.destination); o.start(tt); o.stop(tt + 3.1); });
  const pad = audio.createGain(), plp = audio.createBiquadFilter(); plp.type = 'lowpass'; plp.frequency.value = 1200;
  pad.gain.setValueAtTime(0, t); pad.gain.linearRampToValueAtTime(.08, t + 2.5); pad.gain.linearRampToValueAtTime(.05, t + 10);
  plp.connect(pad).connect(audio.destination);
  [196, 293.7, 392, 493.9].forEach(f => [-6, 6].forEach(c => { const o = audio.createOscillator(); o.type = 'triangle'; o.frequency.value = f; o.detune.value = c; o.connect(plp); o.start(t); o.stop(t + 12); }));
}

function animateValue(from, to, dur, set, easeFn) {
  const s0 = performance.now();
  const step = () => { const k = Math.min(1, (performance.now() - s0) / dur), e = easeFn(k); set(from + (to - from) * e); if (k < 1 && fired) requestAnimationFrame(step); };
  step();
}
const inOut = x => x < .5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2;

function play() {
  if (fired) return;
  fired = true;
  env.done(10800);
  setup();
  page.style.overflowY = 'hidden';
  [...document.querySelectorAll('#article p')].filter(p => { const r = p.getBoundingClientRect(); return r.bottom > -40 && r.top < innerHeight + 40; }).forEach(p => { original.set(p, p.innerHTML); splitLetters(p); });
  if (reduce) { hole = Rmax; glow = 1; setHole(hole); t0 = performance.now(); raf = requestAnimationFrame(frame); return; }
  status.textContent = 'The middle of the page starts to turn';
  suction(0, 4.6);
  anims.push(tint.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 3000, fill: 'forwards' }));
  animateValue(0, 1, 2200, v => glow = v, inOut);
  later(() => pullLetters(Rmax * .45, 40), 900);
  later(() => { status.textContent = 'The words are pulled in'; pullLetters(Rmax * .8, 90); }, 2000);
  later(() => pullLetters(Rmax * 1.05, 140), 3000);
  later(() => {
    status.textContent = 'It tears open';
    open(0);
    anims.push(env.shake([{ transform: 'none' }, { transform: 'translate(-5px,3px)' }, { transform: 'translate(4px,-3px)' }, { transform: 'none' }], { duration: 360 }));
    animateValue(0, Rmax, 2600, v => { hole = v; setHole(v); }, x => 1 - (1 - x) ** 3);
    anims.push(tint.animate([{ opacity: 1 }, { opacity: .55 }], { duration: 2600, fill: 'forwards' }));
    animateValue(1, .3, 3000, v => glow = v, inOut);
  }, 4300);
  later(() => { status.textContent = 'Someone is calling her name'; }, 7400);
  t0 = performance.now();
  raf = requestAnimationFrame(frame);
}

function reset() {
  fired = false;
  cancelAnimationFrame(raf); raf = 0; last = 0;
  timers.forEach(clearTimeout); timers = [];
  anims.forEach(a => a.cancel()); anims = [];
  swarm.innerHTML = ''; sparks = []; hole = 0; glow = 0; setHole(0);
  original.forEach((html, p) => { p.innerHTML = html; }); original.clear();
  ctx.clearRect(0, 0, W, H);
  world.style.transform = '';
  page.style.overflowY = '';
  status.textContent = 'Waiting for the reader to reach the marked line';
}


      return { play() { audio = env.audio; play(); }, reset, release: typeof release === 'function' ? release : null };
    } });
  }
});
