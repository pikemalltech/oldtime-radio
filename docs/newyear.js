// The midnight moment: at the stroke of midnight on New Year's Eve (the listener's own clock),
// every station dips for a ten-second countdown, three bells and a music-box "Auld Lang Syne",
// then the programme comes back up. Visual only if the radio is off.
// Try it any time with  ?midnight=test  (the countdown starts a few seconds after the page loads).
(function () {
  'use strict';
  const test = /[?&]midnight=test\b/.test(location.search);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let target = nextMidnight(), done = false, warned = false, el = null, ctx = null, duckTimer = 0;

  function nextMidnight() {
    if (test) return Date.now() + 13000;
    const now = new Date();
    // the coming January 1 (or the one that has just begun, during the first minute of the year)
    const y = now.getMonth() === 0 && now.getDate() === 1 && now.getHours() === 0 && now.getMinutes() < 1 ? now.getFullYear() : now.getFullYear() + 1;
    return new Date(y, 0, 1).getTime();
  }
  const otr = () => window.__otr || null;
  const radioOn = () => { const o = otr(); return !!(o && o.state.on); };
  const vol = () => { const o = otr(); return o ? Math.pow(o.state.vol, 1.2) : 0.6; };

  // ---- programme ducking (app.js multiplies the programme volume by state.duck) ----
  function duckTo(v, seconds) {
    clearInterval(duckTimer);
    const o = otr(); if (!o) return;
    const from = o.state.duck, t0 = performance.now();
    duckTimer = setInterval(() => {
      const k = Math.min(1, (performance.now() - t0) / (seconds * 1000));
      o.state.duck = from + (v - from) * k;
      if (k >= 1) clearInterval(duckTimer);
    }, 40);
  }

  // ---- sounds (synthesized: no recordings, so nothing to license) ----
  function audio() {
    if (!ctx) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; ctx = new AC(); }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tick(high) {
    const c = audio(); if (!c) return;
    const t = c.currentTime, o = c.createOscillator(), g = c.createGain();
    o.type = 'triangle'; o.frequency.value = high ? 1320 : 880;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.18 * vol(), t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + 0.15);
  }
  function bell(t, f) {                                   // a church-bell stroke: inharmonic partials, long decay
    const c = ctx, out = c.createGain(); out.gain.value = 0.22 * vol(); out.connect(c.destination);
    [[0.5, 0.5, 6], [1, 1, 4], [1.19, 0.5, 3], [1.5, 0.35, 2.5], [2, 0.3, 2], [2.74, 0.15, 1.5], [3.76, 0.1, 1]].forEach(([r, a, d]) => {
      const o = c.createOscillator(), g = c.createGain();
      o.frequency.value = f * r;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(a, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g).connect(out); o.start(t); o.stop(t + d + 0.05);
    });
  }
  // "Auld Lang Syne" (traditional): verse and chorus, [note, beats]
  const TUNE = [['G3', 1], ['C4', 1.5], ['C4', .5], ['C4', 1], ['E4', 1], ['D4', 1.5], ['C4', .5], ['D4', 1], ['E4', .5], ['D4', .5], ['C4', 1.5], ['C4', .5], ['E4', 1], ['G4', 1], ['A4', 3],
    ['A4', 1], ['G4', 1.5], ['E4', .5], ['E4', 1], ['C4', 1], ['D4', 1.5], ['C4', .5], ['D4', 1], ['E4', .5], ['D4', .5], ['C4', 1.5], ['A3', .5], ['A3', 1], ['G3', 1], ['C4', 3],
    ['A4', 1], ['G4', 1.5], ['E4', .5], ['E4', 1], ['C4', 1], ['D4', 1.5], ['C4', .5], ['D4', 1], ['A4', 1], ['G4', 1.5], ['E4', .5], ['E4', 1], ['G4', 1], ['A4', 3],
    ['C5', 1], ['G4', 1.5], ['E4', .5], ['E4', 1], ['C4', 1], ['D4', 1.5], ['C4', .5], ['D4', 1], ['E4', .5], ['D4', .5], ['C4', 1.5], ['A3', .5], ['A3', 1], ['G3', 1], ['C4', 4]];
  const freq = (n) => { const i = 'C C# D D# E F F# G G# A A# B'.split(' ').indexOf(n.slice(0, -1)); return 440 * Math.pow(2, (i - 9) / 12 + (+n.slice(-1) - 4)); };
  function musicBox(t0) {
    const c = ctx, beat = 0.62, out = c.createGain(); out.gain.value = 0.16 * vol();
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 5200;
    out.connect(lp).connect(c.destination);
    let t = t0;
    for (const [n, b] of TUNE) {
      const f = freq(n) * 2;                              // up an octave: music-box register
      [[1, 1, 1.6], [2, 0.25, 0.5], [3, 0.12, 0.3], [0.5, 0.35, 1.2]].forEach(([r, a, d]) => {
        const o = c.createOscillator(), g = c.createGain();
        o.frequency.value = f * r;
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(a, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + d + b * beat * 0.3);
        o.connect(g).connect(out); o.start(t); o.stop(t + d + b * beat + 0.1);
      });
      t += b * beat;
    }
    return t - t0;
  }

  // ---- the overlay ----
  function overlay() {
    if (el) return el;
    el = document.createElement('div');
    el.className = 'ny';
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-live', 'assertive'); el.setAttribute('aria-label', 'New Year countdown');
    el.innerHTML = '<div class="ny-card"><p class="ny-kicker">Yesterdial · New Year’s Eve</p><div class="ny-count" aria-hidden="true"></div>' +
      '<h2 class="ny-title" hidden></h2><p class="ny-sub" hidden>Should auld acquaintance be forgot…</p><button type="button" class="ny-close">Back to the radio</button></div>';
    el.querySelector('.ny-close').addEventListener('click', close);
    el.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
    document.body.append(el);
    requestAnimationFrame(() => el.classList.add('show'));
    return el;
  }
  function close() {
    if (!el) return;
    el.classList.remove('show');
    const e = el; el = null;
    setTimeout(() => e.remove(), 600);
    duckTo(1, 2.5);
  }
  function confetti() {
    if (reduce || !el) return;
    const box = document.createElement('div'); box.className = 'ny-confetti'; box.setAttribute('aria-hidden', 'true');
    const colors = ['#e9c46a', '#f4e7c3', '#c0392b', '#d4af37', '#8fbf9f', '#f1faee'];
    for (let i = 0; i < 90; i++) {
      const s = document.createElement('i');
      s.style.left = Math.random() * 100 + '%';
      s.style.background = colors[i % colors.length];
      s.style.animationDelay = (Math.random() * 2.5).toFixed(2) + 's';
      s.style.animationDuration = (3.5 + Math.random() * 3).toFixed(2) + 's';
      s.style.setProperty('--x', (Math.random() * 160 - 80).toFixed(0) + 'px');
      s.style.setProperty('--r', (Math.random() * 720 - 360).toFixed(0) + 'deg');
      box.append(s);
    }
    el.append(box);
  }

  let counting = false;
  function countdown() {
    counting = true;
    overlay();
    const sound = radioOn();
    if (sound) duckTo(0.25, 1.5);
    const num = el.querySelector('.ny-count');
    let last = null;
    const step = () => {
      if (!el) return;
      const left = Math.ceil((target - Date.now()) / 1000);
      if (left > 0) {
        if (left !== last && left <= 10) { last = left; num.textContent = left; num.classList.remove('pop'); void num.offsetWidth; num.classList.add('pop'); if (sound) tick(false); }
        setTimeout(step, 50);
      } else celebrate(sound);
    };
    step();
  }
  function celebrate(sound) {
    done = true;
    overlay();
    const n = new Date(), year = test && !(n.getMonth() === 0 && n.getDate() === 1) ? n.getFullYear() + 1 : new Date(target).getFullYear();   // a test shows the coming year
    el.querySelector('.ny-count').hidden = true;
    const h = el.querySelector('.ny-title'); h.hidden = false; h.textContent = `Happy New Year, ${year}!`;
    el.querySelector('.ny-sub').hidden = false;
    el.querySelector('.ny-close').focus({ preventScroll: true });
    confetti();
    let length = 8;
    if (sound && Date.now() - target < 15000 && audio()) {
      duckTo(0.12, 1);
      tick(true);
      const t = ctx.currentTime + 0.3;
      bell(t, 196); bell(t + 1.6, 196); bell(t + 3.2, 196);
      length = 5 + musicBox(t + 4.8);
    }
    setTimeout(close, (length + 6) * 1000);
  }

  setInterval(() => {
    if (done) return;
    const left = target - Date.now();
    if (!warned && left < 5 * 60000 && left > 60000 && !test) {
      warned = true;
      const t = document.getElementById('toast');
      if (t) { t.textContent = 'Five minutes to midnight. Keep the radio on for the countdown.'; t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 6000); }
    }
    if (!counting && left <= 10500 && left > -15000) countdown();
    else if (!counting && left <= -15000 && left > -60000) { counting = true; celebrate(false); }
  }, 250);

  window.__newyear = { target: () => target, start: (sec = 12) => { target = Date.now() + sec * 1000; done = false; counting = false; } };
})();
