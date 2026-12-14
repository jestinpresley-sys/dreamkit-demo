/* Knife slash (Horror). The page is cut, bleeds, falls away to show a scene beneath,
   then comes back with a faint scar.
   Options: scene = underwater | dark, quote = a line from the story shown in the scene. */
(() => {
const SCENES = {
  underwater: q => `<div class="dk-under" aria-hidden="true">
  <svg viewBox="0 0 390 844" preserveAspectRatio="xMidYMid slice">
    <defs>
      <linearGradient id="dkuw-water" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#5f8f93"/><stop offset=".16" stop-color="#21454c"/><stop offset=".5" stop-color="#0b2025"/><stop offset="1" stop-color="#020708"/>
      </linearGradient>
      <linearGradient id="dkuw-ray" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfeef0" stop-opacity=".34"/><stop offset="1" stop-color="#cfeef0" stop-opacity="0"/></linearGradient>
      <radialGradient id="dkuw-eyeglow"><stop offset="0" stop-color="#ff3343" stop-opacity=".95"/><stop offset=".35" stop-color="#ff1a2c" stop-opacity=".4"/><stop offset="1" stop-color="#ff1a2c" stop-opacity="0"/></radialGradient>
      <filter id="dkuw-ripple" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".012 .05" numOctaves="2" seed="8"/><feDisplacementMap in="SourceGraphic" scale="16"/></filter>
      <filter id="dkuw-murk" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="3.2"/></filter>
      <filter id="dkuw-grainU" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="5"/><feColorMatrix values="0 0 0 0 .8 0 0 0 0 .95 0 0 0 0 1 0 0 0 .07 0"/></filter>
    </defs>
    <rect width="390" height="844" fill="url(#dkuw-water)"/>
    <g transform="translate(0 58)"><!-- the surface, seen from below -->
    <g filter="url(#dkuw-ripple)" opacity=".85">
      <path d="M-20 -60H410V70Q350 92 300 74T190 80T80 72T-20 84Z" fill="#a9d4d6" opacity=".55"/>
      <path d="M-20 -60H410V40Q340 58 280 44T160 50T40 40T-20 52Z" fill="#e6f6f4" opacity=".5"/>
    </g>
    <g id="rays">
      <path d="M60 60 L20 620 L120 620 Z" fill="url(#dkuw-ray)"/>
      <path d="M170 60 L150 700 L230 700 Z" fill="url(#dkuw-ray)" opacity=".8"/>
      <path d="M300 60 L270 600 L370 600 Z" fill="url(#dkuw-ray)" opacity=".7"/>
    </g>
    <!-- the child, above the water, holding her down -->
    <g filter="url(#dkuw-ripple)" opacity=".92"><g filter="url(#dkuw-murk)" fill="#061114">
      <path d="M195 2C166 2 153 27 155 56C157 84 151 106 143 124L161 121C169 105 178 97 195 97C212 97 221 105 229 121L247 124C239 106 233 84 235 56C237 27 224 2 195 2Z"/>
      <path d="M163 112Q195 100 227 112Q241 120 244 140H146Q149 120 163 112Z"/>
    </g></g>
    <g filter="url(#dkuw-murk)" fill="#061114" opacity=".95">
      <path d="M163 120Q158 190 170 268Q173 290 171 312L176 312Q181 290 179 266Q171 190 175 122Z"/>
      <path d="M227 120Q232 190 220 268Q217 290 219 312L214 312Q209 290 211 266Q219 190 215 122Z"/>
      <path d="M166 308Q160 318 158 334L162 335Q165 324 168 320Q167 332 168 344L172 344Q172 330 173 322Q175 334 178 344L182 342Q179 330 178 320Q182 328 186 336L189 333Q184 320 181 308Z"/>
      <path d="M224 308Q230 318 232 334L228 335Q225 324 222 320Q223 332 222 344L218 344Q218 330 217 322Q215 334 212 344L208 342Q211 330 212 320Q208 328 204 336L201 333Q206 320 209 308Z"/>
    </g>
    <g class="dk-glow" opacity="0">
      <circle cx="184" cy="56" r="14" fill="url(#dkuw-eyeglow)"/><circle cx="206" cy="56" r="14" fill="url(#dkuw-eyeglow)"/>
      <ellipse cx="184" cy="56" rx="3.8" ry="2" fill="#ff4a55"/><ellipse cx="206" cy="56" rx="3.8" ry="2" fill="#ff4a55"/>
    </g>
    </g>
    <g class="dk-bubbles" fill="none" stroke="#d6f1f2" stroke-opacity=".55" stroke-width="1.2"></g>
    <rect width="390" height="844" filter="url(#dkuw-grainU)"/>
  </svg>
  <p class="dk-quote">${q}</p>
</div>`,
  dark: q => `<div class="dk-under"><svg viewBox="0 0 390 844" preserveAspectRatio="xMidYMid slice">
    <defs><radialGradient id="dkdk" cx="50%" cy="40%" r="70%"><stop offset="0" stop-color="#2a0a10"/><stop offset=".6" stop-color="#0b0306"/><stop offset="1" stop-color="#000"/></radialGradient>
    <radialGradient id="dkdkEye"><stop offset="0" stop-color="#ff3343" stop-opacity=".95"/><stop offset=".35" stop-color="#ff1a2c" stop-opacity=".4"/><stop offset="1" stop-color="#ff1a2c" stop-opacity="0"/></radialGradient></defs>
    <rect width="390" height="844" fill="url(#dkdk)"/>
    <g class="dk-glow" opacity="0" transform="translate(0 260)"><circle cx="180" cy="40" r="16" fill="url(#dkdkEye)"/><circle cx="210" cy="40" r="16" fill="url(#dkdkEye)"/><ellipse cx="180" cy="40" rx="4" ry="2" fill="#ff4a55"/><ellipse cx="210" cy="40" rx="4" ry="2" fill="#ff4a55"/></g>
    <g class="dk-bubbles" fill="none" stroke="#ffb3b8" stroke-opacity=".25" stroke-width="1"></g></svg>
    <p class="dk-quote">${q}</p></div>`
};

DK.register('slash', {
  label: 'Knife slash', genre: 'Horror',
  blurb: 'A blade cuts the page in two; the halves fall away to show what lies beneath.',
  options: [{ key: 'scene', label: 'Beneath the page', values: ['dark', 'underwater'] }, { key: 'quote', label: 'Line shown beneath (optional)', type: 'text' }],
  create({ spec, dk }) {
    dk.style('slash', `
      .dk-under{position:fixed;inset:0;z-index:3;visibility:hidden;background:#020708;overflow:hidden}
      .dk-under svg{position:absolute;inset:0;width:100%;height:100%}
      .dk-under .dk-quote{position:absolute;left:0;right:0;top:62%;margin:0;padding:0 32px;text-align:center;font:italic 400 22px/1.35 Lora,Georgia,serif;color:#d6ecee;opacity:0;text-shadow:0 2px 18px rgba(0,0,0,.6)}
      .dk-halves{position:fixed;inset:0;z-index:6;pointer-events:none}
      .dk-half{position:absolute;inset:0;pointer-events:none;filter:drop-shadow(0 12px 16px rgba(10,6,30,.45))}
      .dk-half>.dk-sheet{position:absolute;inset:0;overflow:hidden}
      .dk-half>.dk-blood{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
      .dk-blood .sp{transform-box:fill-box;transform-origin:center}
      .dk-blade{position:fixed;inset:0;width:100%;height:100%;z-index:7;overflow:visible;pointer-events:none}
      .dk-flash{position:fixed;inset:0;z-index:8;background:#fff;opacity:0;pointer-events:none}
      .dk-scar{position:absolute;pointer-events:none;overflow:visible}`);
    const f = n => n.toFixed(1);
    const scroller = () => dk.scroller, article = () => dk.article;
    let k = 5; const r0 = () => (k = (k * 9301 + 49297) % 233280) / 233280;
    const cut = [];
    for (let i = 0; i <= 40; i++) { const t = i / 40; cut.push([74 - 52 * t + ((i === 0 || i === 40) ? 0 : (r0() - .5) * .9), t * 100]); }
    const ptsCss = cut.map(p => `${p[0].toFixed(2)}% ${p[1].toFixed(2)}%`).join(', ');
    const lowerClip = `polygon(0% 0%, ${ptsCss}, 0% 100%)`, upperClip = `polygon(${ptsCss}, 100% 100%, 100% 0%)`;
    let under = null, halvesEl = null, blade = null, flash = null, halves = [], scar = null, anims = [], timers = [], bubbles = [], bubLoop = null, run = 0, finish = null;
    const wait = ms => new Promise(res => timers.push(setTimeout(res, ms)));

    function layers() {
      const scene = (SCENES[spec.scene] || SCENES.dark)(spec.quote || '');
      dk.layers.insertAdjacentHTML('beforeend', scene);
      under = dk.layers.lastElementChild;
      halvesEl = document.createElement('div'); halvesEl.className = 'dk-halves'; dk.layers.appendChild(halvesEl);
      const W = innerWidth, H = innerHeight, BL = Math.hypot(.6656 * W, 1.28 * H) + 2;
      const line = (stroke, w, op) => `<line x1="${f(.8128 * W)}" y1="${f(-.14 * H)}" x2="${f(.1472 * W)}" y2="${f(1.14 * H)}" stroke="${stroke}" stroke-width="${w}" stroke-opacity="${op}" stroke-linecap="round" stroke-dasharray="${f(BL)} ${f(BL)}" stroke-dashoffset="${f(BL)}"/>`;
      dk.layers.insertAdjacentHTML('beforeend', `<svg class="dk-blade" viewBox="0 0 ${W} ${H}" aria-hidden="true">${line('#2a0d16', 8, .28)}${line('#7d7886', 3.4, 1)}${line('#fff', 1.6, 1)}</svg>`);
      blade = dk.layers.lastElementChild; blade._BL = BL;
      flash = document.createElement('div'); flash.className = 'dk-flash'; dk.layers.appendChild(flash);
    }
    function bloodSvg(W, H, clip) {
      let k = 23; const r = () => (k = (k * 9301 + 49297) % 233280) / 233280;
      const id = 'dkbl' + Math.random().toString(36).slice(2, 7);
      const P = cut.map(p => [p[0] / 100 * W, p[1] / 100 * H]), pts = P.map(p => f(p[0]) + ',' + f(p[1])).join(' ');
      const x0 = P[0][0], dx = -.52 * W, dy = H, len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len, nx = uy, ny = -ux;
      const tones = ['#6e080c', '#8a0c11', '#4a0407', '#7c0a0e'], tone = () => tones[Math.floor(r() * tones.length)];
      let blobs = '', mist = '', streaks = '', drips = '';
      for (let i = 0; i < 18; i++) { const t = r(), sx = x0 + dx * t, sy = dy * t, side = r() < .5 ? -1 : 1, d = 3 + r() * 22, tx = sx + nx * d * side, ty = sy + ny * d * side; blobs += `<circle class="sp" cx="${f(tx)}" cy="${f(ty)}" r="${f(2.5 + r() * 5)}" data-fx="${f(sx - tx)}" data-fy="${f(sy - ty)}" fill="${tone()}"/>`; }
      for (let i = 0; i < 24; i++) { const t = r(), sx = x0 + dx * t, sy = dy * t, side = r() < .5 ? -1 : 1, d = 18 + r() ** 1.5 * 140, cx = sx + nx * d * side + ux * d * .5, cy = sy + ny * d * side + uy * d * .5, L = 8 + r() * 24, w = .9 + r() * 2, tx = cx - ux * L, ty = cy - uy * L; streaks += `<path class="sp" d="M${f(tx)} ${f(ty)} L${f(cx + nx * w)} ${f(cy + ny * w)} Q${f(cx + ux * w * 2.2)} ${f(cy + uy * w * 2.2)} ${f(cx - nx * w)} ${f(cy - ny * w)}Z" data-fx="${f(sx - cx)}" data-fy="${f(sy - cy)}" fill="${tone()}"/>`; }
      for (let i = 0; i < 80; i++) { const t = r(), sx = x0 + dx * t, sy = dy * t, side = r() < .5 ? -1 : 1, d = 10 + r() ** 2 * 200, tx = sx + nx * d * side + (r() - .5) * 26, ty = sy + ny * d * side + (r() - .5) * 26; mist += `<circle class="sp" cx="${f(tx)}" cy="${f(ty)}" r="${f(.5 + r() * 1.2)}" data-fx="${f(sx - tx)}" data-fy="${f(sy - ty)}" fill="${tone()}" opacity="${f(.55 + r() * .45)}"/>`; }
      for (let i = 0; i < 12; i++) { const t = .08 + .84 * r(), x = x0 + dx * t + 2, y = dy * t, L = Math.min(30 + r() * 170, H - y - 70), w = 1.8 + r() * 3.2; if (L < 20) continue; drips += `<g class="drip" data-len="${f(L)}"><path d="M${f(x)} ${f(y)}V${f(y + L)}" stroke="${tone()}" stroke-width="${f(w)}" stroke-linecap="round" stroke-dasharray="${f(L)} ${f(L)}" stroke-dashoffset="${f(L)}"/><ellipse cx="${f(x)}" cy="${f(y + L)}" rx="${f(w * .95)}" ry="${f(w * 1.35)}" fill="#5e060a" opacity="0"/></g>`; }
      const EL = P.reduce((s, p, i) => i ? s + Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) : 0, 0) + 2;
      return `<svg class="dk-blood" viewBox="0 0 ${W} ${H}" style="clip-path:${clip}" aria-hidden="true"><defs>
        <filter id="${id}s" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="8" result="b"/><feTurbulence type="fractalNoise" baseFrequency=".045" numOctaves="3" seed="3" result="t"/><feDisplacementMap in="b" in2="t" scale="26"/></filter>
        <filter id="${id}g" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="2.2" result="b"/><feColorMatrix in="b" values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 24 -10" result="g"/><feTurbulence type="fractalNoise" baseFrequency=".11" numOctaves="2" seed="7" result="t"/><feDisplacementMap in="g" in2="t" scale="4"/></filter></defs>
        <polyline class="soak" points="${pts}" fill="none" stroke="#5a0a0c" stroke-width="30" stroke-linejoin="round" filter="url(#${id}s)" opacity="0" style="mix-blend-mode:multiply"/>
        <g filter="url(#${id}g)">
          <polyline class="edge" data-len="${f(EL)}" points="${pts}" fill="none" stroke="#6e080c" stroke-width="10" stroke-linejoin="round" stroke-linecap="round" stroke-dasharray="${f(EL)} ${f(EL)}" stroke-dashoffset="${f(EL)}"/>
          <polyline class="edge" data-len="${f(EL)}" points="${pts}" fill="none" stroke="#3d0205" stroke-width="4" stroke-linejoin="round" stroke-dasharray="${f(EL)} ${f(EL)}" stroke-dashoffset="${f(EL)}"/>
          ${blobs}${streaks}${drips}</g>${mist}</svg>`;
    }
    function makeHalf(clip) {
      const S = scroller(), wrap = document.createElement('div'); wrap.className = 'dk-half';
      const sheet = S.cloneNode(true); sheet.removeAttribute('id'); sheet.className = S.className + ' dk-sheet';
      sheet.querySelectorAll('[id]').forEach(e => e.removeAttribute('id'));
      const bs = (dk.pageBg ? dk.pageBg() : getComputedStyle(document.body)); sheet.style.backgroundImage = bs.backgroundImage; sheet.style.backgroundColor = bs.backgroundColor; sheet.style.clipPath = clip;
      wrap.appendChild(sheet);
      if (!dk.reduce) wrap.insertAdjacentHTML('beforeend', bloodSvg(innerWidth, innerHeight, clip));
      halvesEl.appendChild(wrap); sheet.scrollTop = S.scrollTop;
      return wrap;
    }
    function bleed(wrap) {
      const svg = wrap.querySelector('.dk-blood'); if (!svg) return;
      anims.push(svg.querySelector('.soak').animate([{ opacity: 0 }, { opacity: .55 }], { duration: 1600, delay: 120, easing: 'ease-out', fill: 'forwards' }));
      svg.querySelectorAll('.edge').forEach(e => anims.push(e.animate([{ strokeDashoffset: +e.dataset.len }, { strokeDashoffset: 0 }], { duration: 260, easing: 'ease-out', fill: 'forwards' })));
      svg.querySelectorAll('.sp').forEach((c, i) => anims.push(c.animate([{ transform: `translate(${c.dataset.fx}px, ${c.dataset.fy}px) scale(.2)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 160 + (i % 7) * 25, easing: 'cubic-bezier(.1,.8,.3,1)', fill: 'backwards' })));
      svg.querySelectorAll('.drip').forEach((g, i) => {
        const L = +g.dataset.len, delay = 150 + (i * 137) % 600, dur = 700 + L * 6;
        anims.push(g.querySelector('path').animate([{ strokeDashoffset: L }, { strokeDashoffset: 0 }], { duration: dur, delay, easing: 'cubic-bezier(.4,0,.9,.6)', fill: 'forwards' }));
        anims.push(g.querySelector('ellipse').animate([{ transform: `translateY(${-L}px)`, opacity: 1 }, { transform: 'none', opacity: 1 }], { duration: dur, delay, easing: 'cubic-bezier(.4,0,.9,.6)', fill: 'forwards' }));
      });
    }
    function startBubbles() {
      const G = under.querySelector('.dk-bubbles'); if (!G) return;
      let bk = 11, last = performance.now(); const br = () => (bk = (bk * 9301 + 49297) % 233280) / 233280;
      bubLoop = dk.loop(now => {
        const dt = Math.max(0, Math.min(.05, (now - last) / 1000)); last = Math.max(last, now);
        if (bubbles.length < 34 && br() < .5) { const big = br() < .25, c = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); c.setAttribute('r', f(big ? 4 + br() * 5 : 1.2 + br() * 2.4)); G.appendChild(c); bubbles.push({ c, x: br() < .6 ? 150 + br() * 90 : 40 + br() * 310, y: 860, v: 60 + br() * 90 + (big ? 30 : 0), ph: br() * 6, w: 3 + br() * 6 }); }
        bubbles = bubbles.filter(b => { b.y -= b.v * dt; b.ph += dt * 3; b.c.setAttribute('cx', f(b.x + Math.sin(b.ph) * b.w)); b.c.setAttribute('cy', f(b.y)); if (b.y < 70) { b.c.remove(); return false; } return true; });
      });
    }
    /* sound */
    function slashSound() {
      const A = dk.audio; if (!A) return;
      const now = A.currentTime, rate = A.sampleRate, dur = .32, buf = A.createBuffer(1, Math.floor(rate * dur), rate), d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) { const t = i / d.length; d[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * t) ** 2; }
      const src = A.createBufferSource(); src.buffer = buf; const bp = A.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.2;
      bp.frequency.setValueAtTime(6000, now); bp.frequency.exponentialRampToValueAtTime(700, now + dur);
      const g = A.createGain(); g.gain.value = .9; src.connect(bp).connect(g).connect(A.destination); src.start(now);
      [2400, 3610, 5230].forEach((fq, i) => { const o = A.createOscillator(), og = A.createGain(); o.type = 'sine'; o.frequency.value = fq; og.gain.setValueAtTime(0, now + .12); og.gain.linearRampToValueAtTime(.18 / (i + 1), now + .13); og.gain.exponentialRampToValueAtTime(.0001, now + .9); o.connect(og).connect(A.destination); o.start(now + .12); o.stop(now + 1); });
      const ps = dk.noise(.18), pg = A.createGain(); pg.gain.setValueAtTime(.4, now + .13); pg.gain.exponentialRampToValueAtTime(.001, now + .31); ps.connect(pg).connect(A.destination); ps.start(now + .13);
    }
    function bubbleSound(n) {
      const A = dk.audio; if (!A || spec.scene !== 'underwater') return;
      for (let j = 0; j < n; j++) { const t = A.currentTime + j * .13 + Math.random() * .08, o = A.createOscillator(), g = A.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(170 + Math.random() * 120, t); o.frequency.exponentialRampToValueAtTime(500 + Math.random() * 300, t + .08); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.05, t + .01); g.gain.exponentialRampToValueAtTime(.001, t + .1); o.connect(g).connect(A.destination); o.start(t); o.stop(t + .12); }
    }
    function rumble(dur) {
      const A = dk.audio; if (!A) return;
      const t = A.currentTime, n = dk.noise(dur), lp = A.createBiquadFilter(), g = A.createGain();
      lp.type = 'lowpass'; lp.frequency.value = spec.scene === 'underwater' ? 320 : 180;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.35, t + .6); g.gain.setValueAtTime(.35, t + dur - 1); g.gain.linearRampToValueAtTime(0, t + dur);
      n.connect(lp).connect(g).connect(A.destination); n.start(t);
    }
    function addScar() {
      if (scar) scar.remove();
      const S = scroller(), A = article(), W = S.clientWidth, H = innerHeight;
      const P = cut.map(p => f(p[0] / 100 * W) + ',' + f(p[1] / 100 * H)).join(' ');
      scar = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      scar.setAttribute('class', 'dk-scar'); scar.setAttribute('aria-hidden', 'true'); scar.setAttribute('viewBox', `0 0 ${W} ${H}`);
      scar.style.cssText = `left:${-A.offsetLeft}px;top:${S.scrollTop - A.offsetTop}px;width:${W}px;height:${H}px`;
      scar.innerHTML = `<defs><filter id="dkScarF" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="2" seed="4" result="t"/><feDisplacementMap in="SourceGraphic" in2="t" scale="3"/></filter></defs>
        <g filter="url(#dkScarF)" style="mix-blend-mode:multiply"><polyline points="${P}" fill="none" stroke="#7a1015" stroke-opacity=".18" stroke-width="9" stroke-linejoin="round"/><polyline points="${P}" fill="none" stroke="#5a070b" stroke-opacity=".55" stroke-width="1.6" stroke-linejoin="round"/></g>`;
      A.style.position = 'relative'; A.appendChild(scar);
    }
    function teardown() {
      timers.forEach(clearTimeout); timers = []; anims.forEach(a => a.cancel()); anims = [];
      if (bubLoop) { bubLoop.stop(); bubLoop = null; } bubbles = [];
      [under, halvesEl, blade, flash].forEach(e => e && e.remove()); under = halvesEl = blade = flash = null; halves = [];
      scroller().style.visibility = 'visible';
    }

    async function heal(my) {
      bubbleSound(4); addScar();
      const S = scroller(); S.style.visibility = 'visible';
      anims.push(S.animate([{ opacity: 0, filter: 'blur(6px)' }, { opacity: 1, filter: 'blur(0)' }], { duration: dk.reduce ? 1 : 1000, easing: 'ease-out' }));
      anims.push(under.animate([{ opacity: 1 }, { opacity: 0 }], { duration: dk.reduce ? 1 : 1000, easing: 'ease-in', fill: 'forwards' }));
      await wait(dk.reduce ? 20 : 1050); if (my !== run) return;
      teardown();
      const fin = finish; finish = null; fin && fin();
    }

    return {
      play() {
        return new Promise(async res => {
          finish = res; const my = ++run;
          layers(); slashSound();
          const glow = under.querySelector('.dk-glow'), quote = under.querySelector('.dk-quote');
          if (dk.reduce) {
            under.style.visibility = 'visible'; if (quote) quote.style.opacity = .92; if (glow) glow.setAttribute('opacity', .8);
            scroller().style.visibility = 'hidden';
            await wait(2500); if (my !== run) return; return heal(my);
          }
          const BL = blade._BL;
          blade.style.opacity = 1;
          await Promise.all([...blade.children].map(l => l.animate([{ strokeDashoffset: BL }, { strokeDashoffset: 0 }], { duration: 140, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'forwards' }).finished));
          if (my !== run) return;
          const L = makeHalf(lowerClip), U = makeHalf(upperClip); halves = [L, U];
          under.style.visibility = 'visible'; scroller().style.visibility = 'hidden';
          anims.push(flash.animate([{ opacity: .75 }, { opacity: 0 }], { duration: 160, easing: 'ease-out' }));
          anims.push(halvesEl.animate([{ transform: 'translate(0,0)' }, { transform: 'translate(-7px,4px)' }, { transform: 'translate(6px,-5px)' }, { transform: 'translate(-4px,2px)' }, { transform: 'translate(3px,-1px)' }, { transform: 'translate(0,0)' }], { duration: 300 }));
          anims.push(L.animate([{ transform: 'none' }, { transform: 'translate(-.8%, .5%)' }], { duration: 90, fill: 'forwards' }));
          anims.push(U.animate([{ transform: 'none' }, { transform: 'translate(.8%, -.5%)' }], { duration: 90, fill: 'forwards' }));
          anims.push(blade.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 500, delay: 80, fill: 'forwards' }));
          bleed(L); bleed(U);
          await wait(1700); if (my !== run) return;
          rumble(6.2); bubbleSound(6); startBubbles();
          const fall = { duration: 1500, easing: 'cubic-bezier(.45,0,.8,.3)', fill: 'forwards' };
          anims.push(L.animate([{ transform: 'translate(-.8%, .5%)' }, { transform: 'translate(-3%, 2%) rotate(-1.5deg)', offset: .3 }, { transform: 'translate(-45%, 120%) rotate(-16deg)', opacity: .9 }], fall));
          anims.push(U.animate([{ transform: 'translate(.8%, -.5%)' }, { transform: 'translate(-9%, 16%) rotate(2deg)', offset: .35 }, { transform: 'translate(30%, 135%) rotate(24deg)', opacity: .9 }], { ...fall, delay: 80 }));
          if (glow) anims.push(glow.animate([{ opacity: 0 }, { opacity: 0, offset: .55 }, { opacity: 1 }, { opacity: .55 }], { duration: 2600, delay: 900, fill: 'forwards' }));
          if (quote && quote.textContent.trim()) anims.push(quote.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: .92, transform: 'none' }], { duration: 1200, delay: 1900, easing: 'ease-out', fill: 'forwards' }));
          await wait(1700); if (my !== run) return;
          halves.forEach(h => h.remove()); halves = [];
          await wait(3400); if (my !== run) return;
          heal(my);
        });
      },
      reset() { run++; teardown(); if (scar) { scar.remove(); scar = null; } const fin = finish; finish = null; fin && fin(); }
    };
  }
});
})();
