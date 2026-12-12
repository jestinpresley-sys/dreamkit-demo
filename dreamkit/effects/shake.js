/* Screen shake (Any genre). Ported from the DreamKit effects library demo with the engine's port adapter. */
DK.register('shake', {
  label: "Screen shake", genre: "Any genre",
  blurb: "The page jolts: a bump, a slam from one side, a long rumble, or a full quake with falling dust.",
  options: [{"key": "preset", "label": "Strength", "values": ["bump", "slam", "rumble", "quake"]}, {"key": "from", "label": "Hit from", "values": ["", "left", "right", "top", "bottom"]}],
  create({ spec, marker, endMarker, dk }) {
    dk.font("https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;700&family=IBM+Plex+Mono:wght@500&family=Source+Serif+4:ital,opsz,wght@0,8..60,400;1,8..60,400&family=Inter:wght@400;500;600&display=swap");
    dk.style('dkx-shake', ".dkx-shake .frame{position:relative;height:clamp(460px,70vh,620px);border-radius:3px;overflow:hidden;background:#1a1612}\n.dkx-shake canvas.dust{position:absolute;inset:0;z-index:2;width:100%;height:100%;pointer-events:none}\n.dkx-shake .presets{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px;align-items:center}\n.dkx-shake .presets span{font-size:14px;color:var(--muted);margin-right:4px}\n");
    if (spec.text) marker.dataset.effectText = spec.text;
    if (spec.count) marker.dataset.count = spec.count;
    for (const [k, v] of Object.entries(spec)) if (!['effect', 'after', 'until', 'text', 'count'].includes(k) && typeof v === 'string') marker.dataset[k] = v;
    return dk.port({ cls: 'dkx-shake', maxMs: 6000, spec, snapshot: false, html: `
      
      <canvas class="dust" id="dust" aria-hidden="true"></canvas>
    `, build(env) {
      const { $, root } = env, stage = root, page = env.scroller, status = { textContent: '' };

const cv = $('dust'), ctx = cv.getContext('2d');
const soundBtn = $('sound'), markBtn = $('mark');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const markers = [...page.querySelectorAll('[data-effect="screen-shake"]')];
const fired = new Set();
let audio = null, raf = 0, shakes = [], parts = [], W = 0, H = 0, dpr = 1;
const rnd = (a, b) => a + Math.random() * (b - a);

const PRESETS = {
  bump:   { amp: 7,  rot: .3,  dur: 350,  freq: 22, attack: .02, dust: 0,  label: 'Bump' },
  slam:   { amp: 18, rot: 1.2, dur: 600,  freq: 18, attack: .02, dust: 40, label: 'Slam' },
  rumble: { amp: 6,  rot: .25, dur: 2000, freq: 14, attack: .35, dust: 0,  label: 'Rumble' },
  quake:  { amp: 26, rot: 2,   dur: 2400, freq: 9,  attack: .08, dust: 90, label: 'Quake' }
};

// smooth noise so the shake wobbles like something physical instead of buzzing
const perm = Array.from({ length: 512 }, () => Math.random() * 2 - 1);
function noise(x, seed) {
  const i = Math.floor(x), f = x - i, s = f * f * (3 - 2 * f);
  const a = perm[(i + seed) & 511], b = perm[(i + 1 + seed) & 511];
  return a + (b - a) * s;
}

function size() {
  W = cv.clientWidth; H = cv.clientHeight; dpr = Math.min(2, devicePixelRatio || 1);
  cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function shake(name, from) {
  const p = PRESETS[name] || PRESETS.bump;
  status.textContent = p.label;
  sound(name);
  if (reduce) return;
  // a hit from one side knocks the page away from that side first
  const dir = { left: [1, 0], right: [-1, 0], top: [0, 1], bottom: [0, -1] }[from] || null;
  shakes.push({ p, t0: performance.now(), dir, seed: (Math.random() * 400) | 0 });
  if (p.dust) { size(); for (let i = 0; i < p.dust; i++) parts.push({ x: rnd(0, W), y: rnd(-20, 10), vx: rnd(-10, 10), vy: rnd(20, 120), life: 0, max: rnd(1, 2.2), s: rnd(1, 2.6) }); }
  if (!raf) raf = requestAnimationFrame(tick);
}

function tick(now) {
  let x = 0, y = 0, r = 0;
  shakes = shakes.filter(s => {
    const k = (now - s.t0) / s.p.dur;
    if (k >= 1) return false;
    // envelope: a fast attack (slower for a rumble), then a decay
    const env = k < s.p.attack ? k / s.p.attack : Math.pow(1 - (k - s.p.attack) / (1 - s.p.attack), 2);
    const t = (now - s.t0) / 1000 * s.p.freq;
    let nx = noise(t, s.seed), ny = noise(t, s.seed + 101);
    // the first push goes away from the hit
    if (s.dir && k < .18) { const push = 1 - k / .18; nx = nx * (1 - push) + s.dir[0] * push; ny = ny * (1 - push) + s.dir[1] * push; }
    x += nx * s.p.amp * env; y += ny * s.p.amp * env; r += noise(t, s.seed + 211) * s.p.rot * env;
    return true;
  });
  page.style.transform = stage.style.transform = shakes.length ? `translate(${x.toFixed(2)}px,${y.toFixed(2)}px) rotate(${r.toFixed(3)}deg)` : '';
  // dust
  ctx.clearRect(0, 0, W, H);
  const dt = 1 / 60;
  parts = parts.filter(p => (p.life += dt) < p.max);
  for (const p of parts) { p.vy += 120 * dt; p.x += p.vx * dt; p.y += p.vy * dt; ctx.fillStyle = `rgba(120,105,85,${(1 - p.life / p.max) * .6})`; ctx.fillRect(p.x, p.y, p.s, p.s); }
  if (shakes.length || parts.length) raf = requestAnimationFrame(tick);
  else { raf = 0; page.style.transform = stage.style.transform = ''; }
}

// sound: a low hit, a sharp slam, or a long rolling rumble
function noiseBuf(sec, shape) { const n = Math.floor(audio.sampleRate * sec), b = audio.createBuffer(1, n, audio.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * shape(i / n); return b; }
function sound(name) {
  if (!audio) return;
  const t = audio.currentTime;
  const hit = (f0, f1, dur, v) => { const o = audio.createOscillator(), g = audio.createGain(); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + dur * 1.3); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + dur * 1.35); };
  const rush = (dur, cut, v, shape) => { const n = audio.createBufferSource(), lp = audio.createBiquadFilter(), g = audio.createGain(); n.buffer = noiseBuf(dur, shape); lp.type = 'lowpass'; lp.frequency.value = cut; g.gain.value = v; n.connect(lp).connect(g).connect(audio.destination); n.start(t); };
  if (name === 'bump') { hit(120, 50, .15, .5); rush(.08, 900, .3, x => Math.pow(1 - x, 4)); }
  if (name === 'slam') { hit(140, 40, .22, .8); rush(.25, 2600, .6, x => Math.pow(1 - x, 5)); }
  if (name === 'rumble') { rush(2.4, 140, 1.4, x => Math.sin(Math.min(1, x / .2) * Math.PI / 2) * Math.pow(1 - x, 1.2)); hit(55, 30, 1.6, .35); }
  if (name === 'quake') { rush(2.8, 220, 1.6, x => (x < .05 ? x / .05 : Math.pow(1 - x, 1.4)) * (Math.random() < .05 ? 1.6 : 1)); hit(70, 25, 2, .6); }
}

// scrolling the scene: each marker fires once

function reset() { shakes = []; parts = []; cancelAnimationFrame(raf); raf = 0; page.style.transform = ''; stage.style.transform = ''; if (W) ctx.clearRect(0, 0, W, H); }
function play() { shake(env.spec.preset || 'bump', env.spec.from); env.done((PRESETS[env.spec.preset] || PRESETS.bump).dur + 500); }

      return { play() { audio = env.audio; play(); }, reset, release: typeof release === 'function' ? release : null, settle: typeof settle === 'function' ? settle : null };
    } });
  }
});
