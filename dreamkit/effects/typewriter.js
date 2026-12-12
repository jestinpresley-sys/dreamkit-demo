/* Typewriter (Thriller). Ported from the DreamKit effects library demo with the engine's port adapter. */
DK.register('typewriter', {
  label: "Typewriter", genre: "Thriller",
  blurb: "An unseen typist strikes a message into the story, key by key, with crossed-out mistakes.",
  options: [{"key": "text", "label": "Typed message (\\n new line, ~word~ struck out)", "type": "text"}],
  create({ spec, marker, endMarker, dk }) {
    dk.font("https://fonts.googleapis.com/css2?family=Special+Elite&family=Space+Grotesk:wght@500;700&family=IBM+Plex+Mono:wght@500&family=Source+Serif+4:ital,opsz,wght@0,8..60,400;1,8..60,400&family=Inter:wght@400;500;600&display=swap");
    dk.style('dkx-typewriter', ":is(.dkx-typewriter, #scroller) /* the typed reveal */\n.typed{font:19px/1.75 'Special Elite','Courier New',monospace;color:#16120e;margin:6px 0 1.4em;padding:2px 0 2px 16px;border-left:2px solid rgba(60,40,20,.18);min-height:5.4em;white-space:pre-wrap;word-break:normal;letter-spacing:.02em}\n:is(.dkx-typewriter, #scroller) .typed .k{display:inline-block;white-space:pre;position:relative}\n:is(.dkx-typewriter, #scroller) .typed .k.x::after{content:\"x\";position:absolute;left:0;right:0;top:0;text-align:center;color:#16120e;opacity:.85}\n:is(.dkx-typewriter, #scroller) .typed .caret{display:inline-block;width:.6em;height:2px;background:#9a2a1a;vertical-align:-.1em;margin-left:1px;animation:blink 1s steps(2) infinite}\n\n:is(.dkx-typewriter, #scroller) .typed.done .caret{display:none}\n@keyframes blink{50%{opacity:0}}\n@keyframes blink{50%{opacity:0}}");
    if (spec.text) marker.dataset.effectText = spec.text;
    if (spec.count) marker.dataset.count = spec.count;
    for (const [k, v] of Object.entries(spec)) if (!['effect', 'after', 'until', 'text', 'count'].includes(k) && typeof v === 'string') marker.dataset[k] = v;
    return dk.port({ cls: 'dkx-typewriter', maxMs: 40000, spec, snapshot: false, html: `
    
  `, build(env) {
      const { $, root } = env, stage = root, page = env.scroller, status = { textContent: '' };

const soundBtn = $('sound'), markBtn = $('mark');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const markerEl = () => marker;
let fired = false, audio = null, anims = [], timers = [], box = null, caret = null, word = null;
const later = (fn, ms) => timers.push(setTimeout(fn, ms));
const rnd = (a, b) => a + Math.random() * (b - a);
const wait = ms => new Promise(r => later(r, ms));

// turn the marker text into a list of steps: letters, new lines, and words to strike out
function parse(text) {
  const steps = [];
  text.replace(/\\n/g, '\n').split(/(~[^~]*~)/).forEach(part => {
    if (!part) return;
    if (part.startsWith('~')) steps.push({ strike: part.slice(1, -1) });
    else [...part].forEach(ch => steps.push(ch === '\n' ? { nl: true } : { ch }));
  });
  return steps;
}

// strike one letter: uneven ink, a slight tilt and lift, landing hard
function strike(ch) {
  const k = document.createElement('span'); k.className = 'k';
  k.textContent = ch;
  const ink = rnd(.72, 1), tilt = rnd(-1.6, 1.6), lift = rnd(-.8, .8);
  k.style.opacity = ink; k.style.transform = `translateY(${lift}px) rotate(${tilt}deg)`;
  // letters of one word stay together so a word never breaks across lines
  if (ch === ' ') { box.insertBefore(k, caret); word = null; }
  else { if (!word) { word = document.createElement('span'); word.style.whiteSpace = 'nowrap'; box.insertBefore(word, caret); } word.appendChild(k); }
  if (ch !== ' ' && !reduce) {
    anims.push(k.animate([{ transform: `translateY(${lift - 3}px) rotate(${tilt}deg) scale(1.25)`, filter: 'blur(.6px)', opacity: 1 }, { transform: `translateY(${lift}px) rotate(${tilt}deg)`, filter: 'blur(0)', opacity: ink }], { duration: 70, easing: 'ease-in' }));
    anims.push(page.animate([{ transform: 'translateY(.8px)' }, { transform: 'none' }], { duration: 60 }));
  }
  ch === ' ' ? space() : key();
  return k;
}

async function type(steps) {
  for (const s of steps) {
    if (!fired) return;
    if (s.nl) {
      await wait(260); ding(); await wait(320);
      box.insertBefore(document.createElement('br'), caret); word = null; carriage();
      await wait(rnd(500, 800));
      continue;
    }
    if (s.strike) {
      // type the word, hesitate, then strike it out letter by letter
      const ks = [];
      for (const ch of s.strike) { if (!fired) return; ks.push(strike(ch)); await wait(rnd(90, 160)); }
      await wait(900);
      status.textContent = 'It changes its mind';
      for (const k of ks) { if (!fired) return; if (k.textContent.trim()) { k.classList.add('x'); key(); anims.push(k.animate([{ filter: 'blur(.6px)' }, { filter: 'none' }], { duration: 60 })); } await wait(rnd(55, 85)); }
      await wait(500);
      status.textContent = 'Typing';
      continue;
    }
    strike(s.ch);
    let d = rnd(85, 170);
    if (/[.,;:]/.test(s.ch)) d += rnd(300, 520);
    if (s.ch === ' ' && Math.random() < .12) d += rnd(250, 600);
    await wait(d);
  }
}

// sound
function noiseBuf(sec, shape) { const n = Math.floor(audio.sampleRate * sec), b = audio.createBuffer(1, n, audio.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * shape(i / n); return b; }
function key() {
  if (!audio) return;
  const t = audio.currentTime, n = audio.createBufferSource(), bp = audio.createBiquadFilter(), g = audio.createGain();
  n.buffer = noiseBuf(.05, x => Math.pow(1 - x, 5)); bp.type = 'bandpass'; bp.frequency.value = rnd(1800, 2600); bp.Q.value = 1.2; g.gain.value = .5;
  n.connect(bp).connect(g).connect(audio.destination); n.start(t);
  const o = audio.createOscillator(), og = audio.createGain();
  o.frequency.setValueAtTime(rnd(180, 230), t); o.frequency.exponentialRampToValueAtTime(70, t + .05);
  og.gain.setValueAtTime(.25, t); og.gain.exponentialRampToValueAtTime(.001, t + .07);
  o.connect(og).connect(audio.destination); o.start(t); o.stop(t + .08);
}
function space() {
  if (!audio) return;
  const t = audio.currentTime, n = audio.createBufferSource(), lp = audio.createBiquadFilter(), g = audio.createGain();
  n.buffer = noiseBuf(.04, x => Math.pow(1 - x, 4)); lp.type = 'lowpass'; lp.frequency.value = 900; g.gain.value = .35;
  n.connect(lp).connect(g).connect(audio.destination); n.start(t);
}
function ding() {
  if (!audio) return;
  const t = audio.currentTime;
  [2794, 5588 * .997].forEach((f, i) => { const o = audio.createOscillator(), g = audio.createGain(); o.frequency.value = f; g.gain.setValueAtTime(i ? .02 : .06, t); g.gain.exponentialRampToValueAtTime(.0005, t + 1.1); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + 1.15); });
}
function carriage() {
  if (!audio) return;
  const t = audio.currentTime, n = audio.createBufferSource(), bp = audio.createBiquadFilter(), g = audio.createGain();
  n.buffer = noiseBuf(.38, x => .4 + .6 * Math.abs(Math.sin(x * 40)) * (1 - x)); bp.type = 'bandpass'; bp.Q.value = 2;
  bp.frequency.setValueAtTime(700, t); bp.frequency.linearRampToValueAtTime(1500, t + .35);
  g.gain.setValueAtTime(.3, t); g.gain.linearRampToValueAtTime(0, t + .38);
  n.connect(bp).connect(g).connect(audio.destination); n.start(t);
  later(() => { if (!audio) return; const t2 = audio.currentTime, o = audio.createOscillator(), og = audio.createGain(); o.frequency.setValueAtTime(160, t2); o.frequency.exponentialRampToValueAtTime(60, t2 + .08); og.gain.setValueAtTime(.35, t2); og.gain.exponentialRampToValueAtTime(.001, t2 + .12); o.connect(og).connect(audio.destination); o.start(t2); o.stop(t2 + .13); }, 380);
}

async function play() {
  if (fired) return;
  fired = true;
  const m = markerEl();
  box = $(m.dataset.target);
  box.innerHTML = ''; box.classList.remove('done'); word = null;
  caret = document.createElement('span'); caret.className = 'caret'; box.appendChild(caret);
  const steps = parse(m.dataset.effectText || '');
  if (reduce) {
    steps.forEach(s => { if (s.nl) { box.insertBefore(document.createElement('br'), caret); word = null; } else if (s.strike) { [...s.strike].forEach(ch => { const k = strike(ch); if (ch.trim()) k.classList.add('x'); }); } else strike(s.ch); });
    box.classList.add('done'); status.textContent = 'Typed'; return;
  }
  status.textContent = 'A key strikes';
  await wait(700);
  if (!fired) return;
  status.textContent = 'Typing';
  await type(steps);
  if (!fired) return;
  await wait(500);
  box.classList.add('done'); env.done(2600);
  status.textContent = 'The keys go still. Keep reading';
}

function settle() { timers.forEach(clearTimeout); timers = [];  }
function reset() {
  fired = false;
  timers.forEach(clearTimeout); timers = [];
  anims.forEach(a => a.cancel()); anims = [];
  const b = $(markerEl().dataset.target); b.innerHTML = ''; b.classList.remove('done');
  status.textContent = 'Waiting for the reader to reach the marked line';
}


      return { play() { audio = env.audio; play(); }, reset, release: typeof release === 'function' ? release : null, settle: typeof settle === 'function' ? settle : null };
    } });
  }
});
