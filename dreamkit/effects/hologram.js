/* Hologram (Sci-fi). Ported from the DreamKit effects library demo with the engine's port adapter. */
DK.register('hologram', {
  label: "Hologram", genre: "Sci-fi",
  blurb: "The page re-forms as a projection of cyan light; at the line a scan reads the reader and locked lines decrypt.",
  options: [{"key": "text", "label": "Banner text (\\n for a new line)", "type": "text"}],
  create({ spec, marker, endMarker, dk }) {
    dk.font("https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;700&family=IBM+Plex+Mono:wght@400;600&family=Source+Serif+4:ital,opsz,wght@0,8..60,400;1,8..60,400&family=Inter:wght@400;500;600&display=swap");
    dk.style('dkx-hologram', ".dkx-hologram .layer{position:absolute;inset:0;pointer-events:none}\n.dkx-hologram .tint{z-index:3;background:radial-gradient(70% 60% at 50% 50%,rgba(70,220,255,.55),rgba(70,220,255,.15));mix-blend-mode:screen;opacity:0}\n.dkx-hologram .beam{z-index:5;position:absolute;left:0;right:0;top:0;height:2px;background:#e9fdff;opacity:0;\n  box-shadow:0 0 6px 2px #7fe8ff,0 0 26px 8px rgba(60,200,255,.55),0 -40px 60px rgba(60,200,255,.18)}\n.dkx-hologram canvas.dust{position:absolute;inset:0;z-index:6;width:100%;height:100%;pointer-events:none;mix-blend-mode:screen}\n.dkx-hologram .cone{z-index:1;opacity:0;background:linear-gradient(to top,rgba(90,220,255,.32),rgba(90,220,255,.04) 75%,transparent);\n  clip-path:polygon(34% 100%,66% 100%,100% 0,0 0);mix-blend-mode:screen}\n.dkx-hologram .emitter{z-index:4;position:absolute;left:50%;bottom:-14px;width:44%;height:34px;margin-left:-22%;border-radius:50%;opacity:0;\n  background:radial-gradient(closest-side,#effdff,#6fe3ff 45%,rgba(40,170,230,.35) 75%,transparent);box-shadow:0 0 40px 10px rgba(60,200,255,.45)}\n.dkx-hologram .scan{z-index:7;opacity:0;mix-blend-mode:screen;background:repeating-linear-gradient(0deg,rgba(120,230,255,.12) 0 1px,transparent 1px 4px);animation:roll 6s linear infinite}\n.dkx-hologram to{background-position:0 240px}\n.dkx-hologram .head{z-index:9;position:absolute;left:14px;right:14px;top:12px;opacity:0;font:600 11.5px/1.5 'IBM Plex Mono',monospace;letter-spacing:.08em;color:#a8f0ff;\n  text-shadow:0 0 6px rgba(70,210,255,.8);display:flex;gap:10px;align-items:flex-start}\n.dkx-hologram .head .dot{flex:none;width:8px;height:8px;border-radius:50%;margin-top:4px;background:#ff3d6e;box-shadow:0 0 8px #ff3d6e;animation:blink 1.1s steps(2) infinite}\n.dkx-hologram 50%{opacity:.2}\n@keyframes roll{to{background-position:0 240px}}\n@keyframes blink{50%{opacity:.2}}#scroller.holo{background:linear-gradient(180deg,rgba(40,170,220,.10),rgba(40,170,220,.04));color:#8eeaff;\n  text-shadow:0 0 6px rgba(70,210,255,.75),-1px 0 rgba(255,60,160,.28),1px 0 rgba(60,255,255,.4);\n  -webkit-mask-image:linear-gradient(to top,transparent 0,#000 14%,#000 88%,transparent);mask-image:linear-gradient(to top,transparent 0,#000 14%,#000 88%,transparent);\n  outline:1px solid rgba(110,225,255,.35);outline-offset:-1px;transform-origin:50% 100%}\n#scroller.holo .ch{color:#5fd3f5}\n#scroller.holo h2{color:#d8f8ff;text-shadow:0 0 10px rgba(90,220,255,.9),0 0 24px rgba(60,190,255,.5)}\n#scroller .enc{font:600 15px/1.6 'IBM Plex Mono',monospace;letter-spacing:.06em;color:#4fb8d8;opacity:.75;min-height:1.6em}\n#scroller .enc.decoding{color:#e2fbff;opacity:1;text-shadow:0 0 8px #7fe8ff,0 0 20px rgba(80,220,255,.7)}\n#scroller .enc.done{color:#bff4ff;opacity:1}\n#scroller.holo .fx.show{color:#8eeaff;border-color:#8eeaff}\nbody:has(#scroller.holo){background:#020a12}\n#scroller.holo{background-color:#03121e!important}\n.dkx-hologram .head{top:calc(var(--dk-top,58px) + 12px)}\n.dkx-hologram .emitter{bottom:calc(var(--dk-bottom,64px) - 14px)}\n#scroller:not(.holo) .enc{color:#5d7183;opacity:1;text-shadow:none}\n#scroller:not(.holo) .enc.done{color:inherit}\n");
    if (spec.text) marker.dataset.effectText = spec.text;
    if (spec.count) marker.dataset.count = spec.count;
    return dk.port({ cls: 'dkx-hologram', maxMs: 30000, spec, snapshot: false, html: `
    <div class="layer cone" id="cone"></div>
    
    <div class="layer tint" id="tint"></div>
    <div class="beam" id="beam"></div>
    <div class="emitter" id="emitter"></div>
    <canvas class="dust" id="dust" aria-hidden="true"></canvas>
    <div class="layer scan" id="scan"></div>
    <div class="band-i" id="bandI"></div>
    <div class="head" id="head"><span class="dot"></span><pre id="headText"></pre></div>
  `, build(env) {
      const { $, root } = env, stage = root, page = env.scroller, status = { textContent: '' };

const tint = $('tint'), beam = $('beam');
const cone = $('cone'), emitter = $('emitter');
const scan = $('scan'), bandI = $('bandI');
const head = $('head'), headText = $('headText');
const dust = $('dust'), dctx = dust.getContext('2d');
const soundBtn = $('sound'), markBtn = $('mark');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const markerEl = () => marker;
const encs = [...page.querySelectorAll('.enc')];
const GLYPHS = '⌁⌇⎍◇◆▣▤▥▦▧▨▩░▒▓█#%&@$01ΞΔΣΨ';
const TILT = 'perspective(1100px) rotateX(9deg) scale(.9) translateY(-14px)';
const HEADER = 'INCOMING TRANSMISSION\nSOURCE: MERIDIAN SURVEY · RELAY 9\nSENT 11 YEARS, 4 DAYS AGO';
let booted = false, fired = false, live = false, sweeping = false, sweepY = 0;
let audio = null, anims = [], timers = [], raf = 0, W = 0, H = 0, dpr = 1, parts = [], humNodes = null, decode = null;
const later = (fn, ms) => timers.push(setTimeout(fn, ms));
const rnd = (a, b) => a + Math.random() * (b - a);
const glyph = () => GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
const ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

function size() {
  W = stage.clientWidth; H = stage.clientHeight; dpr = Math.min(2, devicePixelRatio || 1);
  dust.width = W * dpr; dust.height = H * dpr; dctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

// locked lines show as scrambled symbols until the scan
function scramble() {
  encs.forEach(p => { p.classList.remove('decoding', 'done'); p.textContent = [...p.dataset.final].map(c => c === ' ' ? ' ' : glyph()).join(''); });
}

function frame(now) {
  dctx.clearRect(0, 0, W, H);
  if (sweeping) for (let i = 0; i < 6; i++) parts.push({ x: rnd(0, W), y: sweepY + rnd(-2, 4), vx: rnd(-10, 10), vy: rnd(-60, -15), life: 0, max: rnd(.5, 1.2), s: rnd(.8, 2) });
  if (live && Math.random() < .5) { const x = W / 2 + rnd(-.17, .17) * W; parts.push({ x, y: H - 6, vx: (x - W / 2) * rnd(.2, .5), vy: rnd(-90, -40), life: 0, max: rnd(1.5, 3), s: rnd(.6, 1.6) }); }
  const dt = 1 / 60;
  parts = parts.filter(p => (p.life += dt) < p.max);
  for (const p of parts) {
    p.x += p.vx * dt; p.y += p.vy * dt;
    dctx.fillStyle = `rgba(150,235,255,${1 - p.life / p.max})`;
    dctx.fillRect(p.x, p.y, p.s, p.s);
  }
  if (live) {
    // the light is never quite steady, with a rare blink out
    const f = Math.random() < .01 ? .2 : rnd(.86, 1);
    page.style.opacity = f.toFixed(2);
    cone.style.opacity = (f * .9).toFixed(2);
    if (Math.random() < .02) page.style.translate = `${rnd(-2, 2).toFixed(1)}px 0`; else if (Math.random() < .2) page.style.translate = '';
  }
  if (decode) {
    let all = true;
    encs.forEach((p, k) => {
      const fin = [...p.dataset.final];
      p.textContent = fin.map((c, i) => {
        if (c === ' ') return ' ';
        if (now >= decode.t0 + k * 900 + decode.at[k][i]) return c;
        all = false; return Math.random() < .35 ? glyph() : p.textContent[i] || glyph();
      }).join('');
      if (now >= decode.t0 + k * 900) p.classList.add('decoding');
    });
    if (Math.random() < .3) tick();
    if (all) { encs.forEach(p => { p.classList.remove('decoding'); p.classList.add('done'); }); decode = null; status.textContent = 'Decrypted. Keep reading'; chime(); }
  }
  raf = requestAnimationFrame(frame);
}

function sweep(dur) {
  return new Promise(done => {
    const t0 = performance.now();
    beam.style.opacity = 1; sweeping = true;
    const step = now => {
      if (!fired) return;
      const k = Math.min(1, (now - t0) / dur);
      sweepY = ease(k) * H;
      beam.style.transform = `translateY(${sweepY}px)`;
      if (k < 1) requestAnimationFrame(step);
      else { sweeping = false; anims.push(beam.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: 'forwards' })); done(); }
    };
    requestAnimationFrame(step);
  });
}

function refreshBand() {
  if (!live) return;
  anims.push(bandI.animate([{ transform: 'translateY(0)', opacity: 1 }, { transform: `translateY(${H + 120}px)`, opacity: 1 }], { duration: rnd(800, 1200), easing: 'linear' }));
  crackle(.1);
  later(refreshBand, rnd(2200, 4200));
}

function typeHead(text, done) {
  let i = 0;
  const go = () => {
    headText.textContent = text.slice(0, ++i) + (i < text.length ? '▌' : '');
    if (text[i - 1] !== ' ' && text[i - 1] !== '\n') beep();
    if (i < text.length) later(go, text[i - 1] === '\n' ? 360 : rnd(28, 60));
    else if (done) done();
  };
  go();
}

// sound
function noiseBuf(sec) { const n = Math.floor(audio.sampleRate * sec), b = audio.createBuffer(1, n, audio.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; return b; }
function sweepTone(sec, f0, f1, v) {
  if (!audio) return;
  const t = audio.currentTime, o = audio.createOscillator(), g = audio.createGain();
  o.type = 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + sec);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + sec * .6); g.gain.linearRampToValueAtTime(0, t + sec);
  o.connect(g).connect(audio.destination); o.start(t); o.stop(t + sec);
}
function startHum() {
  if (!audio || humNodes) return;
  const t = audio.currentTime, o1 = audio.createOscillator(), o2 = audio.createOscillator(), g = audio.createGain(), lfo = audio.createOscillator(), lg = audio.createGain();
  o1.frequency.value = 60; o2.frequency.value = 120.6; o2.type = 'triangle';
  lfo.frequency.value = 3.2; lg.gain.value = .012; lfo.connect(lg).connect(g.gain);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.035, t + 1);
  o1.connect(g); o2.connect(g); g.connect(audio.destination);
  [o1, o2, lfo].forEach(o => o.start(t));
  humNodes = { stop: () => { try { g.gain.setTargetAtTime(0, audio.currentTime, .1); [o1, o2, lfo].forEach(o => o.stop(audio.currentTime + .5)); } catch (e) {} } };
}
function stopHum() { if (humNodes) { humNodes.stop(); humNodes = null; } }
function crackle(v) {
  if (!audio) return;
  const t = audio.currentTime, n = audio.createBufferSource(), hp = audio.createBiquadFilter(), g = audio.createGain();
  n.buffer = noiseBuf(.25); hp.type = 'highpass'; hp.frequency.value = 3000;
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + .25);
  n.connect(hp).connect(g).connect(audio.destination); n.start(t);
}
function chime() {
  if (!audio) return;
  const t = audio.currentTime;
  [880, 1320, 1760, 2640].forEach((f, i) => { const o = audio.createOscillator(), g = audio.createGain(), tt = t + i * .06; o.frequency.value = f; g.gain.setValueAtTime(0, tt); g.gain.linearRampToValueAtTime(.035, tt + .03); g.gain.exponentialRampToValueAtTime(.0005, tt + 1.2); o.connect(g).connect(audio.destination); o.start(tt); o.stop(tt + 1.25); });
}
function beep() {
  if (!audio) return;
  const t = audio.currentTime, o = audio.createOscillator(), g = audio.createGain();
  o.type = 'sine'; o.frequency.value = rnd(2200, 2600);
  g.gain.setValueAtTime(.018, t); g.gain.exponentialRampToValueAtTime(.0005, t + .03);
  o.connect(g).connect(audio.destination); o.start(t); o.stop(t + .035);
}
function tick() {
  if (!audio) return;
  const t = audio.currentTime, o = audio.createOscillator(), g = audio.createGain();
  o.type = 'square'; o.frequency.value = rnd(3000, 4200);
  g.gain.setValueAtTime(.008, t); g.gain.exponentialRampToValueAtTime(.0003, t + .015);
  o.connect(g).connect(audio.destination); o.start(t); o.stop(t + .02);
}

// 1. the page is built out of light as soon as the story comes into view
function boot() {
  if (booted) return;
  booted = true; page.classList.add('holo');
  size(); scramble();
  if (reduce) {
    page.style.opacity = 1; page.style.transform = TILT; cone.style.opacity = .8; emitter.style.opacity = 1; scan.style.opacity = .5;
    head.style.opacity = 1; headText.textContent = HEADER; status.textContent = 'Reading the hologram'; return;
  }
  raf = requestAnimationFrame(frame);
  status.textContent = 'The emitter wakes';
  sweepTone(1.6, 160, 1200, .06); crackle(.08);
  anims.push(emitter.animate([{ opacity: 0, transform: 'scale(.2,.5)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 600, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'forwards' }));
  anims.push(cone.animate([{ opacity: 0 }, { opacity: .9 }], { duration: 700, delay: 250, fill: 'forwards' }));
  // the page grows upward out of the emitter, with a bright build line at its top edge
  page.style.transform = TILT;
  const t0 = performance.now(), dur = 1400;
  page.style.opacity = 1;
  page.style.clipPath = `inset(${H}px 0 0 0)`;
  const grow = now => {
    if (!booted) return;
    const k = Math.min(1, Math.max(0, (now - t0 - 400) / dur)), y = (1 - ease(k)) * H;
    page.style.clipPath = `inset(${y}px 0 0 0)`;
    sweepY = y * .9 + H * .06; beam.style.transform = `translateY(${sweepY}px)`;
    beam.style.opacity = k > 0 && k < 1 ? 1 : 0; sweeping = k > 0 && k < 1;
    if (k < 1) requestAnimationFrame(grow);
    else { page.style.clipPath = ''; sweeping = false; settle(); }
  };
  requestAnimationFrame(grow);
}
function settle() {
  live = true; startHum();
  anims.push(scan.animate([{ opacity: 0 }, { opacity: .55 }], { duration: 800, fill: 'forwards' }));
  later(refreshBand, 900);
  head.style.opacity = 1;
  status.textContent = 'Incoming transmission';
  typeHead(HEADER, () => { if (!fired) status.textContent = 'Reading the hologram'; });
}

// 2. at the marker: the signal surges, a beam reads the reader, and the locked lines decrypt
async function play() { boot(); later(play0, reduce ? 0 : 2800); }
function play0() {
  if (fired) return;
  env.done(15000);
  fired = true;
  const text = (markerEl()?.dataset.effectText || '').replace(/\\n/g, '\n');
  if (reduce) { encs.forEach(p => { p.textContent = p.dataset.final; p.classList.add('done'); }); headText.textContent = text; return; }
  status.textContent = 'The light reads you';
  crackle(.15);
  anims.push(tint.animate([{ opacity: 0 }, { opacity: .55, offset: .15 }, { opacity: .1, offset: .4 }, { opacity: .4, offset: .55 }, { opacity: 0 }], { duration: 700 }));
  [0, 160, 320].forEach(d => later(() => anims.push(bandI.animate([{ transform: 'translateY(0)', opacity: 1 }, { transform: `translateY(${H + 120}px)`, opacity: 1 }], { duration: 420, easing: 'linear' })), d));
  later(async () => {
    if (!fired) return;
    sweepTone(2.4, 300, 900, .05);
    headText.textContent = '';
    typeHead(text);
    await sweep(2400);
    if (!fired) return;
    status.textContent = 'Decrypting';
    const t0 = performance.now();
    decode = { t0, at: encs.map(p => [...p.dataset.final].map((c, i) => i * 38 + rnd(0, 450))) };
  }, 650);
}

function reset() {
  booted = false; fired = false; live = false; sweeping = false; decode = null;
  cancelAnimationFrame(raf); raf = 0;
  timers.forEach(clearTimeout); timers = [];
  anims.forEach(a => a.cancel()); anims = [];
  stopHum();
  page.style.cssText = ''; page.classList.remove('holo');
  beam.style.cssText = ''; parts = []; dctx.clearRect(0, 0, W, H);
  cone.style.opacity = 0; emitter.style.opacity = 0; scan.style.opacity = 0; head.style.opacity = 0; headText.textContent = '';
}

page.style.opacity = 0;

      return { play() { audio = env.audio; play(); }, reset, release: typeof release === 'function' ? release : null, settle: typeof settle === 'function' ? settle : null };
    } });
  }
});
