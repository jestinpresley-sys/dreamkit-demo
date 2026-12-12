/* Record scratch (Comedy). Ported from the DreamKit effects library demo with the engine's port adapter. */
DK.register('scratch', {
  label: "Record scratch", genre: "Comedy",
  blurb: "Music, a needle scratch, and a freeze frame on the awkward line with a sitcom caption.",
  options: [{"key": "text", "label": "Caption (split lines with |)", "type": "text"}],
  create({ spec, marker, endMarker, dk }) {
    dk.font("https://fonts.googleapis.com/css2?family=Caveat:wght@700&family=Space+Grotesk:wght@500;700&family=IBM+Plex+Mono:wght@500&family=Source+Serif+4:ital,opsz,wght@0,8..60,400;1,8..60,400&family=Inter:wght@400;500;600;700&display=swap");
    dk.style('dkx-scratch', ".dkx-scratch /* the \"now playing\" chip with a spinning record */\n.np{position:absolute;z-index:4;top:12px;right:12px;display:flex;align-items:center;gap:8px;padding:6px 12px 6px 6px;border-radius:999px;background:rgba(30,22,16,.86);color:#f4ece0;font:600 12.5px/1 Inter,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.2)}\n.dkx-scratch .np .rec{width:26px;height:26px;border-radius:50%;flex:none;\n  background:radial-gradient(circle,#e04a3a 0 22%,#111 23% 26%,transparent 27%),repeating-radial-gradient(circle,#191919 0 1.5px,#262626 1.5px 3px);\n  box-shadow:inset 0 0 0 1px #000}\n.dkx-scratch .np .rec::after{content:\"\";display:block;width:100%;height:100%;border-radius:50%;background:linear-gradient(120deg,transparent 40%,rgba(255,255,255,.25) 50%,transparent 60%)}\n.dkx-scratch .np .bars{display:flex;gap:2px;align-items:flex-end;height:12px}\n.dkx-scratch .np .bars i{width:3px;background:#f4ece0;border-radius:1px;animation:eq .9s ease-in-out infinite}\n.dkx-scratch .np .bars i:nth-child(2){animation-delay:-.3s}\n.dkx-scratch .np .bars i:nth-child(3){animation-delay:-.6s}\n.dkx-scratch 0%,.dkx-scratch 100%{height:3px}\n\n.dkx-scratch .np.stopped .bars i{animation-play-state:paused;height:3px}\n.dkx-scratch .np .lbl b{color:#ffcf5a}\n.dkx-scratch .tint{position:absolute;inset:0;z-index:2;pointer-events:none;opacity:0;background:radial-gradient(80% 70% at 50% 50%,rgba(140,180,210,.12),rgba(40,60,80,.35));mix-blend-mode:multiply}\n.dkx-scratch .frame{position:absolute;inset:0;z-index:3;pointer-events:none;opacity:0;box-shadow:inset 0 0 0 10px #fff,inset 0 0 0 12px rgba(0,0,0,.15)}\n.dkx-scratch .cap{position:absolute;z-index:5;left:14px;max-width:min(80%,360px);opacity:0;pointer-events:none}\n.dkx-scratch .cap .card{background:#ffd600;color:#111;font:800 clamp(15px,3.6vw,18px)/1.3 Inter,sans-serif;padding:10px 14px 11px;box-shadow:4px 4px 0 #111;border:2px solid #111;transform:rotate(-1.5deg)}\n.dkx-scratch .cap .card small{display:block;font:700 11px/1 'IBM Plex Mono',monospace;letter-spacing:.12em;margin-bottom:6px;opacity:.7}\n.dkx-scratch .cap svg{position:absolute;overflow:visible}\n.dkx-scratch .cap svg path{fill:none;stroke:#111;stroke-width:3;stroke-linecap:round;stroke-linejoin:round}\n.dkx-scratch .flash{position:absolute;inset:0;z-index:6;pointer-events:none;opacity:0;background:#fff}\n@keyframes eq{0%,100%{height:3px}50%{height:12px}}\n@keyframes eq{0%,100%{height:3px}50%{height:12px}}#scroller .line{transition:background-color .2s}\n#scroller.frozen .line{background:rgba(255,214,0,.35);box-shadow:0 0 0 3px rgba(255,214,0,.35)}.dkx-scratch .np{top:calc(var(--dk-top,58px) + 34px)}");
    if (spec.text) marker.dataset.effectText = spec.text;
    if (spec.count) marker.dataset.count = spec.count;
    for (const [k, v] of Object.entries(spec)) if (!['effect', 'after', 'until', 'text', 'count'].includes(k) && typeof v === 'string') marker.dataset[k] = v;
    return dk.port({ cls: 'dkx-scratch', maxMs: 16000, spec, snapshot: false, html: `
    
    <div class="tint" id="tint"></div>
    <div class="frame" id="frame"></div>
    <div class="np" id="np"><span class="rec" id="rec"></span><span class="bars"><i></i><i></i><i></i></span><span class="lbl">Now playing · <b>Slow Dance No. 3</b></span></div>
    <div class="cap" id="cap" aria-live="polite"></div>
    <div class="flash" id="flash"></div>
  `, build(env) {
      const { $, root } = env, stage = root, page = env.scroller, status = { textContent: '' };

const tint = $('tint'), frameEl = $('frame'), flash = $('flash');
const np = $('np'), rec = $('rec'), cap = $('cap');
const soundBtn = $('sound'), markBtn = $('mark');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const markerEl = () => marker;
let fired = false, audio = null, anims = [], timers = [], spin = null, music = null;
const later = (fn, ms) => timers.push(setTimeout(fn, ms));

// the record spins all the time; its playback rate is the record speed
function startSpin() {
  spin = rec.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(360deg)' }], { duration: 1800, iterations: Infinity });
}
if (!reduce) startSpin();
function rampRate(from, to, ms) {
  const t0 = performance.now();
  const step = now => { const k = Math.min(1, (now - t0) / ms); if (spin) spin.playbackRate = from + (to - from) * k * k; if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}

// sound: a soft loop of chords, the scratch, and silence
function startMusic() {
  if (!audio || music) return;
  const t = audio.currentTime, g = audio.createGain(), lp = audio.createBiquadFilter();
  lp.type = 'lowpass'; lp.frequency.value = 1400; g.gain.value = .05;
  const chords = [[261.6, 329.6, 392], [220, 261.6, 329.6], [174.6, 220, 261.6], [196, 246.9, 293.7]];
  const oscs = [];
  for (let bar = 0; bar < 64; bar++) chords[bar % 4].forEach(f => {
    const o = audio.createOscillator(), og = audio.createGain(), s = t + bar * 1.6;
    o.type = 'triangle'; o.frequency.value = f; og.gain.setValueAtTime(0, s); og.gain.linearRampToValueAtTime(.5, s + .2); og.gain.linearRampToValueAtTime(0, s + 1.6);
    o.connect(og).connect(lp); o.start(s); o.stop(s + 1.62); oscs.push(o);
  });
  lp.connect(g).connect(audio.destination);
  music = { g, lp, oscs, stop(sec) { try { g.gain.setTargetAtTime(0, audio.currentTime, sec || .02); } catch (e) {} } };
}
function stopMusic(sec) { if (music) { music.stop(sec); music = null; } }
function scratchSound() {
  if (!audio) return;
  const t = audio.currentTime, n = audio.createBufferSource(), len = Math.floor(audio.sampleRate * .45), b = audio.createBuffer(1, len, audio.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  n.buffer = b;
  const bp = audio.createBiquadFilter(), g = audio.createGain();
  bp.type = 'bandpass'; bp.Q.value = 3;
  // two quick drags of the needle: forward, back
  bp.frequency.setValueAtTime(600, t); bp.frequency.exponentialRampToValueAtTime(3200, t + .12); bp.frequency.exponentialRampToValueAtTime(500, t + .3); bp.frequency.exponentialRampToValueAtTime(2400, t + .42);
  g.gain.setValueAtTime(.6, t); g.gain.setValueAtTime(.6, t + .38); g.gain.linearRampToValueAtTime(0, t + .45);
  n.connect(bp).connect(g).connect(audio.destination); n.start(t);
}
function snap() {
  if (!audio) return;
  const t = audio.currentTime, o = audio.createOscillator(), g = audio.createGain();
  o.frequency.setValueAtTime(1200, t); o.frequency.exponentialRampToValueAtTime(400, t + .04);
  g.gain.setValueAtTime(.15, t); g.gain.exponentialRampToValueAtTime(.001, t + .06);
  o.connect(g).connect(audio.destination); o.start(t); o.stop(t + .07);
}

function showCaption(target, text) {
  const [head, body] = text.split('|');
  cap.innerHTML = `<div class="card"><small>FREEZE FRAME</small><span class="h"></span><br><span class="b" style="font-weight:600"></span></div>`;
  cap.querySelector('.h').textContent = head || '';
  cap.querySelector('.b').textContent = body || '';
  // put the card above or below the line, whichever has more room
  const sr = stage.getBoundingClientRect(), tr = target.getBoundingClientRect();
  const below = tr.top - sr.top < sr.height / 2;
  cap.style.top = ''; cap.style.bottom = '';
  if (below) cap.style.top = (tr.bottom - sr.top + 46) + 'px'; else cap.style.bottom = (sr.bottom - tr.top + 46) + 'px';
  // a scrawled arrow from the card to the line
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('width', 60); svg.setAttribute('height', 46);
  svg.style.left = '40%'; if (below) svg.style.top = '-46px'; else svg.style.bottom = '-46px';
  const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  p.setAttribute('d', below ? 'M10 44 C 6 26, 22 16, 34 6 M24 5 L35 5 L33 16' : 'M10 2 C 6 20, 22 30, 34 40 M24 41 L35 41 L33 30');
  svg.appendChild(p); cap.appendChild(svg);
  cap.style.opacity = 1;
  anims.push(cap.animate([{ transform: 'translateX(-120%) rotate(-6deg)' }, { transform: 'translateX(6px) rotate(1deg)', offset: .75 }, { transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.2,.9,.3,1)', fill: 'forwards' }));
  const L = p.getTotalLength(); p.style.strokeDasharray = L; p.style.strokeDashoffset = L;
  anims.push(p.animate([{ strokeDashoffset: L }, { strokeDashoffset: 0 }], { duration: 320, delay: 300, fill: 'forwards' }));
}

function play() { if (audio && !music) startMusic(); later(play0, reduce ? 0 : 1600); }
function play0() {
  if (fired) return;
  fired = true;
  env.done(6000);
  const m = markerEl(), target = $(m.dataset.target), text = m.dataset.effectText || 'Wait, what?';
  
  if (reduce) { page.classList.add('frozen'); np.classList.add('stopped'); showCaption(target, text); status.textContent = 'Freeze frame'; return; }
  page.style.overflowY = 'hidden';

  // the needle drags
  status.textContent = 'Scratch';
  scratchSound(); stopMusic(.01);
  np.classList.add('stopped');
  if (spin) spin.pause();
  anims.push(rec.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(-140deg)', offset: .5 }, { transform: 'rotate(-60deg)' }], { duration: 420, easing: 'ease-out', fill: 'forwards', composite: 'add' }));
  anims.push(page.animate([
    { transform: 'none', filter: 'none' },
    { transform: 'translateX(-14px) skewX(4deg)', filter: 'blur(1.5px)', offset: .25 },
    { transform: 'translateX(10px) skewX(-3deg)', filter: 'blur(1px)', offset: .55 },
    { transform: 'translateX(-4px)', filter: 'none', offset: .8 },
    { transform: 'none', filter: 'none' }
  ], { duration: 420, easing: 'linear' }));

  // freeze frame
  later(() => {
    if (!fired) return;
    status.textContent = 'Freeze frame';
    snap();
    const sr = stage.getBoundingClientRect(), tr = target.getBoundingClientRect();
    page.style.transformOrigin = `${tr.left - sr.left + tr.width / 2}px ${tr.top - sr.top + tr.height / 2}px`;
    page.style.transform = 'scale(1.08)';
    page.style.filter = 'saturate(.25) contrast(1.15) brightness(1.04)';
    page.classList.add('frozen');
    tint.style.opacity = 1; frameEl.style.opacity = 1;
    anims.push(flash.animate([{ opacity: .9 }, { opacity: 0 }], { duration: 160 }));
    later(() => showCaption(target, text), 250);
  }, 440);

  // back on
  later(() => {
    if (!fired) return;
    status.textContent = 'And we\'re back';
    anims.push(cap.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateX(-120%) rotate(-6deg)', opacity: 0 }], { duration: 280, easing: 'ease-in', fill: 'forwards' }));
    page.style.transition = 'transform .35s cubic-bezier(.3,.8,.3,1), filter .35s';
    page.style.transform = ''; page.style.filter = '';
    page.classList.remove('frozen');
    tint.style.transition = frameEl.style.transition = 'opacity .3s';
    tint.style.opacity = 0; frameEl.style.opacity = 0;
    rec.getAnimations().forEach(a => { if (a !== spin) a.cancel(); });
    if (spin) { spin.playbackRate = .1; spin.play(); rampRate(.1, 1, 1200); }
    later(() => { np.classList.remove('stopped'); startMusic(); }, 600);
    later(() => { page.style.transition = ''; page.style.overflowY = ''; tint.style.transition = frameEl.style.transition = ''; status.textContent = 'Keep reading'; }, 700);
  }, 440 + 3300);
}

function reset() {
  fired = false;
  timers.forEach(clearTimeout); timers = [];
  anims.forEach(a => a.cancel()); anims = [];
  page.style.cssText = ''; page.classList.remove('frozen');
  tint.style.cssText = ''; frameEl.style.cssText = ''; cap.style.opacity = 0; cap.innerHTML = '';
  np.classList.remove('stopped');
  if (spin) { spin.playbackRate = 1; spin.play(); }
  
  status.textContent = 'Music playing';
}


      return { play() { audio = env.audio; play(); }, reset, release: typeof release === 'function' ? release : null, settle: typeof settle === 'function' ? settle : null };
    } });
  }
});
