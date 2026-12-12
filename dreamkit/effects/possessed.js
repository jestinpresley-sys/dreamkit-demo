/* Possessed text (Horror). The letters on screen start to twitch, tear loose, swarm, and spell
   a warning; then every word rewrites itself. Runs on a frozen copy of the page, so the real
   text is untouched and comes back when it ends.
   Options: message = the warning, chant = the words the page rewrites itself into. */
DK.register('possessed', {
  label: 'Possessed text', genre: 'Horror',
  blurb: 'The letters come alive, swarm into a warning, and the page rewrites itself.',
  options: [{ key: 'message', label: 'Warning (optional)', type: 'text' }, { key: 'chant', label: 'Words the page turns into (optional)', type: 'text' }],
  create({ spec, dk }) {
    dk.font('https://fonts.googleapis.com/css2?family=EB+Garamond:wght@700&display=swap');
    dk.style('possessed', `
      .dk-pos .w{white-space:nowrap}
      .dk-pos .c{display:inline-block;transition:color 1.2s ease,text-shadow 1.2s ease}
      .dk-pos.ink .c{color:#3b0a0d}
      .dk-pos .c.gone{visibility:hidden}
      .dk-pos .c.red{color:#7a0b12;text-shadow:0 0 6px rgba(140,10,20,.35)}
      .dk-pos-shade{position:absolute;inset:0;opacity:0;background:radial-gradient(95% 80% at 50% 45%,rgba(40,10,6,0) 35%,rgba(30,4,4,.5) 80%,rgba(5,0,0,.85) 100%);mix-blend-mode:multiply}
      .dk-pos-swarm{position:absolute;inset:0}
      .dk-pos-swarm .fly{position:absolute;left:0;top:0;font:400 16px/1 Lora,Georgia,serif;color:#3b0a0d;will-change:transform;transform-origin:0 0}
      .dk-pos-swarm .fly.set{color:#7a0b12;font-family:'EB Garamond',Georgia,serif;font-weight:700;text-shadow:0 0 14px rgba(160,10,20,.55)}
      .dk-pos-measure{position:absolute;left:0;right:0;top:36%;text-align:center;visibility:hidden;padding:0 12px;font:700 clamp(40px,12vw,80px)/1.05 'EB Garamond',Georgia,serif;letter-spacing:.04em}
      .dk-pos-flash{position:absolute;inset:0;background:#5a0006;opacity:0;mix-blend-mode:multiply}`);
    const WARNING = (spec.message || 'STOP READING').toUpperCase().slice(0, 22);
    const CHANT = (spec.chant || 'let me out').split(/\s+/).filter(Boolean);
    const rand = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
    let sheet = null, A = null, anims = [], timers = [], finish = null, run = 0, prevOverflow = '';
    const later = (fn, ms) => timers.push(setTimeout(fn, ms));

    function wrapLetters(p) {
      const walker = document.createTreeWalker(p, NodeFilter.SHOW_TEXT), nodes = [];
      let n; while ((n = walker.nextNode())) nodes.push(n);
      nodes.forEach(t => {
        const frag = document.createDocumentFragment();
        t.nodeValue.split(/(\s+)/).forEach(part => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
          const w = document.createElement('span'); w.className = 'w';
          for (const ch of part) { const c = document.createElement('span'); c.className = 'c'; c.textContent = ch; w.appendChild(c); }
          frag.appendChild(w);
        });
        t.replaceWith(frag);
      });
    }
    const inView = el => { const r = el.getBoundingClientRect(), a = A.getBoundingClientRect(); return r.bottom > a.top + 4 && r.top < a.bottom - 4; };
    function twitch(c, s, flip) {
      const frames = []; for (let i = 0; i < 6; i++) frames.push({ transform: `translate(${rand(-s, s).toFixed(1)}px, ${rand(-s, s).toFixed(1)}px) rotate(${(flip ? 180 : 0) + rand(-s * 5, s * 5)}deg)` });
      anims.push(c.animate(frames, { duration: rand(380, 900), iterations: Infinity, easing: 'steps(1, end)', direction: 'alternate' }));
    }
    /* sound */
    const au = () => dk.audio;
    function whisper(dur, vol) { const a = au(); if (!a) return; const t = a.currentTime; [700, 1200, 2400].forEach((fq, i) => { const src = dk.noise(dur), bp = a.createBiquadFilter(), g = a.createGain(); bp.type = 'bandpass'; bp.Q.value = 6; bp.frequency.setValueAtTime(fq, t); for (let j = 0; j < dur * 6; j++) bp.frequency.setValueAtTime(fq * rand(.7, 1.4), t + j / 6); g.gain.setValueAtTime(0, t); for (let j = 0; j < dur * 9; j++) g.gain.setValueAtTime(vol * Math.random() * (1 - i * .25), t + j / 9); g.gain.setValueAtTime(0, t + dur); src.connect(bp).connect(g).connect(a.destination); src.start(t); }); }
    function ticks(dur, rate) { const a = au(); if (!a) return; for (let i = 0; i < dur * rate; i++) { const t = a.currentTime + i / rate + Math.random() * .03, o = a.createOscillator(), g = a.createGain(); o.type = 'square'; o.frequency.value = rand(1800, 4200); g.gain.setValueAtTime(.025, t); g.gain.exponentialRampToValueAtTime(.0005, t + .015); o.connect(g).connect(a.destination); o.start(t); o.stop(t + .02); } }
    function drone(dur, vol) { const a = au(); if (!a) return; const t = a.currentTime, g = a.createGain(), lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(150, t); lp.frequency.linearRampToValueAtTime(600, t + dur * .8); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + dur * .7); g.gain.linearRampToValueAtTime(0, t + dur); lp.connect(g).connect(a.destination); [55, 58.3, 82.4, 110.5].forEach(fq => { const o = a.createOscillator(); o.type = 'sawtooth'; o.frequency.value = fq; const og = a.createGain(); og.gain.value = .22; o.connect(og).connect(lp); o.start(t); o.stop(t + dur); }); }
    function sting() { const a = au(); if (!a) return; const t = a.currentTime; [311.1, 329.6, 466.2, 659.3, 698.5].forEach(fq => { const o = a.createOscillator(), g = a.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(fq, t); o.frequency.linearRampToValueAtTime(fq * .97, t + 1.6); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.05, t + .02); g.gain.exponentialRampToValueAtTime(.001, t + 1.8); o.connect(g).connect(a.destination); o.start(t); o.stop(t + 1.9); }); }

    function swarmIn(swarm, measure, vis) {
      const aRect = A.getBoundingClientRect();
      measure.innerHTML = [...WARNING].map(ch => ch === ' ' ? ' ' : `<span>${ch}</span>`).join('');
      const targets = [...measure.querySelectorAll('span')].map(s => s.getBoundingClientRect()), targetSize = parseFloat(getComputedStyle(measure).fontSize);
      const pool = vis.filter(c => /\S/.test(c.textContent)).sort(() => Math.random() - .5), letters = [...WARNING.replace(/ /g, '')];
      const glyphs = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
      pool.slice(letters.length, letters.length + 60).forEach((c, i) => {
        const r = c.getBoundingClientRect(), el = document.createElement('span'); el.className = 'fly'; el.textContent = c.textContent;
        swarm.appendChild(el); c.classList.add('gone');
        const x0 = r.left - aRect.left, y0 = r.top - aRect.top, cx = aRect.width / 2 + rand(-120, 120), cy = aRect.height * .42 + rand(-90, 90);
        anims.push(el.animate([{ transform: `translate(${x0}px, ${y0}px) rotate(0deg)`, opacity: 1 }, { transform: `translate(${cx}px, ${cy}px) rotate(${rand(-540, 540)}deg) scale(1.6)`, opacity: 1, offset: .55 }, { transform: `translate(${cx + rand(-260, 260)}px, ${aRect.height + 60}px) rotate(${rand(-900, 900)}deg) scale(.8)`, opacity: 0 }], { duration: rand(1300, 2100), delay: i * 14, easing: 'cubic-bezier(.4,0,.6,1)', fill: 'both' }));
      });
      letters.forEach((ch, i) => {
        const c = pool[i]; if (!c) return;
        const r = c.getBoundingClientRect(), t = targets[i], el = document.createElement('span');
        el.className = 'fly'; el.textContent = c.textContent; el.style.fontSize = targetSize + 'px';
        swarm.appendChild(el); c.classList.add('gone');
        const s0 = 16 / targetSize, x0 = r.left - aRect.left, y0 = r.top - aRect.top, x1 = t.left - aRect.left, y1 = t.top - aRect.top;
        const mx = (x0 + x1) / 2 + rand(-150, 150), my = Math.min(y0, y1) - rand(40, 140), delay = 120 + i * 70, dur = 1500;
        anims.push(el.animate([{ transform: `translate(${x0}px, ${y0}px) scale(${s0}) rotate(0deg)` }, { transform: `translate(${mx}px, ${my}px) scale(${(s0 + 1) / 2}) rotate(${rand(-360, 360)}deg)`, offset: .45 }, { transform: `translate(${x1 + rand(-6, 6)}px, ${y1 + rand(-6, 6)}px) scale(1.08) rotate(${rand(-12, 12)}deg)`, offset: .85 }, { transform: `translate(${x1}px, ${y1}px) scale(1) rotate(0deg)` }], { duration: dur, delay, easing: 'cubic-bezier(.5,0,.3,1)', fill: 'both' }));
        let n = 0; const flick = setInterval(() => { el.textContent = pick(glyphs); if (++n > 9) { clearInterval(flick); el.textContent = ch; el.classList.add('set'); } }, dur * .08);
        timers.push(flick);
      });
    }
    function rewrite() {
      const words = [...sheet.querySelectorAll('.w')].filter(inView); let i = 0;
      words.forEach((w, n) => later(() => { const word = CHANT[i++ % CHANT.length]; w.innerHTML = [...word].map(ch => `<span class="c red">${ch}</span>`).join(''); w.querySelectorAll('.c').forEach(c => twitch(c, .9, Math.random() < .08)); }, n * 14 + rand(0, 120)));
    }
    function cleanup() {
      timers.forEach(t => { clearTimeout(t); clearInterval(t); }); timers = [];
      anims.forEach(a => a.cancel()); anims = [];
      if (sheet) { sheet.remove(); sheet = null; } if (A) { A.remove(); A = null; }
      if (dk.scroller) dk.scroller.style.overflowY = prevOverflow;
    }
    return {
      play() {
        return new Promise(res => {
          finish = res; const my = ++run;
          prevOverflow = dk.scroller.style.overflowY; dk.scroller.style.overflowY = 'hidden';
          sheet = dk.snapshot(); sheet.classList.add('dk-pos');
          A = dk.area(); A.style.zIndex = 6;
          A.innerHTML = '<div class="dk-pos-shade"></div><div class="dk-pos-swarm"><div class="dk-pos-measure"></div></div><div class="dk-pos-flash"></div>';
          const shade = A.querySelector('.dk-pos-shade'), swarm = A.querySelector('.dk-pos-swarm'), measure = A.querySelector('.dk-pos-measure'), flash = A.querySelector('.dk-pos-flash');
          const paras = [...sheet.querySelectorAll('article p')].filter(inView);
          paras.forEach(wrapLetters);
          const vis = paras.flatMap(p => [...p.querySelectorAll('.c')]).filter(inView).sort(() => Math.random() - .5);
          const end = async hold => { await new Promise(r => later(r, hold)); if (my !== run) return; await dk.fadeOut([sheet, A], 1300); if (my !== run) return; cleanup(); const f = finish; finish = null; f && f(); };
          if (dk.reduce) { sheet.classList.add('ink'); shade.style.opacity = .7; rewrite(); return end(4000); }
          drone(9, .14); whisper(7, .05);
          vis.slice(0, 10).forEach(c => twitch(c, 1.2, false)); ticks(1, 6);
          later(() => { vis.slice(10, 70).forEach((c, i) => twitch(c, 1.6, i % 6 === 0)); sheet.classList.add('ink'); ticks(1.2, 14); }, 1000);
          anims.push(shade.animate([{ opacity: 0 }, { opacity: .4, offset: .35 }, { opacity: .85 }], { duration: 6500, delay: 600, easing: 'ease-in', fill: 'both' }));
          later(() => {
            vis.slice(70).forEach((c, i) => twitch(c, 1.1, i % 15 === 0));
            anims.push(...[sheet, A].map(el => el.animate([{ transform: 'none' }, { transform: 'translate(1px,-1px)' }, { transform: 'translate(-1px,1px)' }, { transform: 'none' }], { duration: 110, iterations: 8 })));
            ticks(.8, 30); whisper(1.5, .09);
          }, 2200);
          later(() => swarmIn(swarm, measure, vis), 3100);
          later(() => { sting(); anims.push(flash.animate([{ opacity: 0 }, { opacity: .7 }, { opacity: 0 }], { duration: 380, easing: 'ease-out' })); anims.push(...[sheet, A].map(el => el.animate([{ transform: 'none' }, { transform: 'translate(-6px,3px)' }, { transform: 'translate(5px,-4px)' }, { transform: 'none' }], { duration: 280 }))); }, 5450);
          later(rewrite, 5800);
          end(9500);
        });
      },
      reset() { run++; cleanup(); const f = finish; finish = null; f && f(); }
    };
  }
});
