/* Spell burn (Fantasy). Ported from the DreamKit effects library demo with the engine's port adapter. */
DK.register('spell', {
  label: "Spell burn", genre: "Fantasy",
  blurb: "A glowing sigil burns itself into the page, cracks spread, and it all flares at once.",
  options: [],
  create({ spec, marker, endMarker, dk }) {
    dk.style('dkx-spell', ".dkx-spell .dim{position:absolute;inset:0;z-index:2;pointer-events:none;opacity:0;background:radial-gradient(70% 60% at 50% 48%,rgba(30,28,50,.55),rgba(8,6,16,.92));mix-blend-mode:multiply}\n.dkx-spell svg.sigil{position:absolute;inset:0;z-index:3;width:100%;height:100%;pointer-events:none}\n.dkx-spell canvas.motes{position:absolute;inset:0;z-index:4;width:100%;height:100%;pointer-events:none}\n.dkx-spell .flash{position:absolute;inset:0;z-index:5;background:radial-gradient(circle at 50% 48%,#ffffff,#aef0ff 40%,#5b3cff 100%);opacity:0;pointer-events:none;mix-blend-mode:screen}");
    return dk.port({ cls: 'dkx-spell', maxMs: 19200, spec, html: `
    
    <div class="dim" id="dim"></div>
    <svg class="sigil" id="sigil" aria-hidden="true"></svg>
    <canvas class="motes" id="motes" aria-hidden="true"></canvas>
    <div class="flash" id="flash"></div>
  `, build(env) {
      const { $, root } = env, stage = root, page = env.scroller, status = { textContent: '' };

const dim = $('dim');
const sigil = $('sigil');
const flash = $('flash');
const canvas = $('motes'), ctx = canvas.getContext('2d');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
let fired = false, audio = null, anims = [], timers = [], raf = 0, last = 0, W = 0, H = 0, dpr = 1, motes = [], live = [], hum = null;
const later = (fn, ms) => timers.push(setTimeout(fn, ms));
const f1 = n => n.toFixed(1);
let seed = 7;
const r = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;

// an invented rune: a stem and a few strokes, in a unit box
function rune() {
  const s = [];
  const x0 = .5 + (r() - .5) * .2;
  s.push(`M${f1(x0 * 10)} 0 L${f1(x0 * 10 + (r() - .5) * 2)} 10`);
  for (let i = 0; i < 2 + Math.floor(r() * 3); i++) {
    const y = r() * 9, side = r() < .5 ? -1 : 1, len = 2.5 + r() * 3.5, dy = (r() - .5) * 5;
    s.push(`M${f1(x0 * 10)} ${f1(y)} l${f1(side * len)} ${f1(dy)}`);
    if (r() < .35) s.push(`l${f1(-side * 1.5)} ${f1(2)}`);
  }
  if (r() < .4) s.push(`M${f1(x0 * 10 - 2.5)} ${f1(5 + r() * 3)} a2 2 0 1 0 5 0`);
  return s.join(' ');
}

// one burning line: scorch, glow and a white-hot core, drawn on with the same dash
function burnLine(d, w, tf = '', cls = '') {
  return `<g class="burn ${cls}" ${tf ? `transform="${tf}"` : ''}>
    <path class="scorch" d="${d}" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="1" fill="none" stroke="#3a1c08" stroke-width="${f1(w * 4.2)}" stroke-linecap="round" stroke-linejoin="round" opacity=".55" filter="url(#soft)"/>
    <path class="glow" d="${d}" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="1" fill="none" stroke="#56d8ff" stroke-width="${f1(w * 3.2)}" stroke-linecap="round" stroke-linejoin="round" filter="url(#bloom)" style="mix-blend-mode:screen"/>
    <path class="core" d="${d}" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="1" fill="none" stroke="#f2fdff" stroke-width="${f1(w)}" stroke-linecap="round" stroke-linejoin="round"/>
  </g>`;
}

function crackPath(cx, cy, ang, R, W2, H2) {
  let x = cx + Math.cos(ang) * R, y = cy + Math.sin(ang) * R, a = ang, d = `M${f1(x)} ${f1(y)}`, pts = [[x, y]];
  for (let i = 0; i < 60; i++) {
    a += (r() - .5) * .7;
    const step = 10 + r() * 16;
    x += Math.cos(a) * step; y += Math.sin(a) * step;
    d += ` L${f1(x)} ${f1(y)}`; pts.push([x, y]);
    if (x < -20 || y < -20 || x > W2 + 20 || y > H2 + 20) break;
  }
  return { d, pts };
}

function build() {
  seed = 7;
  W = stage.clientWidth; H = stage.clientHeight;
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = W * dpr; canvas.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const cx = W / 2, cy = H * .48, R = Math.min(W, H) * .33, lw = Math.max(1.6, R / 90);
  sigil.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const circle = (rad) => `M${f1(cx + rad)} ${f1(cy)} A${f1(rad)} ${f1(rad)} 0 1 1 ${f1(cx - rad)} ${f1(cy)} A${f1(rad)} ${f1(rad)} 0 1 1 ${f1(cx + rad)} ${f1(cy)}`;
  let star = '';
  for (let i = 0; i <= 7; i++) { const a = -Math.PI / 2 + i * 3 * 2 * Math.PI / 7, x = cx + Math.cos(a) * R * .74, y = cy + Math.sin(a) * R * .74; star += (i ? ' L' : 'M') + f1(x) + ' ' + f1(y); }
  let runes = '';
  const n = 14, rs = R * .12;
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + i * 2 * Math.PI / n, x = cx + Math.cos(a) * R * .87, y = cy + Math.sin(a) * R * .87;
    runes += burnLine(rune(), lw * .8 / (rs / 10), `translate(${f1(x)} ${f1(y)}) rotate(${f1(a * 180 / Math.PI + 90)}) scale(${f1(rs / 10)}) translate(-5 -5)`, 'rune');
  }
  const center = `M${f1(cx)} ${f1(cy - R * .2)} L${f1(cx)} ${f1(cy + R * .2)} M${f1(cx - R * .14)} ${f1(cy - R * .06)} L${f1(cx + R * .14)} ${f1(cy + R * .1)} M${f1(cx + R * .14)} ${f1(cy - R * .06)} L${f1(cx - R * .14)} ${f1(cy + R * .1)} ${circle(R * .1).replace(/^M/, 'M')}`;
  let cracks = '';
  live = [];
  for (let i = 0; i < 9; i++) {
    const a = i * 2 * Math.PI / 9 + (r() - .5) * .4, c = crackPath(cx, cy, a, R * 1.02, W, H);
    cracks += burnLine(c.d, lw * 1.1, '', 'crack');
    live.push(c.pts);
    const p = c.pts[Math.floor(c.pts.length * (.3 + r() * .4))];
    if (p) { const b = crackPath(p[0], p[1], a + (r() < .5 ? .9 : -.9), 0, W, H); const short = b.d.split(' L').slice(0, 8).join(' L'); cracks += burnLine(short, lw * .7, '', 'crack'); }
  }
  sigil.innerHTML = `<defs>
      <filter id="bloom" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="${f1(lw * 2.2)}"/></filter>
      <filter id="soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="${f1(lw * 1.4)}"/></filter>
      <radialGradient id="aura"><stop offset="0" stop-color="#7b5cff" stop-opacity=".35"/><stop offset=".6" stop-color="#3a9cff" stop-opacity=".12"/><stop offset="1" stop-color="#3a9cff" stop-opacity="0"/></radialGradient>
    </defs>
    <circle id="aura" cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(R * 1.35)}" fill="url(#aura)" opacity="0" style="mix-blend-mode:screen"/>
    <g id="g-cracks">${cracks}</g>
    <g id="g-outer">${burnLine(circle(R), lw * 1.2)}</g>
    <g id="g-inner">${burnLine(circle(R * .76), lw)}</g>
    <g id="g-star">${burnLine(star, lw * .9)}</g>
    <g id="g-runes">${runes}</g>
    <g id="g-center">${burnLine(center, lw)}</g>`;
  return { cx, cy, R };
}

// draw a group's lines on, and remember them so sparks can rise from what is lit
function drawOn(id, dur, stagger = 0) {
  sigil.querySelectorAll(`#${id} .burn`).forEach((g, i) => {
    g.querySelectorAll('path').forEach(p => anims.push(p.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: dur, delay: i * stagger, easing: 'cubic-bezier(.45,.05,.55,.95)', fill: 'forwards' })));
  });
}

function frame(now) {
  const dt = Math.min(.05, (now - (last || now)) / 1000); last = now;
  ctx.clearRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'lighter';
  for (const m of motes) {
    m.life += dt; m.x += m.vx * dt; m.y += m.vy * dt; m.vy -= 10 * dt;
    const k = m.life / m.max, a = (1 - k);
    const g = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, m.s * 3);
    g.addColorStop(0, `rgba(220,250,255,${a.toFixed(3)})`); g.addColorStop(.4, `rgba(90,200,255,${(a * .5).toFixed(3)})`); g.addColorStop(1, 'rgba(90,120,255,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(m.x, m.y, m.s * 3, 0, 6.283); ctx.fill();
  }
  motes = motes.filter(m => m.life < m.max);
  ctx.globalCompositeOperation = 'source-over';
  raf = requestAnimationFrame(frame);
}
function sparks(n, src) {
  for (let i = 0; i < n; i++) {
    const p = src();
    if (p) motes.push({ x: p[0], y: p[1], vx: (Math.random() - .5) * 40, vy: -20 - Math.random() * 60, s: .8 + Math.random() * 1.8, life: 0, max: .8 + Math.random() * 1.4 });
  }
}

// sound
function noise(dur) {
  const rate = audio.sampleRate, buf = audio.createBuffer(1, Math.floor(rate * dur), rate), d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const s = audio.createBufferSource(); s.buffer = buf; return s;
}
function startHum(dur) {
  if (!audio) return;
  const t = audio.currentTime, lp = audio.createBiquadFilter(), g = audio.createGain();
  lp.type = 'lowpass'; lp.frequency.setValueAtTime(180, t); lp.frequency.linearRampToValueAtTime(1400, t + dur);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.16, t + dur);
  lp.connect(g).connect(audio.destination);
  [55, 82.4, 110.3, 164.6, 220.5].forEach(f => { const o = audio.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * 1.06, t + dur); o.connect(lp); o.start(t); o.stop(t + dur + 4); });
  hum = g;
}
function sizzle(at, dur, vol) {
  if (!audio) return;
  const t = audio.currentTime + at, n = noise(dur), bp = audio.createBiquadFilter(), g = audio.createGain();
  bp.type = 'bandpass'; bp.frequency.value = 5200; bp.Q.value = 1.2;
  g.gain.setValueAtTime(0, t);
  for (let i = 0; i < dur * 25; i++) g.gain.setValueAtTime(vol * (.3 + Math.random() * .7), t + i / 25);
  g.gain.setValueAtTime(0, t + dur);
  n.connect(bp).connect(g).connect(audio.destination); n.start(t);
}
function crackSnd(at, vol) {
  if (!audio) return;
  const t = audio.currentTime + at, n = noise(.25), hp = audio.createBiquadFilter(), g = audio.createGain();
  hp.type = 'highpass'; hp.frequency.value = 900; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + .25);
  n.connect(hp).connect(g).connect(audio.destination); n.start(t);
  const o = audio.createOscillator(), og = audio.createGain();
  o.frequency.setValueAtTime(90, t); o.frequency.exponentialRampToValueAtTime(40, t + .2);
  og.gain.setValueAtTime(vol * 1.2, t); og.gain.exponentialRampToValueAtTime(.001, t + .25);
  o.connect(og).connect(audio.destination); o.start(t); o.stop(t + .26);
}
function boom(at) {
  if (!audio) return;
  const t = audio.currentTime + at, n = noise(2.5), lp = audio.createBiquadFilter(), g = audio.createGain();
  lp.type = 'lowpass'; lp.frequency.setValueAtTime(3000, t); lp.frequency.exponentialRampToValueAtTime(120, t + 2.2);
  g.gain.setValueAtTime(.8, t); g.gain.exponentialRampToValueAtTime(.001, t + 2.5);
  n.connect(lp).connect(g).connect(audio.destination); n.start(t);
  [523.3, 784, 1046.5, 1568].forEach((f, i) => { const o = audio.createOscillator(), og = audio.createGain(), tt = t + .4 + i * .12; o.frequency.value = f; og.gain.setValueAtTime(.05, tt); og.gain.exponentialRampToValueAtTime(.0005, tt + 2.6); o.connect(og).connect(audio.destination); o.start(tt); o.stop(tt + 2.7); });
  if (hum) hum.gain.setTargetAtTime(0, t + .2, .6);
}

function play() {
  if (fired) return;
  fired = true;
  env.done(13200);
  page.style.overflowY = 'hidden';
  const { cx, cy, R } = build();
  const ring = rad => () => { const a = Math.random() * 6.283; return [cx + Math.cos(a) * rad, cy + Math.sin(a) * rad]; };
  if (reduce) {
    dim.style.opacity = .7;
    sigil.querySelectorAll('path').forEach(p => p.setAttribute('stroke-dashoffset', 0));
    return;
  }
  raf = requestAnimationFrame(frame);
  status.textContent = 'The light drains into the page';
  startHum(7.2);
  anims.push(dim.animate([{ opacity: 0 }, { opacity: .85 }], { duration: 1600, easing: 'ease-in', fill: 'forwards' }));
  anims.push(sigil.querySelector('#aura').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 5000, delay: 600, fill: 'forwards' }));
  later(() => { status.textContent = 'A circle burns into the paper'; drawOn('g-outer', 1300); sizzle(0, 1.3, .12); }, 500);
  later(() => { drawOn('g-inner', 1100); sizzle(0, 1.1, .1); }, 1300);
  later(() => { drawOn('g-star', 1300); sizzle(0, 1.3, .12); }, 2000);
  later(() => { status.textContent = 'Runes'; drawOn('g-runes', 420, 140); sizzle(0, 2.4, .08); }, 2700);
  later(() => { drawOn('g-center', 700); sizzle(0, .7, .14); }, 4700);
  for (let i = 0; i < 26; i++) later(() => sparks(4, Math.random() < .5 ? ring(R) : ring(R * .76)), 600 + i * 180);
  later(() => {
    status.textContent = 'The page cracks open';
    const groups = [...sigil.querySelectorAll('#g-cracks .burn')];
    groups.forEach((g, i) => later(() => {
      g.querySelectorAll('path').forEach(p => anims.push(p.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 650, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'forwards' })));
      crackSnd(0, .35);
      anims.push(env.shake([{ transform: 'none' }, { transform: `translate(${(Math.random() - .5) * 8}px,${(Math.random() - .5) * 6}px)` }, { transform: 'none' }], { duration: 160 }));
      const pts = live[Math.min(live.length - 1, Math.floor(i / 2))];
      sparks(12, () => pts[Math.floor(Math.random() * pts.length)]);
    }, i * 130));
  }, 5400);
  later(() => {
    status.textContent = 'It all flares at once';
    boom(0);
    anims.push(flash.animate([{ opacity: 0 }, { opacity: .95 }, { opacity: .3, offset: .4 }, { opacity: 0 }], { duration: 1500, easing: 'ease-out' }));
    anims.push(env.shake([{ transform: 'none' }, { transform: 'translate(-9px,6px)' }, { transform: 'translate(8px,-7px)' }, { transform: 'translate(-4px,3px)' }, { transform: 'none' }], { duration: 500 }));
    sigil.querySelectorAll('.glow').forEach(g => anims.push(g.animate([{ opacity: 1, strokeWidth: g.getAttribute('stroke-width') }, { opacity: 1, strokeWidth: (+g.getAttribute('stroke-width') * 2.6) + 'px', offset: .25 }, { opacity: .25, strokeWidth: g.getAttribute('stroke-width') }], { duration: 3200, easing: 'ease-out', fill: 'forwards' })));
    sigil.querySelectorAll('.core').forEach(c => anims.push(c.animate([{ stroke: '#f2fdff' }, { stroke: '#f2fdff', offset: .3 }, { stroke: '#2a1506' }], { duration: 3600, easing: 'ease-in', fill: 'forwards' })));
    sigil.querySelectorAll('.scorch').forEach(c => anims.push(c.animate([{ opacity: .55 }, { opacity: .9 }], { duration: 3000, fill: 'forwards' })));
    sparks(120, () => { const pts = live[Math.floor(Math.random() * live.length)]; return pts[Math.floor(Math.random() * pts.length)]; });
    anims.push(dim.animate([{ opacity: .85 }, { opacity: .45 }], { duration: 3600, delay: 800, fill: 'forwards' }));
  }, 7200);
  later(() => {
    status.textContent = 'Burned in, still glowing';
    sigil.querySelectorAll('.glow').forEach(g => anims.push(g.animate([{ opacity: .25 }, { opacity: .5 }, { opacity: .25 }], { duration: 2600, iterations: Infinity, easing: 'ease-in-out' })));
  }, 10600);
}

function reset() {
  fired = false;
  cancelAnimationFrame(raf); raf = 0; last = 0;
  timers.forEach(clearTimeout); timers = [];
  anims.forEach(a => a.cancel()); anims = [];
  sigil.innerHTML = ''; motes = []; ctx.clearRect(0, 0, W, H);
  dim.style.opacity = '';
  page.style.overflowY = '';
  status.textContent = 'Waiting for the reader to reach the marked line';
}


      return { play() { audio = env.audio; play(); }, reset, release: typeof release === 'function' ? release : null };
    } });
  }
});
