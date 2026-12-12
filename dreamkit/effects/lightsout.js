/* Lights out (Horror). The light flickers and dies; the reader reads on by a flashlight beam
   that follows their finger. The beam finds things written on the page, and a face in the corner.
   Two markers: goes dark at `after`, the lights come back at `until` (or after about 25 seconds).
   Options: scrawls = hidden lines separated by |, last one appears after the face. */
DK.register('lightsout', {
  label: 'Lights out', genre: 'Horror',
  blurb: 'The lights die; the reader reads on by flashlight and finds what was hiding in the dark.',
  options: [{ key: 'scrawls', label: 'Hidden writing (lines split by |, optional)', type: 'text' }, { key: 'until', label: 'Lights come back at (optional)', type: 'phrase' }],
  create({ spec, endMarker, dk }) {
    dk.font('https://fonts.googleapis.com/css2?family=Nothing+You+Could+Do&display=swap');
    dk.style('lightsout', `
      .dk-lo .secrets{position:absolute;inset:0;opacity:0}
      .dk-lo .scrawl{position:absolute;font:400 clamp(22px,6.4vw,34px)/1.05 'Nothing You Could Do',cursive;color:#5c0a0e;opacity:.85;white-space:nowrap}
      .dk-lo .secrets svg{position:absolute}
      .dk-lo .face{position:absolute;right:-26px;bottom:-54px;width:clamp(120px,34vw,180px);transform-origin:50% 100%}
      .dk-lo .tint{position:absolute;inset:0;opacity:0}
      .dk-lo .dark{position:absolute;inset:0;opacity:0;background:#000}
      .dk-lo .hint{position:absolute;left:0;right:0;bottom:16px;text-align:center;font:500 13px/1.4 Inter,sans-serif;color:#b9ad9e;opacity:0}`);
    const lines = (spec.scrawls || 'it was never the wind|behind the door|DON’T TURN AROUND|too late').split('|').map(s => s.trim()).filter(Boolean);
    const lastLine = lines.length > 1 ? lines.pop() : '';
    const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
    let A = null, loop = null, anims = [], timers = [], finish = null, run = 0, phase = 'idle';
    let beamOn = false, radius = 0, targetR = 0, bx = 0, by = 0, tx = 0, ty = 0, manual = false, t0 = 0, faceDone = false, faceLock = 0, dead = 0, firedAt = 0, releaseQueued = false;
    const later = (fn, ms) => timers.push(setTimeout(fn, ms));
    let dark, tint, secrets, face, late, hint;

    const au = () => dk.audio;
    function buzz(dur) { const a = au(); if (!a) return; const t = a.currentTime, o = a.createOscillator(), g = a.createGain(), lp = a.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = 120; lp.type = 'lowpass'; lp.frequency.value = 900; g.gain.setValueAtTime(0, t); for (let i = 0; i < 10; i++) g.gain.setValueAtTime(Math.random() < .55 ? .05 : 0, t + dur * i / 10); g.gain.setValueAtTime(0, t + dur); o.connect(lp).connect(g).connect(a.destination); o.start(t); o.stop(t + dur + .05); }
    function pop() { const a = au(); if (!a) return; const t = a.currentTime, n = dk.noise(.25), hp = a.createBiquadFilter(), g = a.createGain(); hp.type = 'highpass'; hp.frequency.value = 1500; g.gain.setValueAtTime(.5, t); g.gain.exponentialRampToValueAtTime(.001, t + .25); n.connect(hp).connect(g).connect(a.destination); n.start(t); }
    function click() { const a = au(); if (!a) return; const t = a.currentTime, n = dk.noise(.04), bp = a.createBiquadFilter(), g = a.createGain(); bp.type = 'bandpass'; bp.frequency.value = 2500; g.gain.setValueAtTime(.4, t); g.gain.exponentialRampToValueAtTime(.001, t + .04); n.connect(bp).connect(g).connect(a.destination); n.start(t); }
    let roomNode = null;
    function room() { const a = au(); if (!a) return; const t = a.currentTime, n = dk.noise(40), lp = a.createBiquadFilter(), g = a.createGain(); lp.type = 'lowpass'; lp.frequency.value = 180; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.12, t + 2); n.connect(lp).connect(g).connect(a.destination); n.start(t); roomNode = { n, g, a }; }
    function roomStop() { if (!roomNode) return; const { n, g, a } = roomNode; roomNode = null; try { const t = a.currentTime; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + .8); n.stop(t + .9); } catch (e) { } }
    function sting() { const a = au(); if (!a) return; const t = a.currentTime; [233.1, 246.9, 349.2, 493.9, 523.3].forEach(fq => { const o = a.createOscillator(), g = a.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(fq, t); o.frequency.linearRampToValueAtTime(fq * 1.03, t + 1.2); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.07, t + .015); g.gain.exponentialRampToValueAtTime(.001, t + 1.5); o.connect(g).connect(a.destination); o.start(t); o.stop(t + 1.6); }); }

    const autoPath = (el, W, H) => [W * (.44 + .3 * Math.sin(el * .62) * Math.cos(el * .23)), H * (.36 + .3 * Math.sin(el * .41 + 1.9))];
    function step(now) {
      if (!A) return false;
      const el = (now - t0) / 1000, W = A.clientWidth, H = A.clientHeight;
      if (!manual) {
        const s = el - 1.8; let p;
        if (s < 6.2) p = autoPath(s, W, H);
        else { const k = Math.min(1, (s - 6.2) / 1.4), a = autoPath(6.2, W, H), b = [W - 70, H - 95], e = k * k * (3 - 2 * k); p = [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e]; }
        tx = p[0]; ty = p[1];
      }
      bx += (tx - bx) * .12; by += (ty - by) * .12;
      const shake = Math.sin(el * 13) * 1.4 + Math.sin(el * 7.3) * 1.1, flick = dead > now ? 0 : (Math.random() < .03 ? .75 : 1);
      radius += (targetR * flick - radius) * .25;
      const x = bx + shake, y = by + shake * .6, R = Math.max(0, radius);
      dark.style.background = `radial-gradient(circle at ${x.toFixed(1)}px ${y.toFixed(1)}px, rgba(0,0,0,0) 0, rgba(0,0,0,0) ${(R * .5).toFixed(1)}px, rgba(0,0,0,.7) ${(R * .82).toFixed(1)}px, rgba(0,0,0,.97) ${R.toFixed(1)}px, #000 ${(R * 1.25 + 1).toFixed(1)}px)`;
      tint.style.background = `radial-gradient(circle at ${x.toFixed(1)}px ${y.toFixed(1)}px, rgba(255,236,190,.05) 0, rgba(247,214,150,.18) ${(R * .45).toFixed(1)}px, rgba(190,130,60,.4) ${R.toFixed(1)}px)`;
      if (beamOn && !faceDone) {
        const fr = face.getBoundingClientRect(), sr = A.getBoundingClientRect(), fx = fr.left - sr.left + fr.width / 2, fy = fr.top - sr.top + fr.height * .45;
        if (Math.hypot(x - fx, y - fy) < R * .7) { faceLock += 1 / 60; if (faceLock > .35) lunge(); } else faceLock = 0;
      }
    }
    function lunge() {
      faceDone = true; sting();
      anims.push(face.animate([{ transform: 'translate(0,0) scale(1)' }, { transform: 'translate(-40%,-30%) scale(2.1)', offset: .25 }, { transform: 'translate(-44%,-34%) scale(2.25)' }], { duration: 260, easing: 'cubic-bezier(.2,.9,.3,1)', fill: 'forwards' }));
      anims.push(...dk.shake([{ transform: 'none' }, { transform: 'translate(-6px,4px)' }, { transform: 'translate(5px,-3px)' }, { transform: 'none' }], { duration: 240 }, [A]));
      later(() => { dead = performance.now() + 900; buzz(.6); }, 260);
      later(() => { face.style.visibility = 'hidden'; if (late) late.style.opacity = .9; click(); }, 800);
    }
    const follow = e => { if (phase !== 'dark' || !A) return; const r = A.getBoundingClientRect(); if (e.clientY < r.top || e.clientY > r.bottom) return; manual = true; tx = e.clientX - r.left; ty = e.clientY - r.top; };
    const passedEnd = () => !endMarker || endMarker.getBoundingClientRect().bottom <= innerHeight * .65;

    function lightsOn() {
      if (phase !== 'dark') return;
      phase = 'ending'; releaseQueued = false;
      timers.forEach(clearTimeout); timers = [];
      buzz(.5); roomStop();
      const my = run;
      // a stutter, then the light comes back
      const fl = dark.animate([{ opacity: 1 }, { opacity: .2 }, { opacity: 1 }, { opacity: .1 }, { opacity: .8 }, { opacity: 0 }], { duration: dk.reduce ? 1 : 700, easing: 'steps(1,end)', fill: 'forwards' });
      anims.push(fl);
      setTimeout(async () => { if (my !== run) return; await dk.fadeOut([A], 500); if (my !== run) return; cleanup(); phase = 'idle'; const f = finish; finish = null; f && f(); }, dk.reduce ? 10 : 700);
    }
    function cleanup() {
      timers.forEach(clearTimeout); timers = []; anims.forEach(a => a.cancel()); anims = [];
      if (loop) { loop.stop(); loop = null; } roomStop();
      removeEventListener('pointermove', follow); removeEventListener('pointerdown', follow);
      if (A) { A.remove(); A = null; }
      beamOn = false; radius = targetR = 0; manual = false; faceDone = false; faceLock = 0; dead = 0; releaseQueued = false;
    }
    return {
      play() {
        return new Promise(res => {
          finish = res; run++; phase = 'dark'; firedAt = performance.now();
          A = dk.area('dk-lo');
          const spots = [['6%', '9%', -7, ''], ['48%', '30%', 9, ''], ['8%', '62%', -4, 'font-size:clamp(28px,8vw,48px)']];
          A.innerHTML = `<div class="secrets">${lines.slice(0, 3).map((l, i) => `<div class="scrawl" style="left:${spots[i][0]};top:${spots[i][1]};transform:rotate(${spots[i][2]}deg);${spots[i][3]}">${esc(l)}</div>`).join('')}
            ${lastLine ? `<div class="scrawl late" style="left:30%;top:80%;transform:rotate(5deg);opacity:0">${esc(lastLine)}</div>` : ''}
            <svg viewBox="0 0 80 60" style="left:72%;top:6%;width:70px"><g stroke="#5c0a0e" stroke-width="3" stroke-linecap="round" opacity=".8"><path d="M8 6 L10 52"/><path d="M20 4 L21 54"/><path d="M32 6 L31 50"/><path d="M44 5 L46 53"/><path d="M2 40 L56 16"/></g></svg>
            <svg viewBox="0 0 120 140" style="left:62%;top:46%;width:96px;transform:rotate(18deg)"><g fill="#4d080b" opacity=".55"><ellipse cx="60" cy="92" rx="30" ry="34"/><rect x="26" y="14" width="13" height="62" rx="6.5" transform="rotate(-12 32 45)"/><rect x="44" y="4" width="13" height="66" rx="6.5" transform="rotate(-3 50 37)"/><rect x="62" y="6" width="13" height="64" rx="6.5" transform="rotate(5 68 38)"/><rect x="80" y="20" width="12" height="56" rx="6" transform="rotate(14 86 48)"/><rect x="88" y="70" width="12" height="40" rx="6" transform="rotate(48 94 90)"/></g></svg>
            <svg class="face" viewBox="0 0 160 220"><defs><radialGradient id="dkloSkin" cx="48%" cy="38%" r="62%"><stop offset="0" stop-color="#c9c6b8"/><stop offset=".55" stop-color="#8f8b7d"/><stop offset=".85" stop-color="#4a463d"/><stop offset="1" stop-color="#1c1a16"/></radialGradient>
              <radialGradient id="dkloSocket" cx="50%" cy="45%" r="55%"><stop offset="0" stop-color="#000"/><stop offset=".6" stop-color="#0d0b09"/><stop offset="1" stop-color="#5a564b" stop-opacity="0"/></radialGradient>
              <radialGradient id="dkloMouth" cx="50%" cy="40%" r="60%"><stop offset="0" stop-color="#000"/><stop offset=".7" stop-color="#120c0a"/><stop offset="1" stop-color="#3d3830" stop-opacity="0"/></radialGradient>
              <filter id="dkloSoft"><feGaussianBlur stdDeviation=".9"/></filter>
              <clipPath id="dkloHead"><path d="M80 8 C112 8 132 40 132 92 C132 140 116 196 80 212 C44 196 28 140 28 92 C28 40 48 8 80 8Z"/></clipPath></defs>
              <g filter="url(#dkloSoft)"><path d="M80 8 C112 8 132 40 132 92 C132 140 116 196 80 212 C44 196 28 140 28 92 C28 40 48 8 80 8Z" fill="url(#dkloSkin)"/>
              <g clip-path="url(#dkloHead)"><ellipse cx="44" cy="128" rx="16" ry="30" fill="#1c1a16" opacity=".45"/><ellipse cx="116" cy="128" rx="16" ry="30" fill="#1c1a16" opacity=".45"/>
              <ellipse cx="57" cy="88" rx="19" ry="17" fill="url(#dkloSocket)"/><ellipse cx="103" cy="90" rx="19" ry="16" fill="url(#dkloSocket)"/>
              <circle cx="59" cy="90" r="1.3" fill="#e8e2c8"/><circle cx="101" cy="92" r="1" fill="#e8e2c8" opacity=".7"/>
              <path d="M74 120 Q76 132 71 140 M86 120 Q84 132 89 140" stroke="#2a2620" stroke-width="1.6" fill="none" opacity=".8"/>
              <path d="M64 164 Q80 158 96 164 Q92 196 80 198 Q68 196 64 164Z" fill="url(#dkloMouth)"/>
              <path d="M28 20 Q40 60 34 120 M40 8 Q52 70 46 150 M56 4 Q62 50 52 96 M118 10 Q110 70 120 150 M130 24 Q124 80 128 130 M100 4 Q96 40 106 70" stroke="#0b0907" stroke-width="3.2" fill="none" stroke-linecap="round"/></g></g></svg>
          </div><div class="tint"></div><div class="dark"></div><div class="hint">Drag your finger to move the light</div>`;
          secrets = A.querySelector('.secrets'); tint = A.querySelector('.tint'); dark = A.querySelector('.dark'); face = A.querySelector('.face'); late = A.querySelector('.late'); hint = A.querySelector('.hint');
          bx = tx = A.clientWidth / 2; by = ty = A.clientHeight * .45;
          addEventListener('pointermove', follow); addEventListener('pointerdown', follow);
          t0 = performance.now();
          if (dk.reduce) {
            dark.style.opacity = 1; tint.style.opacity = 1; secrets.style.opacity = 1;
            beamOn = true; targetR = radius = Math.min(A.clientWidth, A.clientHeight) * .3; hint.style.opacity = 1;
          } else {
            buzz(.9);
            anims.push(dark.animate([{ opacity: 0 }, { opacity: .85 }, { opacity: .1 }, { opacity: .95 }, { opacity: .3 }, { opacity: 1 }, { opacity: .5 }, { opacity: 1 }], { duration: 1000, easing: 'steps(1, end)', fill: 'forwards' }));
            later(() => { dark.style.opacity = 1; pop(); room(); secrets.style.opacity = 1; tint.style.opacity = 1; }, 1000);
            later(() => { click(); beamOn = true; targetR = Math.min(A.clientWidth, A.clientHeight) * .3; anims.push(hint.animate([{ opacity: 0 }, { opacity: 1, offset: .15 }, { opacity: 1, offset: .75 }, { opacity: 0 }], { duration: 4000, fill: 'forwards' })); }, 1800);
          }
          loop = dk.loop(step);
          // stays dark long enough to find the face, then waits for the `until` line (or 25 s)
          later(() => { if (releaseQueued || (endMarker && passedEnd())) lightsOn(); }, 11500);
          later(lightsOn, 25000);
        });
      },
      release() {
        if (phase !== 'dark') return;
        if (!dk.reduce && performance.now() - firedAt < 11000) { releaseQueued = true; return; }
        lightsOn();
      },
      reset() { run++; cleanup(); phase = 'idle'; const f = finish; finish = null; f && f(); }
    };
  }
});
