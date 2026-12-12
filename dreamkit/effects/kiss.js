/* Lipstick kiss (Romance). A shadow leans toward the page, then a lipstick print is pressed on,
   a second softer one, and a line written by hand. The prints stay on the page and scroll with it.
   Options: note = the handwritten line. */
DK.register('kiss', {
  label: 'Lipstick kiss', genre: 'Romance',
  blurb: 'Lips press a lipstick kiss onto the page, then a line is written by hand.',
  options: [{ key: 'note', label: 'Handwritten line (optional)', type: 'text' }],
  create({ spec, dk }) {
    dk.font('https://fonts.googleapis.com/css2?family=Pinyon+Script&display=swap');
    dk.style('kiss', `.dk-kiss-warm{opacity:0;background:radial-gradient(70% 60% at 52% 66%,rgba(255,210,170,0) 0%,rgba(200,120,90,.1) 55%,rgba(80,30,30,.3) 100%)}
      svg.dk-kiss{position:absolute;pointer-events:none;overflow:visible}`);
    const f1 = n => n.toFixed(1), esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
    const NOTE = spec.note == null ? 'still yours, always' : spec.note;
    let svg = null, warm = null, anims = [], timers = [], finish = null, run = 0, live = false;
    const later = (fn, ms) => timers.push(setTimeout(fn, ms));
    // lips, in local units about 200 wide, centred on the line where they meet
    const UPPER = 'M-100 4 C-82 -6 -62 -30 -40 -36 C-24 -40 -12 -30 0 -22 C12 -30 24 -40 40 -36 C62 -30 82 -6 100 4 C70 0 40 -4 0 -2 C-40 -4 -70 0 -100 4Z';
    const LOWER = 'M-98 6 C-70 4 -40 6 0 5 C40 6 70 4 98 6 C86 30 58 54 22 58 C8 60 -8 60 -22 58 C-58 54 -86 30 -98 6Z';
    
    // the creases of real lips: fine lines fanning out from the middle
    function creases() {
      let s = '';
      for (let i = 0; i < 46; i++) {
        const x = -94 + i * 4.1 + (Math.random() - .5) * 3, lean = x * .14, a = 4 + Math.random() * 8, b = 14 + Math.random() * 18;
        s += `<path d="M${f1(x)} ${f1(-a)} Q${f1(x + lean * .4)} ${f1(-a - b * .5)} ${f1(x + lean)} ${f1(-a - b)}" stroke-width="${f1(.4 + Math.random() * .8)}" opacity="${f1(.35 + Math.random() * .4)}"/>`;
        s += `<path d="M${f1(x)} ${f1(10 + a * .6)} Q${f1(x + lean * .5)} ${f1(10 + a + b * .6)} ${f1(x + lean * 1.2)} ${f1(12 + a + b * 1.3)}" stroke-width="${f1(.4 + Math.random() * .9)}" opacity="${f1(.35 + Math.random() * .4)}"/>`;
      }
      return s;
    }
    
    function print(id, cx, cy, sc, rot, strength) {
      return `<g class="print" data-css="translate(${f1(cx)}px, ${f1(cy)}px) rotate(${rot}deg)" data-sc="${sc}" transform="translate(${f1(cx)} ${f1(cy)}) rotate(${rot}) scale(${sc})">
        <g class="shadow" opacity="0" filter="url(#dkk-approach${id})"><path d="${UPPER}" fill="#3a1418"/><path d="${LOWER}" fill="#3a1418"/></g>
        <g class="ink" opacity="0">
          <mask id="dkk-lipmask${id}" maskUnits="userSpaceOnUse" x="-130" y="-80" width="260" height="170">
            <rect x="-130" y="-80" width="260" height="170" fill="#000"/>
            <g fill="#fff"><path d="${UPPER}"/><path d="${LOWER}"/></g>
            <g stroke="#000" fill="none" stroke-linecap="round">${creases()}</g>
            <path d="M-92 5 C-60 3 -38 7 -14 4 C-4 2 4 7 16 4 C40 2 62 6 92 5" stroke="#000" stroke-width="2.2" fill="none"/>
          </mask>
          <mask id="dkk-patch${id}" maskUnits="userSpaceOnUse" x="-130" y="-80" width="260" height="170">
            <rect x="-130" y="-80" width="260" height="170" fill="#fff" filter="url(#dkk-patchy)" opacity="${strength}"/>
          </mask>
          <g mask="url(#dkk-lipmask${id})" filter="url(#dkk-satin)"><g mask="url(#dkk-patch${id})">
            <rect x="-130" y="-80" width="260" height="170" fill="url(#dkk-lipcolor)"/>
          </g></g>
          <path class="smudge" d="M74 24 C90 28 104 32 122 40" stroke="#8b1a2b" stroke-width="7" stroke-linecap="round" fill="none" opacity="0" filter="url(#dkk-smudgeblur)" stroke-dasharray="60 60" stroke-dashoffset="60"/>
        </g>
      </g>`;
    }
    
    
    function build() {
      const S = dk.scroller, A = dk.article, W = S.clientWidth, H = innerHeight, sc = Math.min(W, H) / 560, y = H * .64;
      svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('class', 'dk-kiss'); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      svg.style.cssText = `left:${-A.offsetLeft}px;top:${S.scrollTop - A.offsetTop}px;width:${W}px;height:${H}px;z-index:2`;
      svg.innerHTML = `<defs>
        <radialGradient id="dkk-lipcolor" cx="50%" cy="50%" r="55%"><stop offset="0" stop-color="#7d1424"/><stop offset=".55" stop-color="#8f1a2c"/><stop offset=".8" stop-color="#7a1022"/><stop offset="1" stop-color="#5e0a18"/></radialGradient>
        <filter id="dkk-patchy" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="3" seed="4"/><feColorMatrix values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 2.2 -.05"/></filter>
        <filter id="dkk-satin" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB"><feGaussianBlur in="SourceAlpha" stdDeviation="1.6" result="b"/><feSpecularLighting in="b" surfaceScale="1.6" specularConstant=".55" specularExponent="18" lighting-color="#ffe8e4" result="spec"><feDistantLight azimuth="240" elevation="58"/></feSpecularLighting><feComposite in="spec" in2="SourceAlpha" operator="in" result="si"/><feGaussianBlur in="SourceGraphic" stdDeviation=".45" result="soft"/><feComposite in="si" in2="soft" operator="arithmetic" k1="0" k2=".35" k3="1" k4="0"/></filter>
        <filter id="dkk-smudgeblur" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="2.4"/></filter>
        <filter id="dkk-approach0" x="-50%" y="-80%" width="200%" height="260%"><feGaussianBlur class="blur" stdDeviation="20"/></filter>
        <filter id="dkk-approach1" x="-50%" y="-80%" width="200%" height="260%"><feGaussianBlur class="blur" stdDeviation="20"/></filter></defs>
        ${print(0, W * .5, y, f1(sc * 1.05), -7, .9)}${print(1, W * .8, y + 70 * sc, f1(sc * .62), 14, .55)}
        <text class="note" x="${f1(W * .07)}" y="${f1(Math.min(H - 80, y + 118 * sc))}" font-family="'Pinyon Script', cursive" font-size="${f1(30 * sc + 14)}" fill="#2a1c18" fill-opacity="0" stroke="#2a1c18" stroke-width=".7" stroke-dasharray="900" stroke-dashoffset="900">${esc(NOTE)}</text>`;
      A.style.position = 'relative'; A.appendChild(svg);
    }
    /* sound */
    const au = () => dk.audio;
    function breath(dur, vol) { const a = au(); if (!a) return; const t = a.currentTime, n = dk.noise(dur), bp = a.createBiquadFilter(), g = a.createGain(); bp.type = 'bandpass'; bp.frequency.value = 700; bp.Q.value = .7; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + dur * .6); g.gain.linearRampToValueAtTime(0, t + dur); n.connect(bp).connect(g).connect(a.destination); n.start(t); }
    function press(vol) { const a = au(); if (!a) return; const t = a.currentTime, n = dk.noise(.12), lp = a.createBiquadFilter(), g = a.createGain(); lp.type = 'lowpass'; lp.frequency.value = 900; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + .12); n.connect(lp).connect(g).connect(a.destination); n.start(t); }
    function chord() { const a = au(); if (!a) return; const t = a.currentTime + .4, lp = a.createBiquadFilter(), g = a.createGain(); lp.type = 'lowpass'; lp.frequency.value = 1100; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.1, t + 1.8); g.gain.linearRampToValueAtTime(0, t + 6); lp.connect(g).connect(a.destination); [130.8, 196, 246.9, 311.1, 392].forEach(fq => [-5, 5].forEach(c => { const o = a.createOscillator(); o.type = 'triangle'; o.frequency.value = fq; o.detune.value = c; o.connect(lp); o.start(t); o.stop(t + 6.1); })); }
    function pen(dur) { const a = au(); if (!a) return; const t = a.currentTime, n = dk.noise(dur), bp = a.createBiquadFilter(), g = a.createGain(); bp.type = 'bandpass'; bp.frequency.value = 3800; bp.Q.value = 1.5; g.gain.setValueAtTime(0, t); for (let i = 0; i < dur * 12; i++) g.gain.setValueAtTime(.015 + Math.random() * .03, t + i / 12); g.gain.setValueAtTime(0, t + dur); n.connect(bp).connect(g).connect(a.destination); n.start(t); }

    function kiss(i, at, approach) {
      const p = svg.querySelectorAll('.print')[i], shadow = p.querySelector('.shadow'), ink = p.querySelector('.ink'), blur = svg.querySelector(`#dkk-approach${i} .blur`), css = p.dataset.css, sc = +p.dataset.sc;
      later(() => {
        breath(approach / 1000 + .3, i ? .04 : .07);
        const s0 = performance.now();
        const step = () => { if (!live) return; const k = Math.min(1, (performance.now() - s0) / approach), e = 1 - (1 - k) ** 3; shadow.setAttribute('opacity', (e * .28).toFixed(3)); blur.setAttribute('stdDeviation', f1(20 - 13 * e)); shadow.setAttribute('transform', `scale(${(1.25 - .25 * e).toFixed(3)})`); if (k < 1) requestAnimationFrame(step); };
        step();
      }, at);
      later(() => {
        press(i ? .2 : .35); shadow.setAttribute('opacity', 0);
        anims.push(ink.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, easing: 'ease-out', fill: 'forwards' }));
        anims.push(p.animate([{ transform: `${css} scale(${(sc * 1.05).toFixed(3)})` }, { transform: `${css} scale(${sc})` }], { duration: 420, easing: 'cubic-bezier(.2,.8,.3,1)' }));
        const sm = ink.querySelector('.smudge');
        anims.push(sm.animate([{ strokeDashoffset: 60, opacity: 0 }, { strokeDashoffset: 0, opacity: .22 }], { duration: 700, delay: 380, easing: 'ease-out', fill: 'forwards' }));
      }, at + approach);
    }
    function settle() { // keep the finished prints without running animations
      if (!svg) return;
      svg.querySelectorAll('.ink').forEach(g => g.setAttribute('opacity', 1));
      svg.querySelectorAll('.smudge').forEach(s => { s.setAttribute('stroke-dashoffset', 0); s.setAttribute('opacity', .22); });
      const note = svg.querySelector('.note'); note.setAttribute('stroke-dashoffset', 0); note.setAttribute('fill-opacity', 1);
    }
    function stop() { timers.forEach(clearTimeout); timers = []; anims.forEach(a => a.cancel()); anims = []; live = false; if (warm) { warm.remove(); warm = null; } }
    return {
      play() {
        return new Promise(res => {
          finish = res; const my = ++run; live = true;
          if (svg) svg.remove();
          build(); warm = dk.area('dk-kiss-warm');
          const note = svg.querySelector('.note');
          const done = async hold => { await new Promise(r => later(r, hold)); if (my !== run) return; await dk.fadeOut([warm], 1200); if (my !== run) return; settle(); stop(); const f = finish; finish = null; f && f(); };
          if (dk.reduce) { settle(); warm.style.opacity = 1; return done(2500); }
          anims.push(warm.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 2400, easing: 'ease-out', fill: 'forwards' }));
          chord(); kiss(0, 300, 1500); kiss(1, 3300, 900);
          later(() => { if (!NOTE) return; pen(2.2); anims.push(note.animate([{ strokeDashoffset: 900 }, { strokeDashoffset: 0 }], { duration: 2400, easing: 'ease-in-out', fill: 'forwards' })); anims.push(note.animate([{ fillOpacity: 0 }, { fillOpacity: 1 }], { duration: 900, delay: 1700, fill: 'forwards' })); }, 5000);
          done(8200);
        });
      },
      reset() { run++; stop(); if (svg) { svg.remove(); svg = null; } const f = finish; finish = null; f && f(); }
    };
  }
});
