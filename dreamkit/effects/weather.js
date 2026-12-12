/* Weather (Any genre). Ported from the DreamKit effects library demo with the engine's port adapter. */
DK.register('weather', {
  label: "Weather", genre: "Any genre",
  blurb: "Snow, fog, rain or drifting embers settle over the page from this line until the weather clears.",
  options: [{"key": "weather", "label": "Weather", "values": ["snow", "rain", "fog", "embers"]}, {"key": "intensity", "label": "Strength", "values": ["1", ".6", ".3"]}, {"key": "until", "label": "Clears at", "type": "phrase"}],
  create({ spec, marker, endMarker, dk }) {
    dk.font("https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;700&family=IBM+Plex+Mono:wght@500&family=Source+Serif+4:ital,opsz,wght@0,8..60,400;1,8..60,400&family=Inter:wght@400;500;600&display=swap");
    dk.style('dkx-weather', ".dkx-weather .tint{position:absolute;inset:0;z-index:2;pointer-events:none;opacity:0}\n.dkx-weather #tSnow{background:linear-gradient(180deg,rgba(150,180,220,.35),rgba(200,215,235,.15));mix-blend-mode:multiply}\n.dkx-weather #tRain{background:linear-gradient(180deg,rgba(70,85,110,.45),rgba(110,120,140,.3));mix-blend-mode:multiply}\n.dkx-weather #tFog{background:radial-gradient(80% 65% at 50% 50%,rgba(235,235,232,.08),rgba(228,228,225,.45))}\n.dkx-weather #tEmb{background:radial-gradient(110% 60% at 50% 115%,rgba(255,120,30,.45),rgba(255,140,60,.1) 60%,transparent);mix-blend-mode:multiply}\n.dkx-weather canvas.sky{position:absolute;inset:0;z-index:3;width:100%;height:100%;pointer-events:none}\n.dkx-weather .chip{position:absolute;z-index:4;left:12px;top:12px;padding:6px 12px;border-radius:999px;background:rgba(20,18,16,.72);color:#f3efe6;font:600 12px/1 Inter,sans-serif;opacity:0;transition:opacity .5s}\n.dkx-weather .presets{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px;align-items:center}\n.dkx-weather .presets span{font-size:14px;color:var(--muted);margin-right:4px}\n.dkx-weather .chip{top:calc(var(--dk-top,58px) + 34px)}");
    if (spec.text) marker.dataset.effectText = spec.text;
    if (spec.count) marker.dataset.count = spec.count;
    for (const [k, v] of Object.entries(spec)) if (!['effect', 'after', 'until', 'text', 'count'].includes(k) && typeof v === 'string') marker.dataset[k] = v;
    return dk.port({ cls: 'dkx-weather', maxMs: 180000, spec, snapshot: false, html: `
    
    <div class="tint" id="tSnow"></div><div class="tint" id="tFog"></div><div class="tint" id="tRain"></div><div class="tint" id="tEmb"></div>
    <canvas class="sky" id="sky" aria-hidden="true"></canvas>
    <div class="chip" id="chip"></div>
  `, build(env) {
      const { $, root } = env, stage = root, page = env.scroller, status = { textContent: '' };

const cv = $('sky'), ctx = cv.getContext('2d');
const tints = { snow: $('tSnow'), fog: $('tFog'), rain: $('tRain'), embers: $('tEmb') };
const chip = $('chip');
const soundBtn = $('sound'), markBtn = $('mark');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const markers = [...page.querySelectorAll('[data-effect="weather"]')];
const NAMES = { snow: 'Snow', fog: 'Fog', rain: 'Rain', embers: 'Embers', clear: 'Clear skies' };
let W = 0, H = 0, dpr = 1, raf = 0, last = 0, lastScroll = 0, override = null, current = 'clear';
const level = { snow: 0, fog: 0, rain: 0, embers: 0 }, target = { snow: 0, fog: 0, rain: 0, embers: 0 };
let flakes = [], drops = [], splashes = [], banks = [], sparks = [];
const rnd = (a, b) => a + Math.random() * (b - a);

function size() {
  W = stage.clientWidth; H = stage.clientHeight; dpr = Math.min(2, devicePixelRatio || 1);
  cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  // fog banks: a few big soft shapes per layer, made once
  banks = [];
  for (let l = 0; l < 3; l++) for (let i = 0; i < 5; i++) banks.push({ x: (Math.random() < .5 ? rnd(-.35, .2) : rnd(.8, 1.35)) * W, y: rnd(-.1, 1.05) * H, r: rnd(.35, .7) * Math.max(W, H), v: (6 + l * 6) * (Math.random() < .5 ? 1 : -1), a: rnd(.06, .12), l });
}
size();
addEventListener('resize', size);

// which weather the reader is in: the last marker above the reading line
function fromScroll() {
  const line = page.scrollTop + page.clientHeight * .65, pr = page.getBoundingClientRect();
  let w = 'clear', k = 1;
  markers.forEach(m => { const y = m.getBoundingClientRect().top - pr.top + page.scrollTop; if (y < line) { w = m.dataset.weather; k = parseFloat(m.dataset.intensity || '1'); } });
  return [w, k];
}
function setWeather(w, k) {
  if (w === current && target[w] === k) return;
  current = w;
  for (const key in target) target[key] = key === w ? k : 0;
  chip.textContent = NAMES[w]; chip.style.opacity = w === 'clear' ? 0 : 1;
  status.textContent = NAMES[w];
  document.querySelectorAll('[data-try]').forEach(b => b.setAttribute('aria-pressed', String(override === b.dataset.try)));
  ambience(w, k);
  if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
}
page.addEventListener('scroll', () => {
  // weather drifts with the page a little as it scrolls
  const d = page.scrollTop - lastScroll; lastScroll = page.scrollTop;
  flakes.forEach(f => f.y -= d * f.z * .5); drops.forEach(r => r.y -= d * r.z * .4); sparks.forEach(s => s.y -= d * .4); banks.forEach(b => b.y -= d * (.15 + b.l * .1));
  
}, { passive: true });

// if a frame ever fails, let the next change of weather start the loop again rather than leave it stuck
let lastDrawn = 0;
function frame(now) { lastDrawn = performance.now(); try { draw(lastDrawn); } catch (e) { raf = 0; console.error(e); } }
// some embedded viewers pause animation frames; a slow timer keeps the weather moving if that happens
const ivl = setInterval(() => { if (raf && performance.now() - lastDrawn > 300) { cancelAnimationFrame(raf); frame(); } }, 300);
function draw(now) {
  // a frame can carry a timestamp a little earlier than the last one: never step backwards
  const dt = Math.max(0, Math.min(.05, (now - last) / 1000)); last = Math.max(last, now);
  let active = false;
  for (const k in level) {
    level[k] += (target[k] - level[k]) * Math.min(1, dt * 1.4);
    level[k] = Math.max(0, Math.min(1, level[k]));
    if (Math.abs(target[k] - level[k]) < .003) level[k] = target[k];
    tints[k].style.opacity = level[k].toFixed(3);
    if (level[k] > .001) active = true;
  }
  ctx.clearRect(0, 0, W, H);
  const still = reduce ? 0 : 1;

  // fog: layered soft banks drifting sideways, thinner in the middle of the page
  if (level.fog > .001) {
    for (const b of banks) {
      b.x += b.v * dt * still;
      if (b.x - b.r > W * 1.2) b.x = -b.r; if (b.x + b.r < -W * .2) b.x = W + b.r;
      if (b.y > H * 1.3) b.y -= H * 1.5; if (b.y < -H * .3) b.y += H * 1.5;
      const g = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r);
      g.addColorStop(0, `rgba(238,238,235,${b.a * level.fog})`); g.addColorStop(.6, `rgba(232,232,229,${b.a * .5 * level.fog})`); g.addColorStop(1, 'rgba(230,230,228,0)');
      ctx.fillStyle = g; ctx.fillRect(b.x - b.r, b.y - b.r, b.r * 2, b.r * 2);
    }
  }

  // snow: three depths, near flakes bigger, slower sway far away
  const wantFlakes = Math.max(0, Math.round(140 * level.snow));
  while (flakes.length < wantFlakes) { const z = Math.random() < .5 ? .4 : Math.random() < .6 ? .7 : 1; flakes.push({ x: rnd(0, W), y: reduce || (flakes.length < 20 && level.snow < .2) ? rnd(-H * .1, H) : rnd(-H * .3, 0), z, r: z * rnd(1.2, 3.2), sw: rnd(0, 6), sp: rnd(.6, 1.4) }); }
  if (flakes.length > wantFlakes && level.snow < target.snow + .01) flakes.length = Math.max(wantFlakes, flakes.length - 2, 0);
  for (const f of flakes) {
    f.y += (18 + 38 * f.z) * f.sp * dt * still; f.sw += dt * f.sp; f.x += Math.sin(f.sw) * 14 * f.z * dt * still + 6 * dt * still;
    if (f.y > H + 6) { f.y = -6; f.x = rnd(0, W); } if (f.x > W + 6) f.x = -6;
    // a faint cool edge so white flakes still show against pale paper
    ctx.fillStyle = `rgba(120,140,170,${.28 * Math.min(1, level.snow * 1.3)})`;
    ctx.beginPath(); ctx.arc(f.x + .4, f.y + .6, f.r + .7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = `rgba(255,255,255,${(.7 + .3 * f.z) * Math.min(1, level.snow * 1.3)})`;
    ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2); ctx.fill();
    if (f.z === 1) { ctx.fillStyle = `rgba(255,255,255,${.15 * level.snow})`; ctx.beginPath(); ctx.arc(f.x, f.y, f.r * 2.2, 0, Math.PI * 2); ctx.fill(); }
  }

  // rain: slanted streaks in two depths, with splashes
  const wantDrops = Math.max(0, Math.round(160 * level.rain));
  while (drops.length < wantDrops) { const z = Math.random() < .5 ? .6 : 1; drops.push({ x: rnd(-.1, 1.1) * W, y: reduce ? rnd(0, H) : rnd(-H, 0), z, len: z * rnd(12, 22), v: z * rnd(700, 950) }); }
  if (drops.length > wantDrops) drops.length = Math.max(wantDrops, drops.length - 3, 0);
  ctx.lineCap = 'round';
  for (const r of drops) {
    r.y += r.v * dt * still; r.x -= r.v * .18 * dt * still;
    if (r.y > H * rnd(.55, 1.02)) { if (Math.random() < .35) splashes.push({ x: r.x, y: r.y, t: 0, z: r.z }); r.y = rnd(-60, -10); r.x = rnd(-.05, 1.15) * W; }
    ctx.strokeStyle = `rgba(70,90,120,${(.25 + .3 * r.z) * level.rain})`; ctx.lineWidth = r.z * 1.2;
    ctx.beginPath(); ctx.moveTo(r.x, r.y); ctx.lineTo(r.x + r.len * .18, r.y - r.len); ctx.stroke();
  }
  splashes = splashes.filter(s => (s.t += dt) < .25);
  for (const s of splashes) { const k = s.t / .25; ctx.strokeStyle = `rgba(80,100,130,${(1 - k) * .45 * level.rain})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(s.x, s.y, 2 + k * 7 * s.z, (2 + k * 7 * s.z) * .35, 0, 0, Math.PI * 2); ctx.stroke(); }

  // embers: rising, flickering, wandering
  const wantSparks = Math.max(0, Math.round(70 * level.embers));
  while (sparks.length < wantSparks) sparks.push({ x: rnd(0, W), y: reduce ? rnd(H * .3, H) : H + rnd(0, H * .6), v: rnd(30, 80), sw: rnd(0, 6), r: rnd(1, 2.6), life: rnd(0, 1), f: rnd(4, 9) });
  if (sparks.length > wantSparks) sparks.length = Math.max(wantSparks, sparks.length - 1, 0);
  for (const s of sparks) {
    s.y -= s.v * dt * still; s.sw += dt * 1.6; s.x += Math.sin(s.sw) * 18 * dt * still; s.life += dt * .25;
    if (s.y < -10 || s.life > 1.2) { s.y = H + rnd(0, 40); s.x = rnd(0, W); s.life = 0; }
    const fl = .6 + .4 * Math.sin(now / 1000 * s.f + s.sw * 3), heat = Math.max(0, 1 - s.life);
    const a = level.embers * fl * Math.min(1, (H - s.y) / 40 + .2) * (.4 + .6 * heat);
    const g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r * 4);
    g.addColorStop(0, `rgba(255,${200 + 40 * heat | 0},120,${a})`); g.addColorStop(.3, `rgba(255,${120 + 60 * heat | 0},30,${a * .7})`); g.addColorStop(1, 'rgba(255,90,20,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(s.x, s.y, s.r * 4, 0, Math.PI * 2); ctx.fill();
  }

  if (active || flakes.length || drops.length || sparks.length) raf = requestAnimationFrame(frame);
  else raf = 0;
}

// sound: soft wind for snow, a low hush for fog, rain, and a crackling fire
let amb = null;
function noiseBuf(sec, shape) { const n = Math.floor(audio.sampleRate * sec), b = audio.createBuffer(1, n, audio.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * shape(i / n); return b; }
let audio = null;
function ambience(w, k) {
  if (!audio) return;
  const t = audio.currentTime;
  if (amb) { const old = amb; old.g.gain.setTargetAtTime(0, t, .6); setTimeout(() => { try { old.src.stop(); } catch (e) {} }, 3000); amb = null; }
  if (w === 'clear') return;
  const src = audio.createBufferSource(), f = audio.createBiquadFilter(), g = audio.createGain();
  src.loop = true;
  if (w === 'snow') { src.buffer = noiseBuf(4, x => .6 + .4 * Math.sin(x * Math.PI * 2)); f.type = 'bandpass'; f.frequency.value = 500; f.Q.value = .7; }
  if (w === 'fog') { src.buffer = noiseBuf(4, () => 1); f.type = 'lowpass'; f.frequency.value = 260; }
  if (w === 'rain') { src.buffer = noiseBuf(4, () => Math.random() < .02 ? 1.6 : .7); f.type = 'highpass'; f.frequency.value = 900; }
  if (w === 'embers') { src.buffer = noiseBuf(4, () => Math.random() < .012 ? 1 : .05); f.type = 'highpass'; f.frequency.value = 1500; }
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime((w === 'rain' ? .22 : .16) * k, t + 1.8);
  src.connect(f).connect(g).connect(audio.destination); src.start(t);
  amb = { src, g };
}


const stopAt = [];
let t0 = 0, ended = false;
function play() {
  t0 = performance.now();
  setWeather(env.spec.weather || 'snow', parseFloat(env.spec.intensity || '1'));
  if (!endMarker) stopAt.push(setTimeout(release, 16000));
}
function release() { if (ended) return; ended = true; stopAt.push(setTimeout(() => { setWeather('clear', 1); env.done(2600); }, Math.max(0, 9000 - (performance.now() - t0)))); }
function reset() { stopAt.forEach(clearTimeout); clearInterval(ivl); cancelAnimationFrame(raf); raf = 0; if (amb && audio) { try { amb.src.stop(); } catch (e) {} } amb = null; }

      return { play() { audio = env.audio; play(); }, reset, release: typeof release === 'function' ? release : null, settle: typeof settle === 'function' ? settle : null };
    } });
  }
});
