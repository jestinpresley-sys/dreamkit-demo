/* Heartbeat (Any genre). Ported from the DreamKit effects library demo with the engine's port adapter. */
DK.register('heartbeat', {
  label: "Heartbeat", genre: "Any genre",
  blurb: "A heartbeat thumps at the edges of the page and quickens as the reader nears the moment, then stops dead.",
  options: [{"key": "until", "label": "Stops at", "type": "phrase"}],
  create({ spec, marker, endMarker, dk }) {
    dk.font("https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;700&family=IBM+Plex+Mono:wght@500&family=Source+Serif+4:ital,opsz,wght@0,8..60,400;1,8..60,400&family=Inter:wght@400;500;600&display=swap");
    dk.style('dkx-heartbeat', ".dkx-heartbeat .edge{position:absolute;inset:0;z-index:2;pointer-events:none;opacity:0;background:radial-gradient(var(--rx,95%) var(--ry,85%) at 50% 50%,transparent 55%,rgba(150,10,30,.55) 100%);mix-blend-mode:multiply}\n.dkx-heartbeat .close{position:absolute;inset:0;z-index:2;pointer-events:none;opacity:0;background:radial-gradient(70% 60% at 50% 50%,transparent 45%,rgba(20,8,10,.6) 100%)}\n.dkx-heartbeat .hush{position:absolute;inset:0;z-index:3;pointer-events:none;opacity:0;background:#fff}\n.dkx-heartbeat .meter{position:absolute;z-index:4;right:12px;top:12px;display:flex;align-items:center;gap:6px;padding:5px 10px;border-radius:999px;background:rgba(20,10,12,.78);color:#ffd9de;font:600 12px/1 'IBM Plex Mono',monospace;opacity:0;transition:opacity .6s}\n.dkx-heartbeat .meter svg{width:14px;height:14px}\n.dkx-heartbeat .meter{top:calc(var(--dk-top,58px) + 12px)}");
    if (spec.text) marker.dataset.effectText = spec.text;
    if (spec.count) marker.dataset.count = spec.count;
    for (const [k, v] of Object.entries(spec)) if (!['effect', 'after', 'until', 'text', 'count'].includes(k) && typeof v === 'string') marker.dataset[k] = v;
    return dk.port({ cls: 'dkx-heartbeat', maxMs: 120000, spec, snapshot: false, html: `
    
    <div class="edge" id="edge"></div>
    <div class="close" id="close"></div>
    <div class="hush" id="hush"></div>
    <div class="meter" id="meter"><svg viewBox="0 0 24 24" fill="#ff5a70"><path d="M12 21s-7.5-4.6-9.6-9.2C.8 8.3 3 4.5 6.7 4.5c2.1 0 3.6 1.2 5.3 3.1 1.7-1.9 3.2-3.1 5.3-3.1 3.7 0 5.9 3.8 4.3 7.3C19.5 16.4 12 21 12 21z"/></svg><span id="bpm">62</span></div>
  `, build(env) {
      const { $, root } = env, stage = root, page = env.scroller, status = { textContent: '' };

const edge = $('edge'), close = $('close'), hush = $('hush');
const meter = $('meter'), bpmEl = $('bpm');
const soundBtn = $('sound'), markBtn = $('mark');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mStart = marker, mPeak = endMarker || marker;
let state = 'idle', audio = null, anims = [], timers = [], raf = 0, nextBeat = 0, p = 0;
const later = (fn, ms) => timers.push(setTimeout(fn, ms));

// how far the reader has come from the start line to the big line, 0 to 1
function progress() {
  const pr = page.getBoundingClientRect();
  const y = el => el.getBoundingClientRect().top - pr.top + page.scrollTop;
  const a = y(mStart) - page.clientHeight * .65, b = y(mPeak) - page.clientHeight * .65;
  return Math.max(0, Math.min(1, (page.scrollTop - a) / Math.max(1, b - a)));
}

// sound: a low, felt thump, two per beat
function thump(v, delay = 0) {
  if (!audio) return;
  const t = audio.currentTime + delay, o = audio.createOscillator(), g = audio.createGain(), lp = audio.createBiquadFilter();
  o.type = 'sine'; o.frequency.setValueAtTime(70, t); o.frequency.exponentialRampToValueAtTime(38, t + .12);
  lp.type = 'lowpass'; lp.frequency.value = 200;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .012); g.gain.exponentialRampToValueAtTime(.001, t + .2);
  o.connect(lp).connect(g).connect(audio.destination); o.start(t); o.stop(t + .22);
}
function breath() {
  if (!audio) return;
  const t = audio.currentTime, len = Math.floor(audio.sampleRate * 2.2), b = audio.createBuffer(1, len, audio.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.sin(i / len * Math.PI);
  const n = audio.createBufferSource(), bp = audio.createBiquadFilter(), g = audio.createGain();
  bp.type = 'bandpass'; bp.frequency.value = 700; bp.Q.value = .6; g.gain.value = .18;
  n.buffer = b; n.connect(bp).connect(g).connect(audio.destination); n.start(t);
}

// one beat: lub-dub
function beat(k) {
  const s1 = 1 + .006 + .012 * k, s2 = 1 + .003 + .006 * k, dur = Math.max(320, 620 - 300 * k);
  anims.push(page.animate([
    { transform: 'scale(1)' }, { transform: `scale(${s1})`, offset: .12 }, { transform: 'scale(1)', offset: .3 },
    { transform: `scale(${s2})`, offset: .42 }, { transform: 'scale(1)', offset: .62 }, { transform: 'scale(1)' }
  ], { duration: dur, easing: 'ease-out' }));
  const lo = .15 + .35 * k, hi = .55 + .45 * k;
  anims.push(edge.animate([
    { opacity: lo }, { opacity: hi, offset: .12 }, { opacity: lo + .1, offset: .3 }, { opacity: hi * .8, offset: .42 }, { opacity: lo, offset: .7 }, { opacity: lo }
  ], { duration: dur, easing: 'ease-out' }));
  anims.push(meter.querySelector('svg').animate([{ transform: 'scale(1)' }, { transform: 'scale(1.35)', offset: .12 }, { transform: 'scale(1)', offset: .3 }, { transform: 'scale(1.18)', offset: .42 }, { transform: 'scale(1)' }], { duration: dur }));
  thump(.5 + .4 * k); thump(.3 + .3 * k, dur * .3 / 1000);
  if (audio && navigator.vibrate) { try { navigator.vibrate([25, dur * .18, 18]); } catch (e) {} }
}

function loop(now) {
  if (state !== 'beating') return;
  p = progress();
  const bpm = 62 + 88 * Math.pow(p, 1.3);
  bpmEl.textContent = Math.round(bpm);
  edge.style.opacity = (.15 + .35 * p).toFixed(3);
  close.style.opacity = (.0 + .85 * Math.pow(p, 1.5)).toFixed(3);
  edge.style.setProperty('--rx', (95 - 25 * p) + '%'); edge.style.setProperty('--ry', (85 - 20 * p) + '%');
  if (now >= nextBeat) { beat(p); nextBeat = now + 60000 / bpm; }
  raf = requestAnimationFrame(loop);
}

function start() {
  if (state !== 'idle') return;
  state = 'beating';
  status.textContent = 'Her heart is pounding';
  meter.style.opacity = 1;
  if (reduce) { edge.style.opacity = .3; return; }
  nextBeat = performance.now() + 200;
  raf = requestAnimationFrame(loop);
}

function peak() {
  if (state !== 'beating') { if (state === 'idle') { state = 'beating'; meter.style.opacity = 1; } else return; }
  state = 'stopped';
  cancelAnimationFrame(raf); raf = 0;
  anims.forEach(a => a.cancel()); anims = [];
  status.textContent = 'Stopped';
  bpmEl.textContent = '—';
  if (reduce) { edge.style.opacity = 0; close.style.opacity = 0; meter.style.opacity = 0; return; }
  // the heart stops: hold still, everything goes quiet, the edges brighten
  edge.style.opacity = .9; close.style.opacity = .9;
  later(() => {
    anims.push(hush.animate([{ opacity: 0 }, { opacity: .5, offset: .4 }, { opacity: 0 }], { duration: 1400, easing: 'ease-in-out' }));
    anims.push(edge.animate([{ opacity: .9 }, { opacity: 0 }], { duration: 1200, fill: 'forwards' }));
  }, 900);
  // and breathe out
  later(() => {
    breath();
    status.textContent = 'Breathe';
    anims.push(close.animate([{ opacity: .9 }, { opacity: 0 }], { duration: 2200, easing: 'ease-out', fill: 'forwards' }));
    anims.push(page.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.012)', offset: .45 }, { transform: 'scale(1)' }], { duration: 2200, easing: 'ease-in-out' }));
    meter.style.opacity = 0;
  }, 1700);
  later(() => { status.textContent = 'Keep reading'; }, 4000);
}

function reset() {
  state = 'idle'; p = 0;
  cancelAnimationFrame(raf); raf = 0;
  timers.forEach(clearTimeout); timers = [];
  anims.forEach(a => a.cancel()); anims = [];
  edge.style.opacity = 0; close.style.opacity = 0; meter.style.opacity = 0; bpmEl.textContent = '62';
  if (navigator.vibrate) { try { navigator.vibrate(0); } catch (e) {} }
  status.textContent = 'Waiting for the reader to reach the marked line';
}


let t0 = 0, ended = false;
function play() { t0 = performance.now(); start(); if (!endMarker) later(release, 12000); }
function release() { if (ended) return; ended = true; later(() => { peak(); env.done(4600); }, Math.max(0, 7000 - (performance.now() - t0))); }

      return { play() { audio = env.audio; play(); }, reset, release: typeof release === 'function' ? release : null, settle: typeof settle === 'function' ? settle : null };
    } });
  }
});
