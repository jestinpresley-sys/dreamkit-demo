/* Fade to gold (Romance). Two markers: from `after`, warm late light builds as the reader scrolls
   (tint, sunbeams, drifting dust, the ink warming); at `until` the chosen sentence turns to gold
   leaf, with flecks lifting off it. The light then settles back; the gilded words stay.
   Options: gild = the words that turn to gold (they must be in the text). */
DK.register('gold', {
  label: 'Fade to gold', genre: 'Romance',
  blurb: 'Late golden light builds as the reader scrolls, until one sentence turns to gold leaf.',
  options: [{ key: 'gild', label: 'Words that turn to gold', type: 'text' }, { key: 'until', label: 'Turn to gold at', type: 'phrase' }],
  create({ spec, marker, endMarker, dk }) {
    dk.font('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@1,600&display=swap');
    dk.style('gold', `
      .dk-gold .warm{position:absolute;inset:0;opacity:0;background:linear-gradient(160deg,rgba(255,205,140,.32) 0%,rgba(242,170,90,.3) 45%,rgba(190,110,50,.34) 100%)}
      .dk-gold .rays{position:absolute;inset:-30%;opacity:0;background:repeating-linear-gradient(118deg,rgba(255,214,140,0) 0px,rgba(255,214,140,0) 50px,rgba(255,226,160,.5) 82px,rgba(255,214,140,0) 125px,rgba(255,214,140,0) 205px,rgba(255,236,180,.36) 228px,rgba(255,214,140,0) 262px);-webkit-mask-image:radial-gradient(70% 60% at 82% 12%,#000 0%,rgba(0,0,0,.5) 45%,transparent 80%);mask-image:radial-gradient(70% 60% at 82% 12%,#000 0%,rgba(0,0,0,.5) 45%,transparent 80%);filter:blur(6px);animation:dkGoldDrift 14s ease-in-out infinite alternate}
      @keyframes dkGoldDrift{from{transform:translate(-2%,1%)}to{transform:translate(2%,-1%)}}
      .dk-gold .glow{position:absolute;inset:0;opacity:0;box-shadow:inset 0 0 120px 30px rgba(255,180,80,.4);background:radial-gradient(60% 50% at 88% 6%,rgba(255,236,190,.4),rgba(255,200,120,0) 70%)}
      .dk-gold .leak{position:absolute;inset:0;opacity:0;background:radial-gradient(40% 70% at 0% 50%,rgba(255,170,80,.45),rgba(255,120,60,0) 70%)}
      .dk-gold canvas{position:absolute;inset:0;width:100%;height:100%}
      .dk-gw{display:inline-block;transition:color .4s,transform .9s cubic-bezier(.2,.8,.3,1)}
      .dk-gw.on{font-family:'Cormorant Garamond',Georgia,serif;font-weight:600;font-style:italic;font-size:1.16em;background:linear-gradient(100deg,#5c3a0c 0%,#9a6a1c 20%,#e9c56a 36%,#fff0bd 42%,#c9962f 52%,#6e4710 66%,#b88a2c 82%,#7a5212 100%);background-size:260% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 1px 0 rgba(70,40,5,.55)) drop-shadow(0 0 10px rgba(255,200,100,.45));transform:translateY(-1px);animation:dkSheen 3.2s ease-in-out infinite}
      @keyframes dkSheen{0%{background-position:100% 0}50%{background-position:0% 0}100%{background-position:100% 0}}
      @media(prefers-reduced-motion:reduce){.dk-gw.on,.dk-gold .rays{animation:none}}`);
    const rnd = (a, b) => a + Math.random() * (b - a), mix = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k));
    let A = null, warm, rays, glow, leak, canvas, ctx, W = 0, H = 0, loop = null, last = 0, motes = [], flecks = [], p = 0;
    let anims = [], timers = [], finish = null, run = 0, phase = 'idle', gild = null, words = [], startY = 0, padNode = null, firedAt = 0;
    const later = (fn, ms) => timers.push(setTimeout(fn, ms));

    // wrap the gilded words in the real text (they stay gold afterwards)
    function wrapGild() {
      if (gild || !spec.gild) return;
      const walker = document.createTreeWalker(dk.article, NodeFilter.SHOW_TEXT); let n;
      while ((n = walker.nextNode())) {
        const i = n.nodeValue.indexOf(spec.gild); if (i < 0) continue;
        const rest = n.splitText(i); rest.splitText(spec.gild.length);
        gild = document.createElement('span'); gild.className = 'dk-gild';
        gild.innerHTML = spec.gild.split(' ').map(w => `<span class="dk-gw">${w.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c])}</span>`).join(' ');
        rest.replaceWith(gild); words = [...gild.querySelectorAll('.dk-gw')]; return;
      }
    }
    function unwrapGild() { if (!gild) return; gild.replaceWith(document.createTextNode(spec.gild)); gild = null; words = []; dk.article.normalize(); }
    const docY = el => el.getBoundingClientRect().top + dk.scroller.scrollTop;
    const finaleEl = () => endMarker || gild || marker;
    function progress() { const end = docY(finaleEl()) - innerHeight * .6; if (end <= startY + 1) return 1; return Math.max(0, Math.min(1, (dk.scroller.scrollTop - startY) / (end - startY))); }
    // the text warms toward gold from whatever colour it already is: darker amber on light pages,
    // pale gold on dark ones
    let base = null, warmTo = null;
    function textColors() {
      const m = (getComputedStyle(dk.article).color.match(/\d+(\.\d+)?/g) || [27, 33, 80]).slice(0, 3).map(Number);
      base = m; warmTo = (m[0] * .299 + m[1] * .587 + m[2] * .114) > 140 ? [246, 214, 150] : [92, 58, 22];
    }
    function applyLight() {
      if (!A) return;
      p = phase === 'finale' ? 1 : Math.max(p, progress());
      const e = p * p * (3 - 2 * p);
      warm.style.opacity = (e * .9).toFixed(3);
      rays.style.opacity = Math.max(0, (e - .15) / .85).toFixed(3);
      if (phase !== 'finale') glow.style.opacity = (Math.max(0, (e - .5) / .5) * .45).toFixed(3);
      if (!base) textColors();
      dk.article.style.color = `rgb(${mix(base, warmTo, e).join(',')})`;
      if (padNode) try { padNode.g.gain.setTargetAtTime(.01 + e * .08, padNode.a.currentTime, .5); } catch (x) { }
    }
    function step(now) {
      const dt = Math.max(0, Math.min(.05, (now - (last || now)) / 1000)); last = Math.max(last, now);
      ctx.clearRect(0, 0, W, H);
      const e = p * p * (3 - 2 * p), show = Math.round(motes.length * Math.max(0, (e - .1) / .9));
      for (let i = 0; i < show; i++) {
        const m = motes[i]; m.ph += dt * m.tw;
        m.x += (m.vx + Math.sin(m.ph) * .0015) * dt * 6; m.y += (m.vy + Math.cos(m.ph * .7) * .0012) * dt * 6;
        if (m.x < -.02) m.x = 1.02; if (m.x > 1.02) m.x = -.02; if (m.y < -.02) m.y = 1.02; if (m.y > 1.02) m.y = -.02;
        const beam = Math.max(0, 1 - Math.hypot(m.x - .82, (m.y - .12) * 1.2) / .9), a = (.15 + beam * .75) * (.6 + .4 * Math.sin(m.ph * 2)), x = m.x * W, y = m.y * H;
        const g = ctx.createRadialGradient(x, y, 0, x, y, m.r * 3); g.addColorStop(0, `rgba(255,226,170,${a.toFixed(3)})`); g.addColorStop(1, 'rgba(255,220,150,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, m.r * 3, 0, Math.PI * 2); ctx.fill();
      }
      for (const f of flecks) { f.life += dt; f.x += f.vx * dt; f.y += f.vy * dt; f.vy -= 6 * dt; f.rot += f.vr * dt; const k = f.life / f.max, a = Math.min(1, f.life / .3) * (1 - k); ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.rot); ctx.scale(1, Math.abs(Math.cos(f.rot * 1.7)) + .2); ctx.fillStyle = `rgba(${f.c},${a.toFixed(3)})`; ctx.fillRect(-f.s / 2, -f.s / 2, f.s, f.s * .7); ctx.restore(); }
      flecks = flecks.filter(f => f.life < f.max);
    }
    const au = () => dk.audio;
    function startPad() { const a = au(); if (!a) return; const t = a.currentTime, lp = a.createBiquadFilter(), g = a.createGain(), os = []; lp.type = 'lowpass'; lp.frequency.value = 1100; g.gain.setValueAtTime(0, t); lp.connect(g).connect(a.destination); [130.8, 196, 261.6, 329.6, 392, 587.3].forEach(fq => [-4, 4].forEach(c => { const o = a.createOscillator(); o.type = 'triangle'; o.frequency.value = fq; o.detune.value = c; o.connect(lp); o.start(t); os.push(o); })); padNode = { g, os, a }; }
    function stopPad(fade) { if (!padNode) return; const { g, os, a } = padNode; padNode = null; try { const t = a.currentTime; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + fade); os.forEach(o => o.stop(t + fade + .05)); } catch (e) { } }
    function chime() { const a = au(); if (!a) return; const t = a.currentTime + .3; [1046.5, 1318.5, 1568, 1975.5, 2349.3, 1568, 2093].forEach((fq, i) => { const o = a.createOscillator(), g = a.createGain(), tt = t + i * .26; o.frequency.value = fq; g.gain.setValueAtTime(0, tt); g.gain.linearRampToValueAtTime(.04, tt + .01); g.gain.exponentialRampToValueAtTime(.0005, tt + 2.4); o.connect(g).connect(a.destination); o.start(tt); o.stop(tt + 2.5); }); if (padNode) padNode.g.gain.setTargetAtTime(.12, a.currentTime, 1); }

    function finale() {
      if (phase !== 'building') return;
      phase = 'finale'; const my = run; applyLight();
      anims.push(glow.animate([{ opacity: glow.style.opacity || .4 }, { opacity: .9 }], { duration: 2200, easing: 'ease-out', fill: 'forwards' }));
      chime();
      const aTop = A.getBoundingClientRect();
      words.forEach((w, i) => later(() => {
        w.classList.add('on');
        const r = w.getBoundingClientRect();
        for (let j = 0; j < 10; j++) flecks.push({ x: r.left - aTop.left + rnd(0, r.width), y: r.top - aTop.top + rnd(r.height * .2, r.height * .8), vx: rnd(-14, 14), vy: rnd(-26, -8), s: rnd(1.4, 3.4), rot: rnd(0, 6), vr: rnd(-4, 4), life: 0, max: rnd(1.8, 3.4), c: Math.random() < .5 ? '220,180,90' : '196,150,60' });
      }, 400 + i * 260));
      const tEnd = 400 + words.length * 260 + 300;
      later(() => {
        anims.push(leak.animate([{ opacity: 0, transform: 'translateX(-30%)' }, { opacity: .8, transform: 'translateX(20%)', offset: .45 }, { opacity: 0, transform: 'translateX(110%)' }], { duration: 4200, easing: 'ease-in-out' }));
        const s0 = performance.now();
        const sprinkle = () => { if (!gild || my !== run) return; const r = gild.getBoundingClientRect(); for (let j = 0; j < 2; j++) flecks.push({ x: r.left - aTop.left + rnd(0, r.width), y: r.top - aTop.top + rnd(0, r.height), vx: rnd(-10, 10), vy: rnd(-18, -6), s: rnd(1.2, 2.8), rot: rnd(0, 6), vr: rnd(-3, 3), life: 0, max: rnd(2, 3.6), c: '220,180,90' }); if (performance.now() - s0 < 4000) later(sprinkle, 120); };
        sprinkle();
      }, tEnd);
      // the light settles; the gold stays
      later(async () => {
        if (my !== run) return;
        stopPad(2.5);
        anims.push(dk.article.animate([{ color: dk.article.style.color }, { color: `rgb(${(base || [27, 33, 80]).join(',')})` }], { duration: 2500 }));
        await dk.fadeOut([A], 2500); if (my !== run) return;
        dk.article.style.color = ''; cleanup(true); phase = 'idle'; const f = finish; finish = null; f && f();
      }, tEnd + 4800);
    }
    function cleanup(keepGold) {
      timers.forEach(clearTimeout); timers = []; anims.forEach(a => a.cancel()); anims = [];
      if (loop) { loop.stop(); loop = null; } stopPad(.3);
      dk.scroller.removeEventListener('scroll', onScroll);
      if (A) { A.remove(); A = null; } flecks = [];
      if (!keepGold) { unwrapGild(); dk.article.style.color = ''; }
      base = null;
    }
    const onScroll = () => { if (phase !== 'building') return; applyLight(); if (p >= 1 && performance.now() - firedAt > 4000) finale(); };
    return {
      // unmount: the gilded words go back to plain text
      destroy() { unwrapGild(); },
      play() {
        return new Promise(res => {
          finish = res; run++; phase = 'building'; firedAt = performance.now(); p = 0;
          wrapGild();
          A = dk.area('dk-gold');
          A.innerHTML = '<div class="warm"></div><div class="rays"></div><div class="glow"></div><canvas></canvas><div class="leak"></div>';
          [warm, rays, glow, canvas, leak] = A.children;
          const dpr = Math.min(devicePixelRatio || 1, 2); W = A.clientWidth; H = A.clientHeight; canvas.width = W * dpr; canvas.height = H * dpr; ctx = canvas.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          motes = []; for (let i = 0; i < 90; i++) motes.push({ x: Math.random(), y: Math.random(), r: rnd(.5, 2.2), vx: rnd(-.004, .004), vy: rnd(-.006, .002), ph: rnd(0, 6.3), tw: rnd(.6, 1.6) });
          startY = dk.scroller.scrollTop; last = 0;
          // a gentle start, even before the reader scrolls
          p = .12; startPad(); applyLight();
          loop = dk.loop(step);
          dk.scroller.addEventListener('scroll', onScroll, { passive: true });
          later(() => { if (phase !== 'building') return; if (progress() >= 1) { const s0 = performance.now(), from = p; const ramp = () => { if (phase !== 'building') return; p = Math.min(1, from + (1 - from) * (performance.now() - s0) / 2500); applyLight(); if (p < 1) requestAnimationFrame(ramp); else finale(); }; ramp(); } }, 2000);
        });
      },
      // the end line reached: finish now, or once the light has had 4 s to build
      release() {
        if (phase !== 'building') return;
        const wait = 4000 - (performance.now() - firedAt);
        if (wait > 0) later(() => { if (phase === 'building') finale(); }, wait); else finale();
      },
      reset() { run++; cleanup(false); phase = 'idle'; const f = finish; finish = null; f && f(); }
    };
  }
});
