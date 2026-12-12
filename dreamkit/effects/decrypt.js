/* Decrypt (Sci-fi). Ported from the DreamKit effects library demo with the engine's port adapter. */
DK.register('decrypt', {
  label: "Decrypt", genre: "Sci-fi",
  blurb: "An intercepted file in the story churns, then decrypts letter by letter, with lines blacked out as they resolve.",
  options: [],
  create({ spec, marker, endMarker, dk }) {
    dk.font("https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;700&family=IBM+Plex+Mono:wght@400;600;700&family=Source+Serif+4:ital,opsz,wght@0,8..60,400;1,8..60,400&family=Inter:wght@400;500;600&display=swap");
    dk.style('dkx-decrypt', "#article .file{position:relative;margin:6px 0 1.4em;border:1px solid #23314d;background:rgba(4,8,14,.7);padding:0 0 6px}\n#article .file .hud{display:flex;align-items:center;gap:10px;padding:8px 12px;border-bottom:1px solid #23314d;font:600 11px/1.3 'IBM Plex Mono',monospace;letter-spacing:.1em;color:#7d8fb0}\n#article .file .hud .lab{flex:1}\n#article .file .hud .pct{color:#4be3a0;min-width:4ch;text-align:right}\n#article .file .prog{height:2px;background:#132038;position:relative;overflow:hidden}\n#article .file .prog i{position:absolute;inset:0;width:0;background:#4be3a0;box-shadow:0 0 8px #4be3a0}\n#article .file .body{padding:10px 14px 4px}\n#article .file p{font:400 14.5px/1.75 'IBM Plex Mono',monospace;margin:0 0 .9em;color:#5d7393;word-break:normal}\n#article .file .wd{white-space:nowrap;position:relative}\n#article .file .c{transition:color .5s,text-shadow .5s}\n#article .file .c.ok{color:#d9e2f2}\n#article .file .c.hot{color:#d8ffe9;text-shadow:0 0 6px #4be3a0,0 0 14px rgba(75,227,160,.7);transition:none}\n#article .file .seg{background:linear-gradient(#26324c,#1d2740) no-repeat 0 0/0% 100%;-webkit-box-decoration-break:clone;box-decoration-break:clone;padding:1px 2px;margin:0 -2px;transition:background-size .35s cubic-bezier(.5,0,.2,1)}\n#article .file .seg.on{background-size:100% 100%;outline:1px solid #34446a}\n#article .file .seg.on .c{color:transparent!important;text-shadow:none!important;transition:color .2s .15s}\n#article .file .sweep{position:absolute;left:0;right:0;height:3px;top:0;opacity:0;background:#9effcf;box-shadow:0 0 10px 2px #4be3a0;pointer-events:none}\n#article .file.found{border-color:#2c7a58;box-shadow:0 0 24px rgba(75,227,160,.18)}");
    if (spec.text) marker.dataset.effectText = spec.text;
    if (spec.count) marker.dataset.count = spec.count;
    return dk.port({ cls: 'dkx-decrypt', maxMs: 16000, spec, snapshot: false, html: `
    
  `, build(env) {
      const { $, root } = env, stage = root, page = env.scroller, status = { textContent: '' };

const file = $('file'), body = $('fileBody');
const hudLab = $('hudLab'), pct = $('pct'), bar = $('bar'), sweepEl = $('sweep');
const soundBtn = $('sound'), markBtn = $('mark');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const markerEl = () => marker;
const GLYPHS = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789#%&@$*+=<>/\\?!';
const glyph = () => GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
let fired = false, audio = null, anims = [], timers = [], raf = 0, cells = [], reds = [], phase = 'idle', churn = .04, wave = null;
const later = (fn, ms) => timers.push(setTimeout(fn, ms));
const rnd = (a, b) => a + Math.random() * (b - a);

// build the file: every letter in its own span, words kept together, redacted words marked
function build() {
  cells = []; reds = [];
  body.querySelectorAll('p').forEach(p => {
    p.innerHTML = '';
    const parts = p.dataset.plain.split(/(⟦[^⟧]*⟧)/);
    parts.forEach(part => {
      if (!part) return;
      const red = part.startsWith('⟦');
      const text = red ? part.slice(1, -1) : part;
      const host = red ? p.appendChild(Object.assign(document.createElement('span'), { className: 'seg' })) : p;
      if (red) reds.push(host);
      text.split(/(\s+)/).forEach(w => {
        if (!w) return;
        if (/^\s+$/.test(w)) { host.appendChild(document.createTextNode(' ')); return; }
        const wd = document.createElement('span'); wd.className = 'wd';
        [...w].forEach(ch => {
          const c = document.createElement('span'); c.className = 'c'; c.textContent = glyph();
          wd.appendChild(c); cells.push({ c, ch, done: false, at: 0 });
        });
        host.appendChild(wd);
      });
    });
    p.setAttribute('aria-label', 'Encrypted text');
  });
}
build();

// idle: the cipher churns slowly so it looks alive
function frame(now) {
  for (const cell of cells) {
    if (cell.done) continue;
    if (wave && now >= wave.t0 + cell.at) {
      cell.done = true; cell.c.textContent = cell.ch; cell.c.classList.add('hot');
      setTimeout(() => { cell.c.classList.remove('hot'); cell.c.classList.add('ok'); }, 380);
      if (Math.random() < .25) tick(2400, .012);
      continue;
    }
    if (Math.random() < churn) cell.c.textContent = glyph();
  }
  if (phase === 'search' && Math.random() < .6) tick(rnd(1500, 3500), .01);
  if (wave && cells.every(c => c.done)) { wave = null; finish(); }
  raf = requestAnimationFrame(frame);
}
raf = requestAnimationFrame(frame);

// sound
function tick(f, v) {
  if (!audio) return;
  const t = audio.currentTime, o = audio.createOscillator(), g = audio.createGain();
  o.type = 'square'; o.frequency.value = f;
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0003, t + .02);
  o.connect(g).connect(audio.destination); o.start(t); o.stop(t + .025);
}
function found() {
  if (!audio) return;
  const t = audio.currentTime;
  [660, 990, 1320].forEach((f, i) => { const o = audio.createOscillator(), g = audio.createGain(), tt = t + i * .09; o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(.06, tt); g.gain.exponentialRampToValueAtTime(.0005, tt + .35); o.connect(g).connect(audio.destination); o.start(tt); o.stop(tt + .36); });
}
function stamp() {
  if (!audio) return;
  const t = audio.currentTime, len = Math.floor(audio.sampleRate * .12), b = audio.createBuffer(1, len, audio.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 4);
  const n = audio.createBufferSource(), lp = audio.createBiquadFilter(), g = audio.createGain();
  lp.type = 'lowpass'; lp.frequency.value = 900; g.gain.value = .5;
  n.buffer = b; n.connect(lp).connect(g).connect(audio.destination); n.start(t);
  const o = audio.createOscillator(), og = audio.createGain(); o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(50, t + .12);
  og.gain.setValueAtTime(.25, t); og.gain.exponentialRampToValueAtTime(.001, t + .15); o.connect(og).connect(audio.destination); o.start(t); o.stop(t + .16);
}

function play() {
  if (fired) return;
  fired = true;
  env.done(6500);
  if (reduce) {
    cells.forEach(c => { c.done = true; c.c.textContent = c.ch; c.c.classList.add('ok'); });
    reds.forEach(r => r.classList.add('on'));
    hudLab.textContent = `DECRYPTED · ${reds.length} SEGMENTS REDACTED`; bar.style.width = '100%';
    status.textContent = 'Decrypted'; return;
  }

  // key search: the cipher churns hard and the bar races
  phase = 'search'; churn = .55;
  status.textContent = 'Searching for the key';
  hudLab.textContent = 'KEY SEARCH · CINDER-9 LEGACY';
  let p = 0;
  const step = () => {
    if (!fired || phase !== 'search') return;
    p = Math.min(100, p + rnd(2, 9));
    pct.textContent = Math.floor(p) + '%'; bar.style.width = p + '%';
    if (p < 100) later(step, rnd(40, 120));
    else keyFound();
  };
  later(step, 200);
}

function keyFound() {
  phase = 'found';
  status.textContent = 'Key found';
  hudLab.textContent = 'KEY FOUND · DECRYPTING';
  file.classList.add('found');
  found();
  anims.push(file.animate([{ transform: 'translateX(-3px)' }, { transform: 'translateX(3px)' }, { transform: 'none' }], { duration: 160 }));
  const h = file.offsetHeight;
  anims.push(sweepEl.animate([{ top: '0px', opacity: 1 }, { top: (h - 3) + 'px', opacity: 1, offset: .9 }, { top: (h - 3) + 'px', opacity: 0 }], { duration: 2900, easing: 'linear' }));
  // the wave: each letter lands by how far down and across the file it sits
  const fb = body.getBoundingClientRect();
  cells.forEach(cell => {
    const r = cell.c.getBoundingClientRect();
    cell.at = (r.top - fb.top) / fb.height * 2300 + (r.left - fb.left) / fb.width * 350 + rnd(0, 260);
  });
  churn = .3;
  later(() => { wave = { t0: performance.now() }; status.textContent = 'Decrypting'; }, 150);
  // redactions land just after their words resolve
  reds.forEach((wd, i) => {
    const last = cells.filter(c => wd.contains(c.c)).reduce((m, c) => Math.max(m, c.at), 0);
    later(() => { if (!fired) return; wd.classList.add('on'); stamp(); status.textContent = 'Redacted'; }, 150 + last + 450 + i * 60);
  });
}

function finish() {
  phase = 'done';
  pct.textContent = '';
  later(() => { hudLab.textContent = `DECRYPTED · ${reds.length} SEGMENTS REDACTED`; status.textContent = 'Decrypted. Keep reading'; }, 700);
}

function settle() { timers.forEach(clearTimeout); timers = []; cancelAnimationFrame(raf); }
function reset() {
  cancelAnimationFrame(raf); requestAnimationFrame(() => cancelAnimationFrame(raf));
  fired = false; phase = 'idle'; churn = .04; wave = null;
  timers.forEach(clearTimeout); timers = [];
  anims.forEach(a => a.cancel()); anims = [];
  file.classList.remove('found');
  hudLab.textContent = 'ENCRYPTED · 11.2 KB · CIPHER UNKNOWN'; pct.textContent = ''; bar.style.width = '0';
  build();
  status.textContent = 'Waiting for the reader to reach the marked line';
}


      return { play() { audio = env.audio; play(); }, reset, release: typeof release === 'function' ? release : null, settle: typeof settle === 'function' ? settle : null };
    } });
  }
});
