/* Eyes in the dark (Horror). Two markers: opens at `after`, closes at `until`.
   Options: color = crimson | mixed */
DK.register('eyes', {
  label: 'Eyes in the dark', genre: 'Horror',
  blurb: 'The page goes dark and eyes open in the margins, following the reader.',
  options: [{ key: 'color', label: 'Eye colour', values: ['crimson', 'mixed'] }, { key: 'until', label: 'Close the eyes at (optional)', type: 'phrase' }],
  create({ spec, endMarker, dk }) {
    dk.style('eyes', `
      .dk-eyes-dim{position:fixed;inset:0;z-index:5;pointer-events:none;opacity:0}
      svg.dk-eyes{position:fixed;inset:0;z-index:6;width:100%;height:100%;pointer-events:none}`);
    const KIND_SETS = {
      crimson: [
        { glow: '#ff2a3a', iris: '#c3121f', pupil: 'slit', sclera: null },
        { glow: '#e8dcd2', iris: '#b0101c', pupil: 'round', sclera: '#e4dcd2' },
        { glow: '#b3141c', iris: '#9e1018', pupil: 'round', sclera: null }],
      mixed: [
        { glow: '#f2c14e', iris: '#d89b18', pupil: 'slit', sclera: null },
        { glow: '#e8e4da', iris: '#7aa6b8', pupil: 'round', sclera: '#e4e0d6' },
        { glow: '#ff2a3a', iris: '#c3121f', pupil: 'slit', sclera: null }]
    };
    const KINDS = KIND_SETS[spec.color] || KIND_SETS.crimson;
    const f1 = n => n.toFixed(1), clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
    const POOL = 'radial-gradient(70% 44% at 50% 46%, rgba(6,0,2,0) 0%, rgba(6,0,2,.3) 48%, rgba(6,0,2,.9) 84%, #060002 100%)';
    const POOL_TIGHT = 'radial-gradient(56% 34% at 50% 46%, rgba(6,0,2,.12) 0%, rgba(6,0,2,.66) 55%, #060002 100%)';
    let dim = null, svg = null, eyes = [], giant = null, loop = null, timers = [], anims = [], drone = null;
    let t0 = 0, last = 0, tx = 0, ty = 0, gx = 0, gy = 0, lastPointer = -10, scrollShift = 0, lastScroll = 0, stare = 0, allBlink = -10, closing = 0;
    let firedAt = 0, releaseQueued = false, phase = 'idle', finish = null, k = 7;
    const r = () => (k = (k * 9301 + 49297) % 233280) / 233280;
    const later = (fn, ms) => timers.push(setTimeout(fn, ms));

    function eyePair(id, x, y, a, kind, tilt, cls = 'pair') {
      const K = KINDS[kind], gap = a * 3.1;
      let s = `<g transform="translate(${f1(x)} ${f1(y)}) rotate(${f1(tilt)})" class="${cls}" opacity="0">`;
      [-1, 1].forEach((side, j) => {
        const ex = side * gap / 2, eid = `${id}-${j}`, almond = `M${-a} 0 Q0 ${-a * 1.05} ${a} 0 Q0 ${a * 1.05} ${-a} 0Z`;
        s += `<g transform="translate(${f1(ex)} 0)"><ellipse rx="${f1(a * 2.6)}" ry="${f1(a * 1.7)}" fill="url(#dkHalo${kind})"/>
          <clipPath id="dkc${eid}"><path class="lid" d="${almond}"/></clipPath>
          <g clip-path="url(#dkc${eid})"><path d="${almond}" fill="${K.sclera || K.glow}"/>
            <g class="pupil">${K.sclera ? `<circle r="${f1(a * .5)}" fill="${K.iris}"/>` : ''}
              ${K.pupil === 'slit' ? `<ellipse rx="${f1(a * .16)}" ry="${f1(a * .9)}" fill="#120203"/>` : `<circle r="${f1(a * (K.sclera ? .24 : .34))}" fill="#120203"/>`}
              <circle cx="${f1(-a * .18)}" cy="${f1(-a * .2)}" r="${f1(Math.max(.8, a * .1))}" fill="#fff" opacity=".8"/></g></g></g>`;
      });
      return s + '</g>';
    }
    function setLids(e, o) { e.lids.forEach(l => l.setAttribute('transform', `scale(1 ${Math.max(.02, o).toFixed(3)})`)); }
    function build(W, H) {
      k = 7;
      const top = 60, bot = H - 66, span = bot - top, spots = [[W * .5, top + span * .2, Math.min(17, W * .045)]];
      for (let i = 0; i < 6; i++) spots.push([i % 2 ? W * (.86 + r() * .1) : W * (.04 + r() * .1), top + span * (.08 + r() * .84), 9 + r() * 6]);
      for (let i = 0; i < 12; i++) spots.push([r() < .5 ? W * (.02 + r() * .13) : W * (.85 + r() * .13), top + span * (.03 + r() * .94), 6 + r() * 9]);
      for (let i = 0; i < 10; i++) spots.push([W * (.1 + r() * .8), r() < .5 ? top + span * (.01 + r() * .1) : top + span * (.86 + r() * .13), 6 + r() * 8]);
      const body = spots.map((p, i) => eyePair(i, p[0], p[1], p[2], i === 0 ? 0 : i < 7 ? (i % 2 ? 0 : 2) : Math.floor(r() * 3), i === 0 ? 0 : (r() - .5) * 16)).join('');
      document.body.insertAdjacentHTML('beforeend', `<svg class="dk-eyes" viewBox="0 0 ${W} ${H}" aria-hidden="true"><defs>${KINDS.map((K, i) => `<radialGradient id="dkHalo${i}"><stop offset="0" stop-color="${K.glow}" stop-opacity=".42"/><stop offset=".5" stop-color="${K.glow}" stop-opacity=".1"/><stop offset="1" stop-color="${K.glow}" stop-opacity="0"/></radialGradient>`).join('')}
        <filter id="dkHaze" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="4"/></filter></defs>
        <g class="giant" opacity="0" filter="url(#dkHaze)" style="mix-blend-mode:screen">${eyePair('g', W / 2, top + span * .46, Math.min(W, span) * .15, 0, 0, 'giantpair')}</g>
        <g>${body}</g></svg>`);
      svg = document.body.lastElementChild;
      svg.querySelector('.giantpair').setAttribute('opacity', 1);
      eyes = [...svg.querySelectorAll('.pair')].map((g, i) => ({ g, x: spots[i][0], y: spots[i][1], a: spots[i][2], open: 0, opening: false, lids: [...g.querySelectorAll('.lid')], pupils: [...g.querySelectorAll('.pupil')], nextBlink: 2 + r() * 4, phase: r() * 6 }));
      const gg = svg.querySelector('.giant');
      giant = { g: gg, x: W / 2, y: top + span * .46, a: Math.min(W, span) * .15, open: 0, opening: false, lids: [...gg.querySelectorAll('.lid')], pupils: [...gg.querySelectorAll('.pupil')], blinkAt: 1e9 };
      setLids(giant, 0);
    }
    function draw(now) {
      const el = (now - t0) / 1000, W = innerWidth, H = innerHeight;
      const dt = Math.max(0, Math.min(.05, (now - last) / 1000)); last = Math.max(last, now);
      if (el - lastPointer > 1.8) { tx = W * (.5 + .22 * Math.sin(el * .7)); ty = H * (.42 + .12 * Math.sin(el * .45 + 1)); }
      gx += (tx - gx) * .1; gy += (ty - gy) * .1; scrollShift *= .92;
      if (closing) closing = Math.min(1, closing + dt / 1.1);
      const shut = 1 - closing;
      eyes.forEach(e => {
        if (!e.opening) return;
        e.open = Math.min(1, e.open + dt * 1.5);
        let o = e.open * shut;
        const sb = el - e.nextBlink;
        if (sb > 0 && sb < .18) o *= Math.abs(sb - .09) / .09; else if (sb >= .18) e.nextBlink = el + 2.5 + Math.random() * 5;
        const ab = el - allBlink; if (ab > 0 && ab < .3) o *= Math.abs(ab - .15) / .15;
        setLids(e, o);
        e.g.setAttribute('transform', `translate(${f1(e.x)} ${f1(e.y + scrollShift * (e.a / 12))}) rotate(${f1(Math.sin(e.phase) * 8)})`);
        const dx = gx - e.x, dy = gy - e.y, d = Math.hypot(dx, dy) || 1, m = e.a * .42 * (1 - stare);
        e.pupils.forEach(p => p.setAttribute('transform', `translate(${f1(dx / d * m)} ${f1(dy / d * m * .7)}) scale(${(1 + stare * .45).toFixed(2)})`));
      });
      if (giant && giant.opening) {
        giant.open = Math.min(1, giant.open + dt * .7);
        let o = giant.open * shut; const gb = el - giant.blinkAt; if (gb > 0 && gb < .4) o *= Math.abs(gb - .2) / .2;
        setLids(giant, o);
        const dx = gx - giant.x, dy = gy - giant.y, d = Math.hypot(dx, dy) || 1;
        giant.pupils.forEach(p => p.setAttribute('transform', `translate(${f1(dx / d * giant.a * .3)} ${f1(dy / d * giant.a * .2)})`));
      }
    }
    /* sound */
    function blinkSound() {
      const A = dk.audio; if (!A) return;
      const t = A.currentTime, n = dk.noise(.05), bp = A.createBiquadFilter(), g = A.createGain();
      bp.type = 'bandpass'; bp.frequency.value = 1800 + Math.random() * 1500; bp.Q.value = 3;
      g.gain.setValueAtTime(.1, t); g.gain.exponentialRampToValueAtTime(.001, t + .05);
      n.connect(bp).connect(g).connect(A.destination); n.start(t);
    }
    function droneStart() {
      const A = dk.audio; if (!A) return null;
      const t = A.currentTime, g = A.createGain(), lp = A.createBiquadFilter();
      lp.type = 'lowpass'; lp.frequency.setValueAtTime(140, t); lp.frequency.linearRampToValueAtTime(420, t + 40);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.12, t + 3);
      lp.connect(g).connect(A.destination);
      const oscs = [49, 51.9, 73.4, 98.7].map(fq => { const o = A.createOscillator(); o.type = 'sawtooth'; o.frequency.value = fq; const og = A.createGain(); og.gain.value = .22; o.connect(og).connect(lp); o.start(t); return o; });
      return { g, oscs, A };
    }
    function droneStop(fade) {
      if (!drone) return; const { g, oscs, A } = drone; drone = null;
      try { const t = A.currentTime; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + fade); oscs.forEach(o => o.stop(t + fade + .05)); } catch (e) { }
    }
    function sting() {
      const A = dk.audio; if (!A) return;
      const t = A.currentTime;
      [146.8, 155.6, 220, 311.1].forEach(fq => { const o = A.createOscillator(), g = A.createGain(); o.type = 'sawtooth'; o.frequency.value = fq; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.05, t + 1.2); g.gain.linearRampToValueAtTime(0, t + 3); o.connect(g).connect(A.destination); o.start(t); o.stop(t + 3.1); });
    }

    const onPointer = e => { if (phase !== 'playing' || stare > 0) return; tx = e.clientX; ty = e.clientY; lastPointer = (performance.now() - t0) / 1000; };
    const onScroll = () => {
      const d = dk.scroller.scrollTop - lastScroll; lastScroll = dk.scroller.scrollTop;
      if (phase !== 'playing') return;
      scrollShift = Math.max(-40, Math.min(40, scrollShift - d * .8));
      if (stare === 0) { ty = clamp(ty + d * .6, 0, innerHeight); lastPointer = (performance.now() - t0) / 1000; }
    };
    const passedEnd = () => !endMarker || endMarker.getBoundingClientRect().bottom <= innerHeight * .65;

    function wake(list, gap) { list.forEach((e, i) => later(() => { if (phase !== 'playing') return; e.opening = true; e.g.setAttribute('opacity', 1); blinkSound(); }, i * gap)); }

    function close() {
      if (phase !== 'playing') return;
      phase = 'closing'; releaseQueued = false;
      timers.forEach(clearTimeout); timers = [];
      closing = .001; droneStop(1.2);
      const from = getComputedStyle(dim).opacity;
      anims.forEach(a => a.cancel()); anims = [];
      dim.style.opacity = 0;
      anims.push(dim.animate([{ opacity: from, background: POOL_TIGHT }, { opacity: 0, background: POOL }], { duration: dk.reduce ? 1 : 1500, easing: 'ease-out' }));
      setTimeout(() => { if (phase !== 'closing') return; cleanup(); phase = 'idle'; const f = finish; finish = null; f && f(); }, dk.reduce ? 10 : 1500);
    }
    function cleanup() {
      timers.forEach(clearTimeout); timers = []; anims.forEach(a => a.cancel()); anims = [];
      if (loop) { loop.stop(); loop = null; }
      if (svg) { svg.remove(); svg = null; }
      if (dim) { dim.remove(); dim = null; }
      droneStop(.2);
      removeEventListener('pointermove', onPointer); dk.scroller.removeEventListener('scroll', onScroll);
      eyes = []; giant = null; stare = 0; allBlink = -10; lastPointer = -10; scrollShift = 0; closing = 0; releaseQueued = false;
    }

    return {
      play() {
        return new Promise(res => {
          finish = res; phase = 'playing'; firedAt = performance.now();
          dim = document.createElement('div'); dim.className = 'dk-eyes-dim'; dim.style.background = POOL; document.body.appendChild(dim);
          build(innerWidth, innerHeight);
          gx = tx = innerWidth / 2; gy = ty = innerHeight * .42; t0 = last = performance.now(); lastScroll = dk.scroller.scrollTop;
          addEventListener('pointermove', onPointer); dk.scroller.addEventListener('scroll', onScroll, { passive: true });
          loop = dk.loop(draw);
          if (dk.reduce) { dim.style.opacity = 1; eyes.forEach(e => { e.opening = true; e.open = 1; e.g.setAttribute('opacity', 1); }); later(() => passedEnd() && close(), 3000); return; }
          drone = droneStart();
          anims.push(dim.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 1600, easing: 'ease-in', fill: 'forwards' }));
          later(() => wake(eyes.slice(0, 1), 0), 700);
          later(() => wake(eyes.slice(1, 7), 380), 2000);
          later(() => wake(eyes.slice(7, 19), 150), 4200);
          later(() => wake(eyes.slice(19), 90), 5800);
          later(() => { const s0 = performance.now(); const ramp = () => { stare = clamp((performance.now() - s0) / 500); if (stare < 1 && phase === 'playing') requestAnimationFrame(ramp); }; ramp(); tx = innerWidth / 2; ty = innerHeight / 2; lastPointer = (performance.now() - t0) / 1000 + 20; }, 7400);
          later(() => { allBlink = (performance.now() - t0) / 1000; blinkSound(); }, 8300);
          later(() => { sting(); giant.opening = true; giant.g.setAttribute('opacity', .5); giant.blinkAt = (performance.now() - t0) / 1000 + 2.6; anims.push(dim.animate([{ background: POOL }, { background: POOL_TIGHT }], { duration: 2000, fill: 'forwards' })); }, 9000);
          // stays at least ~12 s, then closes once the reader has reached the `until` line
          later(() => { if (releaseQueued || passedEnd()) close(); }, 12000);
        });
      },
      release() {
        if (phase !== 'playing') return;
        if (!dk.reduce && performance.now() - firedAt < 11800) { releaseQueued = true; return; }
        close();
      },
      reset() { cleanup(); phase = 'idle'; const f = finish; finish = null; f && f(); }
    };
  }
});
