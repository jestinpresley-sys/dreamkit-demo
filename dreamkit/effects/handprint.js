/* Bloody handprint (Horror). A shadow presses against the paper from behind, then two bloody
   hands slam onto the page and drag down it, leaving smears and drips. Then the page clears. */
DK.register('handprint', {
  label: 'Bloody handprint', genre: 'Horror',
  blurb: 'Two bloody hands slam onto the page from behind and drag down it.',
  options: [],
  create({ dk }) {
    dk.style('handprint', `
      .dk-hand .shade{position:absolute;inset:0;opacity:0;background:radial-gradient(95% 80% at 50% 45%,rgba(60,10,8,0) 35%,rgba(40,4,4,.5) 80%,rgba(10,0,0,.85) 100%);mix-blend-mode:multiply}
      .dk-hand svg.hands{position:absolute;inset:0;width:100%;height:100%}`);
    const f1 = n => n.toFixed(1), clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
    const easeInOut = x => x < .5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2;
    let A = null, svg = null, hands = [], loop = null, t0 = 0, anims = [], timers = [], finish = null, run = 0;
    const later = (fn, ms) => timers.push(setTimeout(fn, ms));
    // a hand in local units (about 230 tall), palm toward the reader, fingers up
    const FINGERS = [
      { x: -38, top: -112, w: 19, h: 92 },
      { x: -12, top: -128, w: 20, h: 106 },
      { x: 14, top: -118, w: 19, h: 98 },
      { x: 39, top: -92, w: 16, h: 78 }
    ];
    function handShapes(fill) {
      let s = `<ellipse cx="0" cy="38" rx="54" ry="60" fill="${fill}"/><ellipse cx="-6" cy="84" rx="40" ry="24" fill="${fill}"/>`;
      FINGERS.forEach(f => { s += `<rect x="${f.x - f.w / 2}" y="${f.top}" width="${f.w}" height="${f.h + 30}" rx="${f.w / 2}" fill="${fill}"/>`; });
      s += `<rect x="-10" y="-62" width="20" height="70" rx="10" fill="${fill}" transform="translate(-44 34) rotate(-40)"/>`;
      return s;
    }
    // the creases where skin does not touch the paper
    const CREASES = `<g stroke="#000" stroke-linecap="round" fill="none">
      ${FINGERS.map(f => `<path d="M${f.x - f.w * .4} ${f.top + f.h * .36} l${f.w * .8} ${(Math.random() * 3 - 1.5).toFixed(1)} M${f.x - f.w * .35} ${f.top + f.h * .67} l${f.w * .6} ${(Math.random() * 3 - 1.5).toFixed(1)}" stroke-width="2.6"/>`).join('')}
      <path d="M-44 8 Q-8 -2 40 16" stroke-width="2.4"/><path d="M-50 36 Q-16 28 30 52" stroke-width="2"/><path d="M-30 58 Q-34 82 -18 104" stroke-width="1.8"/>
      <path d="M-8 40 q6 -4 10 2 q-2 8 -9 4z M14 62 q5 -2 7 3 q-3 5 -8 1z M-22 70 q4 -3 7 1 q-2 5 -6 2z" fill="#000" stroke="none" opacity=".8"/></g>`;
    
    function build(W, H) {
      const s = H * .4 / 230;
      const defs = [
        { cx: W * .31, cy: H * .34, rot: -8, slide: H * .4, delay: 0 },
        { cx: W * .71, cy: H * .28, rot: 9, slide: H * .32, delay: .25 }
      ];
      let body = '';
      defs.forEach((d, i) => {
        let splat = '';
        for (let j = 0; j < 26; j++) {
          const a = Math.random() * 6.283, dist = 70 + Math.random() ** 1.6 * 140, rr = 1.2 + Math.random() * 4 * (1 - dist / 230);
          splat += `<circle class="sp" cx="${f1(Math.cos(a) * dist)}" cy="${f1(20 + Math.sin(a) * dist * .9)}" r="${f1(rr)}" fill="#6e070d" opacity="0"/>`;
        }
        let drips = '';
        for (let j = 0; j < 5; j++) {
          const x = -40 + j * 20 + Math.random() * 10, w = 3 + Math.random() * 5;
          drips += `<g class="drip" data-x="${f1(x)}" data-len="${f1(40 + Math.random() * 160)}"><rect x="${f1(x - w / 2)}" y="0" width="${f1(w)}" height="0" rx="${f1(w / 2)}" fill="#5e050b"/><circle cx="${f1(x)}" cy="0" r="0" fill="#5e050b"/></g>`;
        }
        body += `<g transform="translate(${f1(d.cx)} ${f1(d.cy)}) rotate(${d.rot}) scale(${s.toFixed(3)})">
          <g class="shadow" opacity="0" filter="url(#dkh-behind${i})">${handShapes('#2a1a12')}</g>
          <g class="blood" opacity="0">
            <g mask="url(#dkh-streaks)" filter="url(#dkh-smearsoft)">
              <rect class="smear palm" x="-46" y="-10" width="92" height="0" fill="url(#dkh-smearfade)"/>
              ${FINGERS.map(f => `<rect class="smear finger" data-top="${f.top}" data-h="${f.h}" x="${f.x - f.w * .4}" y="${f.top}" width="${f.w * .8}" height="0" rx="${f.w * .4}" fill="url(#dkh-smearfade)"/>`).join('')}
            </g>
            <g filter="url(#dkh-skin)"><g filter="url(#dkh-gloss)">
              <g class="print-static" mask="url(#dkh-crease)">${handShapes('#5e050b')}</g>
              <g class="print-move" mask="url(#dkh-crease)">${handShapes('#6a060c')}</g>
              ${drips}
              ${splat}
            </g></g>
          </g>
        </g>`;
      });
      A.insertAdjacentHTML('beforeend', `<svg class="hands" viewBox="0 0 ${W} ${H}" aria-hidden="true">
        <defs>
          ${defs.map((d, i) => `<filter id="dkh-behind${i}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur class="blur" stdDeviation="22"/></filter>`).join('')}
          <filter id="dkh-gloss" x="-20%" y="-20%" width="140%" height="160%" color-interpolation-filters="sRGB">
            <feGaussianBlur in="SourceGraphic" stdDeviation="1.8" result="b"/>
            <feColorMatrix in="b" values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 14 -6" result="g"/>
            <feGaussianBlur in="g" stdDeviation="2.4" result="db"/>
            <feSpecularLighting in="db" surfaceScale="2.6" specularConstant=".7" specularExponent="30" lighting-color="#ffffff" result="spec"><feDistantLight azimuth="235" elevation="55"/></feSpecularLighting>
            <feComposite in="spec" in2="g" operator="in" result="si"/>
            <feComposite in="si" in2="g" operator="arithmetic" k1="0" k2=".32" k3="1" k4="0"/>
          </filter>
          <filter id="dkh-skin" x="0" y="0" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="2" seed="3" result="n"/>
            <feColorMatrix in="n" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -2.2 2.25" result="m"/>
            <feComposite in="SourceGraphic" in2="m" operator="in"/>
          </filter>
          <filter id="dkh-smearsoft" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="1.1"/></filter>
          <filter id="dkh-streakTex" x="0" y="0" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency=".32 .006" numOctaves="2" seed="9"/>
            <feColorMatrix values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 3.4 -1.2"/>
          </filter>
          <mask id="dkh-streaks" maskUnits="userSpaceOnUse" x="-200" y="-200" width="400" height="900"><rect x="-200" y="-200" width="400" height="900" fill="#fff" filter="url(#dkh-streakTex)"/></mask>
          <mask id="dkh-crease" maskUnits="userSpaceOnUse" x="-200" y="-200" width="400" height="400"><rect x="-200" y="-200" width="400" height="400" fill="#fff"/>${CREASES}</mask>
          <linearGradient id="dkh-smearfade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5e050b" stop-opacity=".9"/><stop offset=".6" stop-color="#6e0a10" stop-opacity=".62"/><stop offset="1" stop-color="#7a1016" stop-opacity=".38"/></linearGradient>
        </defs>
        ${body}
      </svg>`);
      svg = A.querySelector('svg.hands');
      hands = [...svg.querySelectorAll(':scope > g')].map((g, i) => ({
        ...defs[i], s, g,
        shadow: g.querySelector('.shadow'), blur: svg.querySelector(`#dkh-behind${i} .blur`),
        blood: g.querySelector('.blood'), move: g.querySelector('.print-move'), still: g.querySelector('.print-static'),
        palm: g.querySelector('.smear.palm'), fingers: [...g.querySelectorAll('.smear.finger')],
        drips: [...g.querySelectorAll('.drip')], splats: [...g.querySelectorAll('.sp')]
      }));
    }
    
    
    /* sound */
    const au = () => dk.audio;
    function breath(dur) { const a = au(); if (!a) return; const t = a.currentTime, n = dk.noise(dur), bp = a.createBiquadFilter(), g = a.createGain(); bp.type = 'bandpass'; bp.frequency.value = 900; bp.Q.value = .8; g.gain.setValueAtTime(0, t); for (let i = 0; i < dur / .9; i++) { g.gain.linearRampToValueAtTime(.09, t + i * .9 + .35); g.gain.linearRampToValueAtTime(.005, t + i * .9 + .85); } n.connect(bp).connect(g).connect(a.destination); n.start(t); }
    function slam(at, vol) { const a = au(); if (!a) return; const t = a.currentTime + at, o = a.createOscillator(), g = a.createGain(); o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(40, t + .2); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + .3); o.connect(g).connect(a.destination); o.start(t); o.stop(t + .32); const n = dk.noise(.18), lp = a.createBiquadFilter(), ng = a.createGain(); lp.type = 'lowpass'; lp.frequency.value = 2200; ng.gain.setValueAtTime(vol * .9, t); ng.gain.exponentialRampToValueAtTime(.001, t + .18); n.connect(lp).connect(ng).connect(a.destination); n.start(t); }
    function squeal(at, dur) { const a = au(); if (!a) return; const t = a.currentTime + at, n = dk.noise(dur), bp = a.createBiquadFilter(), g = a.createGain(); bp.type = 'bandpass'; bp.Q.value = 9; bp.frequency.setValueAtTime(1300, t); bp.frequency.linearRampToValueAtTime(700, t + dur); g.gain.setValueAtTime(0, t); for (let i = 0; i < dur * 7; i++) g.gain.setValueAtTime(.06 + Math.random() * .18, t + i / 7); g.gain.linearRampToValueAtTime(0, t + dur); n.connect(bp).connect(g).connect(a.destination); n.start(t); }
    function plink(at) { const a = au(); if (!a) return; const t = a.currentTime + at, o = a.createOscillator(), g = a.createGain(), fq = 700 + Math.random() * 500; o.frequency.setValueAtTime(fq, t); o.frequency.exponentialRampToValueAtTime(fq * .45, t + .09); g.gain.setValueAtTime(.07, t); g.gain.exponentialRampToValueAtTime(.0005, t + .14); o.connect(g).connect(a.destination); o.start(t); o.stop(t + .16); }
    // timing for each hand, in seconds after the trigger
    const PLAN = [
      { approach: [0, 1.3], slam: 1.3, slide: [3.5, 7.4], lift: 7.6 },
      { approach: [2.2, 2.85], slam: 2.85, slide: [3.75, 7.0], lift: 7.2 }
    ];
    
    function step(now) {
      const el = (now - t0) / 1000;
      hands.forEach((h, i) => {
        const p = PLAN[i];
        // shadow behind the paper: comes into focus, then is hidden by the blood
        const a = clamp((el - p.approach[0]) / (p.approach[1] - p.approach[0]));
        if (el >= p.approach[0] && el < p.slam + .2) {
          h.shadow.setAttribute('opacity', (a * .55 * (el < p.slam ? 1 : clamp(1 - (el - p.slam) / .2))).toFixed(2));
          h.blur.setAttribute('stdDeviation', f1(22 - 16 * easeInOut(a)));
          h.shadow.setAttribute('transform', `scale(${(.86 + .14 * easeInOut(a)).toFixed(3)})`);
        } else if (el >= p.slam + .2) h.shadow.setAttribute('opacity', 0);
        if (el < p.slam) return;
        h.blood.setAttribute('opacity', 1);
        // the drag: slow start, steady pull, tired finish
        const q = easeInOut(clamp((el - p.slide[0]) / (p.slide[1] - p.slide[0])));
        const dy = q * h.slide / h.s + Math.sin(el * 9) * q * (1 - q) * 4;
        h.move.setAttribute('transform', `translate(${f1(Math.sin(q * 3) * 4)} ${f1(dy)})`);
        h.palm.setAttribute('height', f1(Math.max(0, dy + 80)));
        h.fingers.forEach(f => f.setAttribute('height', f1(Math.max(0, dy + +f.dataset.h * .8))));
        // letting go
        const lift = clamp((el - p.lift) / .6);
        h.move.setAttribute('opacity', (1 - lift * .55).toFixed(2));
        // drips from the bottom of the palm once it stops
        h.drips.forEach((d, j) => {
          const st = p.lift + .2 + j * .35, k = clamp((el - st) / 2.6), len = +d.dataset.len * (1 - (1 - k) ** 2.2);
          const y0 = dy + 100;
          d.firstElementChild.setAttribute('y', f1(y0)); d.firstElementChild.setAttribute('height', f1(len));
          d.lastElementChild.setAttribute('cy', f1(y0 + len)); d.lastElementChild.setAttribute('r', k > 0 ? 4.5 : 0);
          if (k >= 1 && !d.dataset.done) { d.dataset.done = 1; plink(0); }
        });
      });
      return el < 14;
    }
    
    function impact(i) {
      const h = hands[i];
      slam(0, i ? .7 : .9);
      anims.push(...dk.shake([{ transform: 'none' }, { transform: `translate(${i ? 6 : -7}px,4px) rotate(${i ? .4 : -.4}deg)` }, { transform: 'translate(3px,-3px)' }, { transform: 'none' }], { duration: 300 }, [A]));
      anims.push(h.g.animate([{ transform: `translate(${f1(h.cx)}px, ${f1(h.cy)}px) rotate(${h.rot}deg) scale(${(h.s * 1.06).toFixed(3)})` }, { transform: `translate(${f1(h.cx)}px, ${f1(h.cy)}px) rotate(${h.rot}deg) scale(${h.s.toFixed(3)})` }], { duration: 140, easing: 'ease-out' }));
      h.splats.forEach((c, j) => {
        c.style.transformBox = 'fill-box'; c.style.transformOrigin = 'center';
        const cx = +c.getAttribute('cx'), cy = +c.getAttribute('cy');
        anims.push(c.animate([{ transform: `translate(${f1(-cx * .8)}px, ${f1(-cy * .8 + 16)}px) scale(.3)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 140 + j * 6, easing: 'cubic-bezier(.1,.8,.3,1)', fill: 'forwards' }));
      });
    }
    
    
    function cleanup() { timers.forEach(clearTimeout); timers = []; anims.forEach(a => a.cancel()); anims = []; if (loop) { loop.stop(); loop = null; } if (A) { A.remove(); A = null; } svg = null; hands = []; }
    return {
      play() {
        return new Promise(res => {
          finish = res; const my = ++run;
          A = dk.area('dk-hand'); A.innerHTML = '<div class="shade"></div>';
          const shade = A.firstElementChild;
          build(A.clientWidth, A.clientHeight);
          const end = async hold => { await new Promise(r => later(r, hold)); if (my !== run) return; await dk.fadeOut([A], 1500); if (my !== run) return; cleanup(); const f = finish; finish = null; f && f(); };
          if (dk.reduce) { hands.forEach(h => { h.blood.setAttribute('opacity', 1); h.splats.forEach(c => c.setAttribute('opacity', 1)); }); shade.style.opacity = .6; return end(3500); }
          breath(3);
          anims.push(shade.animate([{ opacity: 0 }, { opacity: .45, offset: .3 }, { opacity: .85 }], { duration: 9000, easing: 'ease-in', fill: 'forwards' }));
          later(() => impact(0), PLAN[0].slam * 1000);
          later(() => impact(1), PLAN[1].slam * 1000);
          later(() => squeal(0, 3.9), PLAN[0].slide[0] * 1000);
          t0 = performance.now(); loop = dk.loop(step);
          end(12600);
        });
      },
      reset() { run++; cleanup(); const f = finish; finish = null; f && f(); }
    };
  }
});
