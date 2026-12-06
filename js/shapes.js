(function () {
  'use strict';

  const puzzle = document.getElementById('puzzle');
  const roundEl = document.getElementById('round');
  const COLORS = Kid.colors.slice(0, 7);
  let round = 0, items = [], S = 120, W = 0, H = 0;

  function measure() {
    W = puzzle.clientWidth;
    H = puzzle.clientHeight;
    const n = items.length || 3;
    S = Math.floor(Kid.clamp(Math.min(W / (n + 0.8), H / 3.3), 60, 160));
    puzzle.style.setProperty('--s', S + 'px');
  }

  function place() {
    measure();
    const n = items.length;
    items.forEach((it) => {
      it.hx = (W * (it.holeSlot + 0.5)) / n;
      it.hy = H * 0.26;
      it.px = (W * (it.pieceSlot + 0.5)) / n;
      it.py = H * 0.74;
      setPos(it.hole, it.hx, it.hy);
      if (it.placed) setPos(it.piece, it.hx, it.hy);
      else if (!it.dragging) setPos(it.piece, it.px, it.py);
    });
  }
  new ResizeObserver(place).observe(puzzle);

  function setPos(el, x, y) {
    el.style.left = x + 'px';
    el.style.top = y + 'px';
  }

  function newRound() {
    round++;
    puzzle.innerHTML = '';
    const n = round === 1 ? 3 : 4;
    const names = Kid.sample(Kid.shapeNames, n);
    const colors = Kid.sample(COLORS, n);
    const holeOrder = Kid.shuffle([...Array(n).keys()]);
    let pieceOrder;
    do { pieceOrder = Kid.shuffle([...Array(n).keys()]); } while (pieceOrder.every((v, i) => v === holeOrder[i]));

    items = names.map((name, i) => {
      const hole = document.createElement('div');
      hole.className = 'hole';
      hole.innerHTML = Kid.shapeSVG(name, 'rgba(0,0,0,.07)', { stroke: 'rgba(0,0,0,.35)', strokeWidth: 3, dash: '7 6' });
      const piece = document.createElement('div');
      piece.className = 'piece';
      piece.innerHTML = Kid.shapeSVG(name, colors[i].hex, { stroke: 'rgba(0,0,0,.3)' });
      puzzle.appendChild(hole);
      puzzle.appendChild(piece);
      const it = { name, hole, piece, holeSlot: holeOrder[i], pieceSlot: pieceOrder[i], placed: false };
      drag(it);
      return it;
    });
    place();
    if (round === 1) Kid.say('Put each shape in its home!');
  }

  function drag(it) {
    const el = it.piece;
    let offX = 0, offY = 0;
    el.addEventListener('pointerdown', (e) => {
      if (it.placed) return;
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      const r = puzzle.getBoundingClientRect();
      offX = e.clientX - r.left - parseFloat(el.style.left);
      offY = e.clientY - r.top - parseFloat(el.style.top);
      it.dragging = true;
      el.classList.add('drag');
      Kid.say(it.name);
    });
    el.addEventListener('pointermove', (e) => {
      if (!it.dragging) return;
      const r = puzzle.getBoundingClientRect();
      setPos(el, Kid.clamp(e.clientX - r.left - offX, 0, W), Kid.clamp(e.clientY - r.top - offY, 0, H));
    });
    const up = () => {
      if (!it.dragging) return;
      it.dragging = false;
      el.classList.remove('drag');
      const x = parseFloat(el.style.left), y = parseFloat(el.style.top);
      const near = (o) => Math.hypot(o.hx - x, o.hy - y) < S * 0.6;
      if (near(it)) {
        it.placed = true;
        el.classList.add('placed');
        setPos(el, it.hx, it.hy);
        Kid.sfx.good();
        Kid.say(`Yes! ${it.name}!`);
        if (items.every((o) => o.placed)) {
          roundEl.textContent = '⭐ ' + round;
          setTimeout(() => { Kid.sfx.win(); Kid.confetti(100); Kid.say('Great job! All done!'); }, 600);
          setTimeout(newRound, 3200);
        }
      } else {
        if (items.some((o) => o !== it && !o.placed && near(o))) {
          Kid.sfx.oops();
          Kid.say('Hmm, try another home!');
        }
        setPos(el, it.px, it.py);
      }
    };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
  }

  newRound();
})();
