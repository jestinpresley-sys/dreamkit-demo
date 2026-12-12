/* Impact frame (Action). Ported from the DreamKit effects library demo with the engine's port adapter. */
DK.register('impact', {
  label: "Impact frame", genre: "Action",
  blurb: "A comic-book impact frame: the page freezes, speed lines burst from the hit word, and a sound-effect word slams in.",
  options: [{"key": "text", "label": "Sound effect", "type": "text"}],
  create({ spec, marker, endMarker, dk }) {
    dk.font("https://fonts.googleapis.com/css2?family=Bangers&family=Space+Grotesk:wght@500;700&family=IBM+Plex+Mono:wght@500&family=Source+Serif+4:ital,opsz,wght@0,8..60,400;1,8..60,400&family=Inter:wght@400;500;600&display=swap");
    dk.style('dkx-impact', ":is(.dkx-impact, #scroller) .hit{font-weight:400}\n:is(.dkx-impact, #scroller) .tone{position:absolute;inset:0;z-index:2;pointer-events:none;opacity:0;mix-blend-mode:multiply;\n  background:radial-gradient(circle,rgba(0,0,0,.55) 1.2px,transparent 1.6px) 0 0/6px 6px}\n:is(.dkx-impact, #scroller) canvas.lines{position:absolute;inset:0;z-index:3;width:100%;height:100%;pointer-events:none;opacity:0}\n:is(.dkx-impact, #scroller) .sfx{position:absolute;z-index:4;pointer-events:none;opacity:0;translate:-50% -50%}\n:is(.dkx-impact, #scroller) .sfx svg{display:block;overflow:visible}\n:is(.dkx-impact, #scroller) .sfx .word{font-family:Bangers,Impact,sans-serif;letter-spacing:.04em}\n:is(.dkx-impact, #scroller) .blank{position:absolute;inset:0;z-index:5;pointer-events:none;opacity:0;background:#fff}\n#scroller.comic .hitw{font-weight:700;color:#000}");
    if (spec.text) marker.dataset.effectText = spec.text;
    if (spec.count) marker.dataset.count = spec.count;
    for (const [k, v] of Object.entries(spec)) if (!['effect', 'after', 'until', 'text', 'count'].includes(k) && typeof v === 'string') marker.dataset[k] = v;
    return dk.port({ cls: 'dkx-impact', maxMs: 12000, spec, snapshot: false, html: `
    
    <div class="tone" id="tone"></div>
    <canvas class="lines" id="lines" aria-hidden="true"></canvas>
    <div class="sfx" id="sfx" aria-hidden="true"></div>
    <div class="blank" id="blank"></div>
  `, build(env) {
      const { $, root } = env, stage = root, page = env.scroller, status = { textContent: '' };

const tone = $('tone'), blank = $('blank');
const cv = $('lines'), ctx = cv.getContext('2d');
const sfx = $('sfx');
const soundBtn = $('sound'), markBtn = $('mark');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const markerEl = () => marker;
let fired = false, audio = null, anims = [], timers = [], W = 0, H = 0, dpr = 1, lineTimer = 0;
const later = (fn, ms) => timers.push(setTimeout(fn, ms));
const rnd = (a, b) => a + Math.random() * (b - a);

function size() {
  W = stage.clientWidth; H = stage.clientHeight; dpr = Math.min(2, devicePixelRatio || 1);
  cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

// manga focus lines: thin black wedges rushing in from the edges, stopping short of the target
function focusLines(cx, cy, r0) {
  ctx.clearRect(0, 0, W, H);
  const R = Math.hypot(W, H);
  ctx.fillStyle = '#000';
  const n = 110;
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2 + rnd(-.02, .02), w = rnd(.004, .02), inner = r0 * rnd(1, 1.9);
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
    ctx.lineTo(cx + Math.cos(a - w) * R, cy + Math.sin(a - w) * R);
    ctx.lineTo(cx + Math.cos(a + w) * R, cy + Math.sin(a + w) * R);
    ctx.closePath(); ctx.fill();
  }
  // a white core so the word stays clear
  const g = ctx.createRadialGradient(cx, cy, r0 * .6, cx, cy, r0 * 1.3);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.globalCompositeOperation = 'destination-out'; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, r0 * 1.3, 0, Math.PI * 2); ctx.fill();
  ctx.globalCompositeOperation = 'source-over';
}

// the sound effect on a jagged star
function makeSfx(text) {
  const pts = [], n = 16, R1 = 92, R0 = 58;
  for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * Math.PI * 2, r = (i % 2 ? R0 : R1) * rnd(.85, 1.15); pts.push(`${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r * .72).toFixed(1)}`); }
  sfx.innerHTML = `<svg width="240" height="180" viewBox="-120 -90 240 180">
    <polygon points="${pts.join(' ')}" fill="#ffd400" stroke="#000" stroke-width="4" stroke-linejoin="round"/>
    <polygon points="${pts.map(p => p.split(',').map(v => (v * .72).toFixed(1)).join(',')).join(' ')}" fill="#ff3b1f" opacity=".9"/>
    <text class="word" x="0" y="14" text-anchor="middle" font-size="58" fill="#fff" stroke="#000" stroke-width="7" paint-order="stroke" transform="rotate(-8)"></text>
  </svg>`;
  sfx.querySelector('text').textContent = text;
}

// sound
function noiseBuf(sec, shape) { const n = Math.floor(audio.sampleRate * sec), b = audio.createBuffer(1, n, audio.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * shape(i / n); return b; }
function whoosh() {
  if (!audio) return;
  const t = audio.currentTime, n = audio.createBufferSource(), bp = audio.createBiquadFilter(), g = audio.createGain();
  n.buffer = noiseBuf(.22, x => Math.sin(x * Math.PI)); bp.type = 'bandpass'; bp.Q.value = 1.5; bp.frequency.setValueAtTime(400, t); bp.frequency.exponentialRampToValueAtTime(2400, t + .2);
  g.gain.value = .35; n.connect(bp).connect(g).connect(audio.destination); n.start(t);
}
function punch() {
  if (!audio) return;
  const t = audio.currentTime;
  const o = audio.createOscillator(), og = audio.createGain();
  o.frequency.setValueAtTime(160, t); o.frequency.exponentialRampToValueAtTime(40, t + .2);
  og.gain.setValueAtTime(.9, t); og.gain.exponentialRampToValueAtTime(.001, t + .3);
  o.connect(og).connect(audio.destination); o.start(t); o.stop(t + .31);
  const n = audio.createBufferSource(), lp = audio.createBiquadFilter(), g = audio.createGain();
  n.buffer = noiseBuf(.15, x => Math.pow(1 - x, 5)); lp.type = 'lowpass'; lp.frequency.value = 3500; g.gain.value = .7;
  n.connect(lp).connect(g).connect(audio.destination); n.start(t);
  // a sharp stinger that hangs over the freeze
  [880, 1318, 1760].forEach(f => { const s = audio.createOscillator(), sg = audio.createGain(); s.type = 'sawtooth'; s.frequency.value = f; sg.gain.setValueAtTime(.025, t); sg.gain.exponentialRampToValueAtTime(.0005, t + .9); const lp2 = audio.createBiquadFilter(); lp2.type = 'lowpass'; lp2.frequency.value = 3000; s.connect(lp2).connect(sg).connect(audio.destination); s.start(t); s.stop(t + .92); });
}
function release() {
  if (!audio) return;
  const t = audio.currentTime, n = audio.createBufferSource(), bp = audio.createBiquadFilter(), g = audio.createGain();
  n.buffer = noiseBuf(.3, x => Math.pow(1 - x, 2)); bp.type = 'bandpass'; bp.Q.value = 1; bp.frequency.setValueAtTime(2000, t); bp.frequency.exponentialRampToValueAtTime(300, t + .3);
  g.gain.value = .3; n.connect(bp).connect(g).connect(audio.destination); n.start(t);
}

function play() {
  if (fired) return;
  fired = true;
  env.done(4200);
  // stop any scroll still in motion so the word stays where we measure it
  const st0 = page.scrollTop;  page.style.overflowY = 'hidden';
  size();
  const m = markerEl();
  const target = $(m.dataset.target);
  const text = m.dataset.effectText || 'POW!';
  makeSfx(text);
  let cx = 0, cy = 0, r0 = 46;
  const measure = () => {
    const sr = stage.getBoundingClientRect(), tr = target.getBoundingClientRect();
    cx = tr.left + tr.width / 2 - sr.left; cy = tr.top + tr.height / 2 - sr.top;
    r0 = Math.max(46, tr.width * .9);
    const sx = cx > W / 2 ? Math.max(115, cx - W * .3) : Math.min(W - 115, cx + W * .3), sy = cy > H * .45 ? Math.max(95, cy - 160) : Math.min(H - 95, cy + 160);
    sfx.style.left = sx + 'px'; sfx.style.top = sy + 'px';
    page.style.transformOrigin = `${cx}px ${cy}px`;
  };
  measure();
  if (reduce) { page.classList.add('comic'); page.style.overflowY = ''; status.textContent = 'Impact'; return; }

  page.style.overflowY = 'hidden';
  // wind-up: lean back from the word
  status.textContent = 'Wind-up';
  whoosh();
  anims.push(page.animate([{ transform: 'none' }, { transform: 'scale(.97) rotate(.6deg)' }], { duration: 160, easing: 'ease-out', fill: 'forwards' }));

  later(() => {
    if (!fired) return;
    status.textContent = 'Impact';
    // measure again now: a scroll still settling can move the word a few pixels
    anims.forEach(a => a.cancel()); anims = [];
    measure();
    punch();
    page.classList.add('comic');
    // stark ink and a halftone
    page.style.filter = 'grayscale(1) contrast(2.2) brightness(1.08)';
    tone.style.opacity = .55;
    // three inverted flickers
    anims.push(env.shake([
      { filter: 'invert(1)' }, { filter: 'invert(1)', offset: .14 }, { filter: 'none', offset: .15 }, { filter: 'none', offset: .3 },
      { filter: 'invert(1)', offset: .31 }, { filter: 'invert(1)', offset: .42 }, { filter: 'none', offset: .43 }, { filter: 'none', offset: .58 },
      { filter: 'invert(1)', offset: .59 }, { filter: 'invert(1)', offset: .66 }, { filter: 'none', offset: .67 }, { filter: 'none' }
    ], { duration: 360 }));
    // hard zoom onto the word
    anims.push(page.animate([{ transform: 'scale(.97)' }, { transform: 'scale(2.15) rotate(-4deg)', offset: .5 }, { transform: 'scale(2) rotate(-3.5deg)' }], { duration: 140, easing: 'cubic-bezier(.2,.9,.3,1)', fill: 'forwards' }));
    // focus lines rush in and shimmer while time is frozen
    cv.style.opacity = 1;
    focusLines(cx, cy, r0);
    anims.push(cv.animate([{ transform: 'scale(1.6)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], { duration: 120, easing: 'ease-out' }));
    cv.style.transformOrigin = `${cx}px ${cy}px`;
    lineTimer = setInterval(() => focusLines(cx, cy, r0), 70);
    // the sound effect bursts out
    later(() => {
      sfx.style.opacity = 1;
      anims.push(sfx.animate([{ transform: 'scale(0) rotate(-30deg)' }, { transform: 'scale(1.25) rotate(4deg)', offset: .6 }, { transform: 'scale(1) rotate(0)' }], { duration: 220, easing: 'ease-out', fill: 'forwards' }));
    }, 90);
  }, 170);

  // release: time snaps back
  later(() => {
    if (!fired) return;
    status.textContent = 'Release';
    release();
    clearInterval(lineTimer);
    anims.push(page.animate([{ transform: 'scale(2) rotate(-3.5deg)' }, { transform: 'scale(.98) rotate(.4deg)', offset: .7 }, { transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.5,0,.2,1)', fill: 'forwards' }));
    anims.push(cv.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: 'forwards' }));
    anims.push(sfx.animate([{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(1.6) translateY(-20px)', opacity: 0 }], { duration: 380, easing: 'ease-in', fill: 'forwards' }));
    anims.push(env.shake([{ transform: 'translate(6px,-4px)' }, { transform: 'translate(-4px,3px)' }, { transform: 'translate(2px,-1px)' }, { transform: 'none' }], { duration: 300, delay: 260 }));
    later(() => {
      page.style.transition = 'filter .5s'; page.style.filter = '';
      tone.style.transition = 'opacity .5s'; tone.style.opacity = 0;
      page.classList.remove('comic');
    }, 200);
    later(() => {
      page.style.transition = ''; tone.style.transition = '';
      page.style.overflowY = '';
      status.textContent = 'Keep reading';
    }, 900);
  }, 170 + 950);
}

function reset() {
  fired = false;
  clearInterval(lineTimer);
  timers.forEach(clearTimeout); timers = [];
  anims.forEach(a => a.cancel()); anims = [];
  page.classList.remove('comic'); page.style.cssText = '';
  tone.style.cssText = ''; cv.style.opacity = 0; sfx.style.opacity = 0; sfx.innerHTML = '';
  if (W) ctx.clearRect(0, 0, W, H);
  status.textContent = 'Waiting for the reader to reach the marked line';
}


      return { play() { audio = env.audio; play(); }, reset, release: typeof release === 'function' ? release : null, settle: typeof settle === 'function' ? settle : null };
    } });
  }
});
