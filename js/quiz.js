(function () {
  'use strict';

  const ROUND = 5;
  const { pick, sample, shuffle, rand } = Kid;

  const LIGHT = ['yellow', 'white'];
  const pill = (c) => `<span class="pill${LIGHT.includes(c.name) ? ' light' : ''}" style="background:${c.hex}">${c.name}</span>`;

  const ANIMALS = [
    { name: 'cow', e: '🐮', sound: 'moo' }, { name: 'dog', e: '🐶', sound: 'woof woof' },
    { name: 'cat', e: '🐱', sound: 'meow' }, { name: 'duck', e: '🦆', sound: 'quack quack' },
    { name: 'pig', e: '🐷', sound: 'oink oink' }, { name: 'sheep', e: '🐑', sound: 'baa' },
    { name: 'lion', e: '🦁', sound: 'roar' }, { name: 'frog', e: '🐸', sound: 'ribbit' },
    { name: 'horse', e: '🐴', sound: 'neigh' }, { name: 'rooster', e: '🐓', sound: 'cock-a-doodle-doo' },
    { name: 'bee', e: '🐝', sound: 'buzz' }, { name: 'owl', e: '🦉', sound: 'hoo hoo' },
    { name: 'monkey', e: '🐵', sound: 'ooh ooh ah ah' }, { name: 'elephant', e: '🐘', sound: 'toot' },
  ];
  const THINGS = [
    { e: '🍎', one: 'apple', many: 'apples' }, { e: '⭐', one: 'star', many: 'stars' },
    { e: '🐶', one: 'puppy', many: 'puppies' }, { e: '🚗', one: 'car', many: 'cars' },
    { e: '🎈', one: 'balloon', many: 'balloons' }, { e: '🐟', one: 'fish', many: 'fish' },
    { e: '🌸', one: 'flower', many: 'flowers' }, { e: '🍌', one: 'banana', many: 'bananas' },
    { e: '🦆', one: 'duck', many: 'ducks' }, { e: '🍓', one: 'strawberry', many: 'strawberries' },
  ];
  const LETTERS = {
    A: ['apple', '🍎'], B: ['ball', '⚽'], C: ['cat', '🐱'], D: ['dog', '🐶'], E: ['elephant', '🐘'],
    F: ['fish', '🐟'], G: ['grapes', '🍇'], H: ['house', '🏠'], I: ['ice cream', '🍦'], J: ['juice', '🧃'],
    K: ['kite', '🪁'], L: ['lion', '🦁'], M: ['moon', '🌙'], N: ['nose', '👃'], O: ['orange', '🍊'],
    P: ['pig', '🐷'], Q: ['queen', '👸'], R: ['rainbow', '🌈'], S: ['sun', '☀️'], T: ['tree', '🌳'],
    U: ['umbrella', '☂️'], V: ['violin', '🎻'], W: ['whale', '🐳'], X: ['fox', '🦊'], Y: ['yo-yo', '🪀'], Z: ['zebra', '🦓'],
  };
  const LETTER_COLORS = ['#ff3b3b', '#ff8c1a', '#1e7bff', '#2ecc40', '#9b59f6', '#ff6fb5'];

  const TOPICS = {
    colors: {
      emoji: '🎨', label: 'Colors', bg: '#ff6b6b',
      make() {
        const opts = sample(Kid.colors, 3);
        const t = pick(opts);
        return {
          key: t.name,
          text: `Find ${pill(t)}`,
          speak: `Can you find ${t.name}?`,
          praise: `Yes! ${t.name}!`,
          answers: opts.map((c) => ({ html: `<div class="blob" style="background:${c.hex}"></div>`, correct: c === t })),
        };
      },
    },
    shapes: {
      emoji: '🔺', label: 'Shapes', bg: '#ff9f1c',
      make() {
        const names = sample(Kid.shapeNames, 3);
        const t = pick(names);
        const cols = sample(Kid.colors.slice(0, 7), 3);
        return {
          key: t,
          text: `Find the <u>${t}</u>`,
          speak: `Where is the ${t}?`,
          praise: `Yes! That's a ${t}!`,
          answers: names.map((n, i) => ({ html: Kid.shapeSVG(n, cols[i].hex), correct: n === t })),
        };
      },
    },
    counting: {
      emoji: '🔢', label: 'Counting', bg: '#4d96ff',
      make() {
        const n = rand(1, 6);
        const thing = pick(THINGS);
        const nums = shuffle([n, ...sample([1, 2, 3, 4, 5, 6].filter((x) => x !== n), 2)]);
        return {
          key: thing.e + n,
          text: `How many?`,
          speak: `How many ${thing.many}?`,
          praise: `Yes! ${n} ${n === 1 ? thing.one : thing.many}!`,
          visual: Array.from({ length: n }, (_, i) => `<span style="animation-delay:${i * 0.12}s">${thing.e}</span>`).join(''),
          answers: nums.map((x) => ({ html: `<div class="num">${x}</div><div class="dots">${'●'.repeat(x)}</div>`, correct: x === n })),
        };
      },
    },
    animals: {
      emoji: '🐮', label: 'Animals', bg: '#2ec4b6',
      make() {
        const opts = sample(ANIMALS, 3);
        const t = pick(opts);
        const bySound = Math.random() < 0.5;
        return {
          key: t.name,
          text: bySound ? `Who says “${t.sound}”?` : `Where is the ${t.name}?`,
          speak: bySound ? `Who says ${t.sound}?` : `Where is the ${t.name}?`,
          praise: `Yes! The ${t.name} says ${t.sound}!`,
          answers: opts.map((a) => ({ html: `<div class="emo">${a.e}</div>`, correct: a === t })),
        };
      },
    },
    letters: {
      emoji: '🔤', label: 'ABC', bg: '#9b5de5',
      make() {
        const opts = sample(Object.keys(LETTERS), 3);
        const t = pick(opts);
        const [word, e] = LETTERS[t];
        const cols = sample(LETTER_COLORS, 3);
        return {
          key: t,
          text: `Find the letter <b style="font-size:1.3em">${t}</b>`,
          speak: `Find the letter ${t}`,
          praise: t === 'X' ? `Yes! X! Fox ends with X!` : `Yes! ${t}! ${t} is for ${word}!`,
          after: e,
          answers: opts.map((l, i) => ({ html: `<div class="letter" style="color:${cols[i]}">${l}</div>`, correct: l === t })),
        };
      },
    },
    sizes: {
      emoji: '🐘', label: 'Big & Small', bg: '#f15bb5',
      make() {
        const thing = pick(['🐘', '🐻', '🍎', '🚗', '🐢', '🏠', '🌳', '⭐', '🐳']);
        const big = Math.random() < 0.5;
        const sizes = shuffle([0.35, 0.62, 1]);
        return {
          key: thing + big,
          text: big ? 'Which one is <b>BIG</b>?' : 'Which one is <small>small</small>?',
          speak: big ? 'Which one is the biggest?' : 'Which one is the smallest?',
          praise: big ? 'Yes! That one is big!' : 'Yes! That one is small!',
          answers: sizes.map((s) => ({
            html: `<div class="emo" style="font-size:calc(clamp(56px,13vw,110px)*${s})">${thing}</div>`,
            correct: big ? s === 1 : s === 0.35,
          })),
        };
      },
    },
  };

  /* ---------- Screens ---------- */
  const $ = (id) => document.getElementById(id);
  const topicsEl = $('topics'), gameEl = $('play'), doneEl = $('done');
  let topic = null, qi = 0, current = null, lastKey = null, locked = false, timer = null;

  Object.entries(TOPICS).forEach(([k, t]) => {
    const b = document.createElement('button');
    b.className = 'topic';
    b.style.background = t.bg;
    b.innerHTML = `<span class="emoji">${t.emoji}</span>${t.label}`;
    b.onclick = () => { Kid.sfx.pop(); Kid.say(t.label); setTimeout(() => start(k), 500); };
    $('topicGrid').appendChild(b);
  });

  function showTopics() {
    clearTimeout(timer);
    topicsEl.classList.remove('hidden');
    gameEl.classList.add('hidden');
    doneEl.classList.add('hidden');
    $('topicsBtn').classList.add('hidden');
  }

  function start(k) {
    topic = k;
    qi = 0;
    lastKey = null;
    topicsEl.classList.add('hidden');
    doneEl.classList.add('hidden');
    gameEl.classList.remove('hidden');
    $('topicsBtn').classList.remove('hidden');
    next();
  }

  function renderStars() {
    $('stars').innerHTML = Array.from({ length: ROUND }, (_, i) => `<span class="${i < qi ? '' : 'off'}">⭐</span>`).join('');
  }

  function next() {
    renderStars();
    if (qi >= ROUND) return finish();
    let q;
    do { q = TOPICS[topic].make(); } while (q.key === lastKey);
    lastKey = q.key;
    current = q;
    locked = false;
    $('qText').innerHTML = q.text;
    $('qVisual').innerHTML = q.visual || '';
    const ans = $('answers');
    ans.innerHTML = '';
    q.answers.forEach((a) => {
      const b = document.createElement('button');
      b.className = 'answer';
      b.innerHTML = a.html;
      b.onclick = () => choose(b, a);
      ans.appendChild(b);
    });
    Kid.say(q.speak);
  }

  function choose(btn, a) {
    if (locked || btn.classList.contains('wrong')) return;
    if (a.correct) {
      locked = true;
      btn.classList.add('correct');
      if (current.after) $('qVisual').innerHTML = `<span>${current.after}</span>`;
      Kid.sfx.good();
      Kid.confetti(30);
      Kid.say(current.praise);
      qi++;
      renderStars();
      timer = setTimeout(next, 2600);
    } else {
      btn.classList.add('wrong');
      Kid.sfx.oops();
      Kid.say('Try again!');
    }
  }

  function finish() {
    doneEl.classList.remove('hidden');
    Kid.sfx.win();
    Kid.confetti(120);
    Kid.say('Wow! You got all the stars! Great job!');
  }

  $('repeat').onclick = () => current && Kid.say(current.speak);
  $('again').onclick = () => start(topic);
  $('other').onclick = showTopics;
  $('topicsBtn').onclick = showTopics;
})();
