/* Glitch (Sci-fi). Ported from the DreamKit effects library demo with the engine's port adapter. */
DK.register('glitch', {
  label: "Glitch", genre: "Sci-fi",
  blurb: "The page corrupts: colour splits, torn strips, rotting words, and a typed message.",
  options: [{"key": "text", "label": "Typed message (lines split by \\n, optional)", "type": "text"}],
  create({ spec, marker, endMarker, dk }) {
    dk.font("https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;700&family=IBM+Plex+Mono:wght@400;600&family=Source+Serif+4:ital,opsz,wght@0,8..60,400;1,8..60,400&family=Inter:wght@400;500;600&display=swap");
    dk.style('dkx-glitch', ".dkx-glitch .layer{position:absolute;inset:0;pointer-events:none}\n.dkx-glitch .rgb{z-index:2;mix-blend-mode:multiply;opacity:0}\n.dkx-glitch .strips{z-index:3}\n.dkx-glitch .strip{position:absolute;inset:0;display:none}\n.dkx-glitch .blocks{z-index:4}\n.dkx-glitch .blocks i{position:absolute;display:block;mix-blend-mode:difference}\n.dkx-glitch .scan{z-index:5;opacity:0;background:repeating-linear-gradient(0deg,rgba(0,0,0,.18) 0 1px,rgba(0,0,0,0) 1px 3px)}\n.dkx-glitch canvas.noise{position:absolute;inset:0;z-index:6;width:100%;height:100%;pointer-events:none;opacity:0;image-rendering:pixelated;mix-blend-mode:screen}\n.dkx-glitch .blackout{z-index:7;background:#000;opacity:0;display:grid;place-items:center}\n.dkx-glitch .blackout .line{width:100%;height:2px;background:#e8f6ff;box-shadow:0 0 12px #9fe8ff;transform:scaleY(0)}\n.dkx-glitch .msg{z-index:8;display:grid;place-items:center;opacity:0}.dkx-glitch .rgb .page,.dkx-glitch .strip .page{position:absolute;overflow:hidden}\n.dkx-glitch .rgb .page{background:none!important}\n.dkx-glitch .rgb.r .page{color:#ff1e50!important}\n.dkx-glitch .rgb.c .page{color:#00d8ff!important}\n.dkx-glitch .rgb .page *{color:inherit!important}");
    if (spec.text) marker.dataset.effectText = spec.text;
    if (spec.count) marker.dataset.count = spec.count;
    return dk.port({ cls: 'dkx-glitch', maxMs: 22000, spec, snapshot: true, html: `
    
    <div class="layer rgb r" id="rgbR"></div>
    <div class="layer rgb c" id="rgbC"></div>
    <div class="layer strips" id="strips"></div>
    <div class="layer blocks" id="blocks"></div>
    <div class="layer scan" id="scan"></div>
    <canvas class="noise" id="noise" aria-hidden="true"></canvas>
    <div class="layer blackout" id="blackout"><div class="line"></div></div>
    <div class="layer msg" id="msg"><pre id="msgText"></pre></div>
  `, build(env) {
      const { $, root } = env, stage = root, page = env.scroller, status = { textContent: '' };

const rgbR = $('rgbR'), rgbC = $('rgbC');
const stripsEl = $('strips'), blocks = $('blocks');
const scan = $('scan'), blackout = $('blackout');
const msg = $('msg'), msgText = $('msgText');
const noiseC = $('noise'), nctx = noiseC.getContext('2d');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const GLYPHS = '█▓▒░#@%&$¥§Ø∆¶Ξ/\\|<>01⌁⌇⎍';
const MESSAGE = (env.spec.text || '> INTRUDER COUNT: 1\n> LOCATION: BEHIND YOU\n> PLEASE CONTINUE READING').replace(/\\n/g, '\n');
let fired = false, audio = null, anims = [], timers = [], raf = 0, H = 0, W = 0, original = '', chars = [], strips = [], intensity = 0, noiseOn = 0;
const later = (fn, ms) => timers.push(setTimeout(fn, ms));
const rnd = (a, b) => a + Math.random() * (b - a);
const N_STRIPS = 14;

// the page's text, kept as a list per paragraph so letters can rot one at a time
function capture() {
  original = page.innerHTML;
  chars = [...page.querySelectorAll('p, h2')].map(el => ({ el, text: [...el.textContent], rot: new Set() }));
}
function render() {
  chars.forEach(c => { c.el.textContent = c.text.map((ch, i) => c.rot.has(i) && ch.trim() ? GLYPHS[(i * 7 + c.rot.size) % GLYPHS.length] : ch).join(''); });
  const html = page.innerHTML, st = page.scrollTop;
  [rgbR, rgbC].forEach(l => { l.firstChild.innerHTML = html; l.firstChild.scrollTop = st; });
  strips.forEach(s => { s.firstChild.innerHTML = html; s.firstChild.scrollTop = st; });
}
function rot(n) {
  for (let k = 0; k < n; k++) {
    const c = chars[Math.floor(Math.random() * chars.length)], i = Math.floor(Math.random() * c.text.length);
    c.rot.add(i);
  }
}

function build() {
  W = stage.clientWidth; H = stage.clientHeight;
  noiseC.width = Math.ceil(W / 3); noiseC.height = Math.ceil(H / 3);
  const copy = () => { const p = page.cloneNode(true); p.removeAttribute('id'); p.removeAttribute('tabindex'); p.setAttribute('aria-hidden', 'true'); return p; };
  [rgbR, rgbC].forEach(l => { l.innerHTML = ''; l.appendChild(copy()); l.firstChild.scrollTop = page.scrollTop; });
  stripsEl.innerHTML = ''; strips = [];
  for (let i = 0; i < N_STRIPS; i++) {
    const s = document.createElement('div'); s.className = 'strip';
    const top = i / N_STRIPS * 100, bottom = 100 - (i + 1) / N_STRIPS * 100;
    s.style.clipPath = `inset(${top}% 0 ${bottom}% 0)`;
    s.appendChild(copy()); stripsEl.appendChild(s); s.firstChild.scrollTop = page.scrollTop;
    strips.push(s);
  }
}

// one burst of breakage, sized by how far gone the page is
function burst(power) {
  const dur = rnd(70, 180) + power * 160;
  const split = 2 + power * 14;
  rgbR.style.opacity = rgbC.style.opacity = 1;
  rgbR.style.transform = `translate(${split.toFixed(1)}px, ${rnd(-1, 1).toFixed(1)}px)`;
  rgbC.style.transform = `translate(${(-split).toFixed(1)}px, ${rnd(-1, 1).toFixed(1)}px)`;
  strips.forEach(s => {
    if (Math.random() < .25 + power * .5) {
      s.style.display = 'block';
      s.style.transform = `translateX(${rnd(-1, 1) * (8 + power * 90)}px)`;
      s.style.filter = Math.random() < power * .25 ? 'invert(1) hue-rotate(160deg)' : Math.random() < .3 ? 'saturate(3) hue-rotate(-30deg)' : 'none';
    } else s.style.display = 'none';
  });
  blocks.innerHTML = '';
  const nb = Math.floor(power * 14 * Math.random());
  for (let i = 0; i < nb; i++) {
    const b = document.createElement('i');
    Object.assign(b.style, { left: rnd(0, W) + 'px', top: rnd(0, H) + 'px', width: rnd(20, 220) + 'px', height: rnd(3, 30) + 'px', background: ['#00e5ff', '#ff1e50', '#ffffff', '#00ff88'][i % 4] });
    blocks.appendChild(b);
  }
  scan.style.opacity = .5 + power * .5;
  noiseOn = power;
  stage.style.transform = `translate(${rnd(-2, 2) * (1 + power * 3)}px, ${rnd(-1, 1) * power * 3}px)`;
  rot(Math.round(2 + power * 30)); render();
  zap(dur / 1000, power);
  later(calm, dur);
}
function calm() {
  strips.forEach(s => s.style.display = 'none');
  blocks.innerHTML = '';
  rgbR.style.transform = `translate(${(intensity * 3).toFixed(1)}px,0)`; rgbC.style.transform = `translate(${(-intensity * 3).toFixed(1)}px,0)`;
  rgbR.style.opacity = rgbC.style.opacity = intensity > .1 ? .6 : 0;
  scan.style.opacity = intensity * .6;
  noiseOn = intensity * .15;
  stage.style.transform = '';
}

function frame() {
  if (noiseOn > .01) {
    const img = nctx.createImageData(noiseC.width, noiseC.height), d = img.data;
    for (let i = 0; i < d.length; i += 4) { const v = Math.random() < .5 ? 0 : 255; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = Math.random() < noiseOn * .6 ? 255 : 0; }
    nctx.putImageData(img, 0, 0);
    noiseC.style.opacity = Math.min(.55, noiseOn);
  } else noiseC.style.opacity = 0;
  raf = requestAnimationFrame(frame);
}

// sound
function zap(dur, power) {
  if (!audio) return;
  const t = audio.currentTime, rate = audio.sampleRate, n = Math.floor(rate * dur), buf = audio.createBuffer(1, n, rate), d = buf.getChannelData(0);
  const hold = Math.floor(rnd(8, 60));
  let v = 0;
  for (let i = 0; i < n; i++) { if (i % hold === 0) v = Math.random() * 2 - 1; d[i] = v; }
  const s = audio.createBufferSource(); s.buffer = buf;
  const g = audio.createGain(); g.gain.value = .1 + power * .25;
  s.connect(g).connect(audio.destination); s.start(t);
  if (Math.random() < .5) { const o = audio.createOscillator(), og = audio.createGain(); o.type = 'square'; o.frequency.value = pickFreq(); og.gain.setValueAtTime(.04 + power * .05, t); og.gain.setValueAtTime(0, t + dur * .8); o.connect(og).connect(audio.destination); o.start(t); o.stop(t + dur); }
}
const pickFreq = () => [880, 1320, 220, 3520, 110][Math.floor(Math.random() * 5)];
function hum(dur) {
  if (!audio) return;
  const t = audio.currentTime, o = audio.createOscillator(), g = audio.createGain(), lp = audio.createBiquadFilter();
  o.type = 'sawtooth'; o.frequency.value = 50; lp.type = 'lowpass'; lp.frequency.value = 300;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.1, t + dur * .8); g.gain.setValueAtTime(0, t + dur);
  o.connect(lp).connect(g).connect(audio.destination); o.start(t); o.stop(t + dur);
}
function powerDown() {
  if (!audio) return;
  const t = audio.currentTime, o = audio.createOscillator(), g = audio.createGain();
  o.type = 'sine'; o.frequency.setValueAtTime(1800, t); o.frequency.exponentialRampToValueAtTime(40, t + .6);
  g.gain.setValueAtTime(.2, t); g.gain.exponentialRampToValueAtTime(.001, t + .7);
  o.connect(g).connect(audio.destination); o.start(t); o.stop(t + .72);
}
function bootChirp() {
  if (!audio) return;
  const t = audio.currentTime;
  [220, 440, 880].forEach((f, i) => { const o = audio.createOscillator(), g = audio.createGain(), tt = t + i * .08; o.type = 'square'; o.frequency.value = f; g.gain.setValueAtTime(.04, tt); g.gain.exponentialRampToValueAtTime(.001, tt + .07); o.connect(g).connect(audio.destination); o.start(tt); o.stop(tt + .08); });
}
function key() {
  if (!audio) return;
  const t = audio.currentTime, o = audio.createOscillator(), g = audio.createGain();
  o.type = 'square'; o.frequency.value = rnd(1400, 1800);
  g.gain.setValueAtTime(.025, t); g.gain.exponentialRampToValueAtTime(.0005, t + .025);
  o.connect(g).connect(audio.destination); o.start(t); o.stop(t + .03);
}

function play() {
  if (fired) return;
  fired = true;
  env.done(15500);
  page.style.overflowY = 'hidden';
  capture(); build();
  if (reduce) { rot(400); render(); msg.style.opacity = 1; msgText.textContent = MESSAGE; return; }
  raf = requestAnimationFrame(frame);
  status.textContent = 'A fault';
  hum(6);
  // bursts come closer together and hit harder
  let t = 0;
  for (let i = 0; i < 34; i++) {
    const k = i / 33;
    t += 520 - k * 430 + Math.random() * 120;
    const at = t;
    later(() => { intensity = k; burst(Math.min(1, k * 1.1 + Math.random() * .15)); if (k > .3 && k < .32) status.textContent = 'The page is breaking up'; if (k > .7 && k < .73) status.textContent = 'The words rot'; }, at);
  }
  const end = t + 260;
  later(() => {
    status.textContent = 'Signal lost';
    powerDown();
    blackout.style.opacity = 1;
    const line = blackout.querySelector('.line');
    anims.push(line.animate([{ transform: 'scaleY(80)', opacity: 1 }, { transform: 'scaleY(1) scaleX(1)', opacity: 1, offset: .4 }, { transform: 'scaleY(1) scaleX(0)', opacity: 0 }], { duration: 700, easing: 'ease-in', fill: 'forwards' }));
    noiseOn = 0; strips.forEach(s => s.style.display = 'none'); blocks.innerHTML = '';
  }, end);
  later(() => {
    status.textContent = 'Something is typing';
    bootChirp();
    rot(260); render();
    intensity = .35; calm();
    page.style.filter = 'brightness(.62) contrast(1.15)';
    [rgbR, rgbC].forEach(l => l.style.filter = 'brightness(.8)');
    anims.push(blackout.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: 'forwards' }));
    blackout.style.opacity = 0;
    msg.style.opacity = 1;
    let i = 0;
    const type = () => {
      if (!fired) return;
      msgText.textContent = MESSAGE.slice(0, ++i) + (i < MESSAGE.length ? '▌' : '');
      if (MESSAGE[i - 1] !== ' ') key();
      if (i < MESSAGE.length) later(type, MESSAGE[i - 1] === '\n' ? 420 : rnd(45, 95));
      else later(() => { status.textContent = 'Please continue reading'; loopGlitch(); }, 400);
    };
    later(type, 500);
  }, end + 1500);
}

// small aftershocks once it has settled
function loopGlitch() {
  if (!fired) return;
  burst(rnd(.15, .45));
  later(loopGlitch, rnd(1200, 2600));
}

function reset() {
  fired = false;
  cancelAnimationFrame(raf); raf = 0;
  timers.forEach(t => { clearTimeout(t); }); timers = [];
  anims.forEach(a => a.cancel()); anims = [];
  page.innerHTML = original || page.innerHTML; page.style.filter = ''; page.style.overflowY = '';
  [rgbR, rgbC, stripsEl, blocks].forEach(l => { l.innerHTML = ''; l.style.cssText = ''; });
  scan.style.opacity = 0; noiseOn = 0; noiseC.style.opacity = 0; blackout.style.opacity = 0; msg.style.opacity = 0; msgText.textContent = '';
  stage.style.transform = ''; intensity = 0; strips = [];
  status.textContent = 'Waiting for the reader to reach the marked line';
}


      return { play() { audio = env.audio; play(); }, reset, release: typeof release === 'function' ? release : null };
    } });
  }
});
