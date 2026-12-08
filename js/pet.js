/* Pet: a cartoon pet to stroke, boop, feed, play ball with, bathe and put to bed. */
(function () {
  'use strict';

  const wrap = document.getElementById('petWrap');
  const svg = document.getElementById('pet');
  const toolsEl = document.getElementById('petTools');

  const PETS = {
    dog: { name: 'Puppy', main: '#d9a066', light: '#f6dfbd', dark: '#8a5a2b', food: ['🦴', 'Bone'], sound: 'Woof woof!' },
    cat: { name: 'Kitty', main: '#ffa44f', light: '#ffe2c4', dark: '#d9772a', food: ['🐟', 'Fish'], sound: 'Meow!' },
    bunny: { name: 'Bunny', main: '#eeeeee', light: '#ffffff', dark: '#ffb3c7', food: ['🥕', 'Carrot'], sound: 'Hop hop!' },
    panda: { name: 'Panda', main: '#ffffff', light: '#ffffff', dark: '#2d2a32', food: ['🎋', 'Bamboo'], sound: 'Hee hee!' },
  };
  const ORDER = Object.keys(PETS);
  let kind = ORDER.includes(Kid.load('pet-kind')) ? Kid.load('pet-kind') : 'dog';

  const MOUTH = { x: 200, y: 226 }, NOSE = { x: 200, y: 200 };
  let asleep = false, eating = false, happyUntil = 0;

  /* ---------- Drawing the pet ---------- */
  function ears(p) {
    if (kind === 'dog') return `
      <ellipse cx="102" cy="150" rx="34" ry="72" fill="${p.dark}" transform="rotate(18 102 150)"/>
      <ellipse cx="298" cy="150" rx="34" ry="72" fill="${p.dark}" transform="rotate(-18 298 150)"/>`;
    if (kind === 'cat') return `
      <path d="M100 120 L112 30 L180 80Z" fill="${p.main}" stroke="${p.dark}" stroke-width="5" stroke-linejoin="round"/>
      <path d="M300 120 L288 30 L220 80Z" fill="${p.main}" stroke="${p.dark}" stroke-width="5" stroke-linejoin="round"/>
      <path d="M118 100 L124 55 L160 82Z" fill="#ffb3c7"/><path d="M282 100 L276 55 L240 82Z" fill="#ffb3c7"/>`;
    if (kind === 'bunny') return `
      <ellipse cx="150" cy="40" rx="30" ry="85" fill="${p.main}" stroke="#d6d6d6" stroke-width="4" transform="rotate(-10 150 40)"/>
      <ellipse cx="250" cy="40" rx="30" ry="85" fill="${p.main}" stroke="#d6d6d6" stroke-width="4" transform="rotate(10 250 40)"/>
      <ellipse cx="150" cy="45" rx="15" ry="62" fill="#ffb3c7" transform="rotate(-10 150 45)"/>
      <ellipse cx="250" cy="45" rx="15" ry="62" fill="#ffb3c7" transform="rotate(10 250 45)"/>`;
    return `<circle cx="115" cy="85" r="38" fill="${p.dark}"/><circle cx="285" cy="85" r="38" fill="${p.dark}"/>`;
  }

  function tail(p) {
    if (kind === 'dog') return `<path class="tail" d="M290 300 C330 290 345 250 335 215" stroke="${p.main}" stroke-width="22" fill="none" stroke-linecap="round"/>`;
    if (kind === 'cat') return `<path class="tail" d="M285 315 C350 320 365 260 345 220 C335 200 350 180 365 185" stroke="${p.dark}" stroke-width="18" fill="none" stroke-linecap="round"/>`;
    if (kind === 'bunny') return `<circle class="tail" cx="300" cy="320" r="26" fill="#ffffff" stroke="#d6d6d6" stroke-width="4"/>`;
    return `<circle class="tail" cx="298" cy="322" r="18" fill="${p.dark}"/>`;
  }

  function draw() {
    const p = PETS[kind];
    const line = kind === 'panda' || kind === 'bunny' ? '#c9c9c9' : p.dark;
    const panda = kind === 'panda';
    svg.innerHTML = `
      <ellipse cx="200" cy="378" rx="130" ry="16" fill="rgba(0,0,0,0.12)"/>
      ${tail(p)}
      <g class="body">
        <ellipse cx="200" cy="305" rx="108" ry="74" fill="${p.main}" stroke="${line}" stroke-width="4"/>
        <ellipse cx="200" cy="318" rx="62" ry="48" fill="${p.light}"/>
        <ellipse cx="140" cy="368" rx="32" ry="18" fill="${panda ? p.dark : p.main}" stroke="${line}" stroke-width="4"/>
        <ellipse cx="260" cy="368" rx="32" ry="18" fill="${panda ? p.dark : p.main}" stroke="${line}" stroke-width="4"/>
      </g>
      <g class="head" id="head">
        ${kind === 'dog' ? '' : ears(p)}
        <circle cx="200" cy="165" r="112" fill="${p.main}" stroke="${line}" stroke-width="4"/>
        ${kind === 'dog' ? ears(p) : ''}
        ${panda ? `<ellipse cx="152" cy="160" rx="30" ry="38" fill="${p.dark}" transform="rotate(25 152 160)"/>
                   <ellipse cx="248" cy="160" rx="30" ry="38" fill="${p.dark}" transform="rotate(-25 248 160)"/>` : ''}
        <ellipse cx="200" cy="212" rx="58" ry="40" fill="${p.light}"/>
        <g class="cheeks"><circle cx="120" cy="205" r="20" fill="#ff8ec7"/><circle cx="280" cy="205" r="20" fill="#ff8ec7"/></g>
        <g id="eyesOpen">
          <g id="eyeL"><ellipse cx="152" cy="160" rx="17" ry="22" fill="${panda ? '#fff' : '#2d2a32'}"/>
            ${panda ? '<circle cx="152" cy="162" r="11" fill="#2d2a32"/>' : ''}<circle cx="158" cy="152" r="6" fill="#fff"/></g>
          <g id="eyeR"><ellipse cx="248" cy="160" rx="17" ry="22" fill="${panda ? '#fff' : '#2d2a32'}"/>
            ${panda ? '<circle cx="248" cy="162" r="11" fill="#2d2a32"/>' : ''}<circle cx="254" cy="152" r="6" fill="#fff"/></g>
        </g>
        <g id="eyesHappy" style="display:none" stroke="${panda ? '#fff' : '#2d2a32'}" stroke-width="7" fill="none" stroke-linecap="round">
          <path d="M134 166 Q152 140 170 166"/><path d="M230 166 Q248 140 266 166"/>
        </g>
        <g id="eyesSleep" style="display:none" stroke="${panda ? '#fff' : '#2d2a32'}" stroke-width="7" fill="none" stroke-linecap="round">
          <path d="M134 160 Q152 176 170 160"/><path d="M230 160 Q248 176 266 160"/>
        </g>
        <ellipse id="nose" cx="200" cy="198" rx="${kind === 'bunny' || kind === 'cat' ? 12 : 18}" ry="${kind === 'bunny' || kind === 'cat' ? 9 : 13}" fill="${kind === 'bunny' || kind === 'cat' ? '#ff7aa8' : '#2d2a32'}"/>
        ${kind === 'cat' ? `<g stroke="#8a5a2b" stroke-width="3" stroke-linecap="round"><path d="M150 210 L95 200 M150 220 L95 226 M250 210 L305 200 M250 220 L305 226"/></g>` : ''}
        <path id="smile" d="M176 216 Q188 234 200 218 Q212 234 224 216" stroke="#2d2a32" stroke-width="5" fill="none" stroke-linecap="round"/>
        <g id="mouthOpen" style="display:none">
          <ellipse cx="200" cy="232" rx="22" ry="20" fill="#7a2335"/>
          <ellipse cx="200" cy="244" rx="13" ry="8" fill="#ff7aa8"/>
        </g>
        ${kind === 'bunny' ? '<rect x="190" y="222" width="20" height="14" rx="3" fill="#fff" stroke="#c9c9c9" stroke-width="2"/>' : ''}
      </g>`;
    face();
  }

  const $ = (id) => svg.querySelector('#' + id);

  // Pick the right eyes and mouth for what the pet is doing
  function face() {
    const happy = performance.now() < happyUntil;
    $('eyesOpen').style.display = !asleep && !happy ? '' : 'none';
    $('eyesHappy').style.display = !asleep && happy ? '' : 'none';
    $('eyesSleep').style.display = asleep ? '' : 'none';
    wrap.classList.toggle('happy', happy && !asleep);
  }

  /* ---------- Helpers ---------- */
  // Screen point -> drawing units (the drawing is 400 x 400)
  function toSvg(cx, cy) {
    const m = svg.getScreenCTM();
    if (!m) return { x: 200, y: 200 };
    const p = new DOMPoint(cx, cy).matrixTransform(m.inverse());
    return { x: p.x, y: p.y };
  }
  function toScreen(x, y) {
    const m = svg.getScreenCTM();
    const r = wrap.getBoundingClientRect();
    const p = new DOMPoint(x, y).matrixTransform(m);
    return { x: p.x - r.left, y: p.y - r.top };
  }
  const onPet = (p) => Math.hypot(p.x - 200, p.y - 170) < 125 || Math.hypot((p.x - 200) / 112, (p.y - 305) / 78) < 1;

  function float(emoji, x, y, cls = 'float-up', size) {
    if (wrap.querySelectorAll('.pet-fx').length > 40) return null; // keep it light
    const el = document.createElement('span');
    el.className = 'pet-fx ' + cls;
    el.textContent = emoji;
    el.style.left = x + 'px'; el.style.top = y + 'px';
    if (size) el.style.fontSize = size + 'px';
    el.style.setProperty('--dx', Kid.rand(-40, 40) + 'px');
    el.addEventListener('animationend', () => el.remove());
    wrap.appendChild(el);
    return el;
  }

  function animate(cls) {
    const h = $('head');
    h.classList.remove(cls); void h.getBoundingClientRect(); h.classList.add(cls);
    setTimeout(() => h.classList.remove(cls), 700);
  }

  function makeHappy(ms) { happyUntil = Math.max(happyUntil, performance.now() + ms); face(); }

  let lastSay = 0;
  function sayOnce(text, gap = 3500) {
    const now = performance.now();
    if (now - lastSay > gap) { lastSay = now; Kid.say(text); }
  }

  /* ---------- Eyes follow your finger, and blink ---------- */
  let look = { x: 200, y: 260 };
  function lookAt(p) { look = p; }
  function updateEyes() {
    const L = $('eyeL'), R = $('eyeR');
    if (!L) return;
    [[L, 152], [R, 248]].forEach(([g, cx]) => {
      const dx = look.x - cx, dy = look.y - 160, d = Math.hypot(dx, dy) || 1;
      const k = Math.min(1, d / 120) * 7;
      g.setAttribute('transform', `translate(${(dx / d) * k} ${(dy / d) * k})`);
    });
  }
  function blink() {
    const e = $('eyesOpen');
    if (e && !asleep) {
      e.classList.add('blink');
      setTimeout(() => e.classList.remove('blink'), 140);
    }
    setTimeout(blink, Kid.rand(2200, 5000));
  }

  /* ---------- Stroking, tapping, booping ---------- */
  let down = null, strokeLen = 0, lastPurr = 0, hearts = 0;
  wrap.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.bubble')) return;
    const p = toSvg(e.clientX, e.clientY);
    down = { x: e.clientX, y: e.clientY, t: performance.now(), moved: 0, last: { x: e.clientX, y: e.clientY } };
    lookAt(p);
    wrap.setPointerCapture(e.pointerId);
  });
  wrap.addEventListener('pointermove', (e) => {
    const p = toSvg(e.clientX, e.clientY);
    if (!asleep) lookAt(p);
    if (!down) return;
    const d = Math.hypot(e.clientX - down.last.x, e.clientY - down.last.y);
    down.last = { x: e.clientX, y: e.clientY };
    down.moved += d;
    if (!onPet(p) || down.moved < 12) return;
    strokeLen += d;
    makeHappy(900);
    const now = performance.now();
    if (now - lastPurr > 160) {
      lastPurr = now;
      Kid.tone(asleep ? 70 : 95 + Math.random() * 20, 0.16, 'sine', 0.18);
    }
    if (strokeLen > 45) {
      strokeLen = 0; hearts++;
      const r = wrap.getBoundingClientRect();
      float(Kid.pick(['❤️', '💖', '💕', '💗']), e.clientX - r.left, e.clientY - r.top);
      if (hearts % 12 === 0 && !asleep) sayOnce(Kid.pick(['I love you!', 'That feels nice!', 'More please!', 'Hee hee!', 'So cozy!']));
    }
  });
  const up = (e) => {
    if (!down) return;
    const tap = down.moved < 12 && performance.now() - down.t < 400;
    const p = toSvg(e.clientX, e.clientY);
    down = null;
    if (!tap || eating) return;
    if (asleep) { if (onPet(p)) wake(); return; }
    if (Math.hypot(p.x - NOSE.x, p.y - NOSE.y) < 26) {
      // Boop!
      const n = $('nose'); n.classList.remove('boop'); void n.getBoundingClientRect(); n.classList.add('boop');
      Kid.tone(500, 0.18, 'sine', 0.25, 0, 1100);
      makeHappy(800);
      sayOnce('Boop!', 1200);
      return;
    }
    if (onPet(p)) {
      animate('jump');
      makeHappy(900);
      [660, 880, 990].forEach((f, i) => Kid.tone(f, 0.09, 'triangle', 0.15, i * 0.08));
      sayOnce(PETS[kind].sound, 1500);
    }
  };
  wrap.addEventListener('pointerup', up);
  wrap.addEventListener('pointercancel', () => { down = null; });
  wrap.addEventListener('pointerleave', () => { if (!down) look = { x: 200, y: 260 }; });

  /* ---------- Things to do ---------- */
  function feed(btn) {
    if (eating) return;
    if (asleep) wake();
    eating = true;
    const r = wrap.getBoundingClientRect(), b = btn.getBoundingClientRect();
    const from = { x: b.left + b.width / 2 - r.left, y: b.top + b.height / 2 - r.top };
    const to = toScreen(MOUTH.x, MOUTH.y);
    const el = document.createElement('span');
    el.className = 'pet-fx pet-food';
    el.textContent = PETS[kind].food[0];
    wrap.appendChild(el);
    lookAt({ x: 200, y: 400 });
    $('smile').style.display = 'none'; $('mouthOpen').style.display = '';
    el.animate([
      { left: from.x + 'px', top: from.y + 'px', transform: 'translate(-50%,-50%) scale(1)' },
      { left: (from.x + to.x) / 2 + 'px', top: Math.min(from.y, to.y) - 80 + 'px', transform: 'translate(-50%,-50%) scale(1.3) rotate(180deg)', offset: 0.5 },
      { left: to.x + 'px', top: to.y + 'px', transform: 'translate(-50%,-50%) scale(0.5) rotate(360deg)' },
    ], { duration: 800, easing: 'ease-in-out', fill: 'forwards' }).onfinish = () => {
      el.remove();
      let n = 0;
      const chew = setInterval(() => {
        const open = n % 2 === 0;
        $('smile').style.display = open ? '' : 'none';
        $('mouthOpen').style.display = open ? 'none' : '';
        if (open) {
          Kid.noise(0.07, 0.3, 900);
          const s = toScreen(MOUTH.x + Kid.rand(-30, 30), MOUTH.y + 20);
          float('✨', s.x, s.y, 'crumb', 18);
        }
        if (++n >= 6) {
          clearInterval(chew);
          $('smile').style.display = ''; $('mouthOpen').style.display = 'none';
          eating = false; makeHappy(1500); animate('jump');
          Kid.say(Kid.pick(['Yum yum!', 'Yummy!', 'Thank you!', 'Delicious!']));
        }
      }, 220);
    };
  }

  function ball() {
    if (asleep) wake();
    const r = wrap.getBoundingClientRect();
    const el = document.createElement('span');
    el.className = 'pet-fx pet-ball';
    el.textContent = Kid.pick(['🎾', '⚽', '🏀', '🔴']);
    wrap.appendChild(el);
    const W = r.width, H = r.height, floor = H * 0.86;
    const ltr = Math.random() < 0.5;
    const xs = ltr ? [-40, W * 0.3, W * 0.6, W + 40] : [W + 40, W * 0.7, W * 0.4, -40];
    const frames = [];
    for (let i = 0; i <= 30; i++) {
      const t = i / 30, seg = Math.min(2, Math.floor(t * 3)), lt = t * 3 - seg;
      const x = xs[seg] + (xs[seg + 1] - xs[seg]) * lt;
      const hgt = (H * 0.45) / (seg + 1);
      frames.push({ left: x + 'px', top: floor - Math.sin(lt * Math.PI) * hgt + 'px', transform: `translate(-50%,-50%) rotate(${t * 720 * (ltr ? 1 : -1)}deg)` });
    }
    const anim = el.animate(frames, { duration: 2200, easing: 'linear', fill: 'forwards' });
    let bounces = 0;
    const follow = () => {
      if (!el.isConnected) return;
      const b = el.getBoundingClientRect();
      lookAt(toSvg(b.left + b.width / 2, b.top + b.height / 2));
      requestAnimationFrame(follow);
    };
    follow();
    const bounceT = setInterval(() => { if (bounces++ < 3) { Kid.sfx.thud(); animate('jump'); } }, 733);
    anim.onfinish = () => {
      clearInterval(bounceT); el.remove(); makeHappy(1500);
      look = { x: 200, y: 260 };
      Kid.say(Kid.pick(['Again! Again!', 'That was fun!', 'Woo hoo!']));
    };
  }

  function bath() {
    if (asleep) wake();
    makeHappy(2500);
    Kid.say('Bath time! Pop the bubbles!');
    const r = wrap.getBoundingClientRect();
    for (let i = 0; i < 14; i++) {
      setTimeout(() => {
        const c = toScreen(Kid.rand(90, 310), Kid.rand(80, 360));
        const b = document.createElement('span');
        b.className = 'pet-fx bubble';
        const s = Kid.rand(34, 70);
        b.style.width = b.style.height = s + 'px';
        b.style.left = c.x + 'px'; b.style.top = c.y + 'px';
        b.style.setProperty('--dx', Kid.rand(-30, 30) + 'px');
        b.style.animationDuration = Kid.rand(5, 9) + 's';
        b.addEventListener('pointerdown', (e) => {
          e.stopPropagation();
          Kid.sfx.pop(); makeHappy(800);
          b.classList.add('popped');
          setTimeout(() => b.remove(), 200);
        });
        b.addEventListener('animationend', (e) => { if (e.animationName === 'bubble-up') b.remove(); });
        wrap.appendChild(b);
      }, i * 140);
    }
    void r;
  }

  let zzz = 0;
  function sleep() {
    asleep = true; happyUntil = 0; face();
    wrap.classList.add('night');
    sleepBtn.innerHTML = '<span class="e">☀️</span><span class="t">Wake up</span>';
    Kid.say('Good night!');
    clearInterval(zzz);
    zzz = setInterval(() => {
      const s = toScreen(Kid.rand(250, 290), 80);
      float('💤', s.x, s.y, 'float-up', 34);
      Kid.tone(110, 0.8, 'sine', 0.06, 0, 80);
    }, 1400);
  }
  function wake() {
    asleep = false; clearInterval(zzz);
    wrap.classList.remove('night');
    sleepBtn.innerHTML = '<span class="e">💤</span><span class="t">Sleep</span>';
    face(); animate('jump');
    Kid.say('Good morning!');
  }

  function nextPet() {
    if (asleep) wake();
    kind = ORDER[(ORDER.indexOf(kind) + 1) % ORDER.length];
    Kid.save('pet-kind', kind);
    draw(); animate('jump');
    foodBtn.innerHTML = `<span class="e">${PETS[kind].food[0]}</span><span class="t">${PETS[kind].food[1]}</span>`;
    Kid.say('Hi! I am ' + PETS[kind].name + '!');
  }

  function button(e, t, fn) {
    const b = document.createElement('button');
    b.className = 'tool-btn';
    b.setAttribute('aria-label', t);
    b.innerHTML = `<span class="e">${e}</span><span class="t">${t}</span>`;
    b.onclick = () => fn(b);
    toolsEl.appendChild(b);
    return b;
  }
  const foodBtn = button(PETS[kind].food[0], PETS[kind].food[1], feed);
  button('🎾', 'Ball', ball);
  button('🛁', 'Bath', bath);
  const sleepBtn = button('💤', 'Sleep', () => (asleep ? wake() : sleep()));
  button('🔄', 'New pet', nextPet);

  /* ---------- Loop ---------- */
  function frame() {
    updateEyes();
    if (happyUntil && performance.now() > happyUntil) { happyUntil = 0; face(); }
    requestAnimationFrame(frame);
  }

  draw();
  requestAnimationFrame(frame);
  setTimeout(blink, 2000);
  setTimeout(() => Kid.say('Hi! I am ' + PETS[kind].name + '! Pet me!'), 400);
  window.__pet = { get kind() { return kind; }, get asleep() { return asleep; }, get eating() { return eating; } };
})();
