/* Car crash (Action). Ported from the DreamKit effects library demo with the engine's port adapter. */
DK.register('crash', {
  label: "Car crash", genre: "Action",
  blurb: "The page is hit side-on: it buckles in strips like a door panel and sparks fly across it.",
  options: [{"key": "side", "label": "Hit from", "values": ["right", "left"]}],
  create({ spec, marker, endMarker, dk }) {
    dk.font("https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;700&family=IBM+Plex+Mono:wght@500&family=Source+Serif+4:ital,opsz,wght@0,8..60,400;1,8..60,400&family=Inter:wght@400;500;600&display=swap");
    dk.style('dkx-crash', ".dkx-crash .strips{position:absolute;inset:0;z-index:2;pointer-events:none;transform-style:preserve-3d}\n.dkx-crash .strip{position:absolute;top:0;bottom:0;overflow:hidden;transform-origin:0 50%;backface-visibility:visible}\n.dkx-crash .strip .shade{position:absolute;inset:0;z-index:5;opacity:0}\n.dkx-crash .dents{position:absolute;left:0;width:100%;z-index:2;pointer-events:none}\n.dkx-crash .lights{position:absolute;inset:0;z-index:3;pointer-events:none;opacity:0;mix-blend-mode:screen;\n  background:radial-gradient(30% 22% at 104% 38%,rgba(255,250,230,.95),rgba(255,240,200,.35) 45%,transparent 70%),radial-gradient(30% 22% at 104% 66%,rgba(255,250,230,.95),rgba(255,240,200,.35) 45%,transparent 70%),linear-gradient(270deg,rgba(255,240,210,.45),transparent 60%)}\n.dkx-crash canvas.sparks{position:absolute;inset:0;z-index:4;width:100%;height:100%;pointer-events:none}\n.dkx-crash .flash{position:absolute;inset:0;z-index:5;pointer-events:none;opacity:0;background:linear-gradient(270deg,#fff,rgba(255,250,235,.7) 40%,transparent 80%)}\n.dkx-crash .strip .page{position:absolute;top:0;bottom:0;left:auto;right:auto;overflow:hidden}");
    if (spec.text) marker.dataset.effectText = spec.text;
    if (spec.count) marker.dataset.count = spec.count;
    for (const [k, v] of Object.entries(spec)) if (!['effect', 'after', 'until', 'text', 'count'].includes(k) && typeof v === 'string') marker.dataset[k] = v;
    return dk.port({ cls: 'dkx-crash', maxMs: 14000, spec, snapshot: true, html: `
    
    <div class="strips" id="strips"></div>
    <div class="lights" id="lights"></div>
    <canvas class="sparks" id="sparks" aria-hidden="true"></canvas>
    <div class="flash" id="flash"></div>
  `, build(env) {
      const { $, root } = env, stage = root, page = env.scroller, status = { textContent: '' };

const stripsEl = $('strips'), lights = $('lights'), flash = $('flash');
const cv = $('sparks'), ctx = cv.getContext('2d');
const soundBtn = $('sound'), markBtn = $('mark');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const markerEl = () => marker;
let fired = false, audio = null, anims = [], timers = [], raf = 0, W = 0, H = 0, dpr = 1, parts = [], dents = null, crushX = 0;
const later = (fn, ms) => timers.push(setTimeout(fn, ms));
const rnd = (a, b) => a + Math.random() * (b - a);

function size() {
  W = stage.clientWidth; H = stage.clientHeight; dpr = Math.min(2, devicePixelRatio || 1);
  cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function frame() {
  ctx.clearRect(0, 0, W, H);
  const dt = 1 / 60;
  parts = parts.filter(p => (p.life += dt) < p.max);
  for (const p of parts) {
    p.vy += 900 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
    const a = 1 - p.life / p.max;
    ctx.strokeStyle = `rgba(255,${180 + 70 * a | 0},${80 * a | 0},${a})`; ctx.lineWidth = p.s;
    ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * .025, p.y - p.vy * .025); ctx.stroke();
  }
  if (parts.length) raf = requestAnimationFrame(frame); else raf = 0;
}
function sprayAt(x) {
  for (let i = 0; i < 70; i++) parts.push({ x: x + rnd(-6, 6), y: rnd(.15, .85) * H, vx: rnd(-650, -120), vy: rnd(-420, 80), life: 0, max: rnd(.3, .9), s: rnd(1, 2.2) });
  if (!raf) raf = requestAnimationFrame(frame);
}

// sound
function noiseBuf(sec, shape) { const n = Math.floor(audio.sampleRate * sec), b = audio.createBuffer(1, n, audio.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * shape(i / n); return b; }
function screech(sec) {
  if (!audio) return;
  const t = audio.currentTime, n = audio.createBufferSource(), bp = audio.createBiquadFilter(), g = audio.createGain();
  n.buffer = noiseBuf(sec, x => 1); bp.type = 'bandpass'; bp.Q.value = 14; bp.frequency.setValueAtTime(1500, t); bp.frequency.linearRampToValueAtTime(1900, t + sec);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.45, t + .15); g.gain.setValueAtTime(.45, t + sec - .05); g.gain.linearRampToValueAtTime(0, t + sec);
  n.connect(bp).connect(g).connect(audio.destination); n.start(t);
}
function crunch() {
  if (!audio) return;
  const t = audio.currentTime;
  const o = audio.createOscillator(), og = audio.createGain();
  o.frequency.setValueAtTime(80, t); o.frequency.exponentialRampToValueAtTime(30, t + .5);
  og.gain.setValueAtTime(1, t); og.gain.exponentialRampToValueAtTime(.001, t + .7);
  o.connect(og).connect(audio.destination); o.start(t); o.stop(t + .72);
  const n = audio.createBufferSource(), bp = audio.createBiquadFilter(), g = audio.createGain();
  n.buffer = noiseBuf(1.4, x => Math.pow(1 - x, 1.5) * (Math.random() < .4 ? 1 : .4)); bp.type = 'bandpass'; bp.Q.value = .8; bp.frequency.setValueAtTime(900, t); bp.frequency.exponentialRampToValueAtTime(250, t + 1.2);
  g.gain.value = .9; n.connect(bp).connect(g).connect(audio.destination); n.start(t);
  // metal scream: a few detuned saws grinding down
  [210, 233, 317].forEach(f => { const s = audio.createOscillator(), sg = audio.createGain(), lp = audio.createBiquadFilter(); s.type = 'sawtooth'; s.frequency.setValueAtTime(f * 2, t); s.frequency.exponentialRampToValueAtTime(f * .7, t + 1.3); lp.type = 'lowpass'; lp.frequency.value = 1600; sg.gain.setValueAtTime(.04, t); sg.gain.exponentialRampToValueAtTime(.0005, t + 1.4); s.connect(lp).connect(sg).connect(audio.destination); s.start(t); s.stop(t + 1.45); });
  // glass
  for (let i = 0; i < 18; i++) { const s = audio.createOscillator(), sg = audio.createGain(), tt = t + .05 + Math.random() * .6; s.frequency.value = rnd(3000, 7000); sg.gain.setValueAtTime(.02, tt); sg.gain.exponentialRampToValueAtTime(.0003, tt + .12); s.connect(sg).connect(audio.destination); s.start(tt); s.stop(tt + .13); }
}
function groan() {
  if (!audio) return;
  const t = audio.currentTime, o = audio.createOscillator(), g = audio.createGain(), lp = audio.createBiquadFilter();
  o.type = 'sawtooth'; o.frequency.setValueAtTime(70, t); o.frequency.linearRampToValueAtTime(110, t + .9);
  lp.type = 'lowpass'; lp.frequency.value = 500;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.08, t + .3); g.gain.linearRampToValueAtTime(0, t + .9);
  o.connect(lp).connect(g).connect(audio.destination); o.start(t); o.stop(t + .92);
}

function play() {
  if (fired) return;
  fired = true;
  env.done(5600);
  size();
  const st = page.scrollTop;
  
  const fromLeft = (markerEl().dataset.side || 'right') === 'left';

  // cut the page into tall strips, each showing its slice of the page
  const N = W < 520 ? 14 : 18, w = W / N;
  const strips = [];
  const frag = document.createDocumentFragment();
  for (let i = 0; i < N; i++) {
    const s = document.createElement('div'); s.className = 'strip';
    s.style.left = (i * w) + 'px'; s.style.width = (w + .6) + 'px';
    const pc = page.cloneNode(true); pc.style.position = 'absolute'; pc.removeAttribute('id'); pc.removeAttribute('tabindex'); pc.setAttribute('aria-hidden', 'true');
    pc.style.width = W + 'px'; pc.style.left = (-i * w) + 'px';
    s.appendChild(pc);
    const sh = document.createElement('div'); sh.className = 'shade'; s.appendChild(sh);
    frag.appendChild(s); strips.push({ s, pc, sh, i });
  }

  // which strips crush: the impact half, folded zig-zag toward the middle
  const order = fromLeft ? strips.slice(0, Math.ceil(N * .5)).reverse() : strips.slice(Math.floor(N * .5));
  const M = order.length, theta = 74, cosT = Math.cos(theta * Math.PI / 180), sinT = Math.sin(theta * Math.PI / 180);
  const startX = fromLeft ? (N - M) * w : (N - M) * w; // the first strip that bends stays put
  crushX = fromLeft ? M * w : (N - M) * w;

  if (reduce) { status.textContent = 'Crash'; makeDents(order, w, st, fromLeft); return; }

  // headlights flare in
  status.textContent = 'Headlights';
  screech(.75);
  if (fromLeft) lights.style.transform = 'scaleX(-1)';
  anims.push(lights.animate([{ opacity: 0 }, { opacity: .55, offset: .5 }, { opacity: 1 }], { duration: 750, easing: 'ease-in', fill: 'forwards' }));
  anims.push(page.animate([{ filter: 'brightness(1)' }, { filter: 'brightness(.62) contrast(1.05)', offset: .35 }, { filter: 'brightness(.7) contrast(1.05)' }], { duration: 750, easing: 'ease-in', fill: 'forwards' }));

  later(() => {
    if (!fired) return;
    status.textContent = 'Impact';
    crunch();
    stripsEl.appendChild(frag);
    strips.forEach(p => p.pc.scrollTop = st);
    page.style.visibility = 'hidden';
    anims.push(flash.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, easing: 'ease-out' }));
    if (fromLeft) flash.style.transform = 'scaleX(-1)';
    anims.push(lights.animate([{ opacity: 1 }, { opacity: .25 }], { duration: 500, fill: 'forwards' }));
    stripsEl.style.filter = 'brightness(.78) contrast(1.05)';
    // the whole page lurches away from the hit
    const push = fromLeft ? 1 : -1;
    anims.push(stripsEl.animate([{ transform: 'none' }, { transform: `translate(${push * 26}px,-6px) rotate(${push * .8}deg)`, offset: .25 }, { transform: `translate(${push * -6}px,3px)`, offset: .55 }, { transform: `translate(${push * 3}px,-1px)`, offset: .8 }, { transform: 'none' }], { duration: 700, easing: 'ease-out' }));

    // fold: each crushed strip turns about its own edge; together they zig-zag like an accordion
    let x = fromLeft ? M * w : (N - M) * w, z = 0;
    order.forEach((p, k) => {
      const even = k % 2 === 0;
      const a = (even ? 1 : -1) * theta * (fromLeft ? -1 : 1);
      const dy = rnd(-8, 8), rx = rnd(-5, 5);
      const delay = (M - 1 - k) * 12;
      let tx;
      if (fromLeft) {
        // folds stack leftward from the middle; the strip's right edge is its hinge
        p.s.style.transformOrigin = '100% 50%';
        const right = x; x -= w * cosT;
        tx = right - (p.i + 1) * w;
      } else {
        p.s.style.transformOrigin = '0 50%';
        tx = x - p.i * w; x += w * cosT;
      }
      const zz = z; z = even ? -w * sinT : 0;
      anims.push(p.s.animate([
        { transform: 'none' },
        { transform: `translate3d(${tx}px,${dy}px,${zz}px) rotateY(${a}deg) rotateX(${rx}deg)` }
      ], { duration: 360, delay, easing: 'cubic-bezier(.15,.9,.25,1)', fill: 'forwards' }));
      // light on one face of each fold, shadow on the next
      p.sh.style.background = even
        ? 'linear-gradient(90deg,rgba(255,255,255,.55),rgba(255,255,255,0) 40%,rgba(0,0,0,.25))'
        : 'linear-gradient(90deg,rgba(0,0,0,.55),rgba(0,0,0,.25) 60%,rgba(255,255,255,.3))';
      anims.push(p.sh.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay, fill: 'forwards' }));
    });
    // the rest of the page buckles a little near the crush
    strips.filter(p => !order.includes(p)).forEach(p => {
      const near = fromLeft ? p.i - M : (N - M) - 1 - p.i;
      if (near > 2) return;
      anims.push(p.s.animate([{ transform: 'none' }, { transform: `translate3d(0,${rnd(-3, 3)}px,${(3 - near) * -6}px) rotateY(${(fromLeft ? 1 : -1) * (3 - near) * 4}deg)` }], { duration: 360, easing: 'cubic-bezier(.15,.9,.25,1)', fill: 'forwards' }));
    });
    sprayAt(fromLeft ? M * w * cosT : W - M * w * cosT + rnd(0, 20));

    // springs back out, dents stay
    later(() => {
      if (!fired) return;
      status.textContent = 'Springing back';
      groan();
      anims.push(lights.animate([{ opacity: .25 }, { opacity: 0 }], { duration: 900, fill: 'forwards' }));
      stripsEl.style.transition = 'filter .85s'; stripsEl.style.filter = 'brightness(1)';
      strips.forEach(p => {
        const cur = getComputedStyle(p.s).transform;
        p.s.getAnimations().forEach(a => a.cancel());
        anims.push(p.s.animate([{ transform: cur }, { transform: 'none' }], { duration: 850, easing: 'cubic-bezier(.4,0,.2,1.15)', fill: 'forwards' }));
        p.sh.getAnimations().forEach(a => a.cancel());
        p.sh.style.opacity = 1;
        anims.push(p.sh.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 850, fill: 'forwards' }));
      });
      later(() => {
        if (!fired) return;
        page.style.visibility = '';
        stripsEl.innerHTML = '';
        makeDents(order, w, st, fromLeft);
        page.getAnimations().forEach(a => a.cancel());
        stripsEl.style.filter = ''; stripsEl.style.transition = '';
        status.textContent = 'Keep reading';
      }, 900);
    }, 1900);
  }, 750);
}

// faint creases left where it folded, drawn into the page so they scroll with it
function makeDents(order, w, st, fromLeft) {
  dents = document.createElement('canvas'); dents.className = 'dents';
  dents.width = W * dpr; dents.height = H * dpr; dents.style.top = st + 'px'; dents.style.height = H + 'px';
  const d = dents.getContext('2d'); d.setTransform(dpr, 0, 0, dpr, 0, 0);
  order.forEach((p, k) => {
    const x = fromLeft ? (p.i + 1) * w : p.i * w;
    const g = d.createLinearGradient(x - 10, 0, x + 10, 0);
    const dark = k % 2 ? .16 : .1;
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.45, `rgba(0,0,0,${dark})`); g.addColorStop(.55, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    d.fillStyle = g;
    d.beginPath();
    for (let y = 0; y <= H; y += 20) { const xx = x + Math.sin(y * .05 + k) * 2; y === 0 ? d.moveTo(xx - 10, y) : d.lineTo(xx - 10, y); }
    for (let y = H; y >= 0; y -= 20) { const xx = x + Math.sin(y * .05 + k) * 2; d.lineTo(xx + 10, y); }
    d.closePath(); d.fill();
  });
  page.appendChild(dents);
}

function reset() {
  fired = false;
  cancelAnimationFrame(raf); raf = 0; parts = [];
  timers.forEach(clearTimeout); timers = [];
  anims.forEach(a => a.cancel()); anims = [];
  stripsEl.innerHTML = ''; stripsEl.style.filter = ''; stripsEl.style.transition = '';
  if (dents) { dents.remove(); dents = null; }
  page.style.visibility = ''; lights.style.transform = ''; flash.style.transform = '';
  if (W) ctx.clearRect(0, 0, W, H);
  status.textContent = 'Waiting for the reader to reach the marked line';
}


      return { play() { audio = env.audio; play(); }, reset, release: typeof release === 'function' ? release : null, settle: typeof settle === 'function' ? settle : null };
    } });
  }
});
