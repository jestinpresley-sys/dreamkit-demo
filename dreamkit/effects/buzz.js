/* Phone buzz (Thriller). Ported from the DreamKit effects library demo with the engine's port adapter. */
DK.register('buzz', {
  label: "Phone buzz", genre: "Thriller",
  blurb: "The page buzzes like a phone on a table and message notifications slide in.",
  options: [{"key": "sender", "label": "From", "type": "text"}, {"key": "text", "label": "Messages (split with |)", "type": "text"}],
  create({ spec, marker, endMarker, dk }) {
    dk.font("https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;700&family=IBM+Plex+Mono:wght@500&family=Source+Serif+4:ital,opsz,wght@0,8..60,400;1,8..60,400&family=Inter:wght@400;500;600;700&display=swap");
    dk.style('dkx-buzz', ".dkx-buzz .dim{position:absolute;inset:0;z-index:2;pointer-events:none;background:linear-gradient(180deg,rgba(0,0,0,.35),transparent 45%);opacity:0}\n.dkx-buzz /* notifications */\n.tray{position:absolute;z-index:3;left:10px;right:10px;top:10px;height:0;pointer-events:none}\n.dkx-buzz .note{position:absolute;left:0;right:0;top:0;margin:0 auto;max-width:420px;border-radius:20px;padding:12px 14px 13px;\n  background:rgba(28,29,33,.84);-webkit-backdrop-filter:blur(18px) saturate(1.4);backdrop-filter:blur(18px) saturate(1.4);\n  color:#f2f3f5;box-shadow:0 10px 30px rgba(0,0,0,.35),inset 0 0 0 .5px rgba(255,255,255,.12);font:14px/1.35 Inter,sans-serif;transform:translateY(-140%)}\n.dkx-buzz .note .row{display:flex;align-items:center;gap:8px;margin-bottom:6px}\n.dkx-buzz .note .ico{width:22px;height:22px;border-radius:6px;background:linear-gradient(180deg,#4fe06a,#1fb34a);display:grid;place-items:center;flex:none}\n.dkx-buzz .note .ico svg{width:14px;height:14px}\n.dkx-buzz .note .app{font:600 11.5px/1 Inter,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:#a9adb5;flex:1}\n.dkx-buzz .note .when{font-size:12px;color:#a9adb5}\n.dkx-buzz .note .from{font-weight:700;margin-bottom:2px}\n.dkx-buzz .note .body{color:#e4e6ea}\n.dkx-buzz .pill{position:absolute;left:50%;top:10px;translate:-50% 0;z-index:4;display:flex;align-items:center;gap:8px;padding:7px 14px 7px 8px;border-radius:999px;\n  background:rgba(28,29,33,.86);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);color:#f2f3f5;font:600 13px/1 Inter,sans-serif;box-shadow:0 6px 18px rgba(0,0,0,.3);opacity:0;white-space:nowrap}\n.dkx-buzz .pill .ico{width:20px;height:20px;border-radius:6px;background:linear-gradient(180deg,#4fe06a,#1fb34a);display:grid;place-items:center}\n.dkx-buzz .pill .ico svg{width:12px;height:12px}\n.dkx-buzz .pill b{color:#4fe06a;font-weight:700}\n.dkx-buzz .tray{top:calc(var(--dk-top,58px) + 34px)}.dkx-buzz .pill{top:calc(var(--dk-top,58px) + 6px)}");
    if (spec.text) marker.dataset.effectText = spec.text;
    if (spec.count) marker.dataset.count = spec.count;
    for (const [k, v] of Object.entries(spec)) if (!['effect', 'after', 'until', 'text', 'count'].includes(k) && typeof v === 'string') marker.dataset[k] = v;
    return dk.port({ cls: 'dkx-buzz', maxMs: 26000, spec, snapshot: false, html: `
    
    <div class="dim" id="dim"></div>
    <div class="tray" id="tray"></div>
    <div class="pill" id="pill"><span class="ico"><svg viewBox="0 0 24 24" fill="#fff"><path d="M12 3C6.5 3 2 6.6 2 11c0 2.4 1.3 4.6 3.4 6.1-.2 1.5-.9 2.8-2 3.8 2.1 0 4-.7 5.4-1.8 1 .2 2.1.4 3.2.4 5.5 0 10-3.6 10-8S17.5 3 12 3z"/></svg></span><span id="pillText"></span></div>
  `, build(env) {
      const { $, root } = env, stage = root, page = env.scroller, status = { textContent: '' };

const dim = $('dim'), tray = $('tray');
const pill = $('pill'), pillText = $('pillText');
const soundBtn = $('sound'), markBtn = $('mark');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const markerEl = () => marker;
const ICON = '<svg viewBox="0 0 24 24" fill="#fff"><path d="M12 3C6.5 3 2 6.6 2 11c0 2.4 1.3 4.6 3.4 6.1-.2 1.5-.9 2.8-2 3.8 2.1 0 4-.7 5.4-1.8 1 .2 2.1.4 3.2.4 5.5 0 10-3.6 10-8S17.5 3 12 3z"/></svg>';
let fired = false, audio = null, anims = [], timers = [], notes = [];
const later = (fn, ms) => timers.push(setTimeout(fn, ms));

// one burst of buzzing: the whole page rattles in tiny fast steps
function burst(ms) {
  const n = Math.round(ms / 24), frames = [];
  for (let i = 0; i < n; i++) frames.push({ transform: `translate(${(i % 2 ? 2.4 : -2.4) * (Math.random() * .5 + .75)}px,${(Math.random() - .5) * 1.4}px) rotate(${(i % 2 ? .12 : -.12)}deg)` });
  frames.push({ transform: 'none' });
  anims.push(page.animate(frames, { duration: ms, easing: 'linear' }));
  hum(ms / 1000);
}
function buzz(pattern) {
  let t = 0;
  pattern.forEach((len, i) => { if (i % 2 === 0) later(() => burst(len), t); t += len; });
  if (audio && navigator.vibrate) { try { navigator.vibrate(pattern); } catch (e) {} }
}

// sound: a phone motor rattling against a hard counter
function hum(sec) {
  if (!audio) return;
  const t = audio.currentTime, o = audio.createOscillator(), am = audio.createOscillator(), amg = audio.createGain(), g = audio.createGain(), lp = audio.createBiquadFilter();
  o.type = 'square'; o.frequency.value = 170; am.frequency.value = 38; amg.gain.value = .045;
  lp.type = 'lowpass'; lp.frequency.value = 900;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.06, t + .02); g.gain.setValueAtTime(.06, t + sec - .03); g.gain.linearRampToValueAtTime(0, t + sec);
  am.connect(amg).connect(g.gain);
  o.connect(lp).connect(g).connect(audio.destination); o.start(t); am.start(t); o.stop(t + sec); am.stop(t + sec);
}

function makeNote(sender, text) {
  const n = document.createElement('div'); n.className = 'note';
  n.setAttribute('role', 'status');
  n.innerHTML = `<div class="row"><span class="ico">${ICON}</span><span class="app">Messages</span><span class="when">now</span></div><div class="from"></div><div class="body"></div>`;
  n.querySelector('.from').textContent = sender;
  n.querySelector('.body').textContent = text;
  tray.appendChild(n);
  return n;
}
function slideIn(n) {
  anims.push(n.animate([{ transform: 'translateY(-140%)' }, { transform: 'translateY(6px)', offset: .7 }, { transform: 'translateY(0)' }], { duration: 520, easing: 'cubic-bezier(.2,.9,.25,1)', fill: 'forwards' }));
}

function play() {
  if (fired) return;
  fired = true;
  const m = markerEl();
  const sender = m.dataset.sender || 'Unknown';
  const msgs = (m.dataset.effectText || '').split('|').filter(Boolean);
  env.done(3400 + Math.max(1, msgs.length) * 2600 + 2600);
  if (reduce) {
    msgs.forEach(t => { const n = makeNote(sender, t); n.style.transform = 'none'; notes.push(n); });
    notes.slice(0, -1).forEach(n => n.style.display = 'none');
    status.textContent = 'New message'; return;
  }

  status.textContent = 'Buzzing';
  buzz([380, 160, 380]);
  anims.push(dim.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400, fill: 'forwards' }));

  // first message
  later(() => {
    if (!fired || !msgs[0]) return;
    const n = makeNote(sender, msgs[0]); notes.push(n); slideIn(n);
    status.textContent = 'Message from ' + sender;
  }, 650);

  // each later message: another buzz, the new one lands on top and the older ones step back
  msgs.slice(1).forEach((text, i) => {
    later(() => {
      if (!fired) return;
      buzz([380]);
      const older = notes.slice();
      older.forEach((o, k) => {
        const depth = older.length - k;
        anims.push(o.animate([{ transform: `translateY(${(depth - 1) * 10}px) scale(${1 - (depth - 1) * .05})`, opacity: 1 }, { transform: `translateY(${depth * 10}px) scale(${1 - depth * .05})`, opacity: Math.max(.35, 1 - depth * .3) }], { duration: 320, easing: 'ease-out', fill: 'forwards' }));
        o.style.zIndex = 1;
      });
      const n = makeNote(sender, text); n.style.zIndex = 2; notes.push(n); slideIn(n);
    }, 3400 + i * 2600);
  });

  // fold away into a reminder at the top
  const end = (msgs.length > 1 ? 3400 + (msgs.length - 2) * 2600 : 650) + 3200;
  later(() => {
    if (!fired) return;
    notes.forEach(n => anims.push(n.animate([{ transform: getComputedStyle(n).transform, opacity: getComputedStyle(n).opacity }, { transform: 'translateY(-150%) scale(.8)', opacity: 0 }], { duration: 420, easing: 'cubic-bezier(.5,0,.75,0)', fill: 'forwards' })));
    anims.push(dim.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 600, fill: 'forwards' }));
    pillText.innerHTML = `<b>${msgs.length}</b> new message${msgs.length > 1 ? 's' : ''} · `;
    pillText.append(sender);
    later(() => anims.push(pill.animate([{ opacity: 0, transform: 'translateY(-14px) scale(.8)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.2,.9,.25,1.2)', fill: 'forwards' })), 260);
    status.textContent = 'Keep reading';
  }, end);
}

function reset() {
  fired = false;
  timers.forEach(clearTimeout); timers = [];
  anims.forEach(a => a.cancel()); anims = [];
  tray.innerHTML = ''; notes = [];
  if (navigator.vibrate) { try { navigator.vibrate(0); } catch (e) {} }
  status.textContent = 'Waiting for the reader to reach the marked line';
}


      return { play() { audio = env.audio; play(); }, reset, release: typeof release === 'function' ? release : null, settle: typeof settle === 'function' ? settle : null };
    } });
  }
});
