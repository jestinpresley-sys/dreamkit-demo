/* Rain on glass (Romance). Two markers: at `after` the first drops hit the glass and the rain
   builds as the reader scrolls; at `until` it becomes a downpour, the glass fogs and two words are
   written in the fog with a fingertip. Then the rain eases and the glass clears.
   Options: words = what is written in the fog. */
DK.register('rain', {
  label: 'Rain on glass', genre: 'Romance',
  blurb: 'Rain gathers on the glass as the reader scrolls, then two words are written in the fog.',
  options: [{ key: 'words', label: 'Words written in the fog (optional)', type: 'text' }, { key: 'until', label: 'Downpour at', type: 'phrase' }],
  create({ spec, marker, endMarker, dk }) {
    dk.style('rain', `
      .dk-rain .cold{position:absolute;inset:0;opacity:0;background:linear-gradient(180deg,rgba(60,80,105,.32),rgba(110,130,150,.2) 45%,rgba(50,65,85,.36))}
      .dk-rain .fog{position:absolute;inset:0;opacity:0;-webkit-backdrop-filter:blur(2.6px) brightness(1.06);backdrop-filter:blur(2.6px) brightness(1.06);background:rgba(170,185,200,.18);-webkit-mask-size:100% 100%;mask-size:100% 100%}
      .dk-rain canvas{position:absolute;inset:0;width:100%;height:100%}
      .dk-rain .flash{position:absolute;inset:0;background:#dfe8f2;opacity:0;mix-blend-mode:screen}`);
    const WORDS = spec.words == null ? 'don’t go' : spec.words;
    const rnd = (a, b) => a + Math.random() * (b - a);
    let A = null, cold, fog, flash, canvas, ctx, W = 0, H = 0, loop = null, drops = [], splashes = [], rate = 0, last = 0;
    let anims = [], timers = [], finish = null, run = 0, phase = 'idle', rainNode = null, startY = 0;
    const later = (fn, ms) => timers.push(setTimeout(fn, ms));

    function drawDrop(d) {
      const r = d.r, ry = d.run ? r * 1.3 : r;
      ctx.save(); ctx.translate(d.x, d.y);
      const g = ctx.createLinearGradient(0, -ry, 0, ry);
      g.addColorStop(0, 'rgba(18,26,38,.55)'); g.addColorStop(.45, 'rgba(70,88,108,.28)'); g.addColorStop(.8, 'rgba(225,235,245,.45)'); g.addColorStop(1, 'rgba(255,255,255,.7)');
      ctx.beginPath(); ctx.ellipse(0, 0, r, ry, 0, 0, Math.PI * 2); ctx.fillStyle = g; ctx.fill();
      ctx.lineWidth = Math.max(.6, r * .12); ctx.strokeStyle = 'rgba(12,18,28,.4)'; ctx.stroke();
      if (r > 1.6) { ctx.beginPath(); ctx.ellipse(-r * .34, -ry * .42, r * .26, ry * .16, -.6, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,255,255,.92)'; ctx.fill(); }
      ctx.restore();
      if (d.run && r > 3) { ctx.beginPath(); ctx.moveTo(d.x, d.y - ry); ctx.lineTo(d.x - Math.sin(d.wob) * 1.5, d.y - ry - Math.min(60, d.vy * .25)); ctx.strokeStyle = 'rgba(230,238,248,.18)'; ctx.lineWidth = r * .9; ctx.lineCap = 'round'; ctx.stroke(); }
    }
    const spawn = (x, y, r, run) => drops.push({ x, y, r, run: !!run, vy: 0, wob: rnd(0, 6), trail: 0, gap: rnd(8, 20) });
    function step(now) {
      const dt = Math.max(0, Math.min(.05, (now - (last || now)) / 1000)); last = Math.max(last, now);
      const n = Math.max(0, rate * dt);
      for (let i = 0; i < Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); i++) {
        const q = Math.random(), r = q < .06 ? rnd(5, 8) : q < .3 ? rnd(2.6, 5) : rnd(1, 2.6), x = rnd(0, W), y = rnd(0, H);
        spawn(x, y, r); if (r > 3 && splashes.length < 60) splashes.push({ x, y, r, life: 0 });
        if (Math.random() < .1) tick();
      }
      for (const d of drops) {
        if (!d.run && d.r > 5.6 && Math.random() < .03) d.run = true;
        if (!d.run) continue;
        d.vy = Math.min(220, d.vy + (40 + d.r * 18) * dt * (Math.random() < .08 ? .1 : 1)); d.y += d.vy * dt; d.wob += dt * 3; d.x += Math.sin(d.wob) * .6 + rnd(-.5, .5); d.trail += d.vy * dt;
        if (d.trail > d.gap) { d.trail = 0; d.gap = rnd(8, 22); if (Math.random() < .55) spawn(d.x + rnd(-2.5, 2.5), d.y - d.r * 1.7 + rnd(-3, 3), rnd(.9, 2.2)); d.r = Math.max(3.2, d.r - .05); }
      }
      for (const d of drops) { if (!d.run || d.dead) continue; for (const o of drops) { if (o === d || o.dead || o.run) continue; const dx = o.x - d.x, dy = o.y - d.y; if (dx * dx + dy * dy < (d.r + o.r) ** 2 && dy > -d.r * 2) { o.dead = true; d.r = Math.min(12, Math.sqrt(d.r * d.r + o.r * o.r * .7)); } } }
      if (drops.length > 420) drops.splice(0, drops.length - 420);
      drops = drops.filter(d => !d.dead && d.y < H + 20);
      ctx.clearRect(0, 0, W, H);
      if (rate > 60) { const n2 = Math.round((rate - 60) * .9); ctx.strokeStyle = 'rgba(80,95,115,.16)'; ctx.lineWidth = 1; ctx.beginPath(); for (let i = 0; i < n2; i++) { const x = Math.random() * (W + 80), y = Math.random() * H, l = rnd(18, 40); ctx.moveTo(x, y); ctx.lineTo(x - l * .22, y + l); } ctx.stroke(); }
      for (const s of splashes) { s.life += dt; const k = s.life / .28; ctx.beginPath(); ctx.arc(s.x, s.y, s.r * (1 + k * 2.4), 0, Math.PI * 2); ctx.strokeStyle = `rgba(230,238,246,${(.5 * (1 - k)).toFixed(3)})`; ctx.lineWidth = 1; ctx.stroke(); }
      splashes = splashes.filter(s => s.life < .28);
      for (const d of drops) drawDrop(d);
    }
    function writeInFog(dur) {
      if (!WORDS) return;
      const fs = Math.min(W * .18, 110), y = H * .7, s0 = performance.now(), my = run;
      const esc = WORDS.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/'/g, '&#8217;');
      const tickW = () => {
        if (my !== run || !fog) return;
        const k = Math.min(1, (performance.now() - s0) / dur);
        const m = `<svg xmlns='http://www.w3.org/2000/svg' width='${W}' height='${H}' viewBox='0 0 ${W} ${H}'><defs><clipPath id='c'><rect x='0' y='0' width='${(W * .1 + k * W * .82).toFixed(1)}' height='${H}'/></clipPath><mask id='m'><rect width='${W}' height='${H}' fill='white'/><g clip-path='url(#c)'><text x='${(W / 2).toFixed(1)}' y='${y.toFixed(1)}' text-anchor='middle' font-family='Brush Script MT, Segoe Script, cursive' font-style='italic' font-size='${fs.toFixed(1)}' fill='none' stroke='black' stroke-width='${(fs * .13).toFixed(1)}' stroke-linecap='round' stroke-linejoin='round'>${esc}</text></g></mask></defs><rect width='${W}' height='${H}' fill='black' mask='url(#m)'/></svg>`;
        const url = `url("data:image/svg+xml;utf8,${encodeURIComponent(m)}")`;
        fog.style.webkitMaskImage = url; fog.style.maskImage = url;
        if (k < 1) requestAnimationFrame(tickW);
        else for (let i = 0; i < 7; i++) { const x = W * (.2 + i * .1) + rnd(-12, 12); later(() => spawn(x, y + fs * .12, rnd(5.6, 7.5), true), i * 260 + rnd(0, 200)); }
      };
      tickW();
    }
    /* sound */
    const au = () => dk.audio;
    function rainSound() { const a = au(); if (!a) return; const t = a.currentTime, len = a.sampleRate * 4, buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (Math.random() < .004 ? 2.5 : .35); const src = a.createBufferSource(); src.buffer = buf; src.loop = true; const bp = a.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2400; bp.Q.value = .5; const g = a.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.02, t + 1.5); src.connect(bp).connect(g).connect(a.destination); src.start(t); rainNode = { src, g, a }; }
    function rainLevel(v, tc) { if (!rainNode) return; try { rainNode.g.gain.setTargetAtTime(v, rainNode.a.currentTime, tc || .4); } catch (e) { } }
    function rainStop(fade) { if (!rainNode) return; const { src, g, a } = rainNode; rainNode = null; try { const t = a.currentTime; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + fade); src.stop(t + fade + .1); } catch (e) { } }
    function tick() { const a = au(); if (!a || Math.random() < .6) return; const t = a.currentTime, o = a.createOscillator(), g = a.createGain(), fq = rnd(1800, 4200); o.frequency.setValueAtTime(fq, t); o.frequency.exponentialRampToValueAtTime(fq * .6, t + .03); g.gain.setValueAtTime(.025, t); g.gain.exponentialRampToValueAtTime(.0005, t + .04); o.connect(g).connect(a.destination); o.start(t); o.stop(t + .05); }
    function pad(dur) { const a = au(); if (!a) return; const t = a.currentTime, lp = a.createBiquadFilter(), g = a.createGain(); lp.type = 'lowpass'; lp.frequency.value = 900; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.09, t + 2.5); g.gain.linearRampToValueAtTime(0, t + dur); lp.connect(g).connect(a.destination); [110, 164.8, 220, 261.6, 329.6, 493.9].forEach(fq => [-5, 5].forEach(c => { const o = a.createOscillator(); o.type = 'triangle'; o.frequency.value = fq; o.detune.value = c; o.connect(lp); o.start(t); o.stop(t + dur); })); }
    function thunder(at) { const a = au(); if (!a) return; const t = a.currentTime + at, len = a.sampleRate * 3, buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1; const src = a.createBufferSource(); src.buffer = buf; const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 120; const g = a.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.5, t + .4); g.gain.exponentialRampToValueAtTime(.001, t + 3); src.connect(lp).connect(g).connect(a.destination); src.start(t); }

    // how far the reader has got from the first drops to the downpour line
    const docY = el => el.getBoundingClientRect().top + dk.scroller.scrollTop;
    function progress() {
      if (!endMarker) return Math.min(1, (performance.now() - firedAt) / 6000);
      const end = docY(endMarker) - innerHeight * .65;
      return Math.max(0, Math.min(1, (dk.scroller.scrollTop - startY) / Math.max(1, end - startY)));
    }
    let firedAt = 0;
    function applyScroll() {
      if (phase !== 'building' || !A) return;
      const p = progress();
      rate = 3 + p ** 1.5 * 55;
      cold.style.opacity = (p * .55).toFixed(3);
      fog.style.opacity = Math.max(0, (p - .55) / .45 * .55).toFixed(3);
      rainLevel(.02 + p * .12);
    }
    function finale() {
      if (phase !== 'building') return;
      phase = 'finale'; const my = run;
      rate = 150; rainLevel(.24, .6);
      anims.push(cold.animate([{ opacity: cold.style.opacity || 0 }, { opacity: .75 }], { duration: 1200, fill: 'forwards' }));
      anims.push(fog.animate([{ opacity: fog.style.opacity || 0 }, { opacity: 1 }], { duration: 1800, easing: 'ease-in-out', fill: 'forwards' }));
      for (let i = 0; i < 14; i++) later(() => spawn(rnd(0, W), rnd(-10, H * .3), rnd(5.8, 8.5), true), i * 160);
      pad(12);
      later(() => { rate = 110; writeInFog(1900); }, 1400);
      const strike = (at, big) => later(() => { anims.push(flash.animate([{ opacity: 0 }, { opacity: big ? .55 : .35 }, { opacity: .05 }, { opacity: big ? .4 : .2 }, { opacity: 0 }], { duration: 650, easing: 'steps(1, end)' })); thunder(big ? .4 : .9); }, at);
      strike(3600, false); strike(6800, true);
      // the rain eases off and the glass clears
      later(async () => {
        if (my !== run) return;
        rate = 0; rainStop(2);
        await dk.fadeOut([A], 2200);
        if (my !== run) return;
        cleanup(); phase = 'idle'; const f = finish; finish = null; f && f();
      }, 10000);
    }
    function cleanup() {
      timers.forEach(clearTimeout); timers = []; anims.forEach(a => a.cancel()); anims = [];
      if (loop) { loop.stop(); loop = null; } rainStop(.3);
      dk.scroller.removeEventListener('scroll', applyScroll);
      if (A) { A.remove(); A = null; } drops = []; splashes = []; rate = 0;
    }
    return {
      play() {
        return new Promise(res => {
          finish = res; run++; phase = 'building'; firedAt = performance.now();
          A = dk.area('dk-rain');
          A.innerHTML = '<div class="cold"></div><div class="fog"></div><canvas></canvas><div class="flash"></div>';
          cold = A.querySelector('.cold'); fog = A.querySelector('.fog'); flash = A.querySelector('.flash'); canvas = A.querySelector('canvas');
          const dpr = Math.min(devicePixelRatio || 1, 2); W = A.clientWidth; H = A.clientHeight; canvas.width = W * dpr; canvas.height = H * dpr; ctx = canvas.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          startY = dk.scroller.scrollTop; last = 0;
          rainSound();
          if (dk.reduce) { cold.style.opacity = .6; fog.style.opacity = .8; }
          loop = dk.loop(step);
          dk.scroller.addEventListener('scroll', applyScroll, { passive: true });
          applyScroll();
          if (!endMarker) later(finale, 6000);
          // if the downpour line is already on screen, give the rain a few seconds first
          later(() => { if (endMarker && endMarker.getBoundingClientRect().bottom <= innerHeight * .65) finale(); }, 4000);
        });
      },
      release() {
        if (phase !== 'building') return;
        if (performance.now() - firedAt < 3500) return; // the 4 s check above takes care of it
        finale();
      },
      reset() { run++; cleanup(); phase = 'idle'; const f = finish; finish = null; f && f(); }
    };
  }
});
