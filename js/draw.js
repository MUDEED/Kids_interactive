(function () {
  'use strict';

  const canvas = document.getElementById('board');
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  const COLORS = [
    { name: 'red', hex: '#ff3b3b' }, { name: 'orange', hex: '#ff8c1a' }, { name: 'yellow', hex: '#ffd60a' },
    { name: 'green', hex: '#2ecc40' }, { name: 'light blue', hex: '#5ccfff' }, { name: 'blue', hex: '#1e7bff' },
    { name: 'purple', hex: '#9b59f6' }, { name: 'pink', hex: '#ff6fb5' }, { name: 'brown', hex: '#8b5a2b' },
    { name: 'black', hex: '#2d2a32' },
  ];
  const SIZES = [8, 18, 36];
  const STAMPS = ['⭐', '❤️', '🌸', '🐶', '🐱', '🚗', '🦋', '☀️', '🌈', '🐟'];

  const state = { color: COLORS[0].hex, rainbow: false, size: SIZES[1], tool: 'brush', stamp: null, hue: 0 };
  const undo = [];
  const pointers = new Map();

  /* ---------- Canvas sizing (keeps the drawing when the screen rotates) ---------- */
  function resize() {
    const r = canvas.getBoundingClientRect();
    const w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
    if (w === canvas.width && h === canvas.height) return;
    let old = null;
    if (canvas.width && canvas.height) {
      old = document.createElement('canvas');
      old.width = canvas.width;
      old.height = canvas.height;
      old.getContext('2d').drawImage(canvas, 0, 0);
    }
    canvas.width = w;
    canvas.height = h;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, w, h);
    if (old) ctx.drawImage(old, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    undo.length = 0;
  }
  new ResizeObserver(resize).observe(canvas);
  resize();

  function pushUndo() {
    try {
      undo.push(ctx.getImageData(0, 0, canvas.width, canvas.height));
      if (undo.length > 8) undo.shift();
    } catch (e) { /* ignore */ }
  }

  function pos(e) {
    const r = canvas.getBoundingClientRect();
    const p = { x: e.clientX - r.left, y: e.clientY - r.top };
    if (e.pointerType === 'pen' && e.pressure > 0) p.pen = e.pressure;
    return p;
  }

  /* ---------- Brush preview that follows the mouse / pen ---------- */
  const bcur = document.getElementById('bcur');
  const stampSize = () => state.size * 2.6 + 20;
  function styleCursor() {
    bcur.className = 'brush-cursor' + (state.tool === 'stamp' ? ' stamp' : state.tool === 'eraser' ? ' eraser' : '');
    let d;
    if (state.tool === 'stamp') {
      d = stampSize();
      bcur.textContent = state.stamp;
      bcur.style.fontSize = d * 0.9 + 'px';
      bcur.style.background = 'none';
    } else {
      d = Math.max(state.tool === 'eraser' ? state.size * 1.6 : state.size, 10);
      bcur.textContent = '';
      bcur.style.background = state.rainbow
        ? 'conic-gradient(red, orange, yellow, lime, cyan, blue, violet, red)'
        : state.color;
    }
    bcur.style.width = bcur.style.height = d + 6 + 'px';
  }
  function moveCursor(e) {
    if (e.pointerType === 'touch') { bcur.style.display = 'none'; return; }
    const r = canvas.getBoundingClientRect();
    bcur.style.display = 'grid';
    bcur.style.transform = `translate(${e.clientX - r.left}px, ${e.clientY - r.top}px) translate(-50%, -50%)`;
  }
  canvas.addEventListener('pointermove', moveCursor);
  canvas.addEventListener('pointerdown', moveCursor);
  canvas.addEventListener('pointerleave', () => { bcur.style.display = 'none'; });
  document.querySelector('.tray').addEventListener('click', () => setTimeout(styleCursor));
  styleCursor();

  function strokeColor() {
    if (state.tool === 'eraser') return '#ffffff';
    if (state.rainbow) {
      state.hue = (state.hue + 4) % 360;
      return `hsl(${state.hue}, 95%, 55%)`;
    }
    return state.color;
  }

  function line(a, b) {
    ctx.strokeStyle = strokeColor();
    const w = state.tool === 'eraser' ? state.size * 1.6 : state.size;
    ctx.lineWidth = b.pen ? w * (0.4 + b.pen * 1.2) : w; // tablet pen: press harder = thicker
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }

  function stamp(p) {
    const size = stampSize();
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate((Math.random() - 0.5) * 0.5);
    ctx.font = `${size}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(state.stamp, 0, 0);
    ctx.restore();
    Kid.sfx.pop();
  }

  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    canvas.setPointerCapture(e.pointerId);
    const p = pos(e);
    if (pointers.size === 0) pushUndo();
    if (state.tool === 'stamp') { stamp(p); return; }
    pointers.set(e.pointerId, p);
    line(p, { x: p.x + 0.1, y: p.y + 0.1 });
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!pointers.has(e.pointerId)) return;
    const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
    let last = pointers.get(e.pointerId);
    for (const ev of evs.length ? evs : [e]) {
      const p = pos(ev);
      line(last, p);
      last = p;
    }
    pointers.set(e.pointerId, last);
  });
  const end = (e) => pointers.delete(e.pointerId);
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);

  /* ---------- Tray ---------- */
  const colorsRow = document.getElementById('colors');
  const toolsRow = document.getElementById('tools');

  function select(btn, row) {
    document.querySelectorAll('.tray .swatch[data-group="' + row + '"]').forEach((b) => b.classList.remove('sel'));
    if (btn) btn.classList.add('sel');
  }
  function clearModeSel() {
    document.querySelectorAll('.tray .swatch[data-group="mode"]').forEach((b) => b.classList.remove('sel'));
  }

  COLORS.forEach((c, i) => {
    const b = document.createElement('button');
    b.className = 'swatch' + (i === 0 ? ' sel' : '');
    b.dataset.group = 'color';
    b.style.background = c.hex;
    b.setAttribute('aria-label', c.name);
    b.onclick = () => {
      state.color = c.hex;
      state.rainbow = false;
      state.tool = 'brush';
      select(b, 'color');
      clearModeSel();
      Kid.say(c.name);
    };
    colorsRow.appendChild(b);
  });
  const rb = document.createElement('button');
  rb.className = 'swatch rainbow';
  rb.dataset.group = 'color';
  rb.setAttribute('aria-label', 'rainbow');
  rb.onclick = () => {
    state.rainbow = true;
    state.tool = 'brush';
    select(rb, 'color');
    clearModeSel();
    Kid.say('rainbow!');
  };
  colorsRow.appendChild(rb);

  SIZES.forEach((s, i) => {
    const b = document.createElement('button');
    b.className = 'swatch size-dot' + (i === 1 ? ' sel' : '');
    b.dataset.group = 'size';
    b.setAttribute('aria-label', ['small', 'medium', 'big'][i]);
    const d = Math.min(s, 36);
    b.innerHTML = `<i style="width:${d}px;height:${d}px"></i>`;
    b.onclick = () => { state.size = s; select(b, 'size'); Kid.sfx.tap(); };
    toolsRow.appendChild(b);
  });

  const sep = document.createElement('div');
  sep.className = 'tray-sep';
  toolsRow.appendChild(sep);

  const eraser = document.createElement('button');
  eraser.className = 'swatch';
  eraser.dataset.group = 'mode';
  eraser.textContent = '🧽';
  eraser.setAttribute('aria-label', 'eraser');
  eraser.onclick = () => {
    state.tool = 'eraser';
    clearModeSel();
    eraser.classList.add('sel');
    select(null, 'color');
    Kid.say('eraser');
  };
  toolsRow.appendChild(eraser);

  STAMPS.forEach((s) => {
    const b = document.createElement('button');
    b.className = 'swatch';
    b.dataset.group = 'mode';
    b.textContent = s;
    b.onclick = () => {
      state.tool = 'stamp';
      state.stamp = s;
      clearModeSel();
      b.classList.add('sel');
      select(null, 'color');
      Kid.sfx.pop();
    };
    toolsRow.appendChild(b);
  });

  /* ---------- Top buttons ---------- */
  document.getElementById('undo').onclick = () => {
    const img = undo.pop();
    if (img) {
      ctx.putImageData(img, 0, 0);
      Kid.sfx.whoosh();
    }
  };
  document.getElementById('clear').onclick = () => {
    pushUndo();
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.restore();
    Kid.sfx.whoosh();
  };
  document.getElementById('save').onclick = () => {
    canvas.toBlob((blob) => {
      if (!blob) return;
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'my-drawing.png';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      Kid.sfx.good();
      Kid.say('Saved!');
    });
  };
})();
