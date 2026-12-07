(function () {
  'use strict';

  const CARDS = [
    ['🐶', 'dog'], ['🐱', 'cat'], ['🦁', 'lion'], ['🐼', 'panda'], ['🐸', 'frog'], ['🐵', 'monkey'],
    ['🦄', 'unicorn'], ['🦊', 'fox'], ['🐰', 'bunny'], ['🐻', 'bear'], ['🐷', 'pig'], ['🐥', 'chick'],
    ['🐙', 'octopus'], ['🦉', 'owl'], ['🐢', 'turtle'], ['🦋', 'butterfly'], ['🍎', 'apple'], ['🚗', 'car'],
    ['🐮', 'cow'], ['🐔', 'chicken'], ['🐧', 'penguin'], ['🐘', 'elephant'], ['🦒', 'giraffe'], ['🦓', 'zebra'],
    ['🐬', 'dolphin'], ['🐳', 'whale'], ['🦀', 'crab'], ['🐝', 'bee'], ['🐞', 'ladybug'], ['🐌', 'snail'],
    ['🍌', 'banana'], ['🍓', 'strawberry'], ['🍉', 'watermelon'], ['🍇', 'grapes'], ['🥕', 'carrot'], ['🍦', 'ice cream'],
    ['🚀', 'rocket'], ['🚂', 'train'], ['✈️', 'airplane'], ['🚲', 'bike'], ['⚽', 'ball'], ['🌈', 'rainbow'],
    ['⭐', 'star'], ['🌻', 'sunflower'],
  ];
  const LEVELS = [
    { pairs: 3, cols: 3, rows: 2, emoji: '🐣', label: 'Easy', bg: '#2ecc40' },
    { pairs: 4, cols: 4, rows: 2, emoji: '🐥', label: 'Medium', bg: '#ff9f1c' },
    { pairs: 6, cols: 4, rows: 3, emoji: '🦁', label: 'Hard', bg: '#f15bb5' },
    { pairs: 18, cols: 6, rows: 6, emoji: '🤯', label: 'Super hard', bg: '#5b5fd6' },
  ];

  const main = document.getElementById('main');
  const done = document.getElementById('done');
  const levelsBtn = document.getElementById('levelsBtn');
  let level = null, open = [], matched = 0, busy = false, grid = null;

  function showLevels() {
    done.classList.add('hidden');
    levelsBtn.classList.add('hidden');
    grid = null;
    main.innerHTML = '<div class="level-pick"></div>';
    LEVELS.forEach((l) => {
      const b = document.createElement('button');
      b.className = 'level-btn';
      b.style.background = l.bg;
      b.innerHTML = `<span class="emoji">${l.emoji}</span>${l.label}<span style="font-size:.7em">${l.pairs * 2} cards</span>`;
      b.onclick = () => { Kid.sfx.pop(); start(l); };
      main.firstChild.appendChild(b);
    });
  }

  function layout() {
    if (!grid || !level) return;
    // Try every grid shape that fits the cards and keep the one with the biggest cards
    const n = level.pairs * 2;
    const gap = n > 24 ? 8 : 12;
    const fit = (c) => {
      const r = Math.ceil(n / c);
      return Math.floor(Math.min(
        (main.clientWidth - 24 - gap * (c - 1)) / c,
        (main.clientHeight - 24 - gap * (r - 1)) / r,
        190));
    };
    let cols = level.cols, cs = fit(cols);
    for (let c = 2; c <= n; c++) {
      if (n % c) continue;
      const v = fit(c);
      if (v > cs) { cs = v; cols = c; }
    }
    grid.style.gridTemplateColumns = `repeat(${cols}, ${cs}px)`;
    grid.style.setProperty('--cs', cs + 'px');
    grid.style.setProperty('--gap', gap + 'px');
  }
  new ResizeObserver(layout).observe(main);

  function start(l) {
    level = l;
    open = [];
    matched = 0;
    busy = false;
    done.classList.add('hidden');
    levelsBtn.classList.remove('hidden');
    const chosen = Kid.sample(CARDS, l.pairs);
    const deck = Kid.shuffle([...chosen, ...chosen]);
    main.innerHTML = '';
    grid = document.createElement('div');
    grid.className = 'mem-grid';
    deck.forEach(([e, name]) => {
      const c = document.createElement('button');
      c.className = 'mcard';
      c.dataset.name = name;
      c.setAttribute('aria-label', 'card');
      c.innerHTML = `<div class="inner"><div class="face back">?</div><div class="face front">${e}</div></div>`;
      c.onclick = () => flip(c);
      grid.appendChild(c);
    });
    main.appendChild(grid);
    layout();
    Kid.say('Find the pairs!');
  }

  function flip(c) {
    if (busy || c.classList.contains('up') || c.classList.contains('done')) return;
    c.classList.add('up');
    Kid.sfx.flip();
    open.push(c);
    if (open.length < 2) return;

    const [a, b] = open;
    open = [];
    if (a.dataset.name === b.dataset.name) {
      busy = true;
      setTimeout(() => {
        a.classList.add('done');
        b.classList.add('done');
        Kid.sfx.good();
        Kid.say(a.dataset.name + '!');
        matched++;
        busy = false;
        if (matched === level.pairs) setTimeout(win, 900);
      }, 400);
    } else {
      busy = true;
      setTimeout(() => {
        a.classList.remove('up');
        b.classList.remove('up');
        busy = false;
      }, 1100);
    }
  }

  function win() {
    done.classList.remove('hidden');
    Kid.sfx.win();
    Kid.confetti(120);
    Kid.say('You found them all! Great memory!');
  }

  document.getElementById('again').onclick = () => start(level);
  document.getElementById('levels').onclick = showLevels;
  levelsBtn.onclick = showLevels;
  showLevels();
})();
