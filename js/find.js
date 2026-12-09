/* Find It: a busy picture full of things. Find the ones shown at the bottom. */
(function () {
  'use strict';

  const scene = document.getElementById('scene');
  const tray = document.getElementById('targets');

  const SCENES = [
    { name: 'garden', bg: 'linear-gradient(#bfe9ff 0 22%, #9be07a 22% 100%)', items: [
      ['🌷', 'tulip'], ['🌻', 'sunflower'], ['🌼', 'daisy'], ['🍄', 'mushroom'], ['🐞', 'ladybug'], ['🦋', 'butterfly'],
      ['🐌', 'snail'], ['🐝', 'bee'], ['🐛', 'caterpillar'], ['🍀', 'clover'], ['🥕', 'carrot'], ['🐸', 'frog'],
      ['🐦', 'bird'], ['🌳', 'tree'], ['🐇', 'bunny'], ['🌹', 'rose'], ['🍓', 'strawberry'], ['🐿️', 'squirrel']] },
    { name: 'sea', bg: 'linear-gradient(#7fd3ff, #1e7bff 75%, #f3d9a4 75%)', items: [
      ['🐠', 'fish'], ['🐡', 'puffer fish'], ['🐙', 'octopus'], ['🦀', 'crab'], ['🐚', 'shell'], ['🦐', 'shrimp'],
      ['🐬', 'dolphin'], ['🐳', 'whale'], ['🦈', 'shark'], ['🐢', 'turtle'], ['🦑', 'squid'], ['⭐', 'starfish'],
      ['🦞', 'lobster'], ['🧜‍♀️', 'mermaid'], ['⚓', 'anchor'], ['💎', 'treasure'], ['🦭', 'seal'], ['🐟', 'blue fish']] },
    { name: 'farm', bg: 'linear-gradient(#cdeeff 0 25%, #c9e88a 25% 100%)', items: [
      ['🐄', 'cow'], ['🐖', 'pig'], ['🐑', 'sheep'], ['🐓', 'rooster'], ['🐥', 'chick'], ['🐴', 'horse'],
      ['🐐', 'goat'], ['🦆', 'duck'], ['🚜', 'tractor'], ['🌽', 'corn'], ['🥚', 'egg'], ['🍎', 'apple'],
      ['🐕', 'dog'], ['🐈', 'cat'], ['🌾', 'wheat'], ['🥛', 'milk'], ['🎃', 'pumpkin'], ['🐁', 'mouse']] },
    { name: 'space', bg: 'radial-gradient(circle at 70% 30%, #3b2a7a, #0d0b2b 70%)', items: [
      ['🚀', 'rocket'], ['🪐', 'planet'], ['🌙', 'moon'], ['⭐', 'star'], ['☄️', 'comet'], ['🛸', 'flying saucer'],
      ['👽', 'alien'], ['🌍', 'Earth'], ['🛰️', 'satellite'], ['🧑‍🚀', 'astronaut'], ['🌟', 'shiny star'], ['🔭', 'telescope'],
      ['☀️', 'sun'], ['👾', 'space monster'], ['🌈', 'rainbow'], ['🤖', 'robot']] },
    { name: 'toy room', bg: 'linear-gradient(#ffe6f2 0 60%, #e0b483 60% 100%)', items: [
      ['🧸', 'teddy bear'], ['🎈', 'balloon'], ['🪀', 'yo-yo'], ['🪁', 'kite'], ['🚗', 'car'], ['⚽', 'ball'],
      ['🎁', 'present'], ['🧩', 'puzzle'], ['🦖', 'dinosaur'], ['🚂', 'train'], ['🎨', 'paints'], ['🥁', 'drum'],
      ['📚', 'books'], ['🤖', 'robot'], ['🎺', 'trumpet'], ['🦄', 'unicorn'], ['🚁', 'helicopter'], ['🎲', 'dice']] },
    { name: 'kitchen', bg: 'linear-gradient(#fff6d6 0 55%, #c8e6ff 55% 100%)', items: [
      ['🍎', 'apple'], ['🍌', 'banana'], ['🍇', 'grapes'], ['🍓', 'strawberry'], ['🥕', 'carrot'], ['🍕', 'pizza'],
      ['🍩', 'donut'], ['🧁', 'cupcake'], ['🍪', 'cookie'], ['🥛', 'milk'], ['🧀', 'cheese'], ['🍞', 'bread'],
      ['🥦', 'broccoli'], ['🍉', 'watermelon'], ['🍦', 'ice cream'], ['🍋', 'lemon'], ['🥚', 'egg'], ['🍒', 'cherries']] },
  ];

  let targets = [];      // { e, name, el, btn, found }
  let lastScene = -1, nextTimer = 0;

  function build() {
    clearTimeout(nextTimer);
    const W = scene.clientWidth, H = scene.clientHeight;
    if (!W || !H) return;
    let si;
    do { si = Kid.rand(0, SCENES.length - 1); } while (si === lastScene && SCENES.length > 1);
    lastScene = si;
    const sc = SCENES[si];
    scene.style.background = sc.bg;
    scene.innerHTML = '';
    tray.innerHTML = '';

    const nT = W < 500 ? 3 : Kid.rand(4, 5);
    const pickT = Kid.sample(sc.items, nT);
    const tE = new Set(pickT.map((p) => p[0]));
    const others = sc.items.filter((p) => !tE.has(p[0]));

    // Jittered grid so things cover the picture and overlap a little
    const g = Kid.clamp(Math.min(W, H) / 6, 46, 104);
    const cols = Math.max(3, Math.round(W / g)), rows = Math.max(3, Math.round(H / g));
    const cw = W / cols, ch = H / rows;
    const grid = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) grid.push([c, r]);
    const slots = Kid.shuffle(grid);
    // Targets spread out away from each other (and are pulled inside the edges below)
    const pool = slots;
    const tSlots = [];
    for (let gap = Math.max(2, Math.round(Math.min(cols, rows) / 2)); gap >= 0 && tSlots.length < nT; gap--) {
      for (const sl of pool) {
        if (tSlots.length >= nT) break;
        if (!tSlots.includes(sl) && tSlots.every(([c, r]) => Math.max(Math.abs(c - sl[0]), Math.abs(r - sl[1])) > gap)) tSlots.push(sl);
      }
    }

    const all = [];
    const place = ([c, r], size, jit) => ({ x: (c + 0.5) * cw + (Math.random() - 0.5) * cw * jit, y: (r + 0.5) * ch + (Math.random() - 0.5) * ch * jit, size });
    slots.forEach((s) => {
      if (tSlots.includes(s)) return;
      all.push({ ...place(s, g * (0.7 + Math.random() * 0.5), 0.7), p: Kid.pick(others), z: Kid.rand(1, 50) });
    });
    // Extra things on top so the picture is busy
    const extra = Math.round(slots.length * 0.35);
    for (let k = 0; k < extra; k++) {
      all.push({ x: Math.random() * W, y: Math.random() * H, size: g * (0.6 + Math.random() * 0.4), p: Kid.pick(others), z: Kid.rand(1, 50) });
    }
    targets = pickT.map((p, i) => {
      const t = { ...place(tSlots[i], g * 0.9, 0.4), p, z: Kid.rand(25, 45), target: true };
      const m = t.size * 0.6;  // keep the whole thing on screen
      t.x = Kid.clamp(t.x, m, W - m); t.y = Kid.clamp(t.y, m, H - m);
      all.push(t);
      return t;
    });

    const frag = document.createDocumentFragment();
    all.forEach((it) => {
      const el = document.createElement('span');
      el.className = 'fi';
      el.textContent = it.p[0];
      el.style.left = it.x + 'px';
      el.style.top = it.y + 'px';
      el.style.fontSize = it.size + 'px';
      el.style.zIndex = it.z;
      el.style.setProperty('--r', Kid.rand(-25, 25) + 'deg');
      it.el = el;
      frag.appendChild(el);
    });
    scene.appendChild(frag);

    targets = targets.map((t) => {
      const b = document.createElement('button');
      b.className = 'tool-btn find-btn';
      b.setAttribute('aria-label', t.p[1]);
      b.innerHTML = `<span class="e">${t.p[0]}</span><span class="t">${t.p[1]}</span>`;
      const o = { e: t.p[0], name: t.p[1], el: t.el, x: t.x, y: t.y, size: t.size, btn: b, found: false };
      b.onclick = () => {
        if (o.found) { Kid.say(o.name); return; }
        Kid.say('Find the ' + o.name + '!');
        hint(o);
      };
      tray.appendChild(b);
      return o;
    });

    const names = targets.map((t) => t.name);
    const list = names.length > 1 ? names.slice(0, -1).join(', the ') + ' and the ' + names[names.length - 1] : names[0];
    setTimeout(() => Kid.say('Can you find the ' + list + '?'), 300);
  }

  function hint(t) {
    t.el.classList.remove('hint');
    void t.el.offsetWidth;
    t.el.classList.add('hint');
  }

  function wiggle(el) {
    el.classList.remove('wiggle');
    void el.offsetWidth;
    el.classList.add('wiggle');
  }

  scene.addEventListener('pointerdown', (e) => {
    const r = scene.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    // Forgiving: a tap near a hidden thing counts, even if something is drawn on top of it
    let best = null, bd = 1e9;
    for (const t of targets) {
      if (t.found) continue;
      const d = Math.hypot(t.x - x, t.y - y);
      if (d < t.size * 0.6 && d < bd) { best = t; bd = d; }
    }
    if (best) { found(best); return; }
    const under = document.elementsFromPoint(e.clientX, e.clientY).find((el) => el.classList && el.classList.contains('fi'));
    if (under) wiggle(under);
    Kid.tone(330, 0.1, 'sine', 0.12);
  });

  function found(t) {
    t.found = true;
    t.el.classList.remove('hint');
    t.el.classList.add('found');
    t.btn.classList.add('done');
    Kid.sfx.good();
    const left = targets.filter((x) => !x.found).length;
    if (!left) {
      setTimeout(() => {
        Kid.sfx.win(); Kid.confetti(120);
        Kid.say('You found them all! Hooray!');
      }, 500);
      nextTimer = setTimeout(build, 5000);
    } else {
      Kid.say('You found the ' + t.name + '!');
    }
  }

  // Give a gentle hint if nobody has found anything for a while
  setInterval(() => {
    const left = targets.filter((x) => !x.found);
    if (left.length && document.visibilityState === 'visible' && performance.now() - lastTap > 15000) {
      hint(Kid.pick(left)); lastTap = performance.now();
    }
  }, 3000);
  let lastTap = performance.now();
  scene.addEventListener('pointerdown', () => { lastTap = performance.now(); }, true);

  document.getElementById('newScene').addEventListener('click', () => { build(); Kid.sfx.whoosh(); });
  let rt = 0, lastW = 0, lastH = 0;
  window.addEventListener('resize', () => {
    clearTimeout(rt);
    rt = setTimeout(() => {
      // Only rebuild when the size really changes (phones fire resize when the address bar moves)
      if (Math.abs(scene.clientWidth - lastW) > 40 || Math.abs(scene.clientHeight - lastH) > 80) { lastW = scene.clientWidth; lastH = scene.clientHeight; build(); }
    }, 300);
  });
  lastW = scene.clientWidth; lastH = scene.clientHeight;
  build();
  window.__find = { get targets() { return targets; } };
})();
