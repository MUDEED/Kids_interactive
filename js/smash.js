/* Smash: a pretend old-school computer desktop to wreck with silly tools. */
(function () {
  'use strict';

  const wrap = document.getElementById('smashWrap');
  const desk = document.getElementById('desk');
  const fx = document.getElementById('fx');
  const dctx = desk.getContext('2d');
  const fctx = fx.getContext('2d');
  const toolsEl = document.getElementById('tools');

  const TOOLS = [
    { id: 'hammer', e: '🔨', name: 'Hammer' },
    { id: 'paint', e: '🎨', name: 'Paint' },
    { id: 'crayon', e: '🖍️', name: 'Crayon' },
    { id: 'chomp', e: '🦖', name: 'Chomp' },
    { id: 'sticker', e: '⭐', name: 'Stickers' },
    { id: 'boom', e: '💥', name: 'Boom' },
    { id: 'wash', e: '💦', name: 'Wash' },
  ];
  const BRIGHT = ['#ff3b3b', '#ff8c1a', '#ffd60a', '#2ecc40', '#1e7bff', '#9b59f6', '#ff6fb5', '#00c2c7'];
  const STICKERS = ['🦄', '🌈', '⭐', '🐶', '🍩', '🦖', '🐱', '🚀', '🍕', '🐸', '🌸', '🎈'];
  const EMOJI = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
  const UI = 'Tahoma, Verdana, "Segoe UI", sans-serif';
  const MONO = '"Courier New", Courier, monospace';

  let W = 0, H = 0, dpr = 1, u = 40, drawn = false;
  const clean = document.createElement('canvas'); // spotless copy of the desktop, for washing
  let tool = 'hammer';
  let cursor = null;
  const downs = new Map();
  const parts = [];
  const swings = [];
  const rnd = (a, b) => a + Math.random() * (b - a);

  /* ---------- Size ---------- */
  function resize() {
    const r = { width: wrap.clientWidth, height: wrap.clientHeight }; // inside the monitor frame
    if (!r.width || !r.height) return;
    let old = null;
    if (drawn) {
      old = document.createElement('canvas');
      old.width = desk.width;
      old.height = desk.height;
      old.getContext('2d').drawImage(desk, 0, 0);
    }
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = r.width;
    H = r.height;
    u = Kid.clamp(Math.min(W, H) / 11, 30, 64);
    [desk, fx].forEach((c) => { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); });
    dctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    fctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (old) {
      dctx.drawImage(old, 0, 0, W, H);
      const oc = document.createElement('canvas');
      oc.width = clean.width; oc.height = clean.height;
      oc.getContext('2d').drawImage(clean, 0, 0);
      clean.width = desk.width; clean.height = desk.height;
      clean.getContext('2d').drawImage(oc, 0, 0, clean.width, clean.height);
    } else { newDesktop(); drawn = true; }
  }
  function newDesktop() {
    drawDesktop();
    clean.width = desk.width;
    clean.height = desk.height;
    clean.getContext('2d').drawImage(desk, 0, 0);
  }
  new ResizeObserver(resize).observe(wrap);

  /* ---------- The old computer desktop ---------- */
  function bevel(g, x, y, w, h, inset, face = '#c6c6c6') {
    g.fillStyle = face;
    g.fillRect(x, y, w, h);
    g.fillStyle = inset ? '#7b7b7b' : '#ffffff';
    g.fillRect(x, y, w, 2); g.fillRect(x, y, 2, h);
    g.fillStyle = inset ? '#ffffff' : '#5a5a5a';
    g.fillRect(x, y + h - 2, w, 2); g.fillRect(x + w - 2, y, 2, h);
    if (!inset) { g.fillStyle = '#2a2a2a'; g.fillRect(x, y + h - 1, w, 1); g.fillRect(x + w - 1, y, 1, h); }
  }
  function text(g, s, x, y, size, color, font = UI, align = 'left', bold = false) {
    g.font = `${bold ? 'bold ' : ''}${size}px ${font}`;
    g.fillStyle = color;
    g.textAlign = align;
    g.textBaseline = 'middle';
    g.fillText(s, x, y);
  }
  function emoji(g, e, x, y, size) {
    g.font = `${size}px ${EMOJI}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(e, x, y);
  }

  function drawWindow(g, x, y, w, h, title, icon) {
    g.fillStyle = 'rgba(0,0,0,.28)';
    g.fillRect(x + 7, y + 7, w, h);
    bevel(g, x, y, w, h, false);
    const tb = Kid.clamp(u * 0.5, 18, 30);
    const grad = g.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0, '#0a1f8f');
    grad.addColorStop(1, '#3d8fe0');
    g.fillStyle = grad;
    g.fillRect(x + 4, y + 4, w - 8, tb);
    emoji(g, icon, x + 6 + tb * 0.45, y + 4 + tb / 2, tb * 0.7);
    text(g, title, x + 10 + tb, y + 4 + tb / 2 + 1, tb * 0.56, '#fff', UI, 'left', true);
    const bs = tb - 6;
    ['×', '□', '_'].forEach((s, i) => {
      const bx = x + w - 6 - (i + 1) * (bs + 3);
      bevel(g, bx, y + 7, bs, bs - 1, false);
      text(g, s, bx + bs / 2, y + 7 + bs / 2, bs * 0.8, '#000', UI, 'center', true);
    });
    return { x: x + 6, y: y + 6 + tb + 2, w: w - 12, h: h - tb - 14 };
  }

  function place(w, h, fx_, fy_, taskH) {
    w = Math.min(w, W - 24);
    h = Math.min(h, H - taskH - 24);
    const x = Kid.clamp(W * fx_ + rnd(-u * 0.4, u * 0.4), 12, W - w - 12);
    const y = Kid.clamp(H * fy_ + rnd(-u * 0.3, u * 0.3), 12, H - taskH - h - 12);
    return [x, y, w, h];
  }

  function drawDesktop() {
    const g = dctx;
    g.fillStyle = '#1b9c96';
    g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(255,255,255,.04)';
    for (let y = 0; y < H; y += 4) g.fillRect(0, y, W, 1);

    const taskH = Kid.clamp(u * 0.85, 32, 50);

    // Desktop icons
    const icons = [['💻', 'Computer'], ['📁', 'My Toys'], ['🎵', 'Songs'], ['🖼️', 'Pictures'], ['🗑️', 'Trash']];
    let iy = u * 0.9;
    icons.forEach(([e, name]) => {
      if (iy > H - taskH - u) return;
      emoji(g, e, u * 1.0, iy, u * 0.85);
      g.font = `${u * 0.27}px ${UI}`;
      const tw = g.measureText(name).width;
      g.fillStyle = 'rgba(0,0,90,.5)';
      g.fillRect(u - tw / 2 - 3, iy + u * 0.58 - u * 0.17, tw + 6, u * 0.34);
      text(g, name, u * 1.0, iy + u * 0.59, u * 0.27, '#fff', UI, 'center');
      iy += u * 1.75;
    });

    // Notes window
    {
      const [x, y, w, h] = place(u * 8.5, u * 5.4, 0.2, 0.06, taskH);
      const c = drawWindow(g, x, y, w, h, 'My Notes', '📝');
      const mb = u * 0.42;
      text(g, 'File   Edit   Help', c.x + 6, c.y + mb / 2, mb * 0.6, '#000');
      bevel(g, c.x, c.y + mb, c.w, c.h - mb, true, '#ffffff');
      const lines = ['Dear diary,', 'Today I built a castle! 🏰', 'My dog says woof 🐶', 'Pizza is yummy 🍕', 'I can count: 1 2 3 4 5', 'Bye bye! 👋'];
      const lh = Kid.clamp(u * 0.42, 14, 26);
      lines.forEach((l, i) => {
        const ly = c.y + mb + 10 + lh * (i + 0.5);
        if (ly < c.y + c.h - 8) text(g, l, c.x + 10, ly, lh * 0.72, '#111', MONO);
      });
    }

    // Calculator window
    {
      const [x, y, w, h] = place(u * 4.3, u * 5.6, 0.62, 0.1, taskH);
      const c = drawWindow(g, x, y, w, h, 'Numbers', '🧮');
      const dh = c.h * 0.17;
      bevel(g, c.x + 4, c.y + 4, c.w - 8, dh, true, '#e8ffe0');
      text(g, '2 + 2 = 4', c.x + c.w - 12, c.y + 4 + dh / 2, dh * 0.5, '#000', MONO, 'right', true);
      const keys = ['7', '8', '9', '÷', '4', '5', '6', '×', '1', '2', '3', '−', '0', '.', '=', '+'];
      const gx = c.x + 4, gy = c.y + dh + 12, gw = c.w - 8, gh = c.h - dh - 16;
      const kw = gw / 4, kh = gh / 4;
      keys.forEach((k, i) => {
        const kx = gx + (i % 4) * kw, ky = gy + Math.floor(i / 4) * kh;
        bevel(g, kx + 2, ky + 2, kw - 4, kh - 4, false, i % 4 === 3 ? '#d6d0ff' : '#c6c6c6');
        text(g, k, kx + kw / 2, ky + kh / 2, Math.min(kw, kh) * 0.42, '#000', UI, 'center', true);
      });
    }

    // Paint window
    {
      const [x, y, w, h] = place(u * 8, u * 5, 0.28, 0.46, taskH);
      const c = drawWindow(g, x, y, w, h, 'Doodle Paint', '🖌️');
      const pal = Kid.clamp(u * 0.42, 14, 26);
      bevel(g, c.x, c.y, c.w, c.h - pal - 6, true, '#ffffff');
      // a little doodle
      const cx = c.x + c.w * 0.25, cy = c.y + c.h * 0.32, s = Math.min(c.w, c.h) * 0.12;
      g.strokeStyle = '#ffb300'; g.lineWidth = 3;
      for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; g.beginPath(); g.moveTo(cx + Math.cos(a) * s * 1.3, cy + Math.sin(a) * s * 1.3); g.lineTo(cx + Math.cos(a) * s * 1.9, cy + Math.sin(a) * s * 1.9); g.stroke(); }
      g.fillStyle = '#ffd60a'; g.beginPath(); g.arc(cx, cy, s, 0, Math.PI * 2); g.fill();
      const hx = c.x + c.w * 0.6, hy = c.y + c.h * 0.62 - pal;
      g.fillStyle = '#ff6b6b'; g.fillRect(hx - s * 1.3, hy - s, s * 2.6, s * 2);
      g.fillStyle = '#1e7bff'; g.beginPath(); g.moveTo(hx - s * 1.6, hy - s); g.lineTo(hx, hy - s * 2.3); g.lineTo(hx + s * 1.6, hy - s); g.fill();
      g.fillStyle = '#2ecc40'; g.fillRect(c.x + 3, hy + s, c.w - 6, s * 0.4);
      BRIGHT.concat(['#000', '#fff', '#8b5a2b']).forEach((col, i) => {
        bevel(g, c.x + i * (pal + 3), c.y + c.h - pal, pal, pal, true, col);
      });
    }

    // Pop-up message
    {
      const [x, y, w, h] = place(u * 6, u * 2.9, 0.52, 0.52, taskH);
      const c = drawWindow(g, x, y, w, h, 'Hello!', '💬');
      emoji(g, '⚠️', c.x + u * 0.7, c.y + c.h * 0.38, u * 0.8);
      text(g, 'Are you ready to play?', c.x + u * 1.35, c.y + c.h * 0.38, Kid.clamp(u * 0.3, 12, 20), '#000');
      const bw = u * 1.8, bh = u * 0.6;
      bevel(g, c.x + c.w / 2 - bw / 2, c.y + c.h - bh - 6, bw, bh, false);
      text(g, 'OK', c.x + c.w / 2, c.y + c.h - bh / 2 - 6, bh * 0.45, '#000', UI, 'center', true);
    }

    // Taskbar
    bevel(g, 0, H - taskH, W, taskH, false);
    const pb = u * 2.2;
    bevel(g, 4, H - taskH + 4, pb, taskH - 8, false);
    text(g, '🌈 Play', 4 + pb / 2, H - taskH / 2, taskH * 0.4, '#000', UI, 'center', true);
    ['📝 Notes', '🧮 Numbers', '🖌️ Paint'].forEach((t, i) => {
      const bx = pb + 14 + i * (u * 2.4 + 6);
      if (bx + u * 2.4 < W - u * 2.4) {
        bevel(g, bx, H - taskH + 4, u * 2.4, taskH - 8, i === 0);
        text(g, t, bx + 8, H - taskH / 2, taskH * 0.34, '#000');
      }
    });
    const now = new Date();
    const clock = now.getHours() % 12 || 12;
    const ck = `${clock}:${String(now.getMinutes()).padStart(2, '0')} ${now.getHours() < 12 ? 'AM' : 'PM'}`;
    bevel(g, W - u * 2.1 - 4, H - taskH + 4, u * 2.1, taskH - 8, true);
    text(g, ck, W - u * 1.05 - 4, H - taskH / 2, taskH * 0.34, '#000', UI, 'center');
  }

  /* ---------- Damage (painted onto the desktop for good) ---------- */
  function crackLine(g, x, y, a, len, depth) {
    const pts = [[x, y]];
    let px = x, py = y;
    for (let s = 0; s < 6; s++) {
      a += rnd(-0.35, 0.35);
      px += (Math.cos(a) * len) / 6;
      py += (Math.sin(a) * len) / 6;
      pts.push([px, py]);
      if (depth > 0 && Math.random() < 0.28) crackLine(g, px, py, a + (Math.random() < 0.5 ? -1 : 1) * rnd(0.5, 1), len * 0.45, depth - 1);
    }
    const path = () => { g.beginPath(); pts.forEach(([qx, qy], i) => (i ? g.lineTo(qx, qy) : g.moveTo(qx, qy))); };
    g.lineJoin = 'round';
    path(); g.strokeStyle = 'rgba(20,20,30,.85)'; g.lineWidth = depth > 1 ? 2.6 : 1.8; g.stroke();
    g.save(); g.translate(1.2, 1.2); path(); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 1; g.stroke(); g.restore();
  }
  function crack(x, y, scale = 1) {
    const g = dctx;
    const R = Kid.clamp(Math.min(W, H) * 0.2, 70, 190) * scale;
    const dent = g.createRadialGradient(x, y, 0, x, y, R * 0.16);
    dent.addColorStop(0, 'rgba(10,10,20,.7)');
    dent.addColorStop(1, 'rgba(10,10,20,0)');
    g.fillStyle = dent;
    g.beginPath(); g.arc(x, y, R * 0.16, 0, Math.PI * 2); g.fill();
    const n = Kid.rand(7, 10);
    for (let i = 0; i < n; i++) crackLine(g, x, y, (i / n) * Math.PI * 2 + rnd(-0.3, 0.3), R * rnd(0.45, 1), 2);
    // ring of small cracks
    g.strokeStyle = 'rgba(20,20,30,.6)';
    g.lineWidth = 1.4;
    g.beginPath();
    for (let i = 0; i <= 14; i++) {
      const a = (i / 14) * Math.PI * 2, rr = R * 0.28 * rnd(0.8, 1.2);
      if (i === 0 || Math.random() < 0.25) g.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
      else g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    g.stroke();
  }

  function splat(x, y, col) {
    const g = dctx;
    const r = Kid.clamp(Math.min(W, H) * 0.05, 22, 52) * rnd(0.8, 1.3);
    g.fillStyle = col;
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    for (let k = 0; k < 11; k++) {
      const a = rnd(0, Math.PI * 2), d = r * rnd(0.7, 1.9);
      g.beginPath(); g.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, r * rnd(0.08, 0.32), 0, Math.PI * 2); g.fill();
    }
    for (let k = 0; k < 3; k++) {
      const dx = rnd(-0.7, 0.7) * r, len = r * rnd(0.6, 2), w = r * 0.2;
      g.fillRect(x + dx - w / 2, y, w, len);
      g.beginPath(); g.arc(x + dx, y + len, w * 0.75, 0, Math.PI * 2); g.fill();
    }
    g.fillStyle = 'rgba(255,255,255,.35)';
    g.beginPath(); g.ellipse(x - r * 0.35, y - r * 0.35, r * 0.25, r * 0.15, -0.6, 0, Math.PI * 2); g.fill();
  }

  function bite(x, y) {
    const g = dctx;
    const r = Kid.clamp(Math.min(W, H) * 0.055, 24, 54);
    g.save();
    g.beginPath();
    for (let i = 0; i <= 48; i++) {
      const a = (i / 48) * Math.PI * 2;
      const rr = r * (1 - 0.14 * Math.abs(Math.sin(a * 7)));
      const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
      i ? g.lineTo(px, py) : g.moveTo(px, py);
    }
    g.closePath();
    g.lineWidth = 6;
    g.strokeStyle = 'rgba(0,0,0,.35)';
    g.stroke();
    g.clip();
    const sp = g.createRadialGradient(x, y, 0, x, y, r);
    sp.addColorStop(0, '#2b1b5a');
    sp.addColorStop(1, '#07071a');
    g.fillStyle = sp;
    g.fillRect(x - r - 4, y - r - 4, r * 2 + 8, r * 2 + 8);
    g.fillStyle = '#fff';
    for (let i = 0; i < 9; i++) g.fillRect(x + rnd(-r, r), y + rnd(-r, r), 2, 2);
    g.restore();
  }

  function sticker(x, y) {
    const g = dctx;
    g.save();
    g.translate(x, y);
    g.rotate(rnd(-0.4, 0.4));
    const size = Kid.clamp(Math.min(W, H) * 0.12, 50, 110) * rnd(0.85, 1.2);
    // white sticker backing, then the picture
    g.fillStyle = '#ffffff';
    g.beginPath(); g.arc(0, 0, size * 0.62, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(0,0,0,.15)'; g.lineWidth = 2; g.stroke();
    emoji(g, Kid.pick(STICKERS), 0, size * 0.04, size);
    g.restore();
  }

  let crayonColor = BRIGHT[0];
  function crayon(a, b) {
    const g = dctx;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    const w = Kid.clamp(Math.min(W, H) * 0.022, 10, 18);
    [[0, 0, w, 0.85], [1.5, -1, w * 0.5, 0.35], [-1.5, 1, w * 0.4, 0.3]].forEach(([ox, oy, lw, al]) => {
      g.globalAlpha = al;
      g.strokeStyle = crayonColor;
      g.lineWidth = lw;
      g.beginPath(); g.moveTo(a.x + ox, a.y + oy); g.lineTo(b.x + ox, b.y + oy); g.stroke();
    });
    g.globalAlpha = 1;
  }

  function scorch(x, y) {
    const g = dctx;
    const R = Kid.clamp(Math.min(W, H) * 0.16, 60, 150);
    const s = g.createRadialGradient(x, y, 0, x, y, R);
    s.addColorStop(0, 'rgba(25,15,10,.95)');
    s.addColorStop(0.55, 'rgba(60,35,15,.6)');
    s.addColorStop(1, 'rgba(60,35,15,0)');
    g.fillStyle = s;
    g.beginPath();
    for (let i = 0; i <= 20; i++) {
      const a = (i / 20) * Math.PI * 2, rr = R * (i % 2 ? 0.75 : 1.05);
      i ? g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr) : g.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    g.fill();
    crack(x, y, 0.8);
  }

  // Wash: scrub with water to bring back the clean desktop
  function washSpot(x, y, r) {
    const g = dctx;
    [[1.25, 0.35], [1, 1]].forEach(([k, a]) => {
      g.save();
      g.globalAlpha = a;
      g.beginPath();
      g.arc(x, y, r * k, 0, Math.PI * 2);
      g.clip();
      g.drawImage(clean, 0, 0, W, H);
      g.restore();
    });
  }
  let lastSplash = 0;
  function wash(a, b, first) {
    const r = Kid.clamp(Math.min(W, H) * 0.07, 28, 60);
    const dist = Math.hypot(b.x - a.x, b.y - a.y);
    const steps = Math.max(1, Math.ceil(dist / (r * 0.35)));
    for (let i = 1; i <= steps; i++) washSpot(a.x + ((b.x - a.x) * i) / steps, a.y + ((b.y - a.y) * i) / steps, r);
    // water drops, bubbles and a ripple
    burst(b.x, b.y, first ? 14 : 3, 'drop', ['#7fd3ff', '#bfe9ff', '#4aa8ff', '#ffffff'], first ? 320 : 180);
    if (first || Math.random() < 0.35) bubbles(b.x, b.y, first ? 5 : 1);
    if (first || Math.random() < 0.2) swings.push({ kind: 'ripple', x: b.x, y: b.y, t: 0, r });
    const now = performance.now();
    if (first || now - lastSplash > 140) {
      lastSplash = now;
      Kid.noise(first ? 0.25 : 0.12, first ? 0.45 : 0.18, 900);
      Kid.tone(rnd(500, 900), 0.08, 'sine', 0.08, 0.02, rnd(1000, 1500));
    }
  }
  function bubbles(x, y, n) {
    for (let i = 0; i < n; i++) {
      parts.push({
        x: x + rnd(-20, 20), y: y + rnd(-10, 10), vx: rnd(-30, 30), vy: rnd(-90, -40),
        life: rnd(0.8, 1.6), kind: 'bubble', color: '#ffffff', size: rnd(5, 13), rot: 0, vr: 0,
      });
    }
  }

  /* ---------- Effects layer ---------- */
  function burst(x, y, n, kind, colors, speed = 300) {
    for (let i = 0; i < n; i++) {
      const a = rnd(0, Math.PI * 2), v = rnd(speed * 0.3, speed);
      parts.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - speed * 0.3,
        life: rnd(0.6, 1.2), max: 1.2, kind, color: Kid.pick(colors),
        size: kind === 'confetti' ? rnd(6, 12) : rnd(3, 8), rot: rnd(0, 6), vr: rnd(-10, 10),
      });
    }
  }
  function shake(power) {
    if (!wrap.animate) return;
    const k = [];
    for (let i = 0; i < 6; i++) k.push({ transform: `translate(${rnd(-power, power)}px, ${rnd(-power, power)}px) rotate(${rnd(-power, power) * 0.08}deg)` });
    k.push({ transform: 'none' });
    wrap.animate(k, { duration: 320, easing: 'ease-out' });
  }

  function drawFx(dt) {
    const g = fctx;
    g.clearRect(0, 0, W, H);
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.life -= dt;
      if (p.life <= 0) { parts.splice(i, 1); continue; }
      if (p.kind === 'bubble') p.vx += Math.sin(p.life * 8) * 40 * dt;
      else p.vy += 900 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
      g.globalAlpha = Math.min(1, p.life * 2);
      g.fillStyle = p.color;
      g.save();
      g.translate(p.x, p.y);
      g.rotate(p.rot);
      if (p.kind === 'bubble') {
        g.strokeStyle = 'rgba(255,255,255,.9)';
        g.fillStyle = 'rgba(190,230,255,.35)';
        g.lineWidth = 2;
        g.beginPath(); g.arc(0, 0, p.size, 0, Math.PI * 2); g.fill(); g.stroke();
        g.fillStyle = '#fff';
        g.beginPath(); g.arc(-p.size * 0.35, -p.size * 0.35, p.size * 0.22, 0, Math.PI * 2); g.fill();
      } else if (p.kind === 'drop' || p.kind === 'crumb') { g.beginPath(); g.arc(0, 0, p.size, 0, Math.PI * 2); g.fill(); }
      else g.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.66);
      g.restore();
    }
    g.globalAlpha = 1;

    // tool swing / chomp animations
    for (let i = swings.length - 1; i >= 0; i--) {
      const s = swings[i];
      s.t += dt;
      if (s.t > 0.3) { swings.splice(i, 1); continue; }
      const k = s.t / 0.3;
      g.save();
      g.translate(s.x, s.y);
      if (s.kind === 'hammer') { g.rotate(-0.9 + Math.sin(k * Math.PI) * 0.9); emoji(g, '🔨', u * 0.5, -u * 0.5, u * 1.5); }
      if (s.kind === 'chomp') { g.scale(1 + Math.sin(k * Math.PI) * 0.3, 1 + Math.sin(k * Math.PI) * 0.3); emoji(g, '🦖', u * 0.5, -u * 0.6, u * 1.5); }
      if (s.kind === 'boom') { g.globalAlpha = 1 - k; emoji(g, '💥', 0, 0, u * (2 + k * 3)); }
      if (s.kind === 'ripple') {
        g.globalAlpha = 1 - k;
        g.strokeStyle = '#bfe9ff';
        g.lineWidth = 4;
        g.beginPath(); g.ellipse(0, 0, s.r * (0.8 + k * 1.4), s.r * (0.5 + k * 0.9), 0, 0, Math.PI * 2); g.stroke();
      }
      g.restore();
    }

    // Big tool cursor for mouse and pen
    if (cursor && cursor.type !== 'touch' && !swings.some((s) => s.kind === tool)) {
      const t = TOOLS.find((x) => x.id === tool);
      g.save();
      g.translate(cursor.x, cursor.y);
      g.rotate(tool === 'hammer' ? -0.5 : 0);
      emoji(g, tool === 'wash' ? '🧽' : t.e, u * 0.45, -u * 0.45, u * 1.1);
      g.restore();
      g.fillStyle = '#fff';
      g.strokeStyle = '#2d2a32';
      g.lineWidth = 3;
      g.beginPath(); g.arc(cursor.x, cursor.y, 6, 0, Math.PI * 2); g.fill(); g.stroke();
    }
  }

  /* ---------- Using tools ---------- */
  let lastScratch = 0;
  function use(p, first) {
    switch (tool) {
      case 'hammer':
        if (!first) return;
        crack(p.x, p.y);
        burst(p.x, p.y, 14, 'chip', ['#d9e7ff', '#9fb3c8', '#ffffff', '#1b9c96'], 340);
        swings.push({ kind: 'hammer', x: p.x, y: p.y, t: 0 });
        shake(8);
        Kid.sfx.thud();
        Kid.noise(0.14, 0.45, 5200, 0.02);
        break;
      case 'paint': {
        const col = Kid.pick(BRIGHT);
        splat(p.x, p.y, col);
        burst(p.x, p.y, 10, 'drop', [col], 260);
        Kid.noise(0.12, 0.5, 600);
        Kid.tone(320, 0.14, 'sine', 0.18, 0, 110);
        break;
      }
      case 'crayon':
        if (first) { crayonColor = Kid.pick(BRIGHT); crayon(p, { x: p.x + 0.1, y: p.y + 0.1 }); }
        break;
      case 'chomp':
        bite(p.x, p.y);
        burst(p.x, p.y, 8, 'crumb', ['#c6c6c6', '#1b9c96', '#0a1f8f', '#ffffff'], 220);
        swings.push({ kind: 'chomp', x: p.x, y: p.y, t: 0 });
        Kid.tone(210, 0.08, 'sawtooth', 0.12);
        Kid.tone(150, 0.1, 'sawtooth', 0.12, 0.1);
        Kid.noise(0.08, 0.35, 1800, 0.05);
        break;
      case 'sticker':
        if (!first) return;
        sticker(p.x, p.y);
        Kid.sfx.pop();
        break;
      case 'wash':
        if (first) wash(p, p, true);
        break;
      case 'boom':
        if (!first) return;
        scorch(p.x, p.y);
        burst(p.x, p.y, 40, 'confetti', BRIGHT, 520);
        burst(p.x, p.y, 16, 'chip', ['#ffb300', '#ff5a1f', '#ffe14d'], 420);
        swings.push({ kind: 'boom', x: p.x, y: p.y, t: 0 });
        shake(18);
        Kid.sfx.boom();
        break;
    }
  }
  const SPACING = { paint: 70, chomp: 46 };

  function pt(e) {
    const r = wrap.getBoundingClientRect();
    const bw = wrap.clientLeft, bh = wrap.clientTop;
    return { x: e.clientX - r.left - bw, y: e.clientY - r.top - bh };
  }

  wrap.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    wrap.setPointerCapture(e.pointerId);
    const p = pt(e);
    downs.set(e.pointerId, { last: p, acc: 0 });
    cursor = { ...p, type: e.pointerType };
    use(p, true);
  });
  wrap.addEventListener('pointermove', (e) => {
    const p = pt(e);
    cursor = { ...p, type: e.pointerType };
    const d = downs.get(e.pointerId);
    if (!d) return;
    const dist = Math.hypot(p.x - d.last.x, p.y - d.last.y);
    if (tool === 'wash') {
      wash(d.last, p, false);
      d.last = p;
      return;
    }
    if (tool === 'crayon') {
      crayon(d.last, p);
      const now = performance.now();
      if (now - lastScratch > 90) { Kid.noise(0.05, 0.07, 2600); lastScratch = now; }
      d.last = p;
      return;
    }
    d.acc += dist;
    d.last = p;
    if (SPACING[tool] && d.acc > SPACING[tool]) { d.acc = 0; use(p, false); }
  });
  const up = (e) => downs.delete(e.pointerId);
  wrap.addEventListener('pointerup', up);
  wrap.addEventListener('pointercancel', up);
  wrap.addEventListener('pointerleave', () => { cursor = null; });

  /* ---------- Tool buttons ---------- */
  TOOLS.forEach((t, i) => {
    const b = document.createElement('button');
    b.className = 'tool-btn' + (i === 0 ? ' sel' : '');
    b.setAttribute('aria-label', t.name);
    b.innerHTML = `<span class="e">${t.e}</span><span class="t">${t.name}</span>`;
    b.onclick = () => {
      tool = t.id;
      toolsEl.querySelectorAll('.tool-btn').forEach((x) => x.classList.toggle('sel', x === b));
      Kid.say(t.name);
    };
    toolsEl.appendChild(b);
  });

  document.getElementById('fix').onclick = () => {
    parts.length = 0;
    newDesktop();
    Kid.sfx.whoosh();
    Kid.say('All fixed! Like new!');
    if (wrap.animate) wrap.animate([{ filter: 'brightness(2)' }, { filter: 'none' }], { duration: 400 });
  };

  let last = performance.now();
  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    drawFx(dt);
    requestAnimationFrame(frame);
  }
  resize();
  requestAnimationFrame(frame);
})();
