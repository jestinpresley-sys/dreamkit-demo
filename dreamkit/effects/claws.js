/* Claw scratches (Horror). Something claws through the page from behind, four strikes,
   then looks out through the tears. Then the page settles. */
DK.register('claws', {
  label: 'Claw scratches', genre: 'Horror',
  blurb: 'Claws tear through the page from behind, and something looks out.',
  options: [],
  create({ dk }) {
    dk.style('claws', `
      .dk-claws .shade{position:absolute;inset:0;opacity:0;background:radial-gradient(95% 80% at 50% 45%,rgba(40,20,10,0) 40%,rgba(20,8,4,.5) 85%,rgba(0,0,0,.8) 100%);mix-blend-mode:multiply}
      .dk-claws svg{position:absolute;inset:0;width:100%;height:100%}`);
    const f1 = n => n.toFixed(1), ease = x => x <= 0 ? 0 : x >= 1 ? 1 : 1 - (1 - x) ** 2.2;
    let A = null, svg = null, mids = {}, slits = [], loop = null, t0 = 0, anims = [], timers = [], finish = null, run = 0, k = 17;
    const r = () => (k = (k * 9301 + 49297) % 233280) / 233280;
    const later = (fn, ms) => timers.push(setTimeout(fn, ms));

    function slit(x0, y0, x1, y1, maxW, id) {
      const n = 46, dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len, nx = -uy, ny = ux, bend = (r() - .5) * len * .12;
      const C = [], L = [], R = [], lipOut = [], shadeOut = [];
      for (let i = 0; i <= n; i++) {
        const t = i / n, b = Math.sin(Math.PI * t) * bend, cx = x0 + dx * t + nx * b, cy = y0 + dy * t + ny * b;
        C.push([cx, cy]);
        const w = maxW * Math.sin(Math.PI * t) ** .7 * (.7 + .6 * r());
        const lx = cx + nx * w / 2 + (r() - .5) * 2, ly = cy + ny * w / 2 + (r() - .5) * 2, rx = cx - nx * w / 2 + (r() - .5) * 2, ry = cy - ny * w / 2 + (r() - .5) * 2;
        L.push([lx, ly]); R.push([rx, ry]);
        const lip = (2 + r() * 5) * Math.sin(Math.PI * t) * (maxW / 14);
        lipOut.push([lx + nx * lip, ly + ny * lip]); shadeOut.push([rx - nx * lip * .6, ry - ny * lip * .6]);
      }
      mids[id] = C[Math.round(n * .55)];
      const P = a => a.map(p => f1(p[0]) + ',' + f1(p[1])).join(' ');
      const line = 'M' + C.map(p => f1(p[0]) + ' ' + f1(p[1])).join(' L');
      const cum = [0]; for (let i = 1; i < C.length; i++) cum.push(cum[i - 1] + Math.hypot(C[i][0] - C[i - 1][0], C[i][1] - C[i - 1][1]));
      const total = cum[cum.length - 1] + 2;
      slits.push({ id, C, cum, total });
      const sc = Math.max(1.1, maxW / 7.5);
      return `<mask id="dkcm${id}" maskUnits="userSpaceOnUse"><path class="rip" data-id="${id}" d="${line}" stroke="#fff" stroke-width="${f1(maxW * 4)}" fill="none" stroke-dasharray="${f1(total)} ${f1(total)}" stroke-dashoffset="${f1(total)}"/></mask>
        <g mask="url(#dkcm${id})"><polygon points="${P([...L, ...[...R].reverse()])}" fill="url(#dkcVoid)"/><polygon points="${P([...R, ...[...shadeOut].reverse()])}" fill="#c4b5bd" opacity=".8"/><polygon points="${P([...L, ...[...lipOut].reverse()])}" fill="url(#dkcLip)" filter="url(#dkcLift)"/></g>
        <g class="talon" data-id="${id}" opacity="0"><g transform="scale(${f1(sc)})"><path d="M0 0 Q-16 -9 -48 -10 L-52 7 Q-20 3 0 0Z" fill="url(#dkcKeratin)"/><path d="M-2 -.6 Q-17 -8 -46 -8.5" stroke="#a8988a" stroke-width="1.1" fill="none" opacity=".55"/></g></g>`;
    }
    function clawSet(cx, cy, angle, length, spacing, width, count, idBase) {
      const a = angle * Math.PI / 180, ux = Math.cos(a), uy = Math.sin(a), nx = -uy, ny = ux; let s = '';
      for (let i = 0; i < count; i++) {
        const off = (i - (count - 1) / 2) * spacing, l = length * (.82 + .25 * r()) * (i === 0 || i === count - 1 ? .85 : 1);
        const sx = cx + nx * off - ux * l / 2 + (r() - .5) * 10, sy = cy + ny * off - uy * l / 2 + (r() - .5) * 10;
        s += slit(sx, sy, sx + ux * l, sy + uy * l, width * (.8 + .35 * r()), idBase + i);
      }
      return `<g class="set">${s}</g>`;
    }
    function build(W, H) {
      k = 17; mids = {}; slits = [];
      const sets = [clawSet(W * .76, H * .22, 64, H * .26, 22, 10, 3, 0), clawSet(W * .26, H * .48, 108, H * .38, 28, 15, 4, 10), clawSet(W * .62, H * .66, 78, H * .56, 36, 22, 4, 20), clawSet(W * .48, H * .5, 58, Math.hypot(W, H) * .95, 56, 34, 4, 30)];
      A.insertAdjacentHTML('beforeend', `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true"><defs>
        <radialGradient id="dkcVoid" cx="50%" cy="50%" r="60%"><stop offset="0" stop-color="#020101"/><stop offset=".75" stop-color="#0b0504"/><stop offset="1" stop-color="#261710"/></radialGradient>
        <linearGradient id="dkcLip" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fffaf6"/><stop offset="1" stop-color="#e3d6dc"/></linearGradient>
        <linearGradient id="dkcKeratin" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#3b322b"/><stop offset=".7" stop-color="#17110e"/><stop offset="1" stop-color="#0a0706"/></linearGradient>
        <filter id="dkcLift" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="1.5" dy="3" stdDeviation="2.2" flood-color="#1a0d16" flood-opacity=".6"/></filter>
        <filter id="dkcGlow" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="5"/></filter></defs>
        ${sets.join('')}<g class="chunks"></g>
        <g class="eyes" opacity="0">${[31, 32].map(i => { const [x, y] = mids[i]; return `<g mask="url(#dkcm${i})"><ellipse cx="${f1(x)}" cy="${f1(y)}" rx="18" ry="10" fill="#c9a83a" opacity=".4" filter="url(#dkcGlow)"/><g class="eye"><ellipse cx="${f1(x)}" cy="${f1(y)}" rx="10" ry="5.6" fill="#e2cb62"/><ellipse cx="${f1(x)}" cy="${f1(y)}" rx="2" ry="5.2" fill="#070302"/><circle cx="${f1(x - 3.2)}" cy="${f1(y - 2)}" r="1.2" fill="#fff8d8"/></g></g>`; }).join('')}</g></svg>`);
      svg = A.lastElementChild;
      slits.forEach(sl => { sl.rip = svg.querySelector(`.rip[data-id="${sl.id}"]`); sl.talon = svg.querySelector(`.talon[data-id="${sl.id}"]`); });
      return [...svg.querySelectorAll('.set')];
    }
    function pointAt(sl, q) {
      const target = q * sl.cum[sl.cum.length - 1]; let i = 1;
      while (i < sl.cum.length - 1 && sl.cum[i] < target) i++;
      const a = sl.C[i - 1], b = sl.C[i], seg = sl.cum[i] - sl.cum[i - 1] || 1, t = (target - sl.cum[i - 1]) / seg;
      return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI];
    }
    function step(now) {
      const el = (now - t0) / 1000;
      for (const sl of slits) {
        if (sl.start === undefined || el < sl.start) continue;
        const local = el - sl.start, punch = .1;
        if (local < punch) { const [x, y, a] = pointAt(sl, 0); sl.talon.setAttribute('opacity', 1); sl.talon.setAttribute('transform', `translate(${f1(x)} ${f1(y)}) rotate(${f1(a)}) scale(${f1(.4 + .6 * local / punch)})`); continue; }
        const q = ease((local - punch) / sl.dur);
        sl.rip.setAttribute('stroke-dashoffset', f1(sl.total * (1 - q)));
        if (q < 1) { const [x, y, a] = pointAt(sl, q); sl.talon.setAttribute('transform', `translate(${f1(x)} ${f1(y)}) rotate(${f1(a)})`); }
        else { const out = (local - punch - sl.dur) / .22, [x, y, a] = pointAt(sl, 1), rad = a * Math.PI / 180; sl.talon.setAttribute('transform', `translate(${f1(x + Math.cos(rad) * out * 40)} ${f1(y + Math.sin(rad) * out * 40)}) rotate(${f1(a)})`); sl.talon.setAttribute('opacity', Math.max(0, 1 - out).toFixed(2)); }
      }
      return el < 12;
    }
    function chunks(set, n, big) {
      const g = svg.querySelector('.chunks'), box = set.getBBox();
      for (let i = 0; i < n; i++) {
        const x = box.x + Math.random() * box.width, y = box.y + Math.random() * box.height, s = (big ? 8 : 3) + Math.random() * (big ? 20 : 7), m = 3 + Math.floor(Math.random() * 3), st = .45 + Math.random() * .9;
        let pts = ''; for (let j = 0; j < m; j++) { const a = j / m * 6.283 + Math.random() * 1.1, rr = s * (.25 + Math.random() * .9); pts += `${f1(x + Math.cos(a) * rr * st)},${f1(y + Math.sin(a) * rr / st)} `; }
        g.insertAdjacentHTML('beforeend', `<polygon points="${pts}" fill="${Math.random() < .6 ? '#fbf6f1' : '#e6dbe0'}" stroke="#bfb0b8" stroke-width=".6" filter="url(#dkcLift)"/>`);
        const el = g.lastElementChild; el.style.transformBox = 'fill-box'; el.style.transformOrigin = 'center';
        const vx = (Math.random() - .5) * (big ? 420 : 200), vy = -60 - Math.random() * (big ? 200 : 90), sc = big ? 1.6 + Math.random() * 1.8 : 1 + Math.random() * .6;
        anims.push(el.animate([{ transform: 'translate(0,0) rotate(0) scale(1)', opacity: 1 }, { transform: `translate(${f1(vx * .45)}px, ${f1(vy * .5)}px) rotate(${f1((Math.random() - .5) * 300)}deg) scale(${f1(sc * .8)})`, opacity: 1, offset: .35 }, { transform: `translate(${f1(vx)}px, ${f1(220 + Math.random() * 160)}px) rotate(${f1((Math.random() - .5) * 900)}deg) scale(${f1(sc)})`, opacity: 0 }], { duration: 900 + Math.random() * 700, easing: 'cubic-bezier(.25,.6,.55,1)', fill: 'forwards' }));
      }
    }
    /* sound */
    const au = () => dk.audio;
    function crackle(a, dur) { const rate = a.sampleRate, buf = a.createBuffer(1, Math.floor(rate * dur), rate), d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (Math.random() > .9 ? 1 : .3); const s = a.createBufferSource(); s.buffer = buf; return s; }
    function thud(vol) { const a = au(); if (!a) return; const t = a.currentTime, o = a.createOscillator(), g = a.createGain(); o.frequency.setValueAtTime(95, t); o.frequency.exponentialRampToValueAtTime(38, t + .18); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + .25); o.connect(g).connect(a.destination); o.start(t); o.stop(t + .26); }
    function tear(at, dur, vol) { const a = au(); if (!a) return; const t = a.currentTime + at, src = crackle(a, dur), bp = a.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = .9; bp.frequency.setValueAtTime(1400, t); bp.frequency.linearRampToValueAtTime(3600, t + dur); const g = a.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .03); g.gain.linearRampToValueAtTime(vol * .6, t + dur * .8); g.gain.linearRampToValueAtTime(0, t + dur); src.connect(bp).connect(g).connect(a.destination); src.start(t); }
    function growl(dur, vol) { const a = au(); if (!a) return; const t = a.currentTime, o = a.createOscillator(), lfo = a.createOscillator(), lg = a.createGain(), lp = a.createBiquadFilter(), g = a.createGain(); o.type = 'sawtooth'; o.frequency.value = 50; lfo.frequency.value = 11; lg.gain.value = 14; lfo.connect(lg).connect(o.frequency); lp.type = 'lowpass'; lp.frequency.setValueAtTime(220, t); lp.frequency.linearRampToValueAtTime(520, t + dur * .5); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + dur * .3); g.gain.linearRampToValueAtTime(0, t + dur); o.connect(lp).connect(g).connect(a.destination); o.start(t); lfo.start(t); o.stop(t + dur); lfo.stop(t + dur); }

    function attack(i, sets, at, dur, gap, shake, vol) {
      later(() => {
        const now = (performance.now() - t0) / 1000;
        slits.filter(sl => Math.floor(sl.id / 10) === i).forEach((sl, j) => { sl.start = now + j * gap; sl.dur = dur; });
        thud(vol * 1.4); tear(.1, dur + gap * 3, vol);
        later(() => chunks(sets[i], i === 3 ? 26 : 6 + i * 6, i >= 2), dur * 500);
        anims.push(...dk.shake([{ transform: 'none' }, { transform: `translate(${-shake}px,${shake * .6}px) rotate(${-shake / 20}deg)` }, { transform: `translate(${shake * .8}px,${-shake * .7}px) rotate(${shake / 24}deg)` }, { transform: `translate(${-shake * .4}px,${shake * .3}px)` }, { transform: 'none' }], { duration: 320 + shake * 12 }, [A]));
      }, at);
    }
    function cleanup() { timers.forEach(clearTimeout); timers = []; anims.forEach(a => a.cancel()); anims = []; if (loop) { loop.stop(); loop = null; } if (A) { A.remove(); A = null; } svg = null; slits = []; }
    return {
      play() {
        return new Promise(res => {
          finish = res; const my = ++run;
          A = dk.area('dk-claws'); A.innerHTML = '<div class="shade"></div>';
          const shade = A.firstElementChild, sets = build(A.clientWidth, A.clientHeight);
          const end = async hold => { await new Promise(r => later(r, hold)); if (my !== run) return; await dk.fadeOut([A], 1400); if (my !== run) return; cleanup(); const f = finish; finish = null; f && f(); };
          if (dk.reduce) { slits.forEach(sl => sl.rip.setAttribute('stroke-dashoffset', 0)); svg.querySelector('.eyes').setAttribute('opacity', 1); shade.style.opacity = .7; return end(3500); }
          t0 = performance.now(); loop = dk.loop(step);
          growl(1.5, .14);
          anims.push(...dk.shake([{ transform: 'none' }, { transform: 'translate(2px,-1px)' }, { transform: 'translate(-2px,2px)' }, { transform: 'translate(1px,1px)' }, { transform: 'none' }], { duration: 150, iterations: 5 }, [A]));
          anims.push(shade.animate([{ opacity: 0 }, { opacity: .5, offset: .4 }, { opacity: 1 }], { duration: 6500, easing: 'ease-in', fill: 'forwards' }));
          attack(0, sets, 800, .2, .035, 3, .25);
          attack(1, sets, 1800, .24, .04, 6, .35);
          later(() => growl(1, .22), 2500);
          attack(2, sets, 2900, .28, .045, 10, .45);
          later(() => growl(1.6, .35), 3800);
          attack(3, sets, 4300, .42, .06, 16, .6);
          later(() => {
            const eyes = svg.querySelector('.eyes'); eyes.setAttribute('opacity', 1);
            eyes.querySelectorAll('.eye').forEach(e => { e.style.transformBox = 'fill-box'; e.style.transformOrigin = 'center'; anims.push(e.animate([{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }], { duration: 600, easing: 'ease-out', fill: 'both' })); anims.push(e.animate([{ transform: 'scaleY(1)' }, { transform: 'scaleY(.05)' }, { transform: 'scaleY(1)' }], { duration: 220, delay: 1900 })); });
          }, 5600);
          end(9800);
        });
      },
      reset() { run++; cleanup(); const f = finish; finish = null; f && f(); }
    };
  }
});
