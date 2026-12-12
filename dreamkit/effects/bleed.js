/* Blood drip (Horror). The light flickers, blood seeps in from the top of the page,
   runs down over the words and pools; a message shows through. Then the page clears.
   Options: message = words that show through the paper. */
DK.register('bleed', {
  label: 'Blood drip', genre: 'Horror',
  blurb: 'Blood seeps in from the top of the page and runs down over the words.',
  options: [{ key: 'message', label: 'Words that show through (optional)', type: 'text' }],
  create({ spec, dk }) {
    dk.font('https://fonts.googleapis.com/css2?family=EB+Garamond:ital,wght@1,500&display=swap');
    dk.style('bleed', `
      .dk-bleed .shade{position:absolute;inset:0;opacity:0;background:radial-gradient(95% 80% at 50% 45%,rgba(60,10,8,0) 35%,rgba(40,4,4,.55) 80%,rgba(10,0,0,.85) 100%);mix-blend-mode:multiply}
      .dk-bleed .msg{position:absolute;left:0;right:0;top:62%;text-align:center;opacity:0;font:italic 500 clamp(40px,12vw,76px)/1 'EB Garamond',Georgia,serif;color:#4a0308;letter-spacing:.04em;filter:url(#dkBleedSmear)}
      .dk-bleed svg.blood{position:absolute;inset:0;width:100%;height:100%}
      .dk-bleed .flicker{position:absolute;inset:0;background:#000;opacity:0}`);
    const f1 = n => n.toFixed(1), ease = x => x <= 0 ? 0 : x >= 1 ? 1 : 1 - (1 - x) ** 3;
    let A = null, B = null, loop = null, anims = [], timers = [], finish = null, run = 0;
    const later = (fn, ms) => timers.push(setTimeout(fn, ms));

    function smooth(pts) {
      let d = `M${f1(pts[0][0])} ${f1(pts[0][1])}`;
      for (let i = 1; i < pts.length - 1; i++) { const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2; d += ` Q${f1(pts[i][0])} ${f1(pts[i][1])} ${f1(mx)} ${f1(my)}`; }
      const l = pts[pts.length - 1]; return d + ` L${f1(l[0])} ${f1(l[1])}`;
    }
    function build(W, H) {
      let k = 31; const r = () => (k = (k * 9301 + 49297) % 233280) / 233280;
      const tones = ['#7a0710', '#6a050d', '#8a0b14', '#560309'], tone = () => tones[Math.floor(r() * tones.length)];
      const band = 34 + H * .04, edgeNoise = [], drips = [], drops = [];
      for (let x = -40; x <= W + 40; x += 22) edgeNoise.push([x, (r() - .4) * 22]);
      const n = Math.round(W / 30); let els = '';
      for (let i = 0; i < n; i++) {
        const w = 2.5 + r() ** 2.2 * 15;
        const d = { x: (i + r()) / n * W, w, reach: r() < .2 ? H + 40 : 20 + r() ** 1.4 * (H - band - 60), delay: .5 + r() * 3.6, base: (70 + r() * 150 + w * 6) * Math.max(1, H / 700), f: 1.5 + r() * 2.5, ph: r() * 6.3, len: 0, done: false, arrived: false, c: tone() };
        drips.push(d);
        els += `<rect class="st" x="${f1(d.x - w / 2)}" y="-10" width="${f1(w)}" height="0" rx="${f1(w / 2)}" fill="${d.c}"/><circle class="hd" cx="${f1(d.x)}" cy="0" r="0" fill="${d.c}"/>`;
      }
      for (let i = 0; i < 9; i++) { const dr = { x: r() * W, rr: 2.5 + r() * 3, delay: 1.6 + r() * 4.6, y: 0, v: 0, done: false }; drops.push(dr); els += `<circle class="dp" cx="${f1(dr.x)}" cy="0" r="${f1(dr.rr)}" fill="#6a050d" opacity="0"/>`; }
      A.insertAdjacentHTML('beforeend', `<svg class="blood" viewBox="0 0 ${W} ${H}" aria-hidden="true"><defs>
        <filter id="dkBleedGloss" x="-5%" y="-10%" width="110%" height="120%" color-interpolation-filters="sRGB">
          <feGaussianBlur in="SourceGraphic" stdDeviation="4" result="b"/><feColorMatrix in="b" values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 22 -9" result="g"/>
          <feGaussianBlur in="g" stdDeviation="2.5" result="db"/>
          <feSpecularLighting in="db" surfaceScale="4" specularConstant=".85" specularExponent="26" lighting-color="#ffffff" result="spec"><feDistantLight azimuth="235" elevation="52"/></feSpecularLighting>
          <feComposite in="spec" in2="g" operator="in" result="si"/><feComposite in="si" in2="g" operator="arithmetic" k1="0" k2=".6" k3="1" k4="0"/></filter>
        <filter id="dkBleedSmear" x="-10%" y="-30%" width="120%" height="160%"><feTurbulence type="fractalNoise" baseFrequency=".04 .18" numOctaves="2" seed="8" result="t"/><feDisplacementMap in="SourceGraphic" in2="t" scale="9"/></filter>
        </defs><g filter="url(#dkBleedGloss)"><path class="seep" fill="#5a040b"/>${els}<path class="pool" fill="#4f0309"/></g></svg>`);
      const svg = A.lastElementChild, st = svg.querySelectorAll('.st'), hd = svg.querySelectorAll('.hd'), dp = svg.querySelectorAll('.dp');
      drips.forEach((d, i) => { d.st = st[i]; d.hd = hd[i]; }); drops.forEach((d, i) => { d.el = dp[i]; });
      return { W, H, band, edgeNoise, drips, drops, seep: svg.querySelector('.seep'), pool: svg.querySelector('.pool'), level: 0, t0: performance.now(), last: performance.now() };
    }
    function step(now) {
      if (!B) return false;
      const el = (now - B.t0) / 1000, dt = Math.max(0, Math.min(.05, (now - B.last) / 1000)); B.last = Math.max(B.last, now);
      const { W, H, band } = B, grow = ease((el - .7) / 2.4), hT = band * grow;
      const pts = B.edgeNoise.map(([x, nz], i) => [x, hT + nz * grow + 3.5 * grow * Math.sin(el * 1.3 + i * .9)]);
      B.seep.setAttribute('d', `M${W + 40} -40 L-40 -40 L${smooth(pts).slice(1)} Z`);
      for (const d of B.drips) {
        const local = el - d.delay;
        if (local < 0 || hT < 4) continue;
        if (local < .6) { d.hd.setAttribute('cy', f1(hT)); d.hd.setAttribute('r', f1(d.w * .9 * ease(local / .6))); continue; }
        const left = Math.max(0, 1 - d.len / d.reach);
        if (!d.done) { const s = Math.min(1, (local - .6) / .8), v = d.base * (.18 + .82 * left ** .7) * (.75 + .25 * Math.sin(local * d.f + d.ph)) * s * s; d.len += v * dt; if (left < .015) { d.done = true; plink(.04 + Math.random() * .05); } }
        const tip = hT + d.len;
        if (!d.arrived && tip > H - B.level - 4) { d.arrived = true; d.done = true; plink(.07); }
        const shown = Math.min(tip, H + 20);
        d.st.setAttribute('height', f1(shown + 10)); d.hd.setAttribute('cy', f1(shown));
        d.hd.setAttribute('r', f1(d.w * (.7 + .25 * left) + .4 * Math.sin(el * 3 + d.ph)));
      }
      for (const p of B.drops) {
        if (p.done || el < p.delay) continue;
        if (p.v === 0) { p.y = hT; p.el.setAttribute('opacity', 1); }
        p.v += 1500 * dt; p.y += p.v * dt;
        if (p.y > H - B.level) { p.done = true; p.el.setAttribute('opacity', 0); B.level += 2; plink(.1); } else p.el.setAttribute('cy', f1(p.y));
      }
      const arrived = B.drips.filter(d => d.arrived).length;
      B.level = Math.max(0, Math.min(H * .16, B.level + arrived * 2.2 * dt));
      if (B.level > .5) { const top = []; for (let x = -40; x <= W + 40; x += 30) top.push([x, H - B.level + 2.2 * Math.sin(el * 1.7 + x * .03) + 1.4 * Math.sin(el * 2.6 - x * .05)]); B.pool.setAttribute('d', `M-40 ${H + 40} L${smooth(top).slice(1)} L${W + 40} ${H + 40} Z`); }
      return el < 16;
    }
    /* sound */
    const au = () => dk.audio;
    function hum(at, dur) { const a = au(); if (!a) return; const t = a.currentTime + at, o = a.createOscillator(), g = a.createGain(), lp = a.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = 60; lp.type = 'lowpass'; lp.frequency.value = 500; g.gain.setValueAtTime(0, t); for (let i = 0; i < 8; i++) g.gain.setValueAtTime(Math.random() < .5 ? .08 : 0, t + dur * i / 8); g.gain.setValueAtTime(0, t + dur); o.connect(lp).connect(g).connect(a.destination); o.start(t); o.stop(t + dur + .05); }
    function plink(vol) { const a = au(); if (!a) return; const t = a.currentTime, o = a.createOscillator(), g = a.createGain(), fq = 700 + Math.random() * 600; o.frequency.setValueAtTime(fq, t); o.frequency.exponentialRampToValueAtTime(fq * .45, t + .09); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .004); g.gain.exponentialRampToValueAtTime(.0005, t + .14); o.connect(g).connect(a.destination); o.start(t); o.stop(t + .16); }
    function drone(dur) { const a = au(); if (!a) return; const t = a.currentTime, g = a.createGain(), lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(120, t); lp.frequency.linearRampToValueAtTime(380, t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.16, t + dur * .7); g.gain.linearRampToValueAtTime(0, t + dur); lp.connect(g).connect(a.destination); [41.2, 43.6, 61.7, 87.3].forEach(fq => { const o = a.createOscillator(); o.type = 'sawtooth'; o.frequency.value = fq; const og = a.createGain(); og.gain.value = .25; o.connect(og).connect(lp); o.start(t); o.stop(t + dur); }); }
    function seep(dur) { const a = au(); if (!a) return; const rate = a.sampleRate, buf = a.createBuffer(1, Math.floor(rate * dur), rate), d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (Math.random() < .02 ? 1 : .25); const src = a.createBufferSource(); src.buffer = buf; const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; const g = a.createGain(), t = a.currentTime; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.25, t + 1.5); g.gain.linearRampToValueAtTime(0, t + dur); src.connect(lp).connect(g).connect(a.destination); src.start(t); }

    function cleanup() { timers.forEach(clearTimeout); timers = []; anims.forEach(a => a.cancel()); anims = []; if (loop) { loop.stop(); loop = null; } B = null; if (A) { A.remove(); A = null; } }
    return {
      play() {
        return new Promise(res => {
          finish = res; const my = ++run;
          A = dk.area('dk-bleed');
          A.innerHTML = `<div class="shade"></div><div class="msg" aria-hidden="true"></div><div class="flicker"></div>`;
          const shade = A.querySelector('.shade'), msg = A.querySelector('.msg'), flicker = A.querySelector('.flicker');
          msg.textContent = spec.message || '';
          const end = async (hold) => { await new Promise(r => later(r, hold)); if (my !== run) return; await dk.fadeOut([A], 1500); if (my !== run) return; cleanup(); const f = finish; finish = null; f && f(); };
          if (dk.reduce) { shade.style.opacity = .8; msg.style.opacity = .8; return end(3500); }
          hum(0, .9);
          anims.push(flicker.animate([{ opacity: 0 }, { opacity: .55 }, { opacity: 0 }, { opacity: .75 }, { opacity: .1 }, { opacity: .6 }, { opacity: 0 }], { duration: 900, easing: 'steps(1,end)' }));
          anims.push(shade.animate([{ opacity: 0 }, { opacity: .35, offset: .3 }, { opacity: .85 }], { duration: 9000, delay: 300, easing: 'ease-in', fill: 'forwards' }));
          B = build(A.clientWidth, A.clientHeight);
          loop = dk.loop(step);
          later(() => { drone(9); seep(7); }, 700);
          later(() => { if (msg.textContent) anims.push(msg.animate([{ opacity: 0 }, { opacity: .5, offset: .5 }, { opacity: .85 }], { duration: 3200, easing: 'ease-in', fill: 'forwards' })); hum(1.4, .4); anims.push(flicker.animate([{ opacity: 0 }, { opacity: .5 }, { opacity: 0 }], { duration: 260, delay: 1400, easing: 'steps(1,end)' })); }, 6200);
          end(11500);
        });
      },
      reset() { run++; cleanup(); const f = finish; finish = null; f && f(); }
    };
  }
});
