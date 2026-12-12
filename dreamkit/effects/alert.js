/* System alert (Sci-fi). Ported from the DreamKit effects library demo with the engine's port adapter. */
DK.register('alert', {
  label: "System alert", genre: "Sci-fi",
  blurb: "Red emergency lighting, a klaxon, warning bars and a countdown over the page.",
  options: [{"key": "text", "label": "Banner text (\\n for a new line)", "type": "text"}, {"key": "count", "label": "Countdown from", "values": ["5", "10", "15"]}, {"key": "label", "label": "Under the countdown", "type": "text"}, {"key": "end", "label": "When it hits zero", "type": "text"}],
  create({ spec, marker, endMarker, dk }) {
    dk.font("https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;700&family=IBM+Plex+Mono:wght@400;600;700&family=Source+Serif+4:ital,opsz,wght@0,8..60,400;1,8..60,400&family=Inter:wght@400;500;600&display=swap");
    dk.style('dkx-alert', ".dkx-alert .layer{position:absolute;inset:0;pointer-events:none}\n.dkx-alert /* red emergency light: a steady wash plus a beam sweeping round like a beacon */\n.red{z-index:2;opacity:0;background:rgba(255,20,30,.55);mix-blend-mode:multiply}\n.dkx-alert .beacon{z-index:3;opacity:0;mix-blend-mode:screen;background:conic-gradient(from 0deg at 50% -10%,transparent 0deg,rgba(255,40,40,.55) 18deg,transparent 40deg,transparent 180deg,rgba(255,40,40,.4) 198deg,transparent 220deg);animation:spin 1.2s linear infinite;transform-origin:50% -10%;inset:-60%}\n.dkx-alert to{transform:rotate(360deg)}\n.dkx-alert .pulse{z-index:3;opacity:0;background:radial-gradient(closest-side,transparent 45%,rgba(255,0,20,.7));mix-blend-mode:screen}\n.dkx-alert .bar{position:absolute;left:0;right:0;z-index:5;height:30px;\n  background:repeating-linear-gradient(-45deg,#ffcc00 0 16px,#141414 16px 32px);background-size:45.25px 45.25px;\n  box-shadow:0 0 0 2px #141414,0 0 24px rgba(255,40,40,.6);animation:slide .7s linear infinite paused}\n.dkx-alert .bar.run{animation-play-state:running}\n.dkx-alert to{background-position:45.25px 0}\n.dkx-alert .bar.t{top:0;transform:translateY(-110%)}\n.dkx-alert .bar.b{bottom:0;transform:translateY(110%)}\n.dkx-alert .panel{position:absolute;z-index:6;left:50%;top:50%;width:min(86%,440px);translate:-50% -50%;opacity:0;\n  background:rgba(14,4,6,.92);border:2px solid #ff2a33;box-shadow:0 0 0 1px rgba(255,42,51,.3),0 0 40px rgba(255,30,40,.55),inset 0 0 30px rgba(255,30,40,.25);\n  color:#ffd9da;font:600 13px/1.45 'IBM Plex Mono',monospace;letter-spacing:.06em;text-align:center;padding:16px 18px 18px}\n.dkx-alert .panel .tag{display:inline-block;background:#ff2a33;color:#120203;font-weight:700;letter-spacing:.14em;padding:3px 10px;margin-bottom:10px}\n.dkx-alert .panel .msg{white-space:pre-line;color:#ffb3b6;text-shadow:0 0 8px rgba(255,40,50,.7)}\n.dkx-alert .panel .count{font:700 clamp(40px,9vw,58px)/1 'IBM Plex Mono',monospace;color:#ff3b43;text-shadow:0 0 18px rgba(255,40,50,.9);margin-top:10px;letter-spacing:.04em;display:none}\n.dkx-alert .panel .lbl{display:none;font-size:11px;color:#ff8a8f;margin-top:4px;letter-spacing:.16em}\n.dkx-alert .panel.blink{animation:blink .6s steps(2) infinite}\n.dkx-alert 50%{border-color:#5a0b10;box-shadow:0 0 0 1px rgba(255,42,51,.1),0 0 16px rgba(255,30,40,.3),inset 0 0 20px rgba(255,30,40,.1)}\n.dkx-alert .panel.compact{padding:8px 12px 10px}\n.dkx-alert .panel.compact .tag{margin-bottom:4px;font-size:11px}\n.dkx-alert .panel.compact .msg{display:none}\n.dkx-alert .panel.compact .count,.dkx-alert .panel.compact .lbl{display:block}\n.dkx-alert .panel.compact .count{margin-top:2px;font-size:clamp(30px,7vw,40px)}\n.dkx-alert .panel.sealed{border-color:#ffb000;box-shadow:0 0 30px rgba(255,170,0,.45)}\n.dkx-alert .panel.sealed .tag{background:#ffb000}\n.dkx-alert .panel.sealed .count{color:#ffc23d;text-shadow:0 0 16px rgba(255,180,0,.8);font-size:clamp(22px,5vw,28px)}\n.dkx-alert .flash{z-index:7;opacity:0;background:#ff3a3a}\n@keyframes spin{to{transform:rotate(360deg)}}\n@keyframes slide{to{background-position:45.25px 0}}\n@keyframes blink{50%{border-color:#5a0b10;box-shadow:0 0 0 1px rgba(255,42,51,.1),0 0 16px rgba(255,30,40,.3),inset 0 0 20px rgba(255,30,40,.1)}}.dkx-alert .bar.t{top:var(--dk-top,58px)}.dkx-alert .bar.b{bottom:var(--dk-bottom,64px)}");
    if (spec.text) marker.dataset.effectText = spec.text;
    if (spec.count) marker.dataset.count = spec.count;
    return dk.port({ cls: 'dkx-alert', maxMs: 26000, spec, snapshot: false, html: `
    
    <div class="layer red" id="red"></div>
    <div class="layer beacon" id="beacon"></div>
    <div class="layer pulse" id="pulse"></div>
    <div class="bar t" id="barT"></div>
    <div class="bar b" id="barB"></div>
    <div class="panel" id="panel" role="alert">
      <div class="tag" id="tag">⚠ WARNING</div>
      <div class="msg" id="msg"></div>
      <div class="count" id="count">00:10</div>
      <div class="lbl" id="lbl">BULKHEADS SEAL IN</div>
    </div>
    <div class="layer flash" id="flash"></div>
  `, build(env) {
      const { $, root } = env, stage = root, page = env.scroller, status = { textContent: '' };

const red = $('red'), beacon = $('beacon'), pulse = $('pulse');
const barT = $('barT'), barB = $('barB');
const panel = $('panel'), tag = $('tag'), msg = $('msg');
const count = $('count'), lbl = $('lbl'), flash = $('flash');
const soundBtn = $('sound'), markBtn = $('mark');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const markerEl = () => marker;
let fired = false, audio = null, anims = [], timers = [], klaxon = null;
const later = (fn, ms) => timers.push(setTimeout(fn, ms));
const fmt = n => '00:' + String(n).padStart(2, '0');

function shake(px, ms) {
  anims.push(env.shake(Array.from({ length: 6 }, (_, i) => ({ transform: `translate(${((Math.random() * 2 - 1) * px * (1 - i / 6)).toFixed(1)}px,${((Math.random() * 2 - 1) * px * .6 * (1 - i / 6)).toFixed(1)}px)` })).concat({ transform: 'none' }), { duration: ms }));
}

// sound
function startKlaxon(period) {
  if (!audio) return;
  stopKlaxon();
  const o = audio.createOscillator(), g = audio.createGain(), lp = audio.createBiquadFilter();
  o.type = 'sawtooth'; lp.type = 'lowpass'; lp.frequency.value = 1800;
  const t = audio.currentTime;
  for (let i = 0; i < 40; i++) {
    const s = t + i * period;
    o.frequency.setValueAtTime(620, s); o.frequency.linearRampToValueAtTime(880, s + period * .45);
    o.frequency.setValueAtTime(880, s + period * .5); o.frequency.linearRampToValueAtTime(620, s + period * .95);
  }
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.06, t + .1);
  o.connect(lp).connect(g).connect(audio.destination); o.start(t);
  klaxon = { o, g };
}
function stopKlaxon() {
  if (!klaxon || !audio) { klaxon = null; return; }
  try { klaxon.g.gain.setTargetAtTime(0, audio.currentTime, .05); klaxon.o.stop(audio.currentTime + .4); } catch (e) {}
  klaxon = null;
}
function beep(f, len, v) {
  if (!audio) return;
  const t = audio.currentTime, o = audio.createOscillator(), g = audio.createGain();
  o.type = 'square'; o.frequency.value = f;
  g.gain.setValueAtTime(v, t); g.gain.setValueAtTime(0, t + len);
  o.connect(g).connect(audio.destination); o.start(t); o.stop(t + len + .01);
}
function slam(v) {
  if (!audio) return;
  const t = audio.currentTime, o = audio.createOscillator(), g = audio.createGain();
  o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(28, t + .7);
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + .8);
  o.connect(g).connect(audio.destination); o.start(t); o.stop(t + .82);
  const n = audio.createBufferSource(), len = Math.floor(audio.sampleRate * .35), b = audio.createBuffer(1, len, audio.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
  const lp = audio.createBiquadFilter(), ng = audio.createGain(); lp.type = 'lowpass'; lp.frequency.value = 1400; ng.gain.value = v * .9;
  n.buffer = b; n.connect(lp).connect(ng).connect(audio.destination); n.start(t);
}

function play() {
  if (fired) return;
  fired = true;
  lbl.textContent = env.spec.label || 'BULKHEADS SEAL IN';
  env.done(Math.max(3, parseInt(env.spec.count || '10', 10)) * 1000 + 5200);
  const m = markerEl();
  const text = (m?.dataset.effectText || 'WARNING').replace(/\\n/g, '\n');
  const total = Math.max(3, parseInt(m?.dataset.count || '10', 10));
  msg.textContent = text;
  count.textContent = fmt(total);
  if (reduce) {
    red.style.opacity = .55; panel.style.opacity = 1; panel.classList.add('compact', 'sealed');
    panel.style.top = 'calc(var(--dk-top, 58px) + 44px)'; panel.style.translate = '-50% 0';
    tag.textContent = 'SEALED'; count.textContent = env.spec.end || 'BULKHEADS SEALED'; lbl.textContent = text.split('\n')[0];
    status.textContent = 'Alert'; return;
  }

  // lights cut, then red
  status.textContent = 'Power drop';
  page.style.filter = 'brightness(.35)';
  slam(.25);
  later(() => {
    page.style.filter = 'brightness(.8) saturate(.6)';
    anims.push(red.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180, fill: 'forwards' }));
    anims.push(beacon.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, fill: 'forwards' }));
    anims.push(pulse.animate([{ opacity: 0 }, { opacity: .9 }, { opacity: .15 }], { duration: 1200, iterations: Infinity, easing: 'ease-in-out' }));
    startKlaxon(1.2);
    status.textContent = 'Alert';
  }, 220);

  // hazard bars slam down
  later(() => {
    [barT, barB].forEach(b => { b.classList.add('run'); anims.push(b.animate([{ transform: getComputedStyle(b).transform }, { transform: 'translateY(0)' }], { duration: 260, easing: 'cubic-bezier(.5,0,.75,0)', fill: 'forwards' })); });
    later(() => { slam(.35); shake(6, 260); }, 260);
  }, 400);

  // warning crashes into the middle
  later(() => {
    panel.classList.add('blink');
    anims.push(panel.animate([{ opacity: 0, transform: 'scale(1.6)' }, { opacity: 1, transform: 'scale(.96)', offset: .7 }, { opacity: 1, transform: 'scale(1)' }], { duration: 300, easing: 'ease-in', fill: 'forwards' }));
    later(() => { slam(.45); shake(10, 360); anims.push(flash.animate([{ opacity: .45 }, { opacity: 0 }], { duration: 300 })); }, 210);
    status.textContent = text.split('\n')[0];
  }, 900);

  // the warning shrinks up out of the way and becomes a countdown
  later(() => {
    const before = panel.getBoundingClientRect();
    panel.classList.remove('blink'); panel.classList.add('compact');
    panel.style.top = 'calc(var(--dk-top, 58px) + 44px)'; panel.style.translate = '-50% 0';
    const after = panel.getBoundingClientRect();
    anims.push(panel.animate([
      { transform: `translate(${before.left - after.left}px,${before.top - after.top}px) scale(${before.width / after.width},${before.height / after.height})`, transformOrigin: 'top left' },
      { transform: 'none', transformOrigin: 'top left' }
    ], { duration: 450, easing: 'cubic-bezier(.2,.8,.2,1)' }));
    page.style.overflowY = '';
    status.textContent = 'Countdown';
    for (let s = total; s >= 0; s--) {
      later(() => tick(s, total), (total - s) * 1000 + 300);
    }
  }, 2900);
}

function tick(s, total) {
  if (!fired) return;
  count.textContent = fmt(s);
  if (s > 0) {
    const urgent = s <= 3;
    anims.push(count.animate([{ transform: 'scale(1.25)', color: '#fff' }, { transform: 'scale(1)' }], { duration: 300, easing: 'ease-out' }));
    beep(urgent ? 1320 : 990, urgent ? .14 : .08, urgent ? .07 : .045);
    if (urgent) { later(() => beep(1320, .1, .06), 330); later(() => beep(1320, .1, .06), 660); panel.classList.add('blink'); }
    shake(urgent ? 4 : 2, 200);
    if (s === 3) startKlaxon(.6);
    return;
  }
  // zero: the bulkheads seal
  stopKlaxon();
  slam(.7);
  shake(16, 600);
  anims.push(flash.animate([{ opacity: .8 }, { opacity: 0 }], { duration: 500, easing: 'ease-out' }));
  panel.classList.remove('blink'); panel.classList.add('sealed');
  tag.textContent = 'SEALED';
  count.textContent = env.spec.end || 'BULKHEADS SEALED';
  lbl.textContent = env.spec.after_end || 'DOORS LOCKED';
  status.textContent = 'Sealed';
  beacon.getAnimations().forEach(a => a.cancel());
  anims.push(beacon.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 800, fill: 'forwards' }));
  pulse.getAnimations().forEach(a => a.cancel());
  anims.push(pulse.animate([{ opacity: .9 }, { opacity: .25 }], { duration: 1200, fill: 'forwards' }));
  anims.push(red.animate([{ opacity: 1 }, { opacity: .55 }], { duration: 1800, fill: 'forwards' }));
  later(() => {
    [barT, barB].forEach((b, i) => { b.classList.remove('run'); anims.push(b.animate([{ transform: 'translateY(0)' }, { transform: `translateY(${i ? 110 : -110}%)` }], { duration: 500, easing: 'ease-in', fill: 'forwards' })); });
    status.textContent = 'Emergency lighting. Keep reading';
  }, 1600);
  later(() => anims.push(panel.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-12px)' }], { duration: 700, easing: 'ease-in', fill: 'forwards' })), 3600);
}

function reset() {
  fired = false;
  stopKlaxon();
  timers.forEach(clearTimeout); timers = [];
  anims.forEach(a => a.cancel()); anims = [];
  [red, beacon, pulse, panel, count].forEach(el => el.getAnimations().forEach(a => a.cancel()));
  page.style.filter = ''; page.style.overflowY = '';
  [barT, barB].forEach(b => b.classList.remove('run'));
  panel.className = 'panel'; panel.style.top = ''; panel.style.translate = '';
  tag.textContent = '⚠ WARNING'; lbl.textContent = env.spec.label || 'BULKHEADS SEAL IN'; msg.textContent = '';
  red.style.opacity = '';
  status.textContent = 'Waiting for the reader to reach the marked line';
}


      return { play() { audio = env.audio; play(); }, reset, release: typeof release === 'function' ? release : null, settle: typeof settle === 'function' ? settle : null };
    } });
  }
});
