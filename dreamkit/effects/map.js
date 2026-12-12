/* Map unfold (Fantasy). Ported from the DreamKit effects library demo with the engine's port adapter. */
DK.register('map', {
  label: "Map unfold", genre: "Fantasy",
  blurb: "A folded map unfolds over the page and the route draws itself to an X.",
  options: [],
  create({ spec, marker, endMarker, dk }) {
    dk.style('dkx-map', ".dkx-map .dim{position:absolute;inset:0;z-index:2;pointer-events:none;opacity:0;background:radial-gradient(80% 70% at 50% 50%,rgba(30,20,10,.45),rgba(10,6,3,.85))}\n.dkx-map .scene{position:absolute;left:50%;top:50%;z-index:3;perspective:1800px;pointer-events:none}\n.dkx-map .panel{position:absolute;top:0;transform-style:preserve-3d}\n.dkx-map .panel>.face{position:absolute;inset:0;overflow:hidden;backface-visibility:hidden;-webkit-backface-visibility:hidden}\n.dkx-map .panel>.face.back{transform:rotateY(180deg);background:radial-gradient(120% 100% at 30% 30%,#e2cfa6,#c9ad7c 80%,#b39463);box-shadow:inset 0 0 30px rgba(90,60,20,.4)}\n.dkx-map .panel>.face .art{position:absolute;top:0}\n.dkx-map .panel>.face .crease{position:absolute;inset:0;pointer-events:none}\n.dkx-map .panel .shade{position:absolute;inset:0;background:#2a1a08;opacity:0;pointer-events:none;backface-visibility:hidden;-webkit-backface-visibility:hidden}\n.dkx-map svg.route{position:absolute;inset:0;width:100%;height:100%;opacity:0;overflow:visible}");
    return dk.port({ cls: 'dkx-map', maxMs: 19000, spec, html: `
    
    <div class="dim" id="dim"></div>
    <div class="scene" id="scene"></div>
  `, build(env) {
      const { $, root } = env, stage = root, page = env.scroller, status = { textContent: '' };

const dim = $('dim');
const scene = $('scene');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
let fired = false, audio = null, anims = [], timers = [];
const later = (fn, ms) => timers.push(setTimeout(fn, ms));
const ease = x => x <= 0 ? 0 : x >= 1 ? 1 : x < .5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2;

// the map, drawn in a 800 x 520 box
const MAP_W = 800, MAP_H = 520;
const PLACES = [
  { name: 'Hollin', x: 92, y: 420, at: 0 },
  { name: 'The Greywolds', x: 226, y: 300, at: .2 },
  { name: 'Mirewood', x: 352, y: 214, at: .38 },
  { name: 'River Senn', x: 470, y: 300, at: .55 },
  { name: 'Ash Pass', x: 590, y: 168, at: .77 },
  { name: 'The Tower of Nend', x: 712, y: 92, at: 1 }
];
const ROUTE = 'M92 420 C130 400 150 360 190 336 C226 314 238 296 262 270 C290 240 310 230 352 214 C392 200 420 236 440 270 C458 300 482 318 520 296 C552 278 560 224 590 168 C610 132 650 118 700 98';
function mapArt() {
  let mountains = '', trees = '', waves = '';
  const mtn = (x, y, s) => `<path d="M${x - 14 * s} ${y} L${x} ${y - 20 * s} L${x + 14 * s} ${y} M${x - 4 * s} ${y - 9 * s} L${x} ${y - 20 * s}" stroke="#4a3520" stroke-width="1.6" fill="none"/><path d="M${x} ${y - 20 * s} L${x + 14 * s} ${y} L${x + 2 * s} ${y}" fill="#4a3520" opacity=".18"/>`;
  [[180, 300, 1.1], [205, 286, 1.4], [232, 302, 1.2], [256, 284, 1], [200, 320, .9], [246, 318, .8], [560, 196, 1.2], [585, 178, 1.5], [612, 196, 1.3], [636, 180, 1], [570, 220, .9], [624, 222, .9], [660, 200, .8]].forEach(m => mountains += mtn(...m));
  for (let i = 0; i < 26; i++) { const x = 318 + (i % 7) * 13 + (i % 2) * 6, y = 176 + Math.floor(i / 7) * 14 + (i % 3) * 3; trees += `<g transform="translate(${x} ${y})"><circle r="5.5" fill="none" stroke="#3d4a24" stroke-width="1.4"/><path d="M0 5 V10" stroke="#3d4a24" stroke-width="1.4"/></g>`; }
  for (let i = 0; i < 10; i++) { const x = 30 + (i % 5) * 34, y = 40 + Math.floor(i / 5) * 40 + (i % 2) * 8; waves += `<path d="M${x} ${y} q6 -5 12 0 q6 5 12 0" stroke="#3f6a6a" stroke-width="1.2" fill="none" opacity=".7"/>`; }
  return `<svg class="art" viewBox="0 0 ${MAP_W} ${MAP_H}" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <radialGradient id="parch" cx="50%" cy="45%" r="75%"><stop offset="0" stop-color="#f1e2bf"/><stop offset=".7" stop-color="#e0c999"/><stop offset="1" stop-color="#bf9d64"/></radialGradient>
      <filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".7" numOctaves="3" seed="2"/><feColorMatrix values="0 0 0 0 .35 0 0 0 0 .25 0 0 0 0 .12 0 0 0 .22 0"/></filter>
      <filter id="stain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".012" numOctaves="3" seed="8"/><feColorMatrix values="0 0 0 0 .45 0 0 0 0 .3 0 0 0 0 .12 0 0 0 1.4 -.85"/></filter>
    </defs>
    <rect width="${MAP_W}" height="${MAP_H}" fill="url(#parch)"/>
    <rect width="${MAP_W}" height="${MAP_H}" filter="url(#stain)" opacity=".55"/>
    <rect width="${MAP_W}" height="${MAP_H}" filter="url(#grain)"/>
    <rect x="14" y="14" width="${MAP_W - 28}" height="${MAP_H - 28}" fill="none" stroke="#4a3520" stroke-width="2"/>
    <rect x="20" y="20" width="${MAP_W - 40}" height="${MAP_H - 40}" fill="none" stroke="#4a3520" stroke-width=".8"/>
    <path d="M20 160 C60 150 90 130 110 100 C130 70 150 50 200 40 C240 30 260 20 280 20 L20 20Z" fill="#9fb8a8" opacity=".35"/>
    <path d="M20 160 C60 150 90 130 110 100 C130 70 150 50 200 40 C240 30 260 20 280 20" stroke="#4a3520" stroke-width="1.6" fill="none"/>
    ${waves}
    <path d="M70 70 q10 -16 22 -4 q10 10 20 -2 q8 -10 16 2" stroke="#3f6a6a" stroke-width="1.6" fill="none"/><circle cx="68" cy="69" r="2" fill="#3f6a6a"/>
    <text x="96" y="122" font-family="'IM Fell English', serif" font-style="italic" font-size="15" fill="#3f6a6a">The Grey Sea</text>
    <path d="M400 40 C420 120 440 200 452 270 C462 330 470 400 500 500" stroke="#4f7676" stroke-width="3" fill="none" opacity=".75"/>
    ${mountains}${trees}
    <g stroke="#4a3520" fill="none" stroke-width="1.2">
      <rect x="84" y="410" width="16" height="12"/><path d="M82 410 L92 400 L102 410"/>
      <rect x="704" y="70" width="14" height="30"/><path d="M702 70 L711 58 L720 70"/><path d="M708 80 h6 M708 88 h6"/>
    </g>
    <g transform="translate(700 420)" stroke="#4a3520" fill="none" stroke-width="1.2" class="compass">
      <circle r="38"/><circle r="30" stroke-width=".6"/>
      <path d="M0 -44 L7 0 L0 44 L-7 0Z" fill="#4a3520" fill-opacity=".85"/><path d="M-44 0 L0 7 L44 0 L0 -7Z" fill="#e7d3aa"/>
      <text y="-48" text-anchor="middle" font-family="Cinzel, serif" font-size="12" fill="#4a3520" stroke="none">N</text>
    </g>
    <text x="400" y="500" text-anchor="middle" font-family="Cinzel, serif" font-size="13" letter-spacing="4" fill="#4a3520">THE NORTHERN REACHES</text>
  </svg>`;
}

function build() {
  const W = stage.clientWidth, H = stage.clientHeight;
  const mw = Math.min(W * .94, (H * .86) * MAP_W / MAP_H), mh = mw * MAP_H / MAP_W, pw = mw / 4;
  scene.innerHTML = '';
  scene.style.width = mw + 'px'; scene.style.height = mh + 'px'; scene.style.marginLeft = (-mw / 2) + 'px'; scene.style.marginTop = (-mh / 2) + 'px';
  // nested panels: each one hinges on the right edge of the one before it
  let parent = scene, panels = [];
  for (let i = 0; i < 4; i++) {
    const p = document.createElement('div');
    p.className = 'panel';
    p.style.width = pw + 'px'; p.style.height = mh + 'px'; p.style.left = (i ? pw : 0) + 'px';
    p.style.transformOrigin = '0 50%';
    p.innerHTML = `<div class="face front">${mapArt()}<svg class="crease" viewBox="0 0 10 10" preserveAspectRatio="none"><defs><linearGradient id="cr${i}" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity="${i ? .07 : 0}"/><stop offset=".03" stop-color="#000" stop-opacity="0"/><stop offset=".97" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="${i < 3 ? .06 : 0}"/></linearGradient></defs><rect width="10" height="10" fill="url(#cr${i})"/></svg><div class="shade"></div></div><div class="face back">${i === 0 ? '' : ''}</div>`;
    const art = p.querySelector('.art');
    art.style.width = mw + 'px'; art.style.height = mh + 'px'; art.style.left = (-i * pw) + 'px';
    parent.appendChild(p);
    panels.push(p); parent = p;
  }
  // the name on the outside of the folded map
  const lastBack = panels[3].querySelector('.face.back');
  lastBack.innerHTML = `<div style="position:absolute;inset:0;display:grid;place-items:center;font:italic ${Math.round(pw * .16)}px/1 'IM Fell English',serif;color:#4a3520;transform:rotate(-90deg)">Isla</div>`;
  const route = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  route.setAttribute('class', 'route'); route.setAttribute('viewBox', `0 0 ${MAP_W} ${MAP_H}`); route.setAttribute('preserveAspectRatio', 'none');
  route.innerHTML = `<defs><mask id="reveal" maskUnits="userSpaceOnUse"><path id="revealPath" d="${ROUTE}" stroke="#fff" stroke-width="14" fill="none" stroke-linecap="round" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="1"/></mask>
      <filter id="inkbleed"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="1" seed="4"/><feDisplacementMap in="SourceGraphic" scale="1.6"/></filter></defs>
    <path d="${ROUTE}" stroke="#a3301c" stroke-width="3" fill="none" stroke-dasharray="9 7" stroke-linecap="round" mask="url(#reveal)" filter="url(#inkbleed)"/>
    <circle id="nib" r="4" fill="#a3301c" opacity="0"/>
    ${PLACES.map((p, i) => `<g class="place" data-at="${p.at}" opacity="0"><circle cx="${p.x}" cy="${p.y}" r="4.5" fill="none" stroke="#a3301c" stroke-width="1.6"/><text x="${p.x + (i === 5 ? -10 : 10)}" y="${p.y + (i === 0 ? 24 : -12)}" text-anchor="${i === 5 ? 'end' : 'start'}" font-family="'IM Fell English', serif" font-size="${i === 5 ? 19 : 16}" fill="#3a2614">${p.name}</text></g>`).join('')}
    <g id="xmark" opacity="0" transform="translate(738 92)"><path d="M-12 -12 L12 12 M12 -12 L-12 12" stroke="#a3301c" stroke-width="5" stroke-linecap="round"/><circle r="20" fill="none" stroke="#a3301c" stroke-width="1.6" stroke-dasharray="3 4"/></g>`;
  scene.appendChild(route);
  return { panels, route, mw, pw };
}

function setPanels(panels, k) {
  // k from 0 (folded) to 1 (open); each fold opens in turn
  [1, 2, 3].forEach((i, n) => {
    const local = ease(Math.min(1, Math.max(0, k * 3 - n)));
    const sign = n % 2 ? 1 : -1, deg = sign * 179 * (1 - local);
    panels[i].style.transform = `rotateY(${deg}deg)`;
    panels[i].querySelector('.shade').style.opacity = (Math.sin((1 - local) * Math.PI) * .45).toFixed(3);
  });
}

// sound
function noise(dur) {
  const rate = audio.sampleRate, buf = audio.createBuffer(1, Math.floor(rate * dur), rate), d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (Math.random() < .06 ? 1 : .3);
  const s = audio.createBufferSource(); s.buffer = buf; return s;
}
function rustle(at, dur, vol) {
  if (!audio) return;
  const t = audio.currentTime + at, n = noise(dur), bp = audio.createBiquadFilter(), g = audio.createGain();
  bp.type = 'bandpass'; bp.frequency.setValueAtTime(1800, t); bp.frequency.linearRampToValueAtTime(3200, t + dur); bp.Q.value = .7;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + dur * .25); g.gain.linearRampToValueAtTime(0, t + dur);
  n.connect(bp).connect(g).connect(audio.destination); n.start(t);
}
function quill(at, dur) {
  if (!audio) return;
  const t = audio.currentTime + at, n = noise(dur), bp = audio.createBiquadFilter(), g = audio.createGain();
  bp.type = 'bandpass'; bp.frequency.value = 4200; bp.Q.value = 2;
  g.gain.setValueAtTime(0, t);
  for (let i = 0; i < dur * 10; i++) { g.gain.linearRampToValueAtTime(.06 + Math.random() * .05, t + i / 10 + .05); g.gain.linearRampToValueAtTime(.01, t + i / 10 + .1); }
  g.gain.linearRampToValueAtTime(0, t + dur);
  n.connect(bp).connect(g).connect(audio.destination); n.start(t);
}
function thud(at, vol) {
  if (!audio) return;
  const t = audio.currentTime + at, o = audio.createOscillator(), g = audio.createGain();
  o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(50, t + .16);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + .22);
  o.connect(g).connect(audio.destination); o.start(t); o.stop(t + .24);
}
function theme(at) {
  if (!audio) return;
  const t = audio.currentTime + at;
  [[0, 220], [0, 329.6], [.5, 246.9], [1, 293.7], [1, 440], [1.6, 329.6], [2.4, 392], [2.4, 587.3], [3.4, 440], [3.4, 659.3]].forEach(([dt, f]) => {
    const o = audio.createOscillator(), g = audio.createGain(), tt = t + dt;
    o.type = 'triangle'; o.frequency.value = f;
    g.gain.setValueAtTime(0, tt); g.gain.linearRampToValueAtTime(.05, tt + .05); g.gain.exponentialRampToValueAtTime(.0005, tt + 2.2);
    o.connect(g).connect(audio.destination); o.start(tt); o.stop(tt + 2.3);
  });
}

function play() {
  if (fired) return;
  fired = true;
  env.done(13000);
  page.style.overflowY = 'hidden';
  const { panels, route, mw, pw } = build();
  if (reduce) {
    dim.style.opacity = 1; setPanels(panels, 1); route.style.opacity = 1;
    route.querySelector('#revealPath').setAttribute('stroke-dashoffset', 0);
    route.querySelectorAll('.place').forEach(p => p.setAttribute('opacity', 1)); route.querySelector('#xmark').setAttribute('opacity', 1);
    return;
  }
  setPanels(panels, 0);
  scene.style.transform = `translateX(${(mw - pw) / 2}px)`;
  status.textContent = 'A folded map';
  anims.push(dim.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 900, fill: 'forwards' }));
  anims.push(scene.animate([{ opacity: 0, transform: `translateX(${(mw - pw) / 2}px) translateY(-60px) rotate(-8deg) scale(.8)` }, { opacity: 1, transform: `translateX(${(mw - pw) / 2}px) rotate(-2deg)` }], { duration: 700, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'forwards' }));
  later(() => thud(0, .2), 650);
  later(() => {
    status.textContent = 'She opens it';
    const s0 = performance.now(), dur = 2600;
    [0, .9, 1.8].forEach(t => rustle(t, .8, .14));
    const step = () => {
      const k = Math.min(1, (performance.now() - s0) / dur);
      setPanels(panels, k);
      const slide = ease(k);
      scene.style.transform = `translateX(${((mw - pw) / 2 * (1 - slide)).toFixed(1)}px) rotate(${(-2 * (1 - slide)).toFixed(2)}deg)`;
      if (k < 1 && fired) requestAnimationFrame(step);
    };
    anims.forEach(a => a.effect && a.effect.target === scene && a.cancel());
    step();
  }, 1200);
  later(() => {
    status.textContent = 'The route draws itself';
    route.style.opacity = 1;
    theme(0);
    const rp = route.querySelector('#revealPath'), nib = route.querySelector('#nib'), guide = route.querySelector('path[stroke="#a3301c"]');
    const len = guide.getTotalLength(), dur = 5200, s0 = performance.now(), places = [...route.querySelectorAll('.place')];
    quill(0, dur / 1000);
    nib.setAttribute('opacity', 1);
    const step = () => {
      const k = Math.min(1, (performance.now() - s0) / dur), e = k < .5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
      rp.setAttribute('stroke-dashoffset', (1 - e).toFixed(4));
      const pt = guide.getPointAtLength(len * e);
      nib.setAttribute('cx', pt.x.toFixed(1)); nib.setAttribute('cy', pt.y.toFixed(1));
      places.forEach(p => { if (e >= +p.dataset.at - .02 && p.getAttribute('opacity') === '0') { p.setAttribute('opacity', 1); anims.push(p.animate([{ opacity: 0, transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }], { duration: 500, fill: 'forwards' })); } });
      if (k < 1 && fired) requestAnimationFrame(step);
      else if (fired) {
        nib.setAttribute('opacity', 0);
        status.textContent = 'X marks the tower';
        const x = route.querySelector('#xmark');
        x.setAttribute('opacity', 1);
        anims.push(x.animate([{ opacity: 0, transform: 'translate(738px, 92px) scale(1.8)' }, { opacity: 1, transform: 'translate(738px, 92px) scale(1)' }], { duration: 260, easing: 'cubic-bezier(.3,1.4,.5,1)', fill: 'forwards' }));
        thud(.2, .35);
      }
    };
    step();
  }, 4100);
}

function reset() {
  fired = false;
  timers.forEach(clearTimeout); timers = [];
  anims.forEach(a => a.cancel()); anims = [];
  scene.innerHTML = ''; scene.style.transform = '';
  dim.style.opacity = '';
  page.style.overflowY = '';
  status.textContent = 'Waiting for the reader to reach the marked line';
}


      return { play() { audio = env.audio; play(); }, reset, release: typeof release === 'function' ? release : null };
    } });
  }
});
