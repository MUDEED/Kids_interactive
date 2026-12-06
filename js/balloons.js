(function () {
  'use strict';

  const sky = document.getElementById('sky');
  const scoreEl = document.getElementById('score');
  const COLORS = Kid.colors.filter((c) => c.name !== 'brown');
  const NUMBERS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'];
  const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

  let mode = 'colors';
  let balloons = [];
  let score = 0;
  let spawnIn = 0;
  let W = 0, H = 0, BW = 96;

  function resize() {
    W = sky.clientWidth;
    H = sky.clientHeight;
    BW = Kid.clamp(Math.min(W, H) * 0.17, 70, 120);
    sky.style.setProperty('--bw', BW + 'px');
  }
  new ResizeObserver(resize).observe(sky);
  resize();

  function balloonSVG(color) {
    return `<svg viewBox="0 0 100 140">
      <path d="M50 118 Q40 128 52 134 Q60 138 50 140" fill="none" stroke="#666" stroke-width="2"/>
      <path d="M50 4 C80 4 96 30 96 54 C96 84 70 104 55 111 L59 119 H41 L45 111 C30 104 4 84 4 54 C4 30 20 4 50 4Z" fill="${color}" stroke="rgba(0,0,0,.2)" stroke-width="2"/>
      <ellipse cx="30" cy="34" rx="9" ry="16" fill="#fff" opacity=".45" transform="rotate(25 30 34)"/>
    </svg>`;
  }

  function spawn() {
    const c = Kid.pick(COLORS);
    let label = '', say = c.name;
    if (mode === 'numbers') { label = Kid.pick(NUMBERS); say = label; }
    if (mode === 'letters') { label = Kid.pick(LETTERS); say = label; }
    const el = document.createElement('div');
    el.className = 'balloon-el';
    el.innerHTML = balloonSVG(c.hex) + (label ? `<b>${label}</b>` : '');
    const b = {
      el, color: c.hex, say,
      x: Math.random() * Math.max(1, W - BW),
      y: H + 10,
      speed: (H / Kid.clamp(7 + Math.random() * 3, 7, 10)),
      sway: 10 + Math.random() * 20,
      phase: Math.random() * Math.PI * 2,
      t: 0,
    };
    el.addEventListener('pointerdown', (e) => { e.preventDefault(); pop(b); });
    sky.appendChild(el);
    balloons.push(b);
  }

  function pop(b) {
    if (b.popped) return;
    b.popped = true;
    const r = b.el.getBoundingClientRect();
    const sr = sky.getBoundingClientRect();
    burst(r.left - sr.left + r.width / 2, r.top - sr.top + r.height * 0.4, b.color);
    b.el.remove();
    balloons = balloons.filter((x) => x !== b);
    Kid.sfx.pop();
    score++;
    scoreEl.textContent = '🎈 ' + score;
    if (score % 10 === 0) {
      Kid.sfx.win();
      Kid.confetti(60);
      Kid.say(score + ' balloons! Hooray!');
    } else {
      Kid.say(b.say);
    }
  }

  function burst(x, y, color) {
    const d = document.createElement('div');
    d.className = 'burst';
    d.style.left = x + 'px';
    d.style.top = y + 'px';
    for (let i = 0; i < 10; i++) {
      const p = document.createElement('i');
      const a = (Math.PI * 2 * i) / 10;
      const dist = 50 + Math.random() * 30;
      p.style.background = color;
      p.style.setProperty('--x', Math.cos(a) * dist + 'px');
      p.style.setProperty('--y', Math.sin(a) * dist + 'px');
      d.appendChild(p);
    }
    sky.appendChild(d);
    setTimeout(() => d.remove(), 600);
  }

  let last = performance.now();
  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    if (!document.hidden) {
      spawnIn -= dt;
      if (spawnIn <= 0 && balloons.length < 8) {
        spawn();
        spawnIn = 0.7 + Math.random() * 0.7;
      }
    }
    balloons.forEach((b) => {
      b.t += dt;
      b.y -= b.speed * dt;
      const x = b.x + Math.sin(b.t * 1.5 + b.phase) * b.sway;
      b.el.style.transform = `translate(${x}px, ${b.y}px) rotate(${Math.sin(b.t * 1.5 + b.phase) * 5}deg)`;
    });
    balloons = balloons.filter((b) => {
      if (b.y < -BW * 1.6) { b.el.remove(); return false; }
      return true;
    });
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  document.querySelectorAll('[data-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      mode = btn.dataset.mode;
      document.querySelectorAll('[data-mode]').forEach((b) => b.classList.toggle('on', b === btn));
      balloons.forEach((b) => b.el.remove());
      balloons = [];
      spawnIn = 0;
      Kid.say(btn.getAttribute('aria-label'));
    });
  });
})();
