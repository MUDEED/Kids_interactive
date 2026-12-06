(function () {
  'use strict';

  const KEYS = [
    { note: 'Do', freq: 261.63, color: '#ff3b3b', animal: '🐱', key: 'a' },
    { note: 'Re', freq: 293.66, color: '#ff8c1a', animal: '🐶', key: 's' },
    { note: 'Mi', freq: 329.63, color: '#f5c400', animal: '🐸', key: 'd' },
    { note: 'Fa', freq: 349.23, color: '#2ecc40', animal: '🐷', key: 'f' },
    { note: 'So', freq: 392.0, color: '#00b3c7', animal: '🐮', key: 'g' },
    { note: 'La', freq: 440.0, color: '#1e7bff', animal: '🐵', key: 'h' },
    { note: 'Ti', freq: 493.88, color: '#9b59f6', animal: '🐰', key: 'j' },
    { note: 'Do', freq: 523.25, color: '#ff6fb5', animal: '🐻', key: 'k' },
  ];
  // Notes are key positions: 0 = Do ... 7 = high Do
  const SONGS = [
    { name: '⭐ Twinkle', notes: [0, 0, 4, 4, 5, 5, 4, 3, 3, 2, 2, 1, 1, 0, 4, 4, 3, 3, 2, 2, 1, 4, 4, 3, 3, 2, 2, 1, 0, 0, 4, 4, 5, 5, 4, 3, 3, 2, 2, 1, 1, 0] },
    { name: '🐑 Little Lamb', notes: [2, 1, 0, 1, 2, 2, 2, 1, 1, 1, 2, 4, 4, 2, 1, 0, 1, 2, 2, 2, 2, 1, 1, 2, 1, 0] },
    { name: '🚣 Row Your Boat', notes: [0, 0, 0, 1, 2, 2, 1, 2, 3, 4, 7, 7, 7, 4, 4, 4, 2, 2, 2, 0, 0, 0, 4, 3, 2, 1, 0] },
  ];

  let inst = 'piano';
  let song = null, pos = 0;
  const keysEl = document.getElementById('keys');
  const songsEl = document.getElementById('songs');

  function play(freq) {
    if (Kid.muted) return;
    const a = Kid.audio();
    if (!a) return;
    const t = a.currentTime;
    const out = a.createGain();
    out.connect(a.destination);
    const voices = {
      piano: { parts: [['triangle', 1, 0.35], ['sine', 2, 0.12]], decay: 1.1 },
      bell: { parts: [['sine', 1, 0.35], ['sine', 2.76, 0.12], ['sine', 5.4, 0.05]], decay: 1.8 },
      robot: { parts: [['square', 1, 0.09], ['square', 0.5, 0.05]], decay: 0.45 },
    }[inst];
    voices.parts.forEach(([type, mult, vol]) => {
      const o = a.createOscillator();
      const g = a.createGain();
      o.type = type;
      o.frequency.value = freq * mult;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + voices.decay);
      o.connect(g);
      g.connect(out);
      o.start(t);
      o.stop(t + voices.decay + 0.05);
    });
  }

  const keyEls = KEYS.map((k, i) => {
    const b = document.createElement('button');
    b.className = 'key';
    b.style.background = k.color;
    b.setAttribute('aria-label', k.note);
    b.innerHTML = `<span class="animal">${k.animal}</span><span class="note">${k.note}</span>`;
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); press(i); });
    keysEl.appendChild(b);
    return b;
  });

  function press(i) {
    play(KEYS[i].freq);
    const el = keyEls[i];
    el.classList.remove('down');
    void el.offsetWidth; // restart animation
    el.classList.add('down');
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove('down'), 220);

    if (song && i === song.notes[pos]) {
      pos++;
      if (pos >= song.notes.length) {
        stopSong();
        setTimeout(() => { Kid.sfx.win(); Kid.confetti(100); Kid.say('You played the song! Bravo!'); }, 500);
      } else {
        markNext();
      }
    }
  }

  function markNext() {
    keyEls.forEach((k, i) => k.classList.toggle('next', !!song && i === song.notes[pos]));
  }

  function stopSong() {
    song = null;
    pos = 0;
    songsEl.querySelectorAll('.song-btn').forEach((b) => b.classList.remove('on'));
    markNext();
  }

  SONGS.forEach((s) => {
    const b = document.createElement('button');
    b.className = 'big-btn song-btn';
    b.textContent = s.name;
    b.onclick = () => {
      if (song === s) { stopSong(); return; }
      song = s;
      pos = 0;
      songsEl.querySelectorAll('.song-btn').forEach((x) => x.classList.toggle('on', x === b));
      markNext();
      Kid.say('Follow the star!');
    };
    songsEl.appendChild(b);
  });

  document.querySelectorAll('[data-inst]').forEach((btn) => {
    btn.addEventListener('click', () => {
      inst = btn.dataset.inst;
      document.querySelectorAll('[data-inst]').forEach((b) => b.classList.toggle('on', b === btn));
      play(KEYS[4].freq);
    });
  });

  // Computer keyboard: A S D F G H J K
  document.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    const i = KEYS.findIndex((k) => k.key === e.key.toLowerCase());
    if (i >= 0) press(i);
  });
})();
