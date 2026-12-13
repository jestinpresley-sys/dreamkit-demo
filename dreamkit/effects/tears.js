/* Ink tears (Romance). The page dims softly, a slow piano plays, and tears fall onto two words of
   the line; the ink runs and a wet mark spreads, drying to a tide line. The marks stay on the page.
   Options: words = the words the tears land on, split by | (they must be in the marked paragraph). */
DK.register('tears', {
  label: 'Ink tears', genre: 'Romance',
  blurb: 'Tears fall onto the words of a line; the ink runs and dries in tide marks.',
  options: [{ key: 'words', label: 'Words the tears land on (split by |)', type: 'text' }],
  create({ spec, marker, dk }) {
    dk.style('tears', `
      .dk-tears-dim{opacity:0;background:radial-gradient(80% 70% at 50% 45%,rgba(40,50,70,0) 30%,rgba(30,36,50,.22) 100%)}
      .dk-hit{position:relative;display:inline-block;z-index:2}
      .dk-wet{position:absolute;z-index:1;pointer-events:none;border-radius:50%;transform:translate(-50%,-50%) scale(0);filter:url(#dkWobble)}
      .dk-wet .soak{position:absolute;inset:0;border-radius:50%;background:radial-gradient(circle,rgba(140,135,125,.10) 0%,rgba(130,124,112,.14) 64%,rgba(110,96,78,.38) 71%,rgba(130,118,100,.08) 76%,rgba(0,0,0,0) 80%)}
      .dk-wet .shine{position:absolute;inset:0;border-radius:50%;background:radial-gradient(circle at 38% 32%,rgba(255,255,255,.55) 0%,rgba(255,255,255,0) 22%),radial-gradient(circle at 60% 70%,rgba(255,255,255,.12),rgba(255,255,255,0) 40%)}
      svg.dk-fall{position:fixed;inset:0;width:100%;height:100%;z-index:7;pointer-events:none;overflow:visible}`);
    if (!document.getElementById('dkTearDefs')) document.body.insertAdjacentHTML('beforeend', `<svg id="dkTearDefs" width="0" height="0" style="position:absolute" aria-hidden="true">
      <filter id="dkWobble" x="-20%" y="-20%" width="140%" height="140%"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="2" seed="3" result="t"/><feDisplacementMap in="SourceGraphic" in2="t" scale="16" xChannelSelector="R" yChannelSelector="G"/></filter>
      ${[1, 2].map(i => `<filter id="dkBleed${i}" x="-60%" y="-120%" width="220%" height="340%"><feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="3" seed="${i * 4 + 1}" result="t"/><feDisplacementMap class="disp" in="SourceGraphic" in2="t" scale="0" xChannelSelector="R" yChannelSelector="G" result="d"/><feGaussianBlur class="blur" in="d" stdDeviation="0" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="d"/></feMerge></filter>`).join('')}</svg>`);
    const rnd = (a, b) => a + Math.random() * (b - a);
    let dim = null, fall = null, targets = [], wets = [], anims = [], timers = [], finish = null, run = 0, live = false;
    const later = (fn, ms) => timers.push(setTimeout(fn, ms));

    function wrapTargets() {
      const p = marker.closest('p'); if (!p) return;
      const wanted = (spec.words || '').split('|').map(s => s.trim()).filter(Boolean).slice(0, 2);
      if (!wanted.length) { // default: the last two longer words before the marker
        const txt = p.textContent.slice(0, p.textContent.length), ws = txt.match(/[A-Za-z’']{5,}/g) || [];
        wanted.push(...ws.slice(-2));
      }
      wanted.forEach(w => {
        const walker = document.createTreeWalker(p, NodeFilter.SHOW_TEXT); let n;
        while ((n = walker.nextNode())) {
          if (n.parentElement.classList.contains('dk-hit')) continue;
          const i = n.nodeValue.indexOf(w); if (i < 0) continue;
          const mid = n.splitText(i); mid.splitText(w.length);
          const s = document.createElement('span'); s.className = 'dk-hit'; s.textContent = w; mid.replaceWith(s); targets.push(s); return;
        }
      });
    }
    function unwrap() { targets.forEach(s => s.replaceWith(document.createTextNode(s.textContent))); targets = []; const p = marker.closest('p'); if (p) p.normalize(); }
    const au = () => dk.audio;
    function plip(vol) { const a = au(); if (!a) return; const t = a.currentTime, o = a.createOscillator(), g = a.createGain(); o.frequency.setValueAtTime(1500, t); o.frequency.exponentialRampToValueAtTime(520, t + .07); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0005, t + .12); o.connect(g).connect(a.destination); o.start(t); o.stop(t + .13); }
    function note(at, fq, vol, dur) { const a = au(); if (!a) return; const t = a.currentTime + at; [1, 2, 3].forEach((h, i) => { const o = a.createOscillator(), g = a.createGain(); o.frequency.value = fq * h; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol / (i * 2 + 1), t + .01); g.gain.exponentialRampToValueAtTime(.0004, t + dur - i * .4); o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur); }); }
    function melody() { [[0, 392], [.9, 349.2], [1.8, 329.6], [3.2, 293.7], [4.4, 261.6], [5.8, 246.9], [7, 261.6]].forEach(([t, fq]) => note(t, fq, .06, 3)); [[0, 130.8], [3.2, 110], [5.8, 98]].forEach(([t, fq]) => note(t, fq, .05, 3.6)); }
    const tearShape = id => `<g class="${id}" opacity="0"><defs><linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="rgba(40,50,65,.55)"/><stop offset=".55" stop-color="rgba(150,165,185,.25)"/><stop offset="1" stop-color="rgba(255,255,255,.75)"/></linearGradient></defs><path d="M0 -14 C4 -6 8 0 8 5 C8 10 4.5 13 0 13 C-4.5 13 -8 10 -8 5 C-8 0 -4 -6 0 -14Z" fill="url(#${id}g)" stroke="rgba(30,38,50,.45)" stroke-width=".8"/><ellipse cx="-2.6" cy="2" rx="1.8" ry="3" fill="#fff" opacity=".85"/></g>`;
    function tear(i, at) {
      const word = targets[i]; if (!word) return;
      later(() => {
        const r = word.getBoundingClientRect(), x = r.left + r.width * rnd(.35, .6), y = r.top + r.height * .55;
        fall.insertAdjacentHTML('beforeend', tearShape('dkt' + i)); const g = fall.querySelector('.dkt' + i); g.setAttribute('opacity', 1);
        const dur = 620, s0 = performance.now(), y0 = 40;
        const step = () => { if (!live) return; const k = Math.min(1, (performance.now() - s0) / dur), yy = y0 + (y - y0) * k * k, st = 1 + k * k * .45; g.setAttribute('transform', `translate(${x.toFixed(1)} ${yy.toFixed(1)}) scale(${(1 / Math.sqrt(st)).toFixed(3)} ${st.toFixed(3)})`); if (k < 1) requestAnimationFrame(step); else { g.remove(); land(i, word, x, y); } };
        step();
      }, at);
    }
    function land(i, word, x, y) {
      plip(i ? .12 : .16);
      for (let j = 0; j < 7; j++) { const a = rnd(0, 6.28), d = rnd(8, 22); fall.insertAdjacentHTML('beforeend', `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${rnd(.8, 1.8).toFixed(2)}" fill="rgba(200,212,228,.8)" stroke="rgba(40,50,65,.4)" stroke-width=".4"/>`); const c = fall.lastElementChild; anims.push(c.animate([{ transform: 'translate(0,0)', opacity: 1 }, { transform: `translate(${(Math.cos(a) * d).toFixed(1)}px, ${(Math.sin(a) * d * .6).toFixed(1)}px)`, opacity: 0 }], { duration: rnd(260, 420), easing: 'ease-out', fill: 'forwards' })); }
      // the wet mark lives in the text so it scrolls with the words, and stays
      const A = dk.article, ar = A.getBoundingClientRect(), wet = document.createElement('div'); wet.className = 'dk-wet';
      const size = rnd(84, 102) - (i ? 10 : 0);
      Object.assign(wet.style, { width: size + 'px', height: size * .86 + 'px', left: (x - ar.left) + 'px', top: (y - ar.top) + 'px' });
      wet.innerHTML = '<div class="soak"></div><div class="shine"></div>';
      A.style.position = 'relative'; A.appendChild(wet); wets.push(wet);
      anims.push(wet.animate([{ transform: 'translate(-50%,-50%) scale(.15)' }, { transform: 'translate(-50%,-50%) scale(.75)', offset: .25 }, { transform: 'translate(-50%,-50%) scale(1)' }], { duration: 2600, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'forwards' }));
      word.style.filter = `url(#dkBleed${i + 1})`;
      const disp = document.querySelector(`#dkBleed${i + 1} .disp`), blur = document.querySelector(`#dkBleed${i + 1} .blur`), s0 = performance.now();
      word.style.transition = 'color 2.6s'; word.style.color = 'rgba(40,52,72,.82)';
      const runInk = () => { if (!live) return; const k = Math.min(1, (performance.now() - s0) / 2800), e = 1 - (1 - k) ** 2.4; disp.setAttribute('scale', (e * (i ? 7 : 9)).toFixed(2)); blur.setAttribute('stdDeviation', (e * (i ? 1.1 : 1.4)).toFixed(2)); word.style.textShadow = `0 0 ${(e * 2).toFixed(1)}px rgba(30,42,70,${(e * .5).toFixed(2)}), ${(e * 1.5).toFixed(1)}px ${(e * 4).toFixed(1)}px ${(e * 12).toFixed(1)}px rgba(55,75,120,${(e * .28).toFixed(2)})`; if (k < 1) requestAnimationFrame(runInk); };
      runInk();
      later(() => { wet.querySelector('.shine').style.transition = 'opacity 2.4s'; wet.querySelector('.shine').style.opacity = 0; wet.querySelector('.soak').style.transition = 'opacity 2.6s'; wet.querySelector('.soak').style.opacity = .55; }, 3600);
    }
    function stop() { live = false; timers.forEach(clearTimeout); timers = []; if (dim) { dim.remove(); dim = null; } if (fall) { fall.remove(); fall = null; } }
    return {
      // unmount: the words that caught the tears go back to plain text
      destroy() { unwrap(); },
      play() {
        return new Promise(res => {
          finish = res; const my = ++run; live = true;
          if (!targets.length) wrapTargets();
          dim = dk.area('dk-tears-dim');
          fall = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); fall.setAttribute('class', 'dk-fall'); document.body.appendChild(fall);
          const done = async hold => { await new Promise(r => later(r, hold)); if (my !== run) return; await dk.fadeOut([dim], 1500); if (my !== run) return; stop(); const f = finish; finish = null; f && f(); };
          if (dk.reduce) { targets.forEach(w => { w.style.filter = 'blur(1.2px)'; w.style.color = 'rgba(40,52,72,.8)'; }); return done(2500); }
          melody();
          anims.push(dim.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 2500, easing: 'ease-out', fill: 'forwards' }));
          tear(0, 1300); tear(1, 3900);
          done(8800);
        });
      },
      reset() {
        run++; stop(); anims.forEach(a => a.cancel()); anims = [];
        wets.forEach(w => w.remove()); wets = [];
        targets.forEach((w, i) => { w.style.filter = ''; w.style.textShadow = ''; w.style.color = ''; w.style.transition = ''; });
        [1, 2].forEach(i => { const d = document.querySelector(`#dkBleed${i} .disp`), b = document.querySelector(`#dkBleed${i} .blur`); if (d) d.setAttribute('scale', 0); if (b) b.setAttribute('stdDeviation', 0); });
        const f = finish; finish = null; f && f();
      }
    };
  }
});
