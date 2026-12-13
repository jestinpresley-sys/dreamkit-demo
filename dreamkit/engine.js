/* DreamKit engine (demo build)
   - turns a story's effect list into markers in the text
   - fires an effect when its marker reaches the reading line (35% up from the bottom)
   - one effect at a time: a second one waits its turn
   - two-marker effects (like Eyes) get release() at their `until` marker
   - Replay chip, sound on/off, reduced motion, watchdog-safe frame loop helpers
   Effects register with DK.register(name, { label, genre, create(ctx) -> instance }).
   An instance has play() -> Promise (resolves when the page is back to normal),
   reset(), and optionally release() and destroy().
   DK.mount() attaches the engine to a page; DK.unmount() takes it off again and puts the page back
   (for single-page apps that change chapters without reloading). mount() unmounts first if needed. */
window.DK_STORIES = window.DK_STORIES || [];
window.DK = (() => {
  const defs = {};
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let audio = null, soundOn = false;
  let scroller = null, article = null, ui = {};
  let busy = null, queue = [], instances = [];
  let session = null; // what the current mount added: observer, listeners, timers, the page as it was

  function register(name, def) { defs[name] = def; }
  function list() { return Object.entries(defs).map(([name, d]) => ({ name, label: d.label, genre: d.genre, blurb: d.blurb, options: d.options || [] })); }

  /* ---- sound ---- */
  async function setSound(on) {
    if (on) {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === 'suspended') await audio.resume();
    } else if (audio) { await audio.close(); audio = null; }
    soundOn = on;
  }
  function noise(dur) {
    const rate = audio.sampleRate, buf = audio.createBuffer(1, Math.max(1, Math.floor(rate * dur)), rate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const s = audio.createBufferSource(); s.buffer = buf; return s;
  }

  /* ---- a frame loop that survives stalls and bad frames ---- */
  function loop(step) {
    let raf = 0, lastDrawn = 0, alive = true;
    const frame = () => {
      if (!alive) return;
      lastDrawn = performance.now();
      try { if (step(lastDrawn) === false) { alive = false; return; } } catch (e) { console.error(e); }
      raf = requestAnimationFrame(frame);
    };
    const dog = setInterval(() => { if (alive && performance.now() - lastDrawn > 300) { cancelAnimationFrame(raf); frame(); } }, 300);
    raf = requestAnimationFrame(frame);
    return { stop() { alive = false; cancelAnimationFrame(raf); clearInterval(dog); } };
  }

  /* ---- markers ---- */
  function insertMarker(text, attrs) {
    // finds the phrase in the article and drops an empty span right after it
    const walker = document.createTreeWalker(article, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      const i = node.nodeValue.indexOf(text);
      if (i < 0) continue;
      const after = node.splitText(i + text.length);
      const span = document.createElement('span');
      span.className = 'dk-marker';
      Object.entries(attrs).forEach(([k, v]) => span.setAttribute(k, v));
      after.parentNode.insertBefore(span, after);
      return span;
    }
    console.warn('DreamKit: phrase not found:', text);
    return null;
  }

  function mount(opts) {
    if (session) unmount();
    scroller = opts.scroller; article = opts.article; ui = opts.ui || {};
    const me = session = {
      timers: [],
      kids: new Set(scroller.childNodes),          // anything an effect later adds to the page gets cleared
      scrollerClass: scroller.className, scrollerStyle: scroller.style.cssText,
      articleClass: article.className
    };
    const io = me.io = new IntersectionObserver(es => {
      if (session !== me) return;
      for (const e of es) {
        if (!e.isIntersecting) continue;
        const inst = e.target._dkStart || null, end = e.target._dkEnd || null;
        if (inst) fire(inst);
        if (end && end.release) end.release();
      }
    }, { root: scroller, rootMargin: '0px 0px -35% 0px', threshold: 1 });
    (opts.effects || []).forEach((spec, n) => {
      const def = defs[spec.effect];
      if (!def) { console.warn('DreamKit: unknown effect', spec.effect); return; }
      const marker = insertMarker(spec.after, { 'data-effect': spec.effect, 'data-n': n });
      if (!marker) return;
      const endMarker = spec.until ? insertMarker(spec.until, { 'data-effect-end': spec.effect, 'data-n': n }) : null;
      const inst = def.create({ spec, marker, endMarker, dk: api });
      inst.name = spec.effect; inst.label = def.label; inst.marker = marker; inst.state = 'idle';
      marker._dkStart = inst; if (endMarker) endMarker._dkEnd = inst;
      instances.push(inst);
      io.observe(marker); if (endMarker) io.observe(endMarker);
    });
    // lines near the end of a chapter can never scroll up to the reading line: when the reader
    // reaches the bottom, anything still waiting on screen plays (and two-marker effects end)
    const atBottom = () => {
      if (scroller.scrollTop < scroller.scrollHeight - scroller.clientHeight - 4) return;
      instances.forEach(inst => {
        const r = inst.marker.getBoundingClientRect();
        if (inst.state === 'idle' && r.top < innerHeight && r.bottom > 0) fire(inst);
      });
      document.querySelectorAll('.dk-marker[data-effect-end]').forEach(m => { const inst = m._dkEnd, r = m.getBoundingClientRect(); if (inst && inst.release && r.top < innerHeight && r.bottom > 0) inst.release(); });
    };
    me.onScroll = () => { clearTimeout(atBottom.t); atBottom.t = setTimeout(atBottom, 250); me.timers.push(atBottom.t); };
    scroller.addEventListener('scroll', me.onScroll, { passive: true });
    me.timers.push(setTimeout(atBottom, 600));
    me.onReplay = () => { const i = ui.chip && ui.chip._inst; if (i) replay(i); };
    if (ui.replay) ui.replay.addEventListener('click', me.onReplay);
    return instances;
  }

  // takes the engine off the page: stops any effect, removes markers, layers and listeners,
  // and leaves the page as it was before mount()
  function unmount() {
    const me = session;
    if (!me) return;
    session = null;
    // reset() stops an effect; destroy(), where an effect has one, also undoes what it set up in the text at mount
    instances.forEach(i => { i._run = (i._run || 0) + 1; try { i.reset(); if (i.destroy) i.destroy(); } catch (e) { console.error(e); } i.state = 'gone'; });
    instances = []; busy = null; queue = [];
    me.io.disconnect();
    me.timers.forEach(clearTimeout); clearTimeout(chipTimer); smoothRun++;
    scroller.removeEventListener('scroll', me.onScroll);
    if (ui.replay) ui.replay.removeEventListener('click', me.onReplay);
    if (ui.chip) { ui.chip._inst = null; ui.chip.classList.remove('on'); }
    // effect layers on the body, then anything left inside the page
    document.querySelectorAll('.dkx, .dkx-sheet, .dk-area').forEach(el => el.remove());
    [...scroller.childNodes].forEach(n => { if (!me.kids.has(n)) n.remove(); });
    article.querySelectorAll('.dk-marker, .dk-scar').forEach(m => { const p = m.parentNode; m.remove(); p && p.normalize(); });
    scroller.getAnimations && scroller.getAnimations().forEach(a => a.cancel());
    scroller.className = me.scrollerClass; scroller.style.cssText = me.scrollerStyle;
    article.className = me.articleClass;
    scroller = null; article = null; ui = {};
  }

  async function fire(inst) {
    if (inst.state !== 'idle' || !session) return;
    if (busy && busy !== inst) { if (!queue.includes(inst)) queue.push(inst); return; }
    busy = inst; inst.state = 'playing';
    const run = inst._run = (inst._run || 0) + 1;
    hideChip();
    try { await inst.play(); } catch (e) { console.error(e); }
    if (inst._run !== run || inst.state === 'gone') return; // replayed, reset or unmounted while playing
    if (inst.state === 'playing') { inst.state = 'done'; showChip(inst); }
    busy = null;
    const next = queue.shift(); if (next) fire(next);
  }

  function replay(inst) {
    hideChip();
    instances.forEach(i => { if (i.state === 'playing' || i === inst) { try { i.reset(); } catch (e) { } i.state = 'idle'; i._run = (i._run || 0) + 1; } });
    busy = null; queue = [];
    const target = inst.marker.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop - innerHeight * .45;
    const me = session;
    smoothTo(Math.max(0, target), reduce ? 1 : 700, () => me && me.timers.push(setTimeout(() => fire(inst), 200)));
  }
  function resetAll() { instances.forEach(i => { try { i.reset(); } catch (e) { } i.state = 'idle'; i._run = (i._run || 0) + 1; }); busy = null; queue = []; hideChip(); }

  let smoothRun = 0;
  function smoothTo(y, ms, done) {
    const s = scroller.scrollTop, d = y - s, t = performance.now(), my = ++smoothRun;
    const step = n => { if (my !== smoothRun || !scroller) return; const p = Math.min(1, Math.max(0, (n - t) / ms)), e = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2; scroller.scrollTop = s + d * e; if (p < 1) requestAnimationFrame(step); else done && done(); };
    requestAnimationFrame(step);
  }

  let chipTimer = 0;
  function showChip(inst) {
    if (!ui.chip) return;
    ui.chip._inst = inst; ui.chipLabel.textContent = 'DreamKit · ' + inst.label;
    ui.chip.classList.add('on'); clearTimeout(chipTimer);
    chipTimer = setTimeout(hideChip, 6000);
  }
  function hideChip() { if (ui.chip) ui.chip.classList.remove('on'); }


  /* ---- shared helpers for overlay effects ---- */
  // a layer covering the reading area between the reader's top and bottom bars
  function area(cls) {
    style('dk-area', `.dk-area{position:fixed;left:0;right:0;top:var(--dk-top,58px);bottom:var(--dk-bottom,64px);z-index:5;pointer-events:none;overflow:hidden}`);
    const d = document.createElement('div'); d.className = 'dk-area' + (cls ? ' ' + cls : ''); document.body.appendChild(d); return d;
  }
  // shake the page and any effect layers together
  function shake(frames, opts, extra = []) { return [scroller, ...extra].filter(Boolean).map(el => el.animate(frames, opts)); }
  // a frozen copy of what the reader sees, for effects that rewrite the text without touching the real page
  function snapshot(into) {
    const sheet = scroller.cloneNode(true);
    sheet.removeAttribute('id'); sheet.querySelectorAll('[id]').forEach(e => e.removeAttribute('id'));
    sheet.querySelectorAll('.dk-marker,.dk-scar').forEach(e => e.remove());
    const bs = getComputedStyle(document.body);
    sheet.style.cssText = `position:fixed;inset:0;overflow:hidden;z-index:4;pointer-events:none;background-image:${bs.backgroundImage};background-color:${bs.backgroundColor}`;
    (into || document.body).appendChild(sheet); sheet.scrollTop = scroller.scrollTop;
    return sheet;
  }
  function fadeOut(els, ms) {
    return Promise.all(els.filter(Boolean).map(el => el.animate([{ opacity: getComputedStyle(el).opacity }, { opacity: 0 }], { duration: reduce ? 1 : ms, easing: 'ease-in', fill: 'forwards' }).finished.catch(() => { })));
  }
  function font(href) { if (document.querySelector(`link[href="${href}"]`)) return; const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = href; document.head.appendChild(l); }


  /* ---- adapter for ported library demos ----
     A demo's overlay layers go in a full-screen root above the text; any `.under` layer goes
     beneath the text (the page gets its own background so burned or masked areas show it).
     The demo's own play/reset run unchanged; it calls env.done(holdMs) when its show is over,
     and the adapter then gives the page back and clears up. */
  function port(o) {
    let root = null, unders = [], demo = null, finish = null, run = 0, timer = 0, cap = 0;
    function teardown(keep) {
      clearTimeout(timer); clearTimeout(cap);
      // an effect whose result belongs to the story (a decrypted file) can settle instead of resetting
      try { if (demo) (keep && demo.settle ? demo.settle() : demo.reset()); } catch (e) { console.error(e); }
      if (root) root.remove(); unders.forEach(u => u.remove()); root = null; unders = []; demo = null;
      ['backgroundImage', 'backgroundColor', 'webkitMaskImage', 'maskImage', 'webkitMaskSize', 'maskSize', 'visibility', 'overflowY', 'opacity', 'transform', 'filter'].forEach(k => scroller.style[k] = '');
    }
    async function giveBack(my) {
      if (my !== run || !root) return;
      // the page comes back for reading: the effect's last frame fades over the restored text
      const layers = [root, ...unders];
      ['webkitMaskImage', 'maskImage', 'visibility', 'filter'].forEach(k => scroller.style[k] = '');
      scroller.style.backgroundImage = ''; scroller.style.backgroundColor = '';
      unders.forEach(u => { u.style.zIndex = 4; });
      await fadeOut(layers, 1100);
      if (my !== run) return;
      teardown(true);
      const f = finish; finish = null; f && f();
    }
    return {
      play() {
        return new Promise(res => {
          finish = res; const my = ++run;
          root = document.createElement('div'); root.className = 'dkx ' + o.cls;
          root.style.cssText = 'position:fixed;inset:0;z-index:5;pointer-events:none;overflow:hidden';
          root.innerHTML = o.html;
          document.body.appendChild(root);
          root.querySelectorAll('.under').forEach(u => { const w = document.createElement('div'); w.className = 'dkx ' + o.cls; w.style.cssText = 'position:fixed;inset:0;z-index:0;pointer-events:none'; w.appendChild(u); document.body.appendChild(w); unders.push(w); });
          if (unders.length) { const bs = getComputedStyle(document.body); scroller.style.backgroundImage = bs.backgroundImage; scroller.style.backgroundColor = bs.backgroundColor; }
          scroller.style.webkitMaskSize = scroller.style.maskSize = '100% 100%';
          let sheet = null;
          if (o.snapshot) { sheet = snapshot(); sheet.classList.add('dkx-sheet', 'page'); unders.push(sheet); scroller.style.visibility = 'hidden'; }
          const env = {
            root, scroller: sheet || scroller, article: sheet ? sheet.querySelector('article') : article, spec: o.spec,
            $: id => root.querySelector('#' + id) || unders.map(u => u.querySelector('#' + id)).find(Boolean) || document.getElementById(id),
            shake: (k, opt) => { scroller.animate(k, opt); return root.animate(k, opt); },
            done: hold => { if (my !== run) return; clearTimeout(timer); timer = setTimeout(() => giveBack(my), reduce ? Math.min(hold, 2500) : hold); },
            get audio() { return soundOn ? audio : null; },
            reduce
          };
          demo = o.build(env);
          cap = setTimeout(() => giveBack(my), o.maxMs || 30000);
          try { demo.play(); } catch (e) { console.error(e); giveBack(my); }
        });
      },
      release() { if (demo && demo.release) demo.release(); },
      reset() { run++; teardown(); const f = finish; finish = null; f && f(); }
    };
  }

  const css = new Set();
  function style(id, text) { if (css.has(id)) return; css.add(id); const s = document.createElement('style'); s.textContent = text; document.head.appendChild(s); }

  const api = {
    register, list, mount, unmount, fire, replay, resetAll, loop, style, smoothTo, setSound, area, shake, snapshot, fadeOut, font, port,
    get audio() { return soundOn ? audio : null; }, noise,
    get scroller() { return scroller; }, get article() { return article; }, get mounted() { return !!session; },
    reduce
  };
  return api;
})();
