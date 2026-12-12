/* Memory fade (Drama). Ported from the DreamKit effects library demo with the engine's port adapter. */
DK.register('memory', {
  label: "Memory fade", genre: "Drama",
  blurb: "The page drifts into a memory: warm sepia, film grain and a light leak, then ripples back to the present.",
  options: [{"key": "until", "label": "Back to the present at", "type": "phrase"}],
  create({ spec, marker, endMarker, dk }) {
    dk.font("https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;700&family=IBM+Plex+Mono:wght@500&family=Source+Serif+4:ital,opsz,wght@0,8..60,400;1,8..60,400&family=Inter:wght@400;500;600&display=swap");
    dk.style('dkx-memory', ".dkx-memory .haze{position:absolute;inset:0;z-index:2;pointer-events:none;opacity:0;\n  -webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px);\n  -webkit-mask-image:radial-gradient(70% 62% at 50% 50%,transparent 45%,#000 100%);mask-image:radial-gradient(70% 62% at 50% 50%,transparent 45%,#000 100%)}\n.dkx-memory .vignette{position:absolute;inset:0;z-index:3;pointer-events:none;opacity:0;background:radial-gradient(75% 65% at 50% 50%,transparent 50%,rgba(70,40,10,.38) 100%)}\n.dkx-memory .leak{position:absolute;z-index:4;pointer-events:none;opacity:0;width:70%;height:70%;border-radius:50%;mix-blend-mode:screen;filter:blur(30px);\n  background:radial-gradient(closest-side,rgba(255,150,60,.55),rgba(255,90,40,.25) 55%,transparent)}\n.dkx-memory canvas.grain{position:absolute;inset:0;z-index:5;width:100%;height:100%;pointer-events:none;opacity:0;mix-blend-mode:multiply}\n#scroller .tag{color:#2a6f97}");
    if (spec.text) marker.dataset.effectText = spec.text;
    if (spec.count) marker.dataset.count = spec.count;
    for (const [k, v] of Object.entries(spec)) if (!['effect', 'after', 'until', 'text', 'count'].includes(k) && typeof v === 'string') marker.dataset[k] = v;
    return dk.port({ cls: 'dkx-memory', maxMs: 120000, spec, snapshot: false, html: `
    
    <div class="haze" id="haze"></div>
    <div class="vignette" id="vignette"></div>
    <div class="leak" id="leak"></div>
    <canvas class="grain" id="grain" aria-hidden="true"></canvas>
  <svg width="0" height="0" style="position:absolute" aria-hidden="true">
  <filter id="ripple" x="-5%" y="-5%" width="110%" height="110%">
    <feTurbulence type="fractalNoise" baseFrequency="0.0005 0.045" numOctaves="1" seed="3" result="n"/>
    <feOffset id="rippleRoll" in="n" dx="0" dy="0" result="nr"/>
    <feDisplacementMap id="rippleAmt" in="SourceGraphic" in2="nr" scale="0" xChannelSelector="R" yChannelSelector="B"/>
  </filter>
</svg>`, build(env) {
      const { $, root } = env, stage = root, page = env.scroller, status = { textContent: '' };

const haze = $('haze'), vignette = $('vignette'), leak = $('leak');
const grain = $('grain'), gctx = grain.getContext('2d');
const roll = $('rippleRoll'), amt = $('rippleAmt');
const soundBtn = $('sound'), markBtn = $('mark');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

let state = 'present', audio = null, anims = [], timers = [], raf = 0, mix = 0, target = 0, ripple = 0, rippleT = 0, lastGrain = 0, hum = null;
const later = (fn, ms) => timers.push(setTimeout(fn, ms));
const rnd = (a, b) => a + Math.random() * (b - a);

// one value, 0 for the present and 1 for the memory, drives the look; ripple runs during each crossing
function look() {
  const k = mix;
  page.style.filter = `${ripple > .01 ? 'url(#ripple) ' : ''}saturate(${1 - .75 * k}) sepia(${.85 * k}) contrast(${1 - .08 * k}) brightness(${1 + .03 * k})`;
  haze.style.opacity = k; vignette.style.opacity = k;
}
grain.width = 160; grain.height = 200;
function drawGrain() {
  const img = gctx.createImageData(160, 200);
  for (let i = 0; i < img.data.length; i += 4) { const v = 150 + Math.random() * 105; img.data[i] = v; img.data[i + 1] = v * .96; img.data[i + 2] = v * .9; img.data[i + 3] = 255; }
  gctx.putImageData(img, 0, 0);
  // a scratch now and then
  if (Math.random() < .25) { gctx.fillStyle = 'rgba(60,40,20,.5)'; gctx.fillRect(Math.random() * 160, 0, .6, 200); }
}

function frame(now) {
  // ease the mix toward its target over about 2.5 s
  const before = mix;
  mix += (target - mix) * .035;
  if (Math.abs(target - mix) < .002) mix = target;
  // ripple swells and dies during a crossing
  if (rippleT) {
    const e = (now - rippleT) / 2400;
    ripple = e >= 1 ? 0 : Math.sin(Math.min(1, e) * Math.PI);
    if (e >= 1) rippleT = 0;
    amt.setAttribute('scale', (16 * ripple).toFixed(2));
    roll.setAttribute('dy', ((now / 25) % 400).toFixed(1));
  }
  look();
  // grain flickers at film speed while in the memory
  if (mix > .01 && now - lastGrain > 80) { drawGrain(); lastGrain = now; grain.style.opacity = (mix * rnd(.18, .26)).toFixed(3); }
  if (mix <= .01) grain.style.opacity = 0;
  if (mix !== target || rippleT || mix > 0) raf = requestAnimationFrame(frame); else raf = 0;
}
function run() { if (!raf) raf = requestAnimationFrame(frame); }

// warm light leak drifting along one edge
function startLeak() {
  const side = Math.random() < .5;
  leak.style.left = side ? '-30%' : '60%'; leak.style.top = '-20%';
  anims.push(leak.animate([
    { opacity: 0, transform: 'translate(0,0) scale(.8)' },
    { opacity: .85, transform: `translate(${side ? 30 : -30}px,120px) scale(1)`, offset: .3 },
    { opacity: .45, transform: `translate(${side ? 10 : -10}px,260px) scale(1.15)`, offset: .7 },
    { opacity: 0, transform: `translate(${side ? -20 : 20}px,400px) scale(.9)` }
  ], { duration: 9000, easing: 'ease-in-out' }));
  later(() => { if (state === 'memory') startLeak(); }, rnd(7000, 9500));
}

// sound: a soft projector whir and a warm pad while remembering
function startHum() {
  if (!audio || hum) return;
  const t = audio.currentTime, g = audio.createGain();
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.05, t + 2.5);
  const oscs = [196, 246.9, 293.7].map(f => { const o = audio.createOscillator(); o.type = 'sine'; o.frequency.value = f; o.detune.value = rnd(-6, 6); o.connect(g); o.start(t); return o; });
  const n = audio.createBufferSource(), len = audio.sampleRate * 2, b = audio.createBuffer(1, len, audio.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (.5 + .5 * Math.sin(i / audio.sampleRate * Math.PI * 2 * 24));
  const bp = audio.createBiquadFilter(), ng = audio.createGain(); bp.type = 'bandpass'; bp.frequency.value = 1800; bp.Q.value = 1; ng.gain.value = .25;
  n.buffer = b; n.loop = true; n.connect(bp).connect(ng).connect(g); n.start(t);
  g.connect(audio.destination);
  hum = { stop: () => { try { g.gain.setTargetAtTime(0, audio.currentTime, .6); oscs.forEach(o => o.stop(audio.currentTime + 3)); n.stop(audio.currentTime + 3); } catch (e) {} } };
}
function stopHum() { if (hum) { hum.stop(); hum = null; } }

function enter() {
  if (state !== 'present') return;
  state = 'memory';
  status.textContent = 'Remembering';
  if (reduce) { mix = target = 1; look(); haze.style.opacity = 1; grain.style.opacity = 0; return; }
  target = 1; rippleT = performance.now(); run();
  later(startLeak, 1200);
  startHum();
}
function exit() {
  if (state !== 'memory') return;
  state = 'returned';
  status.textContent = 'Back in the present';
  if (reduce) { mix = target = 0; look(); return; }
  target = 0; rippleT = performance.now(); run();
  anims.push(leak.animate([{ opacity: getComputedStyle(leak).opacity }, { opacity: 0 }], { duration: 800, fill: 'forwards' }));
  stopHum();
  later(() => { status.textContent = 'Keep reading'; }, 2600);
}

function reset() {
  state = 'present'; mix = target = 0; ripple = 0; rippleT = 0;
  cancelAnimationFrame(raf); raf = 0;
  timers.forEach(clearTimeout); timers = [];
  anims.forEach(a => a.cancel()); anims = [];
  stopHum();
  page.style.filter = ''; haze.style.opacity = 0; vignette.style.opacity = 0; grain.style.opacity = 0; leak.style.opacity = 0;
  amt.setAttribute('scale', 0);
  status.textContent = 'Waiting for the reader to reach the marked line';
}


function play() { enter(); if (!env.spec.until) later(() => { exit(); env.done(3200); }, 16000); }
function release() { exit(); env.done(3200); }

      return { play() { audio = env.audio; play(); }, reset, release: typeof release === 'function' ? release : null, settle: typeof settle === 'function' ? settle : null };
    } });
  }
});
