/* Reader choice (Any genre). Ported from the DreamKit effects library demo with the engine's port adapter. */
DK.register('choice', {
  label: "Reader choice", genre: "Any genre",
  blurb: "The page tears down the middle and the reader picks a path; the chosen text is written into the story.",
  options: [{"key": "text", "label": "Question", "type": "text"}],
  create({ spec, marker, endMarker, dk }) {
    dk.font("https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;700&family=IBM+Plex+Mono:wght@500&family=Source+Serif+4:ital,opsz,wght@0,8..60,400;1,8..60,400&family=Inter:wght@400;500;600;700&display=swap");
    dk.style('dkx-choice', ".dkx-choice .seam{position:absolute;z-index:2;left:50%;top:0;bottom:0;width:0;margin-left:0;pointer-events:none;opacity:0;\n  background:linear-gradient(90deg,transparent,rgba(255,250,235,.95),transparent);box-shadow:0 0 40px 18px rgba(255,240,210,.35)}\n.dkx-choice .half{position:absolute;inset:0;z-index:3;transform-style:preserve-3d}\n.dkx-choice .half .shade{position:absolute;inset:0;z-index:4;pointer-events:none;opacity:0}\n.dkx-choice .half.l .shade{background:linear-gradient(90deg,rgba(40,24,6,.15),rgba(120,70,10,.55))}\n.dkx-choice .half.r .shade{background:linear-gradient(270deg,rgba(6,18,40,.15),rgba(10,40,90,.6))}\n.dkx-choice .choice{position:absolute;z-index:5;top:50%;width:min(40%,240px);translate:-50% -50%;opacity:0;text-align:left;padding:16px 16px 14px;border-radius:14px;border:0;cursor:pointer;\n  font:inherit;color:#fff;box-shadow:0 18px 40px rgba(0,0,0,.35);transition:transform .2s ease}\n.dkx-choice .choice:hover{transform:translateY(-3px)}\n.dkx-choice .choice:focus-visible{outline:3px solid #fff;outline-offset:3px}\n.dkx-choice .choice .k{display:block;font:700 10.5px/1 'IBM Plex Mono',monospace;letter-spacing:.16em;opacity:.8;margin-bottom:8px}\n.dkx-choice .choice .t{display:block;font:700 clamp(17px,4.2vw,21px)/1.15 'Space Grotesk',sans-serif;margin-bottom:6px}\n.dkx-choice .choice .d{display:block;font:400 13.5px/1.4 Inter,sans-serif;opacity:.9}\n.dkx-choice .choice.a{background:linear-gradient(160deg,#c98a2c,#8a4f12)}\n.dkx-choice .choice.b{background:linear-gradient(160deg,#3a78b8,#173d6b)}\n.dkx-choice .ask{position:absolute;z-index:6;left:50%;top:14px;translate:-50% 0;padding:6px 14px;border-radius:999px;background:rgba(15,12,10,.8);color:#f3efe6;font:600 12.5px/1 Inter,sans-serif;opacity:0;white-space:nowrap}\n#scroller .path{border-left:3px solid var(--pc,#b07a2a);padding-left:14px;margin:0 0 1.2em}\n#scroller .path .tag{font:600 11px/1 'IBM Plex Mono',monospace;letter-spacing:.14em;color:var(--pc,#b07a2a);margin:0 0 10px}\n.dkx-choice .half .page{overflow:hidden}.dkx-choice .choice{pointer-events:auto}.dkx-choice .ask{top:calc(var(--dk-top,58px) + 14px)}");
    if (spec.text) marker.dataset.effectText = spec.text;
    if (spec.count) marker.dataset.count = spec.count;
    for (const [k, v] of Object.entries(spec)) if (!['effect', 'after', 'until', 'text', 'count'].includes(k) && typeof v === 'string') marker.dataset[k] = v;
    return dk.port({ cls: 'dkx-choice', maxMs: 900000, spec, snapshot: true, html: `
    
    <div class="seam" id="seam"></div>
    <div class="ask" id="ask"></div>
  `, build(env) {
      const { $, root } = env, stage = root, page = env.scroller, status = { textContent: '' };

const seam = $('seam'), ask = $('ask');
const after = $('after');
const soundBtn = $('sound'), markBtn = $('mark');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
let fired = false, chosen = false, audio = null, anims = [], timers = [], halves = [], cards = [];
const later = (fn, ms) => timers.push(setTimeout(fn, ms));

// sound
function noiseBuf(sec, shape) { const n = Math.floor(audio.sampleRate * sec), b = audio.createBuffer(1, n, audio.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * shape(i / n); return b; }
function tear() {
  if (!audio) return;
  const t = audio.currentTime, n = audio.createBufferSource(), bp = audio.createBiquadFilter(), g = audio.createGain();
  n.buffer = noiseBuf(.7, x => (Math.random() < .3 ? 1 : .4) * Math.sin(x * Math.PI)); bp.type = 'bandpass'; bp.frequency.setValueAtTime(1200, t); bp.frequency.linearRampToValueAtTime(3000, t + .6); g.gain.value = .3;
  n.connect(bp).connect(g).connect(audio.destination); n.start(t);
  [392, 523.3, 659.3].forEach((f, i) => { const o = audio.createOscillator(), og = audio.createGain(), tt = t + .3 + i * .08; o.frequency.value = f; og.gain.setValueAtTime(0, tt); og.gain.linearRampToValueAtTime(.04, tt + .1); og.gain.exponentialRampToValueAtTime(.0005, tt + 2); o.connect(og).connect(audio.destination); o.start(tt); o.stop(tt + 2.05); });
}
function pick(warm) {
  if (!audio) return;
  const t = audio.currentTime;
  (warm ? [523.3, 659.3, 784] : [440, 523.3, 622.3]).forEach((f, i) => { const o = audio.createOscillator(), og = audio.createGain(), tt = t + i * .06; o.type = 'triangle'; o.frequency.value = f; og.gain.setValueAtTime(.05, tt); og.gain.exponentialRampToValueAtTime(.0005, tt + 1.1); o.connect(og).connect(audio.destination); o.start(tt); o.stop(tt + 1.15); });
}

function makeHalf(side) {
  const h = document.createElement('div'); h.className = 'half ' + side;
  const copy = page.cloneNode(true); copy.style.position = 'absolute'; copy.removeAttribute('id'); copy.removeAttribute('tabindex'); copy.setAttribute('aria-hidden', 'true');
  h.appendChild(copy);
  const sh = document.createElement('div'); sh.className = 'shade'; h.appendChild(sh);
  h.style.clipPath = side === 'l' ? 'inset(0 50% 0 0)' : 'inset(0 0 0 50%)';
  h.style.transformOrigin = side === 'l' ? '0% 50%' : '100% 50%';
  stage.appendChild(h);
  copy.scrollTop = page.scrollTop;
  return { h, sh };
}

function makeCard(tpl, cls, side) {
  const b = document.createElement('button'); b.type = 'button'; b.className = 'choice ' + cls;
  b.innerHTML = `<span class="k">PATH ${cls.toUpperCase()}</span><span class="t"></span><span class="d"></span>`;
  b.querySelector('.t').textContent = tpl.dataset.title;
  b.querySelector('.d').textContent = tpl.dataset.teaser;
  b.style.left = side === 'l' ? '25%' : '75%';
  b.addEventListener('click', () => choose(cls));
  stage.appendChild(b);
  return b;
}

function play() {
  if (fired) return;
  fired = true;
  
  page.style.overflowY = 'hidden';
  const A = $(marker.dataset.a), B = $(marker.dataset.b);
  status.textContent = 'The path splits';
  ask.textContent = marker.dataset.effectText || 'Choose a path';
  halves = [makeHalf('l'), makeHalf('r')];
  page.style.visibility = 'hidden';
  cards = [makeCard(A, 'a', 'l'), makeCard(B, 'b', 'r')];
  if (reduce) {
    halves.forEach(x => x.sh.style.opacity = 1); cards.forEach(c => c.style.opacity = 1); ask.style.opacity = 1;
    cards[0].focus({ preventScroll: true }); status.textContent = 'Choose a path'; return;
  }
  tear();
  // a seam of light opens, the halves pull apart and tilt away
  anims.push(seam.animate([{ opacity: 0, width: '0px', marginLeft: '0px' }, { opacity: 1, width: '28px', marginLeft: '-14px' }], { duration: 700, easing: 'ease-out', fill: 'forwards' }));
  anims.push(halves[0].h.animate([{ transform: 'none' }, { transform: 'translateX(-5%) rotateY(10deg)' }], { duration: 900, delay: 150, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'forwards' }));
  anims.push(halves[1].h.animate([{ transform: 'none' }, { transform: 'translateX(5%) rotateY(-10deg)' }], { duration: 900, delay: 150, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'forwards' }));
  halves.forEach(x => anims.push(x.sh.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 900, delay: 300, fill: 'forwards' })));
  cards.forEach((c, i) => anims.push(c.animate([{ opacity: 0, transform: 'translateY(24px) scale(.94)' }, { opacity: 1, transform: 'none' }], { duration: 500, delay: 800 + i * 120, easing: 'cubic-bezier(.2,.9,.3,1.2)', fill: 'forwards' })));
  anims.push(ask.animate([{ opacity: 0, transform: 'translateY(-8px)' }, { opacity: 1, transform: 'none' }], { duration: 400, delay: 1100, fill: 'forwards' }));
  later(() => { status.textContent = 'Choose a path'; cards[0].focus({ preventScroll: true }); }, 1150);
}

function choose(which) {
  if (chosen) return;
  chosen = true;
  const tpl = $(marker.dataset[which]);
  const keep = which === 'a' ? 0 : 1, drop = 1 - keep;
  pick(which === 'a');
  status.textContent = 'You chose: ' + tpl.dataset.title.toLowerCase();
  // the path goes into the story now, under the line where the reader stopped
  after.innerHTML = '';
  const block = document.createElement('div'); block.className = 'path'; block.style.setProperty('--pc', tpl.dataset.color);
  block.innerHTML = `<p class="tag">${which === 'a' ? 'PATH A' : 'PATH B'} · ${tpl.dataset.title.toUpperCase()}</p>`;
  block.appendChild(tpl.content.cloneNode(true));
  after.appendChild(block);
  const finish = () => {
    halves.forEach(x => x.h.remove()); cards.forEach(c => c.remove()); halves = []; cards = [];
    seam.style.opacity = 0; ask.style.opacity = 0;
    seam.getAnimations().forEach(a => a.cancel()); ask.getAnimations().forEach(a => a.cancel());
    page.style.visibility = ''; page.style.overflowY = '';
    env.done(900);
    setTimeout(() => { const r = DK.scroller, t = block.getBoundingClientRect().top - r.getBoundingClientRect().top + r.scrollTop - r.clientHeight * .35; DK.smoothTo(Math.max(r.scrollTop, t), 900); }, 2200);
    if (!reduce) anims.push(block.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 700, easing: 'ease-out' }));
    // show the start of the new text
    const top = block.getBoundingClientRect().top - page.getBoundingClientRect().top + page.scrollTop - page.clientHeight * .35;
    
  };
  if (reduce) return finish();
  cards.forEach((c, i) => anims.push(c.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: i === keep ? 'scale(1.06)' : 'translateY(30px)' }], { duration: 300, fill: 'forwards' })));
  anims.push(ask.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250, fill: 'forwards' }));
  // the other half drops away, the chosen half swings back and its colour fades
  const H = halves[drop].h, K = halves[keep].h;
  anims.push(H.animate([{ transform: getComputedStyle(H).transform, opacity: 1 }, { transform: `translate(${drop === 0 ? -20 : 20}%,110%) rotate(${drop === 0 ? -14 : 14}deg)`, opacity: 0 }], { duration: 750, easing: 'cubic-bezier(.5,0,.8,.4)', fill: 'forwards' }));
  anims.push(K.animate([{ transform: getComputedStyle(K).transform }, { transform: 'none' }], { duration: 600, delay: 150, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'forwards' }));
  anims.push(halves[keep].sh.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 600, delay: 150, fill: 'forwards' }));
  anims.push(seam.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 400, delay: 300, fill: 'forwards' }));
  // the kept half widens back to a whole page (its other side is the same page)
  const from = keep === 0 ? 'inset(0 50% 0 0)' : 'inset(0 0 0 50%)';
  anims.push(K.animate([{ clipPath: from }, { clipPath: 'inset(0 0 0 0)' }], { duration: 600, delay: 250, easing: 'ease-in-out', fill: 'forwards' }));
  later(finish, 900);
}

function settle() { timers.forEach(clearTimeout); timers = []; }
function reset() {
  fired = false; chosen = false;
  timers.forEach(clearTimeout); timers = [];
  anims.forEach(a => a.cancel()); anims = [];
  halves.forEach(x => x.h.remove()); cards.forEach(c => c.remove()); halves = []; cards = [];
  seam.style.opacity = 0; ask.style.opacity = 0;
  after.innerHTML = '';
  page.style.visibility = ''; page.style.overflowY = '';
  status.textContent = 'Waiting for the reader to reach the fork';
}


      return { play() { audio = env.audio; play(); }, reset, release: typeof release === 'function' ? release : null, settle: typeof settle === 'function' ? settle : null };
    } });
  }
});
