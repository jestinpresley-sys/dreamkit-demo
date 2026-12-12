/* Redacted (Thriller). Ported from the DreamKit effects library demo with the engine's port adapter. */
DK.register('redacted', {
  label: "Redacted", genre: "Thriller",
  blurb: "Words in the story are blacked out; at the line one bar is picked at and peeled away, and the clue underneath is circled.",
  options: [{"key": "text", "label": "Stamp text", "type": "text"}],
  create({ spec, marker, endMarker, dk }) {
    dk.font("https://fonts.googleapis.com/css2?family=Special+Elite&family=Space+Grotesk:wght@500;700&family=IBM+Plex+Mono:wght@500;600&family=Inter:wght@400;500;600&display=swap");
    dk.style('dkx-redacted', ":is(.dkx-redacted, #scroller) .hit{position:relative}\n:is(.dkx-redacted, #scroller) /* bars live inside the page so they scroll with the words they cover */\n.bars{position:absolute;left:0;top:0;width:100%;height:0;z-index:2;pointer-events:none}\n:is(.dkx-redacted, #scroller) .bar{position:absolute;background:#0c0b0a;border-radius:1px;box-shadow:0 1px 0 rgba(0,0,0,.25);\n  background-image:linear-gradient(90deg,rgba(255,255,255,.04),transparent 20%,rgba(255,255,255,.03) 60%,transparent),repeating-linear-gradient(0deg,rgba(255,255,255,.025) 0 1px,transparent 1px 3px)}\n:is(.dkx-redacted, #scroller) .bar.tape{box-shadow:0 6px 14px rgba(0,0,0,.35)}\n:is(.dkx-redacted, #scroller) svg.pen{position:absolute;overflow:visible;pointer-events:none;z-index:3}\n:is(.dkx-redacted, #scroller) svg.pen path{fill:none;stroke:#c4161c;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round;opacity:.9}\n:is(.dkx-redacted, #scroller) .stamp{position:absolute;z-index:4;left:58%;top:120px;pointer-events:none;opacity:0;\n  font:700 clamp(30px,8vw,52px)/1 'IBM Plex Mono',monospace;letter-spacing:.16em;color:#c4161c;\n  border:5px solid #c4161c;padding:8px 18px 6px;transform:translate(-50%,-50%) rotate(-12deg);mix-blend-mode:multiply;\n  -webkit-mask-image:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='80'%3E%3Cfilter id='n'%3E%3CfeTurbulence baseFrequency='.9' numOctaves='2' seed='4'/%3E%3CfeColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -2.2 1.6'/%3E%3C/filter%3E%3Crect width='200' height='80' filter='url(%23n)'/%3E%3C/svg%3E\");\n  mask-image:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='80'%3E%3Cfilter id='n'%3E%3CfeTurbulence baseFrequency='.9' numOctaves='2' seed='4'/%3E%3CfeColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -2.2 1.6'/%3E%3C/filter%3E%3Crect width='200' height='80' filter='url(%23n)'/%3E%3C/svg%3E\")}\n:is(.dkx-redacted, #scroller) .stamp small{display:block;font-size:.26em;letter-spacing:.3em;text-align:center;margin-top:4px}\n#article .hit:not(.dk-live){background:#151515;color:transparent;border-radius:2px;-webkit-box-decoration-break:clone;box-decoration-break:clone}");
    if (spec.text) marker.dataset.effectText = spec.text;
    if (spec.count) marker.dataset.count = spec.count;
    for (const [k, v] of Object.entries(spec)) if (!['effect', 'after', 'until', 'text', 'count'].includes(k) && typeof v === 'string') marker.dataset[k] = v;
    return dk.port({ cls: 'dkx-redacted', maxMs: 14000, spec, snapshot: false, html: `
    
    <div class="stamp" id="stamp" aria-hidden="true"><span id="stampText">CLASSIFIED</span><small>BY ORDER · DO NOT DISTRIBUTE</small></div>
  `, build(env) {
      const { $, root } = env, stage = root, page = env.scroller, status = { textContent: '' };

const bars = ($('bars') || page.appendChild(Object.assign(document.createElement('div'), { className: 'bars', id: 'bars' })));
const stamp = $('stamp'), stampText = $('stampText');
const soundBtn = $('sound'), markBtn = $('mark');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const markerEl = () => marker;
let fired = false, audio = null, anims = [], timers = [];
const later = (fn, ms) => timers.push(setTimeout(fn, ms));
const rnd = (a, b) => a + Math.random() * (b - a);

// a bar for every line a tagged word sits on, placed in the page's own coordinates
function barsFor(hit) {
  const pr = page.getBoundingClientRect();
  return [...hit.getClientRects()].map(r => {
    const b = document.createElement('div'); b.className = 'bar';
    const padX = 3, padY = 1;
    Object.assign(b.style, {
      left: (r.left - pr.left + page.scrollLeft - padX) + 'px',
      top: (r.top - pr.top + page.scrollTop - padY + r.height * .08) + 'px',
      width: (r.width + padX * 2) + 'px',
      height: (r.height * .88 + padY * 2) + 'px'
    });
    b.dataset.tilt = rnd(-.9, .9).toFixed(2);
    b.style.transform = `rotate(${b.dataset.tilt}deg)`;
    return b;
  });
}

function jolt(px) {
  anims.push(env.shake([{ transform: `translate(${rnd(-1, 1) * px}px,${px * .6}px)` }, { transform: `translate(${rnd(-1, 1) * px * .4}px,${-px * .2}px)` }, { transform: 'none' }], { duration: 180, easing: 'ease-out' }));
}

// red pen circle around the clue, slightly uneven like it was drawn by hand
function circle(hit) {
  const pr = page.getBoundingClientRect(), r = hit.getBoundingClientRect();
  const w = r.width + 26, h = r.height + 14;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'pen'); svg.setAttribute('width', w); svg.setAttribute('height', h);
  svg.style.left = (r.left - pr.left + page.scrollLeft - 13) + 'px';
  svg.style.top = (r.top - pr.top + page.scrollTop - 7) + 'px';
  const cx = w / 2, cy = h / 2, pts = [];
  for (let i = 0; i <= 44; i++) {
    const a = -Math.PI * .65 + i / 40 * Math.PI * 2;
    const k = 1 + Math.sin(i * .9) * .03 + (i > 38 ? .08 : 0);
    pts.push(`${(cx + Math.cos(a) * (w / 2 - 2) * k).toFixed(1)},${(cy + Math.sin(a) * (h / 2 - 2) * k * (1 + i * .002)).toFixed(1)}`);
  }
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', 'M' + pts.join(' L'));
  svg.appendChild(path); bars.appendChild(svg);
  const len = path.getTotalLength();
  path.style.strokeDasharray = len; path.style.strokeDashoffset = len;
  anims.push(path.animate([{ strokeDashoffset: len }, { strokeDashoffset: 0 }], { duration: 650, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' }));
  scribble(.65);
}

// sound
function noiseBuf(sec, shape) { const n = Math.floor(audio.sampleRate * sec), b = audio.createBuffer(1, n, audio.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * shape(i / n); return b; }
function thud(v) {
  if (!audio) return;
  const t = audio.currentTime, o = audio.createOscillator(), g = audio.createGain();
  o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(45, t + .14);
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + .2);
  o.connect(g).connect(audio.destination); o.start(t); o.stop(t + .21);
  const n = audio.createBufferSource(), lp = audio.createBiquadFilter(), ng = audio.createGain();
  n.buffer = noiseBuf(.08, x => Math.pow(1 - x, 4)); lp.type = 'lowpass'; lp.frequency.value = 2200; ng.gain.value = v * .8;
  n.connect(lp).connect(ng).connect(audio.destination); n.start(t);
}
function rip(sec) {
  if (!audio) return;
  const t = audio.currentTime, n = audio.createBufferSource(), bp = audio.createBiquadFilter(), g = audio.createGain();
  n.buffer = noiseBuf(sec, x => (Math.random() < .5 ? 1 : .3) * (1 - x * .7)); bp.type = 'bandpass'; bp.Q.value = 1.4;
  bp.frequency.setValueAtTime(1200, t); bp.frequency.linearRampToValueAtTime(3800, t + sec);
  g.gain.setValueAtTime(.0, t); g.gain.linearRampToValueAtTime(.22, t + .05); g.gain.linearRampToValueAtTime(0, t + sec);
  n.connect(bp).connect(g).connect(audio.destination); n.start(t);
}
function scribble(sec) {
  if (!audio) return;
  const t = audio.currentTime, n = audio.createBufferSource(), bp = audio.createBiquadFilter(), g = audio.createGain();
  n.buffer = noiseBuf(sec, x => .5 + .5 * Math.sin(x * 40)); bp.type = 'bandpass'; bp.frequency.value = 4500; bp.Q.value = 2;
  g.gain.setValueAtTime(.07, t); g.gain.linearRampToValueAtTime(0, t + sec);
  n.connect(bp).connect(g).connect(audio.destination); n.start(t);
}

// the page arrives already censored: a bar over every tagged word and the stamp pressed in at the top
let clueBars = [];
function censor() {
  bars.innerHTML = '';
  page.querySelectorAll('.hit').forEach(h => {
    const bs = barsFor(h);
    bs.forEach(b => bars.appendChild(b));
    if (h.classList.contains('clue')) clueBars = bs;
  });
  bars.appendChild(stamp);
  const head = (page.querySelector('h2, h1') || page.querySelector('p'));
  stamp.style.top = (head.offsetTop + head.offsetHeight + 40) + 'px';
  stamp.style.left = '58%';
  stamp.style.opacity = .5;
}

// at the marker, one bar is torn away to show the clue
function play() {
  if (fired) return;
  fired = true;
  env.done(5200);
  const clue = page.querySelector('.hit.clue');
  if (reduce) { clueBars.forEach(b => b.remove()); circle(clue); status.textContent = 'The clue'; return; }
  status.textContent = 'A corner lifts';
  // a small tremor first, as if something is picking at it
  clueBars.forEach(b => {
    const tilt = +b.dataset.tilt;
    b.style.transformOrigin = '100% 50%';
    anims.push(b.animate([
      { transform: `rotate(${tilt}deg)` }, { transform: `rotate(${tilt - 2}deg) translateY(-1px)` },
      { transform: `rotate(${tilt}deg)` }, { transform: `rotate(${tilt - 3}deg) translateY(-2px)` }, { transform: `rotate(${tilt}deg)` }
    ], { duration: 600, easing: 'ease-in-out' }));
  });
  later(() => thud(.12), 150); later(() => thud(.15), 450);
  later(() => {
    if (!fired) return;
    status.textContent = 'Someone peeled one back';
    rip(.55);
    clueBars.forEach(b => {
      b.classList.add('tape');
      const tilt = +b.dataset.tilt;
      anims.push(b.animate([
        { transform: `rotate(${tilt}deg)`, opacity: 1 },
        { transform: `rotate(${tilt - 6}deg) translate(-2px,-4px) skewX(-6deg)`, opacity: 1, offset: .25 },
        { transform: `rotate(${tilt - 18}deg) translate(30px,-26px) skewX(-14deg) scaleX(.9)`, opacity: 1, offset: .6 },
        { transform: `rotate(${tilt - 32}deg) translate(110px,-70px) skewX(-18deg) scaleX(.8)`, opacity: 0 }
      ], { duration: 650, easing: 'cubic-bezier(.4,0,.6,1)', fill: 'forwards' }));
    });
    later(() => { if (fired) { circle(clue); status.textContent = 'The clue. Keep reading'; } }, 700);
  }, 900);
}

function settle() { timers.forEach(clearTimeout); timers = [];  }
function reset() {
  fired = false;
  timers.forEach(clearTimeout); timers = [];
  anims.forEach(a => a.cancel()); anims = [];
  censor();
  status.textContent = 'Waiting for the reader to reach the marked line';
}

censor(); page.querySelectorAll('.hit').forEach(h => h.classList.add('dk-live'));
      return { play() { audio = env.audio; play(); }, reset, release: typeof release === 'function' ? release : null, settle: typeof settle === 'function' ? settle : null };
    } });
  }
});
