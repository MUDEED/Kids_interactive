/* Shared helpers for every page: sounds, voice, confetti, shapes, colors. */
(function () {
  'use strict';

  const Kid = {};
  window.Kid = Kid;

  /* ---------- Saved settings (safe if the browser blocks storage) ---------- */
  Kid.load = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  Kid.save = (k, v) => { try { localStorage.setItem(k, String(v)); } catch (e) { /* ignore */ } };
  Kid.muted = Kid.load('kid-muted') === '1';

  /* ---------- Small utils ---------- */
  Kid.rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
  Kid.pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  Kid.shuffle = (arr) => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  Kid.sample = (arr, n) => Kid.shuffle(arr).slice(0, n);
  Kid.clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ---------- Colors with names (for speaking) ---------- */
  Kid.colors = [
    { name: 'red', hex: '#ff3b3b' },
    { name: 'orange', hex: '#ff8c1a' },
    { name: 'yellow', hex: '#ffd60a' },
    { name: 'green', hex: '#2ecc40' },
    { name: 'blue', hex: '#1e7bff' },
    { name: 'purple', hex: '#9b59f6' },
    { name: 'pink', hex: '#ff6fb5' },
    { name: 'brown', hex: '#8b5a2b' },
  ];

  /* ---------- Audio (generated, no files needed) ---------- */
  let actx = null;
  Kid.audio = function () {
    if (!actx) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      actx = new C();
    }
    if (actx.state === 'suspended') actx.resume();
    return actx;
  };

  Kid.tone = function (freq, dur = 0.25, type = 'sine', vol = 0.2, when = 0, slideTo) {
    if (Kid.muted) return;
    const a = Kid.audio();
    if (!a) return;
    const t = a.currentTime + when;
    const o = a.createOscillator();
    const g = a.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(a.destination);
    o.start(t);
    o.stop(t + dur + 0.05);
  };

  Kid.noise = function (dur = 0.15, vol = 0.3, freq = 1500, when = 0) {
    if (Kid.muted) return;
    const a = Kid.audio();
    if (!a) return;
    const t = a.currentTime + when;
    const len = Math.floor(a.sampleRate * dur);
    const buf = a.createBuffer(1, len, a.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = a.createBufferSource();
    src.buffer = buf;
    const f = a.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = freq;
    const g = a.createGain();
    g.gain.value = vol;
    src.connect(f);
    f.connect(g);
    g.connect(a.destination);
    src.start(t);
  };

  Kid.sfx = {
    tap() { Kid.tone(700, 0.08, 'sine', 0.15); },
    pop() { Kid.noise(0.09, 0.6, 2200); Kid.tone(500, 0.1, 'triangle', 0.25, 0, 1400); },
    good() { [523, 659, 784, 1047].forEach((f, i) => Kid.tone(f, 0.25, 'triangle', 0.18, i * 0.09)); },
    oops() { Kid.tone(330, 0.18, 'sine', 0.2); Kid.tone(247, 0.3, 'sine', 0.2, 0.16); },
    thud() { Kid.tone(160, 0.18, 'sine', 0.4, 0, 60); Kid.noise(0.06, 0.25, 400); },
    whoosh() { Kid.tone(900, 0.3, 'sine', 0.08, 0, 250); },
    boom() { Kid.noise(0.6, 0.8, 300); Kid.tone(120, 0.5, 'sine', 0.4, 0, 40); },
    flip() { Kid.tone(500, 0.06, 'triangle', 0.12, 0, 800); },
    win() {
      [523, 659, 784, 659, 784, 1047].forEach((f, i) =>
        Kid.tone(f, i === 5 ? 0.6 : 0.18, 'triangle', 0.2, i * 0.13));
    },
  };

  /* ---------- Voice (built-in speech) ---------- */
  let voice = null;
  function pickVoice() {
    if (!('speechSynthesis' in window)) return;
    const vs = speechSynthesis.getVoices();
    voice =
      vs.find((v) => /^en/i.test(v.lang) && /samantha|google us english|aria|jenny|zira|karen/i.test(v.name)) ||
      vs.find((v) => /^en[-_]US/i.test(v.lang)) ||
      vs.find((v) => /^en/i.test(v.lang)) ||
      null;
  }
  if ('speechSynthesis' in window) {
    pickVoice();
    speechSynthesis.onvoiceschanged = pickVoice;
  }

  Kid.say = function (text) {
    if (Kid.muted || !('speechSynthesis' in window)) return;
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      if (voice) u.voice = voice;
      u.lang = voice ? voice.lang : 'en-US';
      u.rate = 0.9;
      u.pitch = 1.2;
      speechSynthesis.speak(u);
    } catch (e) { /* speech is optional */ }
  };

  Kid.praise = () => Kid.pick(['Great job!', 'Well done!', 'Yay!', 'Super!', 'You did it!', 'Awesome!', 'Hooray!']);

  /* ---------- Confetti ---------- */
  const CONFETTI = ['#ff3b3b', '#ff8c1a', '#ffd60a', '#2ecc40', '#1e7bff', '#9b59f6', '#ff6fb5'];
  Kid.confetti = function (n = 80) {
    const wrap = document.createElement('div');
    wrap.className = 'confetti';
    for (let i = 0; i < n; i++) {
      const p = document.createElement('i');
      p.style.left = Math.random() * 100 + 'vw';
      p.style.background = Kid.pick(CONFETTI);
      p.style.animationDelay = Math.random() * 0.5 + 's';
      p.style.animationDuration = 1.8 + Math.random() * 1.5 + 's';
      p.style.setProperty('--dx', Math.random() * 240 - 120 + 'px');
      p.style.setProperty('--r', Math.random() * 900 + 'deg');
      if (Math.random() < 0.4) p.style.borderRadius = '50%';
      wrap.appendChild(p);
    }
    document.body.appendChild(wrap);
    setTimeout(() => wrap.remove(), 4000);
  };

  /* ---------- Shapes (SVG, 100x100 box) ---------- */
  function starPoints(cx, cy, outer, inner, n = 5) {
    const pts = [];
    for (let i = 0; i < n * 2; i++) {
      const r = i % 2 ? inner : outer;
      const a = (Math.PI / n) * i - Math.PI / 2;
      pts.push((cx + r * Math.cos(a)).toFixed(1) + ',' + (cy + r * Math.sin(a)).toFixed(1));
    }
    return pts.join(' ');
  }
  function polyPoints(cx, cy, r, n, rot = 0) {
    const pts = [];
    for (let i = 0; i < n; i++) {
      const a = ((Math.PI * 2) / n) * i + rot;
      pts.push((cx + r * Math.cos(a)).toFixed(1) + ',' + (cy + r * Math.sin(a)).toFixed(1));
    }
    return pts.join(' ');
  }
  Kid.starPoints = starPoints;

  const SHAPES = {
    circle: '<circle cx="50" cy="50" r="44"/>',
    square: '<rect x="9" y="9" width="82" height="82" rx="6"/>',
    triangle: '<polygon points="50,7 94,89 6,89" stroke-linejoin="round"/>',
    rectangle: '<rect x="4" y="25" width="92" height="50" rx="5"/>',
    star: '<polygon points="' + starPoints(50, 54, 47, 20) + '" stroke-linejoin="round"/>',
    heart: '<path d="M50 90 C22 68 4 50 10 28 C16 8 42 6 50 27 C58 6 84 8 90 28 C96 50 78 68 50 90 Z"/>',
    diamond: '<polygon points="50,4 90,50 50,96 10,50" stroke-linejoin="round"/>',
    oval: '<ellipse cx="50" cy="50" rx="46" ry="30"/>',
    hexagon: '<polygon points="' + polyPoints(50, 50, 46, 6) + '" stroke-linejoin="round"/>',
  };
  Kid.shapeNames = Object.keys(SHAPES);

  Kid.shapeSVG = function (name, fill, opts = {}) {
    const stroke = opts.stroke || 'rgba(0,0,0,.35)';
    const sw = opts.strokeWidth != null ? opts.strokeWidth : 3;
    const dash = opts.dash ? ` stroke-dasharray="${opts.dash}"` : '';
    return `<svg viewBox="0 0 100 100" class="shape-svg" aria-label="${name}">` +
      `<g fill="${fill}" stroke="${stroke}" stroke-width="${sw}"${dash}>${SHAPES[name]}</g></svg>`;
  };

  /* ---------- Mute button(s) ---------- */
  function syncMute() {
    document.querySelectorAll('[data-mute]').forEach((b) => {
      b.textContent = Kid.muted ? '🔇' : '🔊';
      b.setAttribute('aria-label', Kid.muted ? 'Sound off' : 'Sound on');
    });
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-mute]');
    if (!b) return;
    Kid.muted = !Kid.muted;
    Kid.save('kid-muted', Kid.muted ? '1' : '0');
    if (Kid.muted && 'speechSynthesis' in window) speechSynthesis.cancel();
    syncMute();
    Kid.sfx.tap();
  });
  document.addEventListener('DOMContentLoaded', syncMute);

  /* Home button gets a little click sound */
  document.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.round-btn, .big-btn')) Kid.sfx.tap();
  });

  /* No long-press menus or pinch zoom for little fingers */
  document.addEventListener('contextmenu', (e) => e.preventDefault());
  document.addEventListener('gesturestart', (e) => e.preventDefault());

  /* ---------- Offline support ---------- */
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    });
  }
})();
