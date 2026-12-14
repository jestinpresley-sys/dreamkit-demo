/* Letter fold (Romance). The page folds itself in thirds like a letter, slides into an envelope,
   is sealed with wax and addressed by hand. Then the page unfolds back for reading.
   Options: to = the address line, initial = the letter pressed into the wax. */
DK.register('letterfold', {
  label: 'Letter fold', genre: 'Romance',
  blurb: 'The page folds into a letter, slips into an envelope and is sealed with wax.',
  options: [{ key: 'to', label: 'Addressed to (optional)', type: 'text' }, { key: 'initial', label: 'Letter on the seal (optional)', type: 'text' }],
  create({ spec, dk }) {
    dk.font('https://fonts.googleapis.com/css2?family=Pinyon+Script&family=Cormorant+Garamond:wght@600&display=swap');
    dk.style('letterfold', `.dk-lf{background:radial-gradient(90% 80% at 50% 45%,#4a3426 0%,#2c1e15 60%,#160e09 100%);opacity:0}
      .dk-lf::before{content:"";position:absolute;inset:0;background:repeating-linear-gradient(92deg,rgba(255,220,180,.035) 0 2px,rgba(0,0,0,0) 2px 9px,rgba(0,0,0,.05) 9px 11px,rgba(0,0,0,0) 11px 23px)}
.dk-lf .letter{position:absolute;inset:0;z-index:3;perspective:1600px;transform-origin:50% 50%;pointer-events:none}
      .dk-lf .face{position:absolute;left:0;width:100%;overflow:hidden;backface-visibility:hidden;-webkit-backface-visibility:hidden}
      
      .dk-lf .face.back{background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .32 0 0 0 0 .24 0 0 0 0 .2 0 0 0 .1 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E"),linear-gradient(180deg,#efe6d8,#e6dac8);background-color:#ede3d4}
      .dk-lf .face .tone{position:absolute;inset:0;background:#2a180c;opacity:0;pointer-events:none}
      .dk-lf .env{position:absolute;left:50%;top:50%;opacity:0;pointer-events:none;perspective:900px}
      .dk-lf .env>*{position:absolute;inset:0}
      .dk-lf .env .backside{z-index:2;border-radius:4px;background:linear-gradient(180deg,#c9b494,#b9a281);box-shadow:0 26px 50px -18px rgba(0,0,0,.7)}
      .dk-lf .env .pocket{z-index:4}
      .dk-lf .env .flap{z-index:2;transform-origin:50% 0%}
      .dk-lf .env .seal{z-index:6;inset:auto;opacity:0}
      .dk-lf .env .addr{z-index:7;inset:auto;left:22%;right:22%;bottom:3%;text-align:center;opacity:0}
      .dk-lf .face .sheet{position:absolute;left:0;width:100%;overflow:hidden}`);
    const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
    const TO = spec.to || 'for you';
    const INITIAL = (spec.initial || (TO.split(/\s+/).pop() || 'Y')[0] || 'Y').toUpperCase().slice(0, 2);
    const ease = x => x <= 0 ? 0 : x >= 1 ? 1 : x < .5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2;
    let A = null, anims = [], timers = [], finish = null, run = 0, live = false;
    const later = (fn, ms) => timers.push(setTimeout(fn, ms));

    function buildLetter(letter, W, H, top) {
      const h = H / 3, strips = [], S = dk.scroller, bs = (dk.pageBg ? dk.pageBg() : getComputedStyle(document.body));
      [1, 2, 0].forEach(i => {
        const front = document.createElement('div'); front.className = 'face front';
        front.style.top = (i * h) + 'px'; front.style.height = (h + .5) + 'px';
        const copy = S.cloneNode(true); copy.removeAttribute('id'); copy.className = S.className + ' sheet'; copy.querySelectorAll('[id]').forEach(e => e.removeAttribute('id'));
        copy.style.cssText = `position:absolute;left:0;width:100%;top:${-i * h - top}px;height:${innerHeight}px;overflow:hidden;background-image:${bs.backgroundImage};background-color:${bs.backgroundColor}`;
        front.appendChild(copy); front.insertAdjacentHTML('beforeend', '<div class="tone"></div>');
        const back = document.createElement('div'); back.className = 'face back';
        back.style.top = (i * h) + 'px'; back.style.height = (h + .5) + 'px'; back.insertAdjacentHTML('beforeend', '<div class="tone"></div>');
        const origin = i === 2 ? '50% 0%' : i === 0 ? '50% 100%' : '50% 50%';
        front.style.transformOrigin = back.style.transformOrigin = origin; back.style.transform = 'rotateY(180deg)';
        letter.appendChild(front); letter.appendChild(back);
        copy.scrollTop = S.scrollTop;
        strips[i] = { front, back, ft: front.querySelector('.tone'), bt: back.querySelector('.tone') };
      });
      return strips;
    }
    function setFold(s, deg, lift) {
      s.front.style.transform = `translateZ(${lift}px) rotateX(${deg}deg)`; s.back.style.transform = `translateZ(${lift}px) rotateX(${deg}deg) rotateY(180deg)`;
      const a = Math.abs(deg) / 180, side = Math.sin(a * Math.PI);
      s.ft.style.opacity = (side * .45).toFixed(3); s.bt.style.opacity = (Math.max(0, 1 - a) * .5 + side * .15).toFixed(3);
    }
    const tween = (dur, fn) => new Promise(res => { const s0 = performance.now(); const step = () => { if (!live) return res(); const k = Math.min(1, (performance.now() - s0) / dur); fn(ease(k), k); if (k < 1) requestAnimationFrame(step); else res(); }; step(); });
    /* sound */
    const au = () => dk.audio;
    function crinkle(a, dur) { const rate = a.sampleRate, buf = a.createBuffer(1, Math.floor(rate * dur), rate), d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (Math.random() < .05 ? 1 : .3); const s = a.createBufferSource(); s.buffer = buf; return s; }
    function paper(dur, vol) { const a = au(); if (!a) return; const t = a.currentTime, n = crinkle(a, dur), bp = a.createBiquadFilter(), g = a.createGain(); bp.type = 'bandpass'; bp.frequency.setValueAtTime(2400, t); bp.frequency.linearRampToValueAtTime(1400, t + dur); bp.Q.value = .8; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + dur * .3); g.gain.linearRampToValueAtTime(0, t + dur); n.connect(bp).connect(g).connect(a.destination); n.start(t); }
    function crease() { const a = au(); if (!a) return; const t = a.currentTime, n = crinkle(a, .08), hp = a.createBiquadFilter(), g = a.createGain(); hp.type = 'highpass'; hp.frequency.value = 1800; g.gain.setValueAtTime(.3, t); g.gain.exponentialRampToValueAtTime(.001, t + .08); n.connect(hp).connect(g).connect(a.destination); n.start(t); }
    function thump(vol) { const a = au(); if (!a) return; const t = a.currentTime, o = a.createOscillator(), g = a.createGain(); o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(55, t + .15); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + .22); o.connect(g).connect(a.destination); o.start(t); o.stop(t + .24); }
    function chord() { const a = au(); if (!a) return; const t = a.currentTime + .2, lp = a.createBiquadFilter(), g = a.createGain(); lp.type = 'lowpass'; lp.frequency.value = 1300; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.09, t + 1.6); g.gain.linearRampToValueAtTime(0, t + 7); lp.connect(g).connect(a.destination); [146.8, 220, 277.2, 329.6, 440].forEach(fq => [-5, 5].forEach(c => { const o = a.createOscillator(); o.type = 'triangle'; o.frequency.value = fq; o.detune.value = c; o.connect(lp); o.start(t); o.stop(t + 7.1); })); [880, 1108.7, 1318.5].forEach((fq, i) => { const o = a.createOscillator(), og = a.createGain(), tt = t + 4.2 + i * .14; o.frequency.value = fq; og.gain.setValueAtTime(.03, tt); og.gain.exponentialRampToValueAtTime(.0005, tt + 1.8); o.connect(og).connect(a.destination); o.start(tt); o.stop(tt + 1.9); }); }

    function cleanup() { live = false; timers.forEach(clearTimeout); timers = []; anims.forEach(a => a.cancel()); anims = []; if (A) { A.remove(); A = null; } dk.scroller.style.visibility = ''; dk.scroller.style.overflowY = ''; }
    return {
      play() {
        return new Promise(async res => {
          finish = res; const my = ++run; live = true;
          A = dk.area('dk-lf'); A.style.zIndex = 6;
          A.innerHTML = '<div class="letter"></div>' + `    <div class="env">      <div class="backside"></div>      <svg class="flap" viewBox="0 0 100 64" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="dklf-flapg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8dac2"/><stop offset="1" stop-color="#d6c3a3"/></linearGradient></defs><path d="M0 0 H100 L54 58 Q50 62 46 58 Z" fill="url(#dklf-flapg)" stroke="#b39c78" stroke-width=".3"/></svg>      <svg class="pocket" viewBox="0 0 100 64" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="dklf-pl" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#e3d3b8"/><stop offset="1" stop-color="#d9c6a6"/></linearGradient><linearGradient id="dklf-pb" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#eadcc4"/><stop offset="1" stop-color="#dccaab"/></linearGradient></defs><path d="M0 0 L52 36 L0 64 Z" fill="url(#dklf-pl)"/><path d="M100 0 L48 36 L100 64 Z" fill="url(#dklf-pl)" transform="matrix(-1 0 0 1 100 0) matrix(-1 0 0 1 100 0)"/><path d="M0 64 L50 30 L100 64 Z" fill="url(#dklf-pb)" stroke="#bca582" stroke-width=".25"/><path d="M0 0 L52 36 M100 0 L48 36" stroke="#bca582" stroke-width=".25" fill="none"/></svg>      <svg class="seal" viewBox="0 0 120 120" aria-hidden="true">        <defs>          <radialGradient id="dklf-wax" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#b3263a"/><stop offset=".55" stop-color="#7c1222"/><stop offset="1" stop-color="#4a0812"/></radialGradient>          <radialGradient id="dklf-pressed" cx="55%" cy="60%" r="60%"><stop offset="0" stop-color="#8c1628"/><stop offset="1" stop-color="#5a0a17"/></radialGradient>          <linearGradient id="dklf-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f3dc8c"/><stop offset=".45" stop-color="#c9a24a"/><stop offset=".7" stop-color="#e8cb72"/><stop offset="1" stop-color="#9b7426"/></linearGradient>          <filter id="dklf-waxshadow" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="1.5" dy="3" stdDeviation="2.4" flood-color="#000" flood-opacity=".45"/></filter>        </defs>        <g filter="url(#dklf-waxshadow)">          <path d="M60 8 C76 6 92 14 101 26 C112 34 114 50 110 62 C116 76 106 92 94 100 C86 112 66 114 56 110 C40 116 24 106 18 94 C6 86 4 66 10 56 C6 40 14 24 28 18 C38 8 50 10 60 8Z" fill="url(#dklf-wax)"/>          <circle cx="60" cy="60" r="36" fill="url(#dklf-pressed)"/>          <circle cx="60" cy="60" r="36" fill="none" stroke="#3e0610" stroke-width="2.2" opacity=".7"/>          <circle cx="60" cy="60" r="31" fill="none" stroke="url(#dklf-gold)" stroke-width="1.4" opacity=".9"/>          <g class="crest" opacity="0">            <text x="60" y="73" text-anchor="middle" font-family="'Cormorant Garamond', Georgia, serif" font-size="40" font-weight="600" fill="url(#dklf-gold)" stroke="#6b4a12" stroke-width=".5">${esc(INITIAL)}</text>            <path d="M38 78 Q60 90 82 78" stroke="url(#dklf-gold)" stroke-width="1.6" fill="none"/>            <path d="M40 46 q4 -6 8 0 M72 46 q4 -6 8 0" stroke="url(#dklf-gold)" stroke-width="1.3" fill="none"/>          </g>          <ellipse cx="44" cy="38" rx="10" ry="5" fill="#fff" opacity=".16" transform="rotate(-30 44 38)"/>        </g>      </svg>      <svg class="addr" viewBox="0 0 400 70" aria-hidden="true"><text x="200" y="50" text-anchor="middle" font-family="'Pinyon Script', cursive" font-size="44" fill="#4a2f22" fill-opacity="0" stroke="#4a2f22" stroke-width=".8" stroke-dasharray="700" stroke-dashoffset="700">${esc(TO)}</text></svg>    </div>`;
          const letter = A.querySelector('.letter'), env = A.querySelector('.env'), flap = env.querySelector('.flap'), seal = env.querySelector('.seal'), addr = env.querySelector('.addr');
          const W = A.clientWidth, H = A.clientHeight, top = A.getBoundingClientRect().top;
          dk.scroller.style.overflowY = 'hidden';
          const folds = buildLetter(letter, W, H, top);
          A.style.opacity = 1; dk.scroller.style.visibility = 'hidden';
          const ew = Math.min(W * .78, H * .78), eh = ew * .64;
          Object.assign(env.style, { width: ew + 'px', height: eh + 'px', marginLeft: (-ew / 2) + 'px', marginTop: (-eh / 2 + H * .02) + 'px' });
          const ss = ew * .2;
          Object.assign(seal.style, { width: ss + 'px', height: ss + 'px', left: (ew / 2 - ss / 2) + 'px', top: (eh * .56 - ss / 2) + 'px' });
          flap.style.transform = 'rotateX(180deg)';
          const sc = (ew * .9) / W;
          const finishUp = async hold => {
            await new Promise(r => later(r, hold)); if (my !== run) return;
            // unfold back to the page
            dk.scroller.style.visibility = '';
            anims.push(dk.scroller.animate([{ opacity: 0, transform: 'scale(.96)' }, { opacity: 1, transform: 'none' }], { duration: dk.reduce ? 1 : 900, easing: 'ease-out' }));
            await dk.fadeOut([A], 700); if (my !== run) return;
            cleanup(); const f = finish; finish = null; f && f();
          };
          if (dk.reduce) { letter.style.opacity = 0; env.style.opacity = 1; flap.style.transform = 'none'; flap.style.zIndex = 5; seal.style.opacity = 1; seal.querySelector('.crest').setAttribute('opacity', 1); addr.style.opacity = 1; addr.querySelector('text').setAttribute('fill-opacity', 1); return finishUp(3000); }
          chord(); crease(); paper(1.1, .12);
          await tween(1150, e => setFold(folds[2], e * 179.4, 1)); if (my !== run) return;
          crease(); thump(.12); paper(1.1, .12);
          await tween(1150, e => setFold(folds[0], -e * 179.4, 2)); if (my !== run) return;
          crease(); thump(.14);
          anims.push(env.animate([{ opacity: 0, transform: 'translateY(60px)' }, { opacity: 1, transform: 'none' }], { duration: 900, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'forwards' }));
          await tween(900, e => { letter.style.transform = `translateY(${(-H * .2 * e).toFixed(1)}px) scale(${(1 - (1 - sc) * e).toFixed(4)})`; }); if (my !== run) return;
          paper(.7, .1);
          letter.style.zIndex = 3; env.querySelector('.backside').style.zIndex = 1;
          const pocket = env.querySelector('.pocket');
          [pocket, flap, seal, addr].forEach(el => { el.style.zIndex = ''; });
          env.style.zIndex = 2;
          const front = env.cloneNode(false); front.className = 'env'; front.style.cssText = env.style.cssText; front.style.zIndex = 4; front.style.opacity = 1;
          A.appendChild(front); front.appendChild(pocket); front.appendChild(seal); front.appendChild(addr);
          flap.style.zIndex = 3;
          await tween(800, e => { letter.style.transform = `translateY(${(-H * .2 * (1 - e) + H * .02 * e).toFixed(1)}px) scale(${sc.toFixed(4)})`; }); if (my !== run) return;
          paper(.6, .08);
          await tween(750, e => { flap.style.transform = `rotateX(${(180 - 180 * e).toFixed(1)}deg)`; if (e > .5 && flap.parentNode !== front) { front.appendChild(flap); flap.style.zIndex = 5; } }); if (my !== run) return;
          thump(.1);
          anims.push(seal.animate([{ opacity: 0, transform: 'scale(.2)' }, { opacity: 1, transform: 'scale(1.12)', offset: .7 }, { opacity: 1, transform: 'scale(1.06)' }], { duration: 650, easing: 'cubic-bezier(.3,.7,.4,1)', fill: 'forwards' }));
          await tween(1000, () => { }); if (my !== run) return;
          thump(.3);
          anims.push(seal.animate([{ transform: 'scale(1.06)' }, { transform: 'scale(.94)' }, { transform: 'scale(1)' }], { duration: 380, easing: 'ease-out', fill: 'forwards' }));
          anims.push(seal.querySelector('.crest').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, fill: 'forwards' }));
          later(() => {
            const tx = addr.querySelector('text');
            anims.push(addr.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, fill: 'forwards' }));
            anims.push(tx.animate([{ strokeDashoffset: 700 }, { strokeDashoffset: 0 }], { duration: 2000, easing: 'ease-in-out', fill: 'forwards' }));
            anims.push(tx.animate([{ fillOpacity: 0 }, { fillOpacity: 1 }], { duration: 800, delay: 1500, fill: 'forwards' }));
          }, 600);
          finishUp(5200);
        });
      },
      reset() { run++; cleanup(); const f = finish; finish = null; f && f(); }
    };
  }
});
