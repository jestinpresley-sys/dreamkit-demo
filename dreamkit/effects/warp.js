/* Warp jump (Sci-fi). Ported from the DreamKit effects library demo with the engine's port adapter. */
DK.register('warp', {
  label: "Warp jump", genre: "Sci-fi",
  blurb: "Stars streak past, the words stretch toward the vanishing point, and the page snaps back on arrival.",
  options: [],
  create({ spec, marker, endMarker, dk }) {
    dk.font("https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;700&family=IBM+Plex+Mono:wght@400;600&family=Source+Serif+4:ital,opsz,wght@0,8..60,400;1,8..60,400&family=Inter:wght@400;500;600&display=swap");
    dk.style('dkx-warp', ".dkx-warp canvas.stars{position:absolute;inset:0;z-index:0;width:100%;height:100%}\n.dkx-warp .hull{position:absolute;inset:0;z-index:1;background:radial-gradient(120% 90% at 50% 0%,#18233a 0%,#0d1424 55%,#080c16 100%)}\n.dkx-warp .hull::after{content:\"\";position:absolute;inset:0;background:repeating-linear-gradient(0deg,rgba(255,255,255,.018) 0 1px,transparent 1px 3px)}\n.dkx-sheet .w{display:inline-block;will-change:transform}\n.dkx-warp .layer{position:absolute;inset:0;pointer-events:none}\n.dkx-warp .edge{z-index:3;opacity:0;background:radial-gradient(closest-side,transparent 55%,rgba(70,140,255,.55));mix-blend-mode:screen}\n.dkx-warp .flash{z-index:4;opacity:0;background:radial-gradient(circle at 50% 50%,#fff 0,#d8e8ff 30%,rgba(120,170,255,.6) 70%,rgba(80,130,255,.2))}");
    if (spec.text) marker.dataset.effectText = spec.text;
    if (spec.count) marker.dataset.count = spec.count;
    return dk.port({ cls: 'dkx-warp', maxMs: 15000, spec, snapshot: true, html: `
    <canvas class="stars" id="stars" aria-hidden="true"></canvas>
    <div class="hull" id="hull"></div>
    
    <div class="layer edge" id="edge"></div>
    <div class="layer flash" id="flash"></div>
  `, build(env) {
      const { $, root } = env, stage = root, page = env.scroller, status = { textContent: '' };

const hull = $('hull');
const edge = $('edge'), flash = $('flash');
const cv = $('stars'), ctx = cv.getContext('2d');
const soundBtn = $('sound'), markBtn = $('mark');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const markerEl = () => marker;
let fired = false, audio = null, anims = [], timers = [], raf = 0, W = 0, H = 0, dpr = 1, speed = 0, stars = [];
const later = (fn, ms) => timers.push(setTimeout(fn, ms));
const rnd = (a, b) => a + Math.random() * (b - a);

// wrap every word in its own box so it can stretch on its own
function wrapWords(el) {
  [...el.childNodes].forEach(n => {
    if (n.nodeType === 3) {
      const frag = document.createDocumentFragment();
      n.textContent.split(/(\s+)/).forEach(part => {
        if (!part) return;
        if (/^\s+$/.test(part)) frag.appendChild(document.createTextNode(part));
        else { const s = document.createElement('span'); s.className = 'w'; s.textContent = part; frag.appendChild(s); }
      });
      n.replaceWith(frag);
    } else if (n.nodeType === 1 && !n.classList.contains('fx')) wrapWords(n);
  });
}
wrapWords(page);
const words = [...page.querySelectorAll('.w')];

function size() {
  W = stage.clientWidth; H = stage.clientHeight; dpr = Math.min(2, devicePixelRatio || 1);
  cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  stars = Array.from({ length: 420 }, () => ({ x: rnd(-1, 1), y: rnd(-1, 1), z: rnd(.05, 1), pz: 0 }));
  stars.forEach(s => s.pz = s.z);
}

// star tunnel: each star moves toward the viewer; at speed, drawn as a line from where it was
function frame() {
  const cx = W / 2, cy = H / 2, f = Math.max(W, H) * .5;
  ctx.fillStyle = `rgba(0,0,0,${speed > .3 ? .35 : 1})`;
  ctx.fillRect(0, 0, W, H);
  const v = .002 + speed * .045;
  for (const s of stars) {
    s.pz = s.z; s.z -= v;
    if (s.z <= .02) { s.x = rnd(-1, 1); s.y = rnd(-1, 1); s.z = 1; s.pz = 1; continue; }
    const x = cx + s.x / s.z * f, y = cy + s.y / s.z * f;
    const px = cx + s.x / s.pz * f, py = cy + s.y / s.pz * f;
    const a = Math.min(1, (1 - s.z) * 1.4);
    ctx.strokeStyle = `rgba(${200 + 55 * (1 - s.z) | 0},${220 + 35 * (1 - s.z) | 0},255,${a})`;
    ctx.lineWidth = Math.max(.6, (1 - s.z) * 2.4);
    ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(speed > .05 ? x : x + .6, speed > .05 ? y : y + .6); ctx.stroke();
  }
  raf = requestAnimationFrame(frame);
}
function rampSpeed(to, ms) {
  const from = speed, t0 = performance.now();
  const step = now => { const k = Math.min(1, (now - t0) / ms); speed = from + (to - from) * (k * k * (3 - 2 * k)); if (k < 1 && fired) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}

// where each word sits relative to the centre of the screen
function vectors() {
  const sr = stage.getBoundingClientRect(), cx = sr.left + sr.width / 2, cy = sr.top + sr.height / 2;
  return words.map(w => {
    const r = w.getBoundingClientRect();
    if (r.bottom < sr.top - 40 || r.top > sr.bottom + 40) return null;
    const dx = r.left + r.width / 2 - cx, dy = r.top + r.height / 2 - cy;
    const d = Math.hypot(dx, dy) || 1;
    return { w, dx: dx / d, dy: dy / d, d, a: Math.atan2(dy, dx) * 180 / Math.PI };
  }).filter(Boolean);
}

// sound
function noiseBuf(sec) { const n = Math.floor(audio.sampleRate * sec), b = audio.createBuffer(1, n, audio.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; return b; }
function charge(sec) {
  if (!audio) return;
  const t = audio.currentTime, o = audio.createOscillator(), o2 = audio.createOscillator(), g = audio.createGain();
  o.type = 'sawtooth'; o.frequency.setValueAtTime(70, t); o.frequency.exponentialRampToValueAtTime(900, t + sec);
  o2.type = 'sine'; o2.frequency.setValueAtTime(140, t); o2.frequency.exponentialRampToValueAtTime(1800, t + sec);
  const lp = audio.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(400, t); lp.frequency.exponentialRampToValueAtTime(4000, t + sec);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.09, t + sec * .95); g.gain.linearRampToValueAtTime(0, t + sec + .05);
  o.connect(lp); o2.connect(lp); lp.connect(g).connect(audio.destination); o.start(t); o2.start(t); o.stop(t + sec + .1); o2.stop(t + sec + .1);
}
function boom(v, sec) {
  if (!audio) return;
  const t = audio.currentTime, o = audio.createOscillator(), g = audio.createGain();
  o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(30, t + sec);
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + sec);
  o.connect(g).connect(audio.destination); o.start(t); o.stop(t + sec);
  const n = audio.createBufferSource(), lp = audio.createBiquadFilter(), ng = audio.createGain();
  n.buffer = noiseBuf(sec); lp.type = 'lowpass'; lp.frequency.value = 900;
  ng.gain.setValueAtTime(v * .8, t); ng.gain.exponentialRampToValueAtTime(.001, t + sec);
  n.connect(lp).connect(ng).connect(audio.destination); n.start(t);
}
function rush(sec) {
  if (!audio) return;
  const t = audio.currentTime, n = audio.createBufferSource(), bp = audio.createBiquadFilter(), g = audio.createGain();
  n.buffer = noiseBuf(sec); bp.type = 'bandpass'; bp.Q.value = 1.2; bp.frequency.setValueAtTime(2500, t); bp.frequency.exponentialRampToValueAtTime(500, t + sec);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.16, t + .15); g.gain.setValueAtTime(.16, t + sec * .7); g.gain.linearRampToValueAtTime(0, t + sec);
  n.connect(bp).connect(g).connect(audio.destination); n.start(t);
}

function play() {
  if (fired) return;
  fired = true;
  env.done(5200);
  size();
  if (reduce) {
    anims.push(flash.animate([{ opacity: 0 }, { opacity: .8 }, { opacity: 0 }], { duration: 600 }));
    status.textContent = 'Jumped'; return;
  }
  page.style.overflowY = 'hidden';
  raf = requestAnimationFrame(frame);
  const vs = vectors();

  // charge: the page strains and the words lean in
  status.textContent = 'The drive climbs';
  charge(1.4);
  anims.push(edge.animate([{ opacity: 0 }, { opacity: .9 }], { duration: 1400, easing: 'ease-in', fill: 'forwards' }));
  anims.push(env.shake(Array.from({ length: 14 }, (_, i) => ({ transform: `translate(${(rnd(-1, 1) * i * .25).toFixed(2)}px,${(rnd(-1, 1) * i * .2).toFixed(2)}px)` })).concat({ transform: 'none' }), { duration: 1400 }));
  anims.push(page.animate([{ transform: 'none', filter: 'none' }, { transform: 'scale(.965)', filter: 'brightness(1.15) contrast(1.05)' }], { duration: 1400, easing: 'ease-in', fill: 'forwards' }));

  // jump: words stretch into light along the line from the centre, the page drops away
  later(() => {
    status.textContent = 'Jump';
    boom(.45, 1.6); rush(2.4);
    anims.push(flash.animate([{ opacity: 0 }, { opacity: 1, offset: .12 }, { opacity: 0 }], { duration: 650, easing: 'ease-out' }));
    anims.push(hull.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 400, fill: 'forwards' }));
    anims.push(edge.animate([{ opacity: .9 }, { opacity: .35 }], { duration: 600, fill: 'forwards' }));
    rampSpeed(1, 700);
    vs.forEach(v => {
      const far = 60 + v.d * .9, s = 3 + v.d / 60;
      const lean = 'none';
      anims.push(v.w.animate([
        { transform: lean, filter: 'blur(0)', color: '#d9e2f2', textShadow: '0 0 0 transparent', opacity: 1 },
        { transform: `translate(${(v.dx * far * .35).toFixed(1)}px,${(v.dy * far * .35).toFixed(1)}px) rotate(${v.a}deg) scaleX(${(s * .7).toFixed(2)}) rotate(${-v.a}deg)`, filter: 'blur(1.6px)', color: '#ffffff', textShadow: '0 0 12px #8fc0ff', opacity: .9, offset: .35 },
        { transform: `translate(${(v.dx * far).toFixed(1)}px,${(v.dy * far).toFixed(1)}px) rotate(${v.a}deg) scaleX(${s.toFixed(2)}) scaleY(.6) rotate(${-v.a}deg)`, filter: 'blur(2.5px)', color: '#cfe2ff', textShadow: '0 0 14px #5c9dff', opacity: .55 }
      ], { duration: 900, easing: 'cubic-bezier(.5,0,.8,.4)', fill: 'forwards' }));
    });
  }, 1400);

  // in the tunnel
  later(() => { status.textContent = 'Between the stars'; }, 2400);

  // snap back: everything returns at once with a jolt
  later(() => {
    status.textContent = 'Drop out';
    boom(.6, .9);
    anims.push(flash.animate([{ opacity: .9 }, { opacity: 0 }], { duration: 450, easing: 'ease-out' }));
    anims.push(hull.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, fill: 'forwards' }));
    anims.push(edge.animate([{ opacity: .6 }, { opacity: 0 }], { duration: 700, fill: 'forwards' }));
    speed = 0;
    anims.push(page.animate([{ transform: 'scale(1.03)' }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,.9,.3,1.2)', fill: 'forwards' }));
    anims.push(env.shake([{ transform: 'translate(0,-9px) scale(1.012)' }, { transform: 'translate(5px,6px)' }, { transform: 'translate(-3px,-2px)' }, { transform: 'translate(1px,1px)' }, { transform: 'none' }], { duration: 520, easing: 'ease-out' }));
    vs.forEach(v => {
      const far = 60 + v.d * .9;
      anims.push(v.w.animate([
        { transform: `translate(${(v.dx * far * .25).toFixed(1)}px,${(v.dy * far * .25).toFixed(1)}px) rotate(${v.a}deg) scaleX(2.2) rotate(${-v.a}deg)`, filter: 'blur(2px)', color: '#ffffff', textShadow: '-3px 0 rgba(255,60,90,.7), 3px 0 rgba(60,200,255,.7)', opacity: .9 },
        { transform: `translate(${(-v.dx * 4).toFixed(1)}px,${(-v.dy * 4).toFixed(1)}px)`, filter: 'blur(0)', color: '#f4f8ff', textShadow: '-1px 0 rgba(255,60,90,.5), 1px 0 rgba(60,200,255,.5)', opacity: 1, offset: .35 },
        { transform: 'none', filter: 'blur(0)', color: '#d9e2f2', textShadow: '0 0 0 transparent', opacity: 1 }
      ], { duration: 520, easing: 'cubic-bezier(.2,.9,.3,1.2)', fill: 'forwards' }));
    });
  }, 3600);

  later(() => {
    cancelAnimationFrame(raf); raf = 0;
    words.forEach(w => w.getAnimations().forEach(a => a.cancel()));
    page.style.overflowY = '';
    status.textContent = 'Arrived. Keep reading';
  }, 4300);
}

function reset() {
  fired = false; speed = 0;
  cancelAnimationFrame(raf); raf = 0;
  timers.forEach(clearTimeout); timers = [];
  anims.forEach(a => a.cancel()); anims = [];
  words.forEach(w => w.getAnimations().forEach(a => a.cancel()));
  page.style.overflowY = '';
  status.textContent = 'Waiting for the reader to reach the marked line';
}


      return { play() { audio = env.audio; play(); }, reset, release: typeof release === 'function' ? release : null, settle: typeof settle === 'function' ? settle : null };
    } });
  }
});
