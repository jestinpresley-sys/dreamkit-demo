/* Petal dissolve (Romance). The page blushes, a held breath, then the page drifts away in petals
   to show the scene beneath; then the page drifts back.
   Options: title / line = words shown in the scene beneath. */
DK.register('petals', {
  label: 'Petal dissolve', genre: 'Romance',
  blurb: 'The page blushes, then drifts away in rose petals to show the moment beneath.',
  options: [{ key: 'title', label: 'Scene title (optional)', type: 'text' }, { key: 'line', label: 'Scene line (optional)', type: 'text' }],
  create({ spec, marker, dk }) {
    dk.font('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@600&family=EB+Garamond:ital@0;1&display=swap');
    dk.style('petals', `
      .dk-pet-under{position:fixed;inset:0;z-index:0;overflow:hidden;background:#0e0a0d;color:#fbeef2;display:grid;place-items:end start;visibility:hidden}
      .dk-pet-under svg{position:absolute;inset:0;width:100%;height:100%}
      .dk-pet-under .copy{position:relative;padding:0 28px 96px;max-width:34ch}
      .dk-pet-under h2{font:600 clamp(28px,8vw,40px)/1.05 'Cormorant Garamond',Georgia,serif;margin:0 0 10px}
      .dk-pet-under p{margin:0;font:18px/1.6 'EB Garamond',Georgia,serif;color:#e6c9d2}
      .dk-pet-blush{opacity:0;background:radial-gradient(85% 70% at 45% 60%,rgba(255,190,120,0) 25%,rgba(170,80,40,.2) 70%,rgba(60,10,10,.45) 100%)}
      .dk-pet-canvas{position:fixed;inset:0;z-index:7;pointer-events:none;width:100%;height:100%}
      .dk-pet-lit{transition:color 2.4s ease,text-shadow 2.4s ease;color:#5e0f1d!important;text-shadow:0 0 22px rgba(201,140,80,.35)}`);
    const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
    let under = null, blush = null, canvas = null, ctx = null, loop = null, petals = [], last = 0, W = 0, H = 0, anims = [], timers = [], finish = null, run = 0, lit = null, maskOn = false;
    const later = (fn, ms) => timers.push(setTimeout(fn, ms));
    const COLORS = [['#8e1a2e', '#3f0610'], ['#7a1426', '#2c040b'], ['#a3283a', '#4a0a15'], ['#6a0f1f', '#250308']], PAPER = [['#f7efe8', '#d9c9cf'], ['#efe4e8', '#c9b5bf']];

    function scene() {
      let seed = 9; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
      let lights = '', rain = '';
      for (let i = 0; i < 34; i++) { const hue = ['#e8a35c', '#c9473f', '#f2dcc0', '#9e2a2f', '#d9b27a'][i % 5]; lights += `<circle cx="${(rnd() * 400).toFixed(1)}" cy="${(40 + rnd() * 200).toFixed(1)}" r="${(4 + rnd() * 11).toFixed(1)}" fill="${hue}" opacity="${(.18 + rnd() * .4).toFixed(2)}"/>`; }
      for (let i = 0; i < 70; i++) { const x = rnd() * 400, y = rnd() * 260, r = .6 + rnd() * 1.6; rain += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${r.toFixed(2)}" ry="${(r * 1.3).toFixed(2)}" fill="#cfd6df" opacity="${(.12 + rnd() * .25).toFixed(2)}"/>`; }
      const copy = spec.title || spec.line ? `<div class="copy">${spec.title ? `<h2>${esc(spec.title)}</h2>` : ''}${spec.line ? `<p>${esc(spec.line)}</p>` : ''}</div>` : '';
      return `<div class="dk-pet-under" aria-hidden="true"><svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice"><defs>
        <linearGradient id="dkpNight" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#07090d"/><stop offset=".7" stop-color="#151017"/><stop offset="1" stop-color="#22110f"/></linearGradient>
        <radialGradient id="dkpLamp" cx="12%" cy="88%" r="70%"><stop offset="0" stop-color="#e09a55" stop-opacity=".55"/><stop offset=".45" stop-color="#7a3a1c" stop-opacity=".18"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
        <filter id="dkpBokeh" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5"/></filter></defs>
        <rect width="400" height="300" fill="url(#dkpNight)"/><g filter="url(#dkpBokeh)">${lights}</g><g>${rain}</g>
        <g fill="#060507"><rect x="0" y="0" width="400" height="10"/><rect x="0" y="0" width="10" height="300"/><rect x="390" y="0" width="10" height="300"/><rect x="196" y="0" width="7" height="300"/><rect x="0" y="146" width="400" height="6"/><rect x="0" y="262" width="400" height="38"/></g>
        <rect width="400" height="300" fill="url(#dkpLamp)"/></svg>${copy}</div>`;
    }
    function addPetal(x, y, burst, paperish) {
      const s = 11 + Math.random() * 12;
      petals.push({ x, y, s, vx: burst ? -(35 + Math.random() * 90) : (Math.random() - .5) * 18, vy: burst ? -(15 + Math.random() * 40) : 14 + Math.random() * 18, r: Math.random() * 6.28, vr: (Math.random() - .5) * 1.6, flip: Math.random() * 6.28, vf: .8 + Math.random() * 1.6, sway: Math.random() * 6.28, c: paperish && Math.random() < .45 ? PAPER[Math.floor(Math.random() * 2)] : COLORS[Math.floor(Math.random() * COLORS.length)], life: 0, max: 4.5 + Math.random() * 3 });
    }
    function drawPetal(p) {
      const fade = Math.min(1, p.life / .25) * Math.min(1, (p.max - p.life) / .8); if (fade <= 0) return;
      const s = p.s; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.scale(1, Math.max(.15, Math.abs(Math.cos(p.flip)))); ctx.globalAlpha = fade;
      ctx.beginPath(); ctx.moveTo(0, s * .9); ctx.bezierCurveTo(-s * .95, s * .35, -s * .7, -s * .8, -s * .12, -s * .75); ctx.quadraticCurveTo(0, -s * .55, s * .12, -s * .75); ctx.bezierCurveTo(s * .7, -s * .8, s * .95, s * .35, 0, s * .9);
      const g = ctx.createRadialGradient(-s * .25, -s * .2, s * .1, 0, s * .2, s * 1.1); g.addColorStop(0, p.c[0]); g.addColorStop(1, p.c[1]);
      ctx.fillStyle = g; ctx.shadowColor = 'rgba(0,0,0,.3)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 3; ctx.fill(); ctx.restore();
    }
    function step(t) {
      const dt = Math.max(0, Math.min(.05, (t - (last || t)) / 1000)); last = Math.max(last, t);
      ctx.clearRect(0, 0, W, H);
      for (const p of petals) { p.life += dt; p.sway += dt * 1.3; p.vx += (-14 + Math.sin(p.sway) * 22) * dt; p.vy += (12 + Math.cos(p.sway * .8) * 9) * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt; p.flip += p.vf * dt; drawPetal(p); }
      petals = petals.filter(p => p.life < p.max);
    }
    /* sound */
    const au = () => dk.audio;
    function heartbeat() { const a = au(); if (!a) return; [0, .28].forEach((off, i) => { const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + off; o.frequency.setValueAtTime(70, t); o.frequency.exponentialRampToValueAtTime(42, t + .18); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(i ? .22 : .3, t + .02); g.gain.exponentialRampToValueAtTime(.001, t + .25); o.connect(g).connect(a.destination); o.start(t); o.stop(t + .3); }); }
    function harp() { const a = au(); if (!a) return; const t = a.currentTime, dur = 4.5, lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; const g = a.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.12, t + 1.6); g.gain.linearRampToValueAtTime(0, t + dur); lp.connect(g).connect(a.destination); [110, 164.81, 220, 261.63, 329.63, 493.88].forEach(fq => [-4, 4].forEach(c => { const o = a.createOscillator(); o.type = 'sawtooth'; o.frequency.value = fq; o.detune.value = c; const og = a.createGain(); og.gain.value = .05; o.connect(og).connect(lp); o.start(t); o.stop(t + dur); })); }
    function wind(dur) { const a = au(); if (!a) return; const src = dk.noise(dur), bp = a.createBiquadFilter(), g = a.createGain(), t = a.currentTime; bp.type = 'bandpass'; bp.Q.value = .7; bp.frequency.setValueAtTime(500, t); bp.frequency.linearRampToValueAtTime(1400, t + dur * .5); bp.frequency.linearRampToValueAtTime(600, t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.1, t + dur * .4); g.gain.linearRampToValueAtTime(0, t + dur); src.connect(bp).connect(g).connect(a.destination); src.start(t); }

    function setMask(p) {
      const S = dk.scroller, m = p == null ? '' : `linear-gradient(to left, transparent ${p}%, #000 ${p + 16}%)`;
      [S, blush].forEach(el => { if (el) { el.style.webkitMaskImage = m; el.style.maskImage = m; } });
    }
    function opaque(on) { // give the page its own background so the scene can show through the gaps
      const S = dk.scroller, bs = (dk.pageBg ? dk.pageBg() : getComputedStyle(document.body));
      S.style.backgroundImage = on ? bs.backgroundImage : ''; S.style.backgroundColor = on ? bs.backgroundColor : '';
    }
    function cleanup() {
      timers.forEach(clearTimeout); timers = []; anims.forEach(a => a.cancel()); anims = [];
      if (loop) { loop.stop(); loop = null; } petals = [];
      [under, blush, canvas].forEach(e => e && e.remove()); under = blush = canvas = null;
      setMask(null); opaque(false); dk.scroller.style.visibility = '';
      if (lit) { lit.classList.remove('dk-pet-lit'); lit = null; }
    }
    return {
      play() {
        return new Promise(res => {
          finish = res; const my = ++run;
          dk.layers.insertAdjacentHTML('beforeend', scene()); under = dk.layers.lastElementChild;
          blush = dk.area('dk-pet-blush');
          canvas = document.createElement('canvas'); canvas.className = 'dk-pet-canvas'; dk.layers.appendChild(canvas);
          const dpr = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; canvas.width = W * dpr; canvas.height = H * dpr; ctx = canvas.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          lit = marker.closest('p'); if (lit) lit.classList.add('dk-pet-lit');
          const finishUp = async () => {
            if (my !== run) return;
            // the page drifts back
            opaque(false); setMask(null);
            const S = dk.scroller; S.style.visibility = '';
            anims.push(S.animate([{ opacity: 0, filter: 'blur(4px)' }, { opacity: 1, filter: 'none' }], { duration: dk.reduce ? 1 : 1100, easing: 'ease-out' }));
            await dk.fadeOut([under, blush], 1100);
            if (my !== run) return; cleanup(); const f = finish; finish = null; f && f();
          };
          if (dk.reduce) { under.style.visibility = 'visible'; dk.scroller.style.visibility = 'hidden'; later(finishUp, 3500); return; }
          anims.push(blush.animate([{ opacity: 0 }, { opacity: 1, offset: .6 }, { opacity: .86, offset: .75 }, { opacity: 1 }], { duration: 2600, easing: 'ease-out', fill: 'forwards' }));
          last = 0; loop = dk.loop(step);
          const beat = [{ transform: 'scale(1)' }, { transform: 'scale(1.006)', offset: .14 }, { transform: 'scale(1)', offset: .34 }, { transform: 'scale(1.004)', offset: .46 }, { transform: 'scale(1)', offset: .7 }, { transform: 'scale(1)' }];
          later(() => { heartbeat(); anims.push(...dk.shake(beat, { duration: 1300, easing: 'ease-out' })); }, 1100);
          for (let i = 0; i < 6; i++) later(() => addPetal(Math.random() * W, 60, false, false), 1200 + i * 260);
          later(() => {
            harp(); wind(4); opaque(true); under.style.visibility = 'visible';
            const dur = 3400, t0 = performance.now();
            const tick = now => {
              if (my !== run) return;
              const k = Math.min(1, (now - t0) / dur), e = k < .5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2, p = -16 + e * 120;
              setMask(p);
              const front = W * (1 - (p + 8) / 100);
              if (k < 1) { for (let i = 0; i < 3; i++) addPetal(front + (Math.random() - .5) * 40, 60 + Math.random() * (H - 120), true, true); requestAnimationFrame(tick); }
              else { dk.scroller.style.visibility = 'hidden'; blush.style.visibility = 'hidden'; later(finishUp, 3600); }
            };
            requestAnimationFrame(tick);
          }, 3000);
        });
      },
      reset() { run++; cleanup(); const f = finish; finish = null; f && f(); }
    };
  }
});
