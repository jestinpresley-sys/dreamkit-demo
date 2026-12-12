/* Chapter transition (Any genre). Ported from the DreamKit effects library demo with the engine's port adapter. */
DK.register('chapter', {
  label: "Chapter transition", genre: "Any genre",
  blurb: "At the end of a chapter the page burns away, folds over like a leaf, or washes out in ink to reveal the next one.",
  options: [{"key": "transition", "label": "Style", "values": ["burn", "fold", "ink"]}, {"key": "next", "label": "Next chapter title", "type": "text"}, {"key": "next_text", "label": "Its first line", "type": "text"}],
  create({ spec, marker, endMarker, dk }) {
    dk.font("https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;700&family=IBM+Plex+Mono:wght@500&family=Source+Serif+4:ital,opsz,wght@0,8..60,400;1,8..60,400&family=Inter:wght@400;500;600&display=swap");
    dk.style('dkx-chapter', ".dkx-chapter #ch1{z-index:2}\n.dkx-chapter #ch2{z-index:1}\n.dkx-chapter /* the turning page */\n.leaf{position:absolute;inset:0;z-index:3;transform-style:preserve-3d;transform-origin:0 50%;pointer-events:none}\n.dkx-chapter .leaf .face{position:absolute;inset:0;backface-visibility:hidden;-webkit-backface-visibility:hidden;overflow:hidden}\n.dkx-chapter .leaf .back{transform:rotateY(180deg);background:linear-gradient(270deg,#e9dfc8,#ddd1b6)}\n.dkx-chapter .leaf .back::after{content:\"\";position:absolute;inset:0;background:radial-gradient(120% 80% at 100% 0%,rgba(120,90,40,.12),transparent 60%)}\n.dkx-chapter .leaf .gloss{position:absolute;inset:0;z-index:5;pointer-events:none}\n.dkx-chapter .under{position:absolute;inset:0;z-index:2;pointer-events:none;opacity:0;background:linear-gradient(90deg,rgba(0,0,0,.45),rgba(0,0,0,0) 60%)}\n.dkx-chapter canvas.fxc{position:absolute;inset:0;z-index:4;width:100%;height:100%;pointer-events:none}\n.dkx-chapter canvas.ink{position:absolute;inset:-30px;z-index:4;width:calc(100% + 60px);height:calc(100% + 60px);pointer-events:none;filter:blur(9px) contrast(28);mix-blend-mode:multiply;opacity:0}\n.dkx-chapter .presets{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px;align-items:center}\n.dkx-chapter .presets span{font-size:14px;color:var(--muted);margin-right:4px}\n#scroller .end{text-align:center;font:600 13px/1 'IBM Plex Mono',monospace;letter-spacing:.3em;color:#8a7b66;margin:2.2em 0 0}\n#scroller .orn{text-align:center;color:#a58c6a;font-size:22px;letter-spacing:.6em;margin:1em 0 0}\n.dkx-chapter .leaf .face .page{position:absolute;inset:0;overflow:hidden}.dkx-chapter #ch2{opacity:1;position:absolute;inset:0;overflow:hidden;padding:calc(var(--dk-top,58px) + 40px) 24px 0;background:linear-gradient(180deg,#f7f0e3,#efe4cf);color:#2a241d;font:18px/1.7 Lora,Georgia,serif}\n.dkx-chapter #ch2 .nx{font:600 12px/1 'IBM Plex Mono',monospace;letter-spacing:.18em;color:#8a7b66;margin:0 0 14px}\n.dkx-chapter #ch2 h2{font:600 30px/1.15 Lora,Georgia,serif;margin:0 0 22px}\n.dkx-chapter #ch2 .nxend{font:600 11px/1 'IBM Plex Mono',monospace;letter-spacing:.16em;color:#a58c6a;margin-top:2.4em;text-align:center}");
    if (spec.text) marker.dataset.effectText = spec.text;
    if (spec.count) marker.dataset.count = spec.count;
    for (const [k, v] of Object.entries(spec)) if (!['effect', 'after', 'until', 'text', 'count'].includes(k) && typeof v === 'string') marker.dataset[k] = v;
    return dk.port({ cls: 'dkx-chapter', maxMs: 26000, spec, snapshot: true, html: `
    
    
    <div class="under" id="under"></div>
    <canvas class="fxc" id="fxc" aria-hidden="true"></canvas>
    <canvas class="ink" id="ink" aria-hidden="true"></canvas>
  <article class="under" id="ch2" aria-hidden="true"></article>`, build(env) {
      const { $, root } = env, stage = root, page = env.scroller, status = { textContent: '' };

const ch1 = page, ch2 = $('ch2');
const under = $('under');
const fxc = $('fxc'), fctx = fxc.getContext('2d');
const ink = $('ink'), ictx = ink.getContext('2d');
const soundBtn = $('sound'), markBtn = $('mark');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
let style = env.spec.transition || 'burn';
let fired = false, audio = null, anims = [], timers = [], raf = 0, W = 0, H = 0, dpr = 1, leaf = null;
const later = (fn, ms) => timers.push(setTimeout(fn, ms));
const rnd = (a, b) => a + Math.random() * (b - a);

function size() {
  W = stage.clientWidth; H = stage.clientHeight; dpr = Math.min(2, devicePixelRatio || 1);
  fxc.width = W * dpr; fxc.height = H * dpr; fctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function noise2(N) {
  const g = Array.from({ length: N * N }, () => Math.random());
  return (u, v) => {
    const x = u * (N - 1), y = v * (N - 1), xi = Math.min(N - 2, Math.floor(x)), yi = Math.min(N - 2, Math.floor(y)), fx = x - xi, fy = y - yi;
    const s = t => t * t * (3 - 2 * t), a = g[yi * N + xi], b = g[yi * N + xi + 1], c = g[(yi + 1) * N + xi], d = g[(yi + 1) * N + xi + 1];
    return (a + (b - a) * s(fx)) * (1 - s(fy)) + (c + (d - c) * s(fx)) * s(fy);
  };
}

// keep frames going even where a viewer pauses animation frames
function loop(fn) {
  let stopped = false, lastT = 0, timer = null;
  const tick = () => { if (stopped) return; lastT = performance.now(); if (fn(lastT) === false) { stopped = true; clearInterval(timer); return; } raf = requestAnimationFrame(tick); };
  timer = setInterval(() => { if (!stopped && performance.now() - lastT > 250) { cancelAnimationFrame(raf); tick(); } }, 250);
  raf = requestAnimationFrame(tick);
  return () => { stopped = true; clearInterval(timer); cancelAnimationFrame(raf); };
}
let stopLoop = null;

function reveal() {
  ch2.setAttribute('aria-hidden', 'false'); ch2.tabIndex = 0;
  ch1.setAttribute('aria-hidden', 'true');
}
function done() { env.done(6500);
  ch1.style.visibility = 'hidden';
  if (leaf) { leaf.remove(); leaf = null; }
  under.style.opacity = 0;
  fctx.clearRect(0, 0, W, H);
  ch2.scrollTop = 0;
  status.textContent = 'Chapter two';
}

// sound
function noiseBuf(sec, shape) { const n = Math.floor(audio.sampleRate * sec), b = audio.createBuffer(1, n, audio.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * shape(i / n); return b; }
function sfxPlay(sec, filter, freq, v, shape) {
  if (!audio) return;
  const t = audio.currentTime, n = audio.createBufferSource(), f = audio.createBiquadFilter(), g = audio.createGain();
  n.buffer = noiseBuf(sec, shape); f.type = filter; f.frequency.value = freq; g.gain.value = v;
  n.connect(f).connect(g).connect(audio.destination); n.start(t);
}
const sfx = {
  burn: () => { sfxPlay(.5, 'bandpass', 900, .3, x => Math.sin(x * Math.PI)); sfxPlay(3, 'highpass', 1400, .35, () => Math.random() < .02 ? 1 : .06); },
  fold: () => { sfxPlay(.9, 'bandpass', 1800, .25, x => Math.sin(x * Math.PI) * (.6 + .4 * Math.random())); },
  ink: () => { sfxPlay(2.2, 'lowpass', 400, .5, x => Math.sin(x * Math.PI)); if (audio) { const t = audio.currentTime, o = audio.createOscillator(), g = audio.createGain(); o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(55, t + 2); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.12, t + .8); g.gain.linearRampToValueAtTime(0, t + 2.2); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + 2.3); } }
};

// ---------- burn away ----------
function burn() {
  status.textContent = 'Burning away';
  sfx.burn();
  const GW = 64, GH = Math.round(GW * H / W), n1 = noise2(7), n2 = noise2(17);
  const T = new Float32Array(GW * GH);
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
    const u = (i + .5) / GW, v = (j + .5) / GH;
    T[j * GW + i] = (1 - v) * 2.6 + (n1(u, v) * .7 + n2(u, v) * .3) * 1.1;
  }
  const sample = (u, v) => {
    const gx = Math.max(0, Math.min(GW - 1.001, u * GW - .5)), gy = Math.max(0, Math.min(GH - 1.001, v * GH - .5));
    const i = Math.floor(gx), j = Math.floor(gy), fx = gx - i, fy = gy - j;
    const a = T[j * GW + i], b = T[j * GW + i + 1], c = T[(j + 1) * GW + i], d = T[(j + 1) * GW + i + 1];
    return (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy;
  };
  const MW = Math.round(W / 4), MH = Math.round(H / 4);
  const m = document.createElement('canvas'); m.width = MW; m.height = MH; const mctx = m.getContext('2d');
  const g = document.createElement('canvas'); g.width = MW; g.height = MH; const gc = g.getContext('2d');
  const parts = [];
  const t0 = performance.now();
  const end = Math.max(...T) + .3;
  stopLoop = loop(now => {
    const t = (now - t0) / 1000;
    const mi = mctx.createImageData(MW, MH), gi = gc.createImageData(MW, MH);
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
      const F = t - sample((x + .5) / MW, (y + .5) / MH), k = (y * MW + x) * 4;
      mi.data[k + 3] = 255 * Math.max(0, Math.min(1, -F / .06));
      if (F > -.6 && F < .25) {
        if (F < 0) { const s = Math.pow(1 + F / .6, 2); gi.data[k] = 70; gi.data[k + 1] = 35; gi.data[k + 2] = 10; gi.data[k + 3] = 200 * s * (F > -.06 ? 0 : 1); }
        const e = F < 0 ? Math.max(0, 1 + F / .06) : 1 - F / .25;
        if (e > 0) { gi.data[k] = 255; gi.data[k + 1] = 140 + 90 * e; gi.data[k + 2] = 40; gi.data[k + 3] = 255 * e; }
      }
    }
    mctx.putImageData(mi, 0, 0); gc.putImageData(gi, 0, 0);
    const url = m.toDataURL();
    ch1.style.webkitMaskImage = ch1.style.maskImage = `url(${url})`;
    ch1.style.webkitMaskSize = ch1.style.maskSize = '100% 100%';
    fctx.clearRect(0, 0, W, H);
    fctx.imageSmoothingEnabled = true; fctx.filter = 'blur(1.5px)'; fctx.drawImage(g, 0, 0, W, H); fctx.filter = 'none';
    // sparks and ash off the burning edge
    for (let s = 0; s < 30; s++) { const u = Math.random(), v = Math.random(), F = t - sample(u, v); if (F > -.03 && F < .05 && Math.random() < .5) parts.push({ x: u * W, y: v * H, vx: rnd(-15, 15), vy: rnd(-90, -30), life: 0, max: rnd(.5, 1.4), ash: Math.random() < .35 }); }
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i]; p.life += 1 / 60; if (p.life > p.max) { parts.splice(i, 1); continue; }
      p.x += p.vx / 60; p.y += p.vy / 60; const a = 1 - p.life / p.max;
      fctx.fillStyle = p.ash ? `rgba(60,55,50,${a * .7})` : `rgba(255,${180 + 60 * a | 0},80,${a})`;
      fctx.fillRect(p.x, p.y, p.ash ? 3 : 1.8, p.ash ? 1.6 : 1.8);
    }
    if (t > end && !parts.length) { ch1.style.webkitMaskImage = ch1.style.maskImage = ''; done(); return false; }
  });
}

// ---------- page turn ----------
function fold() {
  status.textContent = 'Turning the page';
  sfx.fold();
  leaf = document.createElement('div'); leaf.className = 'leaf';
  const front = document.createElement('div'); front.className = 'face';
  const copy = ch1.cloneNode(true); copy.removeAttribute('id'); copy.setAttribute('aria-hidden', 'true'); copy.removeAttribute('tabindex');
  front.appendChild(copy);
  const gloss = document.createElement('div'); gloss.className = 'gloss'; front.appendChild(gloss);
  const back = document.createElement('div'); back.className = 'face back';
  leaf.append(front, back);
  stage.appendChild(leaf);
  copy.scrollTop = ch1.scrollTop;
  ch1.style.visibility = 'hidden';
  const dur = 1500;
  // a slight lift and curl at the start, then the swing
  anims.push(leaf.animate([
    { transform: 'rotateY(0deg)' },
    { transform: 'rotateY(-12deg) translateZ(4px)', offset: .15 },
    { transform: 'rotateY(-95deg) translateZ(30px)', offset: .55 },
    { transform: 'rotateY(-180deg)' }
  ], { duration: dur, easing: 'cubic-bezier(.45,.05,.35,1)', fill: 'forwards' }));
  anims.push(gloss.animate([
    { background: 'linear-gradient(90deg,rgba(255,255,255,0),rgba(255,255,255,0))' },
    { background: 'linear-gradient(90deg,rgba(0,0,0,0) 40%,rgba(255,255,255,.35) 85%,rgba(0,0,0,.15))', offset: .35 },
    { background: 'linear-gradient(90deg,rgba(0,0,0,.35),rgba(0,0,0,.5))' }
  ], { duration: dur * .55, fill: 'forwards' }));
  anims.push(under.animate([{ opacity: 0 }, { opacity: 1, offset: .5 }, { opacity: 0 }], { duration: dur, fill: 'forwards' }));
  later(done, dur + 60);
}

// ---------- ink wash ----------
function inkWash() {
  status.textContent = 'Ink floods the page';
  sfx.ink();
  const IW = W + 60, IH = H + 60;
  ink.width = IW; ink.height = IH;
  const blots = Array.from({ length: 7 }, (_, i) => ({ x: rnd(.1, .9) * IW, y: rnd(.1, .9) * IH, d: i * rnd(90, 160), r: 0, max: rnd(.45, .75) * Math.max(IW, IH), drips: Array.from({ length: 5 }, () => ({ a: rnd(0, Math.PI * 2), l: rnd(.2, .5) })) }));
  ink.style.opacity = 1;
  const t0 = performance.now(), fillDur = 1500, hold = 350, drainDur = 1300;
  let swapped = false;
  stopLoop = loop(now => {
    const t = now - t0;
    ictx.fillStyle = '#fff'; ictx.fillRect(0, 0, IW, IH);
    ictx.fillStyle = '#0d0b10';
    if (t < fillDur + hold) {
      // blots bloom and run together, with runs reaching out from each
      blots.forEach(b => {
        const k = Math.max(0, Math.min(1, (t - b.d) / (fillDur - b.d * .4)));
        const r = b.max * (1 - Math.pow(1 - k, 2.4));
        ictx.beginPath(); ictx.arc(b.x, b.y, r, 0, Math.PI * 2); ictx.fill();
        b.drips.forEach(d => { const rr = r * (1 + d.l); ictx.beginPath(); ictx.arc(b.x + Math.cos(d.a) * rr * .8, b.y + Math.sin(d.a) * rr * .8, r * .25, 0, Math.PI * 2); ictx.fill(); });
      });
    } else {
      if (!swapped) { swapped = true; ch1.style.visibility = 'hidden'; ch2.scrollTop = 0; status.textContent = 'The ink drains away'; }
      // drains from the middle outward: a growing clean hole, ragged at its edge
      const k = Math.min(1, (t - fillDur - hold) / drainDur), e = k * k * (3 - 2 * k);
      ictx.fillRect(0, 0, IW, IH);
      ictx.fillStyle = '#fff';
      const R = e * Math.hypot(IW, IH) * .62;
      ictx.beginPath();
      for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI * 2, rr = R * (1 + .12 * Math.sin(a * 5 + 1) + .08 * Math.sin(a * 11)); ictx.lineTo(IW / 2 + Math.cos(a) * rr, IH / 2 + Math.sin(a) * rr); }
      ictx.closePath(); ictx.fill();
      if (k >= 1) { ink.style.opacity = 0; done(); return false; }
    }
  });
}

function go() {
  if (fired) return;
  fired = true;
  size();
  reveal();
  if (reduce) { ch1.style.visibility = 'hidden'; ch2.scrollTop = 0; status.textContent = 'Chapter two'; return; }
  ({ burn, fold, ink: inkWash })[style]();
}

function reset() {
  fired = false;
  if (stopLoop) { stopLoop(); stopLoop = null; }
  timers.forEach(clearTimeout); timers = [];
  anims.forEach(a => a.cancel()); anims = [];
  if (leaf) { leaf.remove(); leaf = null; }
 ink.style.opacity = 0; under.style.opacity = 0;
  if (W) fctx.clearRect(0, 0, W, H);
  ch1.removeAttribute('aria-hidden'); ch2.setAttribute('aria-hidden', 'true'); ch2.tabIndex = -1;

  status.textContent = 'Chapter one';
}


const esc = t => String(t || '').replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
ch2.innerHTML = `<p class="nx">${esc(env.spec.next_label || 'CHAPTER 2')}</p><h2>${esc(env.spec.next || 'The Next Chapter')}</h2><p>${esc(env.spec.next_text || '')}</p><p class="nxend">Continues in the next chapter</p>`;
function play() { go(); }

      return { play() { audio = env.audio; play(); }, reset, release: typeof release === 'function' ? release : null, settle: typeof settle === 'function' ? settle : null };
    } });
  }
});
