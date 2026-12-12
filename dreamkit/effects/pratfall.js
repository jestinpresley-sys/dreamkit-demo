/* Text pratfall (Comedy). Ported from the DreamKit effects library demo with the engine's port adapter. */
DK.register('pratfall', {
  label: "Text pratfall", genre: "Comedy",
  blurb: "A word in the sentence trips, tumbles down the page letter by letter, and lands in a heap with cartoon stars.",
  options: [],
  create({ spec, marker, endMarker, dk }) {
    dk.font("https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;700&family=IBM+Plex+Mono:wght@500&family=Source+Serif+4:ital,opsz,wght@0,8..60,400;1,8..60,400&family=Inter:wght@400;500;600&display=swap");
    dk.style('dkx-pratfall', ":is(.dkx-pratfall, #scroller) .w{display:inline-block}\n:is(.dkx-pratfall, #scroller) .fall{display:inline-block}\n:is(.dkx-pratfall, #scroller) .fall .l{display:inline-block}\n:is(.dkx-pratfall, #scroller) .stunt{position:absolute;left:0;top:0;width:100%;height:0;z-index:3;pointer-events:none}\n:is(.dkx-pratfall, #scroller) .stunt .grp{position:absolute;left:0;top:0;transform-origin:0 0}\n:is(.dkx-pratfall, #scroller) .stunt .l{position:absolute;left:0;top:0;white-space:pre;transform-origin:50% 60%}\n:is(.dkx-pratfall, #scroller) .stunt .puff{position:absolute;border-radius:50%;background:radial-gradient(closest-side,rgba(150,140,120,.45),rgba(150,140,120,0));pointer-events:none}\n:is(.dkx-pratfall, #scroller) .stunt .star{position:absolute;font:700 14px/1 Inter,sans-serif;color:#e0a100;text-shadow:0 0 0 #000}\n:is(.dkx-pratfall, #scroller) .stunt .skid{position:absolute;height:2px;border-radius:2px;background:linear-gradient(90deg,rgba(60,55,50,0),rgba(60,55,50,.45));transform-origin:0 50%}\n");
    if (spec.text) marker.dataset.effectText = spec.text;
    if (spec.count) marker.dataset.count = spec.count;
    for (const [k, v] of Object.entries(spec)) if (!['effect', 'after', 'until', 'text', 'count'].includes(k) && typeof v === 'string') marker.dataset[k] = v;
    return dk.port({ cls: 'dkx-pratfall', maxMs: 16000, spec, snapshot: false, html: `
    
  `, build(env) {
      const { $, root } = env, stage = root, page = env.scroller, status = { textContent: '' };

const soundBtn = $('sound'), markBtn = $('mark');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const markerEl = () => marker;
let fired = false, audio = null, anims = [], timers = [], raf = 0, layer = null;
const later = (fn, ms) => timers.push(setTimeout(fn, ms));
const rnd = (a, b) => a + Math.random() * (b - a);

// the other words get their own boxes so the ones below can be knocked about
(function wrap(el) {
  [...el.childNodes].forEach(n => {
    if (n.nodeType === 3) {
      const frag = document.createDocumentFragment();
      n.textContent.split(/(\s+)/).forEach(part => {
        if (!part) return;
        if (/^\s+$/.test(part)) frag.appendChild(document.createTextNode(part));
        else { const s = document.createElement('span'); s.className = 'w'; s.textContent = part; frag.appendChild(s); }
      });
      n.replaceWith(frag);
    } else if (n.nodeType === 1 && !n.classList.contains('fx') && !n.classList.contains('fall')) wrap(n);
  });
})(page);
const words = [...page.querySelectorAll('.w')];

// page coordinates for anything, so the stunt scrolls with the text
function pbox(el) {
  const pr = page.getBoundingClientRect(), r = el.getBoundingClientRect();
  return { x: r.left - pr.left, y: r.top - pr.top + page.scrollTop, w: r.width, h: r.height };
}

// sound: a cartoon slip, bonks, a clatter and a little birdsong of stars
function tone(type, f0, f1, dur, v, delay = 0) {
  if (!audio) return;
  const t = audio.currentTime + delay, o = audio.createOscillator(), g = audio.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0005, t + dur);
  o.connect(g).connect(audio.destination); o.start(t); o.stop(t + dur + .01);
}
const sfx = {
  wobble: () => { for (let i = 0; i < 4; i++) tone('sine', 500, 700, .12, .05, i * .16); },
  slip: () => tone('sine', 300, 1600, .3, .12),
  bonk: () => { tone('sine', 220, 110, .18, .25); tone('triangle', 880, 440, .1, .08); },
  clatter: () => { for (let i = 0; i < 9; i++) tone('triangle', rnd(900, 1800), rnd(500, 900), .06, .05, i * rnd(.03, .07)); tone('sine', 140, 60, .25, .25); },
  tweet: () => { for (let i = 0; i < 6; i++) tone('sine', 2600, 3400, .07, .03, i * .22); }
};

function puff(x, y, n, spread) {
  for (let i = 0; i < n; i++) {
    const p = document.createElement('div'); p.className = 'puff';
    const s = rnd(14, 30); Object.assign(p.style, { left: x - s / 2 + 'px', top: y - s / 2 + 'px', width: s + 'px', height: s + 'px' });
    layer.appendChild(p);
    const dx = rnd(-spread, spread), dy = rnd(-spread * .5, -4);
    anims.push(p.animate([{ transform: 'scale(.4)', opacity: .9 }, { transform: `translate(${dx}px,${dy}px) scale(1.5)`, opacity: 0 }], { duration: rnd(450, 800), easing: 'ease-out', fill: 'forwards' }));
  }
}

function play() {
  if (fired) return;
  fired = true;
  env.done(6000);
  
  const m = markerEl(), word = $(m.dataset.target);
  page.style.overflowY = 'hidden';

  layer = document.createElement('div'); layer.className = 'stunt';
  page.appendChild(layer);
  const cs = getComputedStyle(word);
  const wb = pbox(word);
  // a stand-in made of single letters, placed exactly over the real word
  const text = word.textContent;
  word.innerHTML = [...text].map(c => `<span class="l">${c}</span>`).join('');
  const letterBoxes = [...word.children].map(l => pbox(l));
  const grp = document.createElement('div'); grp.className = 'grp';
  Object.assign(grp.style, { left: wb.x + 'px', top: wb.y + 'px', width: wb.w + 'px', height: wb.h + 'px' });
  const letters = [...text].map((c, i) => {
    const l = document.createElement('span'); l.className = 'l'; l.textContent = c;
    Object.assign(l.style, { font: cs.font, color: cs.color, left: (letterBoxes[i].x - wb.x) + 'px', top: (letterBoxes[i].y - wb.y) + 'px', lineHeight: letterBoxes[i].h + 'px' });
    grp.appendChild(l);
    return { el: l, b: letterBoxes[i] };
  });
  layer.appendChild(grp);
  word.style.visibility = 'hidden';
  word.textContent = text;

  // where things are: the line below to bounce off, and the bottom of the visible page
  const floor = page.scrollTop + page.clientHeight - 26;
  const below = words.filter(w => { const b = pbox(w); return b.y > wb.y + wb.h * .6 && b.y < wb.y + wb.h * 2.6 && b.x + b.w > wb.x - 10 && b.x < wb.x + wb.w + 60; });
  const lineBelow = below.length ? Math.min(...below.map(w => pbox(w).y)) : wb.y + wb.h * 1.7;

  if (reduce) {
    grp.style.transform = `translate(${20}px,${floor - wb.y - wb.h}px) rotate(-8deg)`;
    status.textContent = 'It fell'; return;
  }

  // 1. teeter on the edge of the line, letters bobbing, windmilling
  status.textContent = 'Teetering';
  sfx.wobble();
  grp.style.transformOrigin = `${wb.w}px ${wb.h * .85}px`;
  anims.push(grp.animate([
    { transform: 'rotate(0)' }, { transform: 'rotate(12deg)', offset: .18 }, { transform: 'rotate(3deg)', offset: .32 },
    { transform: 'rotate(16deg)', offset: .5 }, { transform: 'rotate(6deg)', offset: .66 }, { transform: 'rotate(20deg)', offset: .85 }, { transform: 'rotate(14deg)' }
  ], { duration: 1000, easing: 'ease-in-out', fill: 'forwards' }));
  letters.forEach((L, i) => anims.push(L.el.animate([{ transform: 'translateY(0)' }, { transform: `translateY(${i % 2 ? -3 : 2}px) rotate(${i % 2 ? 8 : -8}deg)` }, { transform: 'translateY(0)' }], { duration: 220, delay: i * 25, iterations: 4, easing: 'ease-in-out' })));

  // 2. feet go out: flip back into the air, leaving a skid mark and a puff
  later(() => {
    if (!fired) return;
    status.textContent = 'Whoops';
    sfx.slip();
    grp.getAnimations().forEach(a => a.cancel());
    const skid = document.createElement('div'); skid.className = 'skid';
    Object.assign(skid.style, { left: wb.x + 'px', top: (wb.y + wb.h * .82) + 'px', width: '0px' });
    layer.appendChild(skid);
    anims.push(skid.animate([{ width: '0px' }, { width: (wb.w * .9) + 'px' }], { duration: 160, fill: 'forwards' }));
    puff(wb.x + wb.w * .2, wb.y + wb.h * .8, 5, 26);
    fall();
  }, 1000);

  // 3. physics: the word as one stiff body until it hits the floor
  function fall() {
    const cx0 = wb.x + wb.w / 2, cy0 = wb.y + wb.h / 2;
    grp.style.transformOrigin = '50% 50%';
    let x = 0, y = 0, vx = rnd(30, 60), vy = -330, a = 14, va = -520, bonked = false, last = performance.now();
    const step = now => {
      if (!fired) return;
      const dt = Math.min(.033, (now - last) / 1000); last = now;
      vy += 1700 * dt; x += vx * dt; y += vy * dt; a += va * dt;
      // bonk off the line below
      if (!bonked && vy > 0 && cy0 + y + wb.h * .4 > lineBelow) {
        bonked = true; vy = -vy * .42; va = -va * .6 + 200; vx += 30;
        sfx.bonk(); status.textContent = 'Bonk';
        below.forEach(w => { const d = Math.abs(pbox(w).x + pbox(w).w / 2 - (cx0 + x)); if (d < wb.w) anims.push(w.animate([{ transform: 'none' }, { transform: `translateY(${-6 * (1 - d / wb.w) - 2}px) rotate(${rnd(-6, 6)}deg)` }, { transform: 'none' }], { duration: 380, easing: 'ease-out' })); });
        anims.push(page.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(2px)' }, { transform: 'none' }], { duration: 160 }));
      }
      grp.style.transform = `translate(${x}px,${y}px) rotate(${a}deg)`;
      if (cy0 + y + wb.h * .5 >= floor) { breakApart(); return; }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  }

  // 4. hit the floor: the letters come apart and settle into a heap
  function breakApart() {
    status.textContent = 'Heap';
    sfx.clatter();
    anims.push(env.shake([{ transform: 'translateY(3px)' }, { transform: 'translateY(-1px)' }, { transform: 'none' }], { duration: 200 }));
    const pr = page.getBoundingClientRect();
    const bodies = letters.map(L => {
      const r = L.el.getBoundingClientRect();
      const bx = r.left - pr.left + r.width / 2, by = r.top - pr.top + page.scrollTop + r.height / 2;
      const ang = parseFloat((grp.style.transform.match(/rotate\(([-\d.]+)deg/) || [0, 0])[1]);
      layer.appendChild(L.el);
      const w = L.b.w, h = L.b.h;
      Object.assign(L.el.style, { left: (bx - w / 2) + 'px', top: (by - h / 2) + 'px', lineHeight: h + 'px', width: w + 'px', height: h + 'px' });
      return { el: L.el, x: 0, y: 0, ox: bx, oy: by, w, h, vx: rnd(-230, 250), vy: rnd(-420, -180), a: ang, va: rnd(-700, 700) };
    });
    grp.remove();
    puff(bodies[0].ox + 30, floor, 8, 50);
    let last = performance.now(), settleT = 0;
    const step = now => {
      if (!fired) return;
      const dt = Math.min(.033, (now - last) / 1000); last = now;
      let moving = false;
      bodies.forEach(b => {
        b.vy += 1700 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.va * dt;
        const bottom = b.oy + b.y + b.h * .35;
        if (bottom > floor) { b.y -= bottom - floor; if (Math.abs(b.vy) > 60) b.vy = -b.vy * .35; else b.vy = 0; b.vx *= .7; b.va *= .55; b.a += (Math.round(b.a / 90) * 90 - b.a) * .2; }
        const minX = 8 - b.ox, maxX = page.clientWidth - 8 - b.ox - b.w;
        if (b.x < minX) { b.x = minX; b.vx = Math.abs(b.vx) * .4; } if (b.x > maxX) { b.x = maxX; b.vx = -Math.abs(b.vx) * .4; }
        if (Math.abs(b.vx) > 4 || Math.abs(b.vy) > 4 || Math.abs(b.va) > 8) moving = true;
        b.el.style.transform = `translate(${b.x}px,${b.y}px) rotate(${b.a}deg)`;
      });
      settleT += dt;
      if (moving && settleT < 2.2) raf = requestAnimationFrame(step); else stars(bodies);
    };
    raf = requestAnimationFrame(step);
  }

  // 5. stars circling over the heap
  function stars(bodies) {
    status.textContent = 'Seeing stars';
    sfx.tweet();
    const cx = bodies.reduce((s, b) => s + b.ox + b.x, 0) / bodies.length + 10;
    const cy = floor - 34;
    for (let i = 0; i < 4; i++) {
      const s = document.createElement('div'); s.className = 'star'; s.textContent = '★';
      Object.assign(s.style, { left: cx + 'px', top: cy + 'px' });
      layer.appendChild(s);
      const frames = [];
      for (let k = 0; k <= 24; k++) { const t = k / 24 * Math.PI * 2 + i / 4 * Math.PI * 2; frames.push({ transform: `translate(${Math.cos(t) * 26}px,${Math.sin(t) * 7}px) scale(${.8 + .3 * Math.sin(t)})`, opacity: k > 20 ? 1 - (k - 20) / 4 : 1 }); }
      anims.push(s.animate(frames, { duration: 1300, iterations: 2, fill: 'forwards' }));
    }
    later(() => { page.style.overflowY = ''; status.textContent = 'Keep reading'; }, 2600);
  }
}

function settle() { timers.forEach(clearTimeout); timers = []; cancelAnimationFrame(raf); raf = 0; page.style.overflowY = ''; }
function reset() {
  fired = false;
  cancelAnimationFrame(raf); raf = 0;
  timers.forEach(clearTimeout); timers = [];
  anims.forEach(a => a.cancel()); anims = [];
  if (layer) { layer.remove(); layer = null; }
  const w = $(markerEl().dataset.target); w.style.visibility = '';
  page.style.overflowY = '';
  status.textContent = 'Waiting for the reader to reach the marked line';
}


      return { play() { audio = env.audio; play(); }, reset, release: typeof release === 'function' ? release : null, settle: typeof settle === 'function' ? settle : null };
    } });
  }
});
