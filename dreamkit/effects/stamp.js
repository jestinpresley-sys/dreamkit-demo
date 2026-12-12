/* Stamp (Comedy). Ported from the DreamKit effects library demo with the engine's port adapter. */
DK.register('stamp', {
  label: "Stamp", genre: "Comedy",
  blurb: "A big rubber stamp slams down on the page, twice if it needs to, and leaves its verdict in red ink.",
  options: [{"key": "text", "label": "Stamp words (second one after |)", "type": "text"}],
  create({ spec, marker, endMarker, dk }) {
    dk.font("https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;700&family=IBM+Plex+Mono:wght@500;700&family=Source+Serif+4:ital,opsz,wght@0,8..60,400;1,8..60,400&family=Inter:wght@400;500;600&display=swap");
    dk.style('dkx-stamp', ":is(.dkx-stamp, #scroller) .marks{position:absolute;left:0;top:0;width:100%;height:0;z-index:2;pointer-events:none}\n:is(.dkx-stamp, #scroller) .mark{position:absolute;color:#d21f2a;font:700 clamp(40px,11vw,64px)/1 'IBM Plex Mono',monospace;letter-spacing:.1em;padding:10px 20px 8px;\n  border:6px double #d21f2a;border-radius:10px;mix-blend-mode:multiply;white-space:nowrap;opacity:0;\n  -webkit-mask-image:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='240' height='90'%3E%3Cfilter id='n'%3E%3CfeTurbulence baseFrequency='.8' numOctaves='2' seed='9'/%3E%3CfeColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -2.4 1.75'/%3E%3C/filter%3E%3Crect width='240' height='90' filter='url(%23n)'/%3E%3C/svg%3E\");\n  mask-image:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='240' height='90'%3E%3Cfilter id='n'%3E%3CfeTurbulence baseFrequency='.8' numOctaves='2' seed='9'/%3E%3CfeColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -2.4 1.75'/%3E%3C/filter%3E%3Crect width='240' height='90' filter='url(%23n)'/%3E%3C/svg%3E\")}\n:is(.dkx-stamp, #scroller) .mark.small{font-size:clamp(22px,6vw,32px);border-width:4px;padding:6px 12px 4px}\n:is(.dkx-stamp, #scroller) .mark .dot{position:absolute;border-radius:50%;background:#d21f2a}\n:is(.dkx-stamp, #scroller) /* the stamp itself: a wooden knob and neck on a block with a red rubber face */\n.stamper{position:absolute;z-index:4;left:0;top:0;pointer-events:none;opacity:0;filter:drop-shadow(0 14px 16px rgba(0,0,0,.35))}\n:is(.dkx-stamp, #scroller) .stamper .knob{width:44%;aspect-ratio:1;margin:0 auto;border-radius:50%;background:radial-gradient(circle at 35% 30%,#d9a46a,#9b6230 60%,#5e3916)}\n:is(.dkx-stamp, #scroller) .stamper .neck{width:20%;height:46px;margin:-6px auto 0;background:linear-gradient(90deg,#6b4220,#b67a42 45%,#6b4220)}\n:is(.dkx-stamp, #scroller) .stamper .block{height:30px;border-radius:5px;background:linear-gradient(180deg,#b67a42,#7d4c22);box-shadow:inset 0 2px 0 rgba(255,255,255,.25)}\n:is(.dkx-stamp, #scroller) .stamper .rubber{height:9px;border-radius:0 0 4px 4px;background:#b3161f}\n:is(.dkx-stamp, #scroller) .shadow{position:absolute;z-index:3;left:0;top:0;pointer-events:none;opacity:0;border-radius:50%;background:radial-gradient(closest-side,rgba(0,0,0,.3),rgba(0,0,0,0))}\n#scroller .form{font:500 14px/1.6 'IBM Plex Mono',monospace;border:1.5px solid #9aa3ad;padding:12px 14px;margin:0 0 1.2em;background:rgba(255,255,255,.55);color:#2f3a46}\n#scroller .form b{color:#11161c}");
    if (spec.text) marker.dataset.effectText = spec.text;
    if (spec.count) marker.dataset.count = spec.count;
    for (const [k, v] of Object.entries(spec)) if (!['effect', 'after', 'until', 'text', 'count'].includes(k) && typeof v === 'string') marker.dataset[k] = v;
    return dk.port({ cls: 'dkx-stamp', maxMs: 14000, spec, snapshot: false, html: `
    
    <div class="shadow" id="shadow"></div>
    <div class="stamper" id="stamper"><div class="knob"></div><div class="neck"></div><div class="block"></div><div class="rubber"></div></div>
  `, build(env) {
      const { $, root } = env, stage = root, page = env.scroller, status = { textContent: '' };

const stamper = $('stamper'), shadow = $('shadow');
const soundBtn = $('sound'), markBtn = $('mark');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const markerEl = () => marker;
let fired = false, audio = null, anims = [], timers = [], marks = null;
const later = (fn, ms) => timers.push(setTimeout(fn, ms));
const rnd = (a, b) => a + Math.random() * (b - a);

// sound: a heavy rubber thud, and a little squeak as it lifts
function noiseBuf(sec, shape) { const n = Math.floor(audio.sampleRate * sec), b = audio.createBuffer(1, n, audio.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * shape(i / n); return b; }
function thud(v) {
  if (!audio) return;
  const t = audio.currentTime, o = audio.createOscillator(), g = audio.createGain();
  o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(45, t + .18);
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + .3);
  o.connect(g).connect(audio.destination); o.start(t); o.stop(t + .31);
  const n = audio.createBufferSource(), lp = audio.createBiquadFilter(), ng = audio.createGain();
  n.buffer = noiseBuf(.1, x => Math.pow(1 - x, 4)); lp.type = 'lowpass'; lp.frequency.value = 1800; ng.gain.value = v * .7;
  n.connect(lp).connect(ng).connect(audio.destination); n.start(t);
}
function squeak() {
  if (!audio) return;
  const t = audio.currentTime, o = audio.createOscillator(), g = audio.createGain();
  o.type = 'triangle'; o.frequency.setValueAtTime(900, t); o.frequency.linearRampToValueAtTime(1400, t + .08);
  g.gain.setValueAtTime(.04, t); g.gain.exponentialRampToValueAtTime(.0005, t + .1);
  o.connect(g).connect(audio.destination); o.start(t); o.stop(t + .11);
}

// one stamp: lower into view, hang, slam, leave the mark, lift away
function stampOnce(word, at, small, done) {
  // make the mark first, hidden, so we know its size
  const mark = document.createElement('div'); mark.className = 'mark' + (small ? ' small' : '');
  mark.textContent = word;
  marks.appendChild(mark);
  const mw = mark.offsetWidth, mh = mark.offsetHeight;
  const ang = small ? rnd(4, 9) : rnd(-11, -6);
  const sx = at.x - mw / 2, syPage = page.scrollTop + at.y - mh / 2;
  Object.assign(mark.style, { left: sx + 'px', top: syPage + 'px', transform: `rotate(${ang}deg)` });
  // ink specks around the edge
  for (let i = 0; i < 7; i++) { const d = document.createElement('span'); d.className = 'dot'; const r = rnd(1.5, 4); Object.assign(d.style, { width: r + 'px', height: r + 'px', left: rnd(-14, mw + 8) + 'px', top: (Math.random() < .5 ? rnd(-14, -4) : rnd(mh + 2, mh + 12)) + 'px' }); mark.appendChild(d); }

  // the stamp, sized to its mark
  const bw = mw + 20;
  stamper.style.width = bw + 'px';
  const sh = stamper.offsetHeight;
  const left = at.x - bw / 2, top = at.y + mh / 2 - sh + 4;
  Object.assign(stamper.style, { left: left + 'px', top: top + 'px', opacity: 1, transformOrigin: '50% 100%' });
  Object.assign(shadow.style, { left: (at.x - bw * .65) + 'px', top: (at.y - mh * .7) + 'px', width: bw * 1.3 + 'px', height: mh * 1.4 + 'px' });
  const rot = `rotate(${ang}deg)`;
  // lower and hang, then slam
  anims.push(stamper.animate([
    { transform: `translateY(${-top - sh - 20}px) ${rot}` },
    { transform: `translateY(-70px) ${rot}`, offset: .45 },
    { transform: `translateY(-80px) ${rot}`, offset: .6 },
    { transform: `translateY(-86px) ${rot}`, offset: .86 },
    { transform: `translateY(0) ${rot} scale(1.06,.9)`, offset: .95 },
    { transform: `translateY(0) ${rot} scale(1)` }
  ], { duration: small ? 900 : 1500, easing: 'cubic-bezier(.3,.2,.4,1)', fill: 'forwards' }));
  anims.push(shadow.animate([{ opacity: 0, transform: 'scale(1.6)' }, { opacity: .5, transform: 'scale(1.25)', offset: .6 }, { opacity: .6, transform: 'scale(1.2)', offset: .86 }, { opacity: .9, transform: 'scale(1)', offset: .95 }, { opacity: .9, transform: 'scale(1)' }], { duration: small ? 900 : 1500, fill: 'forwards' }));
  const hit = (small ? 900 : 1500) * .95;
  later(() => {
    if (!fired) return;
    thud(small ? .5 : .85);
    mark.style.opacity = 1;
    anims.push(page.animate([{ transform: 'scale(.992) translateY(2px)' }, { transform: 'scale(1.003)' }, { transform: 'none' }], { duration: 260, easing: 'ease-out' }));
    anims.push(env.shake([{ transform: `translate(${rnd(-3, 3)}px,4px)` }, { transform: 'translate(0,-1px)' }, { transform: 'none' }], { duration: 220 }));
    status.textContent = word;
  }, hit);
  // lift away
  later(() => {
    if (!fired) return;
    squeak();
    anims.push(stamper.animate([{ transform: `translateY(0) ${rot}` }, { transform: `translateY(-30px) ${rot}`, offset: .3 }, { transform: `translateY(${-top - sh - 40}px) ${rot}` }], { duration: 600, easing: 'cubic-bezier(.5,0,.8,.5)', fill: 'forwards' }));
    anims.push(shadow.animate([{ opacity: .9, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(1.6)' }], { duration: 500, fill: 'forwards' }));
    later(() => { stamper.style.opacity = 0; done && done(); }, 620);
  }, hit + 420);
}

function play() {
  if (fired) return;
  fired = true;
  
  const [big, small] = (markerEl().dataset.effectText || 'DENIED').split('|');
  marks = document.createElement('div'); marks.className = 'marks'; page.appendChild(marks);
  const W = stage.clientWidth, H = stage.clientHeight;
  const first = { x: W * .5, y: H * .38 }, second = { x: W * rnd(.58, .66), y: H * .56 };
  if (reduce) {
    [[big, first, false], [small, second, true]].forEach(([w, at, s]) => { if (!w) return; const m = document.createElement('div'); m.className = 'mark' + (s ? ' small' : ''); m.textContent = w; marks.appendChild(m); Object.assign(m.style, { left: at.x - m.offsetWidth / 2 + 'px', top: page.scrollTop + at.y - m.offsetHeight / 2 + 'px', transform: `rotate(${s ? 6 : -8}deg)`, opacity: 1 }); });
    status.textContent = big; return;
  }
  page.style.overflowY = 'hidden';
  status.textContent = 'She reaches for the stamp';
  stampOnce(big, first, false, () => {
    if (!small) return finish();
    later(() => stampOnce(small, second, true, finish), 500);
  });
}
function finish() { env.done(2400); page.style.overflowY = ''; status.textContent = 'Keep reading'; }

function settle() { timers.forEach(clearTimeout); timers = []; page.style.overflowY = ''; }
function reset() {
  fired = false;
  timers.forEach(clearTimeout); timers = [];
  anims.forEach(a => a.cancel()); anims = [];
  if (marks) { marks.remove(); marks = null; }
  stamper.style.opacity = 0; shadow.style.opacity = 0;
  page.style.overflowY = '';
  status.textContent = 'Waiting for the reader to reach the marked line';
}


      return { play() { audio = env.audio; play(); }, reset, release: typeof release === 'function' ? release : null, settle: typeof settle === 'function' ? settle : null };
    } });
  }
});
