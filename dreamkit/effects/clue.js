/* Clue highlight (Thriller). Ported from the DreamKit effects library demo with the engine's port adapter. */
DK.register('clue', {
  label: "Clue highlight", genre: "Thriller",
  blurb: "Pen circles an earlier clue and the new one, pins them, and strings red yarn between them with a note.",
  options: [{"key": "text", "label": "Note on the yarn", "type": "text"}],
  create({ spec, marker, endMarker, dk }) {
    dk.font("https://fonts.googleapis.com/css2?family=Caveat:wght@600;700&family=Space+Grotesk:wght@500;700&family=IBM+Plex+Mono:wght@500&family=Source+Serif+4:ital,opsz,wght@0,8..60,400;1,8..60,400&family=Inter:wght@400;500;600&display=swap");
    dk.style('dkx-clue', ":is(.dkx-clue, #scroller) /* the markup layer lives inside the page so it scrolls with the words */\nsvg.board{position:absolute;left:0;top:0;width:100%;pointer-events:none;z-index:2;overflow:visible}\n:is(.dkx-clue, #scroller) .pen{fill:none;stroke:#b8141c;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round;opacity:.92}\n:is(.dkx-clue, #scroller) .yarn{fill:none;stroke:#a10f16;stroke-width:2.4;stroke-linecap:round}\n:is(.dkx-clue, #scroller) .yarn-hi{fill:none;stroke:#e0505a;stroke-width:.8;stroke-linecap:round;stroke-dasharray:2 3;opacity:.8}\n:is(.dkx-clue, #scroller) .yarn-sh{fill:none;stroke:rgba(40,20,10,.25);stroke-width:3;stroke-linecap:round;filter:blur(1.2px)}\n:is(.dkx-clue, #scroller) .note{font:700 24px/1 'Caveat',cursive;fill:#b8141c}\n#article .clue{white-space:nowrap}");
    if (spec.text) marker.dataset.effectText = spec.text;
    if (spec.count) marker.dataset.count = spec.count;
    for (const [k, v] of Object.entries(spec)) if (!['effect', 'after', 'until', 'text', 'count'].includes(k) && typeof v === 'string') marker.dataset[k] = v;
    return dk.port({ cls: 'dkx-clue', maxMs: 16000, spec, snapshot: false, html: `
    
  `, build(env) {
      const { $, root } = env, stage = root, page = env.scroller, status = { textContent: '' };

const soundBtn = $('sound'), markBtn = $('mark');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const markerEl = () => marker;
const NS = 'http://www.w3.org/2000/svg';
let fired = false, audio = null, anims = [], timers = [], board = null;
const later = (fn, ms) => timers.push(setTimeout(fn, ms));
const rnd = (a, b) => a + Math.random() * (b - a);
const el = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); (parent || board).appendChild(e); return e; };

// a word's box in the page's own coordinates
function box(span) {
  const pr = page.getBoundingClientRect(), r = span.getBoundingClientRect();
  return { x: r.left - pr.left + page.scrollLeft, y: r.top - pr.top + page.scrollTop, w: r.width, h: r.height };
}
function makeBoard() {
  board = document.createElementNS(NS, 'svg'); board.setAttribute('class', 'board');
  board.setAttribute('height', page.scrollHeight); board.style.height = page.scrollHeight + 'px';
  const defs = el('defs', {});
  const g = el('radialGradient', { id: 'brass', cx: '35%', cy: '30%', r: '70%' }, defs);
  el('stop', { offset: '0', 'stop-color': '#fff6cf' }, g); el('stop', { offset: '.35', 'stop-color': '#e0b54a' }, g); el('stop', { offset: '1', 'stop-color': '#7a5410' }, g);
  page.appendChild(board);
}

function draw(path, ms) {
  const len = path.getTotalLength();
  path.style.strokeDasharray = len; path.style.strokeDashoffset = len;
  anims.push(path.animate([{ strokeDashoffset: len }, { strokeDashoffset: 0 }], { duration: ms, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' }));
}

// a hand-drawn loop: one and a bit turns, slightly uneven
function circle(b) {
  const cx = b.x + b.w / 2, cy = b.y + b.h / 2, rx = b.w / 2 + 12, ry = b.h / 2 + 6, pts = [];
  for (let i = 0; i <= 46; i++) {
    const a = -Math.PI * .7 + i / 40 * Math.PI * 2;
    const k = 1 + Math.sin(i * .8) * .025 + (i > 40 ? .07 : 0);
    pts.push(`${(cx + Math.cos(a) * rx * k).toFixed(1)},${(cy + Math.sin(a) * ry * k * (1 + i * .002)).toFixed(1)}`);
  }
  const p = el('path', { class: 'pen', d: 'M' + pts.join(' L') });
  draw(p, 650); scribble(.65);
  return { x: cx + rx * .72, y: cy - ry * .78 };
}

function pin(at) {
  const g = el('g', {});
  el('ellipse', { cx: at.x + 3, cy: at.y + 4, rx: 6, ry: 3.4, fill: 'rgba(40,20,0,.28)', filter: 'blur(1px)' }, g);
  el('circle', { cx: at.x, cy: at.y, r: 6.5, fill: 'url(#brass)', stroke: '#6a4a0c', 'stroke-width': .8 }, g);
  el('circle', { cx: at.x - 2, cy: at.y - 2.2, r: 1.6, fill: 'rgba(255,255,240,.9)' }, g);
  g.style.transformOrigin = `${at.x}px ${at.y}px`;
  anims.push(g.animate([{ transform: 'translate(-6px,-18px) scale(1.8)', opacity: 0 }, { transform: 'scale(.92)', opacity: 1, offset: .75 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'ease-in' }));
  later(() => tock(), 200);
  return g;
}

// red yarn sagging between two pins, pulled from the new pin back to the old one
function yarn(a, b, note) {
  const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, dist = Math.hypot(b.x - a.x, b.y - a.y);
  const sag = Math.min(60, dist * .14);
  const nx = -(b.y - a.y) / dist, ny = (b.x - a.x) / dist; // normal to the string
  const side = nx > 0 ? 1 : -1;
  const c = { x: mx + nx * sag * side, y: my + ny * sag * side + sag * .4 };
  const d = `M${a.x},${a.y} Q${c.x},${c.y} ${b.x},${b.y}`;
  const sh = el('path', { class: 'yarn-sh', d, transform: 'translate(2,3)' });
  const y1 = el('path', { class: 'yarn', d });
  const y2 = el('path', { class: 'yarn-hi', d });
  [sh, y1].forEach(p => draw(p, 900));
  y2.style.opacity = 0; later(() => anims.push(y2.animate([{ opacity: 0 }, { opacity: .8 }], { duration: 300, fill: 'forwards' })), 900);
  // the string pulls tight with a little twang
  later(() => {
    const tight = `M${a.x},${a.y} Q${(mx + (c.x - mx) * .55).toFixed(1)},${(my + (c.y - my) * .55).toFixed(1)} ${b.x},${b.y}`;
    [sh, y1, y2].forEach(p => anims.push(p.animate([{ d: `path("${d}")` }, { d: `path("${tight}")`, offset: .5 }, { d: `path("${`M${a.x},${a.y} Q${(mx + (c.x - mx) * .7).toFixed(1)},${(my + (c.y - my) * .7).toFixed(1)} ${b.x},${b.y}`}")` }], { duration: 380, easing: 'ease-out', fill: 'forwards' })));
    twang();
  }, 950);
  // a note on a scrap of paper, pinned beside the middle of the string and kept inside the page
  if (note) later(() => {
    const g = el('g', {});
    const t = el('text', { class: 'note', x: 0, y: 0 }, g);
    t.textContent = note;
    const tw = t.getComputedTextLength(), w = tw + 24, h = 40;
    const W = page.clientWidth;
    const x = Math.max(10, Math.min(W - w - 10, c.x + (c.x > mx ? 18 : -18 - w)));
    const y = c.y - h / 2;
    const card = el('rect', { x, y, width: w, height: h, rx: 2, fill: '#fbf3c4', stroke: 'rgba(120,90,20,.25)', 'stroke-width': .8 });
    g.insertBefore(card, t);
    g.insertBefore(el('rect', { x: x + 3, y: y + 4, width: w, height: h, rx: 2, fill: 'rgba(40,20,0,.18)', filter: 'blur(2px)' }), card);
    t.setAttribute('x', x + 12); t.setAttribute('y', y + 28);
    const rot = rnd(-5, -2).toFixed(1);
    g.setAttribute('transform', `rotate(${rot} ${x + w / 2} ${y + h / 2})`);
    board.appendChild(g);
    const clipId = 'nc' + Math.random().toString(36).slice(2, 7);
    const r = el('rect', { x: x + 8, y: y, width: 0, height: h }, el('clipPath', { id: clipId }, board.querySelector('defs')));
    t.setAttribute('clip-path', `url(#${clipId})`);
    anims.push(g.animate([{ opacity: 0, translate: '0 -10px' }, { opacity: 1, translate: '0 0' }], { duration: 260, easing: 'ease-out' }));
    g.appendChild(pin({ x: x + w / 2, y: y + 6 }));
    later(() => {
      const t0 = performance.now();
      const grow = now => { const k = Math.min(1, (now - t0) / 900); r.setAttribute('width', ((tw + 10) * k).toFixed(1)); if (k < 1 && fired) requestAnimationFrame(grow); };
      requestAnimationFrame(grow);
      scribble(.9);
    }, 300);
  }, 1500);
}

function scrollTo(target, ms) {
  return new Promise(done => {
    const from = page.scrollTop, t0 = performance.now();
    const step = now => {
      if (!fired) return done();
      const k = Math.min(1, (now - t0) / ms), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      page.scrollTop = from + (target - from) * e;
      if (k < 1) requestAnimationFrame(step); else done();
    };
    requestAnimationFrame(step);
  });
}

// sound
function noiseBuf(sec, shape) { const n = Math.floor(audio.sampleRate * sec), b = audio.createBuffer(1, n, audio.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * shape(i / n); return b; }
function scribble(sec) {
  if (!audio) return;
  const t = audio.currentTime, n = audio.createBufferSource(), bp = audio.createBiquadFilter(), g = audio.createGain();
  n.buffer = noiseBuf(sec, x => .5 + .5 * Math.sin(x * sec * 50)); bp.type = 'bandpass'; bp.frequency.value = 4200; bp.Q.value = 2;
  g.gain.setValueAtTime(.08, t); g.gain.linearRampToValueAtTime(0, t + sec);
  n.connect(bp).connect(g).connect(audio.destination); n.start(t);
}
function tock() {
  if (!audio) return;
  const t = audio.currentTime, o = audio.createOscillator(), g = audio.createGain();
  o.frequency.setValueAtTime(900, t); o.frequency.exponentialRampToValueAtTime(300, t + .05);
  g.gain.setValueAtTime(.12, t); g.gain.exponentialRampToValueAtTime(.001, t + .08);
  o.connect(g).connect(audio.destination); o.start(t); o.stop(t + .09);
}
function twang() {
  if (!audio) return;
  const t = audio.currentTime, o = audio.createOscillator(), g = audio.createGain();
  o.type = 'triangle'; o.frequency.setValueAtTime(220, t); o.frequency.exponentialRampToValueAtTime(180, t + .5);
  g.gain.setValueAtTime(.09, t); g.gain.exponentialRampToValueAtTime(.001, t + .6);
  o.connect(g).connect(audio.destination); o.start(t); o.stop(t + .62);
}

function play() {
  if (fired) return;
  fired = true;
  env.done(8000);
  const m = markerEl();
  const A = $(m.dataset.linkFrom), B = $(m.dataset.linkTo);
  const note = m.dataset.effectText || '';
  makeBoard();
  const bA = box(A), bB = box(B);
  // keep both clues in view: centre on the midpoint when they fit, otherwise put the old clue near the top
  const span = bB.y + bB.h - bA.y;
  const target = span < page.clientHeight * .8 ? (bA.y + bB.y + bB.h) / 2 - page.clientHeight / 2 : bA.y - page.clientHeight * .12;
  if (reduce) {
    const pb = circle(bB), pa = circle(bA); pin(pb); pin(pa); yarn(pb, pa, note);
    page.scrollTop = target; status.textContent = 'Linked'; return;
  }
  status.textContent = 'That again';
  page.style.overflowY = 'hidden';
  const pb = circle(bB);
  later(() => pin(pb), 700);
  later(async () => {
    if (!fired) return;
    status.textContent = 'Where have I seen that?';
    await scrollTo(Math.max(0, target), 900);
    if (!fired) return;
    const pa = circle(bA);
    later(() => pin(pa), 700);
    later(() => { status.textContent = 'Linked'; yarn(pb, pa, note); }, 1100);
    later(() => { page.style.overflowY = ''; status.textContent = 'Linked. Keep reading'; }, 3000);
  }, 1300);
}

function settle() { timers.forEach(clearTimeout); timers = []; page.style.overflowY = ''; }
function reset() {
  fired = false;
  timers.forEach(clearTimeout); timers = [];
  anims.forEach(a => a.cancel()); anims = [];
  if (board) { board.remove(); board = null; }
  page.style.overflowY = '';
  status.textContent = 'Waiting for the reader to reach the marked line';
}


      return { play() { audio = env.audio; play(); }, reset, release: typeof release === 'function' ? release : null, settle: typeof settle === 'function' ? settle : null };
    } });
  }
});
