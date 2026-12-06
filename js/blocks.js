/* Build: snap-together toy blocks (like interlocking waffle cubes) with roofs, domes and flags. */
(function () {
  'use strict';

  const cv = document.getElementById('room');
  const ctx = cv.getContext('2d');
  const colorRow = document.getElementById('trayColors');
  const pieceRow = document.getElementById('trayPieces');

  const COLORS = [
    { name: 'green', hex: '#a6d924' }, { name: 'red', hex: '#e8322b' }, { name: 'yellow', hex: '#ffcc1f' },
    { name: 'blue', hex: '#2f86ff' }, { name: 'orange', hex: '#ff8a1f' }, { name: 'pink', hex: '#ff6fb5' },
    { name: 'purple', hex: '#9b59f6' }, { name: 'white', hex: '#f4f1ea' },
  ];
  const PIECES = [
    { type: 'cube', deco: 'plain', name: 'block' },
    { type: 'cube', deco: 'window', name: 'window' },
    { type: 'cube', deco: 'door', name: 'door' },
    { type: 'cube', deco: 'face', name: 'happy block' },
    { type: 'roof', name: 'roof' },
    { type: 'dome', name: 'palace roof' },
    { type: 'tower', name: 'castle top' },
    { type: 'flag', name: 'flag' },
  ];
  const DECOS = ['plain', 'window', 'door', 'face'];
  const DECO_WORDS = { plain: 'block', window: 'window', door: 'door', face: 'hello!' };

  let color = COLORS[0].hex;
  let W = 0, H = 0, dpr = 1, C = 64, cols = 8, rows = 6, ox = 0, groundY = 0;
  const grid = new Map();
  let drag = null;
  let selected = null; // the block showing the turn button
  let time = 0;
  let building = [];
  const poofs = [];

  /* ---------- Grid helpers (row 0 = on the grass) ---------- */
  const key = (c, r) => c + ',' + r;
  const at = (c, r) => grid.get(key(c, r));
  const put = (p, c, r) => { p.c = c; p.r = r; grid.set(key(c, r), p); };
  const take = (p) => grid.delete(key(p.c, p.r));
  const cellX = (c) => ox + c * C;
  const cellY = (r) => groundY - (r + 1) * C;

  // Cubes click onto the side of other cubes; everything can sit on top of something
  function supported(c, r, type) {
    if (r === 0 || at(c, r - 1)) return true;
    if (type === 'cube') {
      const L = at(c - 1, r), R = at(c + 1, r);
      return !!((L && L.type === 'cube') || (R && R.type === 'cube'));
    }
    return false;
  }

  // Where would a piece land if dropped at (x, y)?
  function target(x, y, type) {
    const c = Math.floor((x - ox) / C);
    if (c < 0 || c >= cols) return null;
    let r = Kid.clamp(Math.floor((groundY - y) / C), 0, rows - 1);
    while (r < rows && at(c, r)) r++;
    if (r >= rows) return null;
    while (r > 0 && !supported(c, r, type)) r--;
    return { c, r };
  }

  // Pieces that lost their support fall down
  function settle() {
    let moved = true;
    while (moved) {
      moved = false;
      const sup = new Set();
      const queue = [];
      grid.forEach((p) => { if (p.r === 0) { sup.add(p); queue.push(p); } });
      while (queue.length) {
        const p = queue.shift();
        const next = [at(p.c, p.r + 1)];
        if (p.type === 'cube') {
          [at(p.c - 1, p.r), at(p.c + 1, p.r)].forEach((q) => { if (q && q.type === 'cube') next.push(q); });
        }
        next.forEach((q) => { if (q && !sup.has(q)) { sup.add(q); queue.push(q); } });
      }
      [...grid.values()].filter((p) => !sup.has(p)).sort((a, b) => a.r - b.r).forEach((p) => {
        if (p.r > 0 && !at(p.c, p.r - 1)) {
          take(p);
          put(p, p.c, p.r - 1);
          p.dy -= C;
          moved = true;
        }
      });
    }
  }

  /* ---------- Layout ---------- */
  function resize() {
    const r = cv.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = r.width;
    H = r.height;
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
    const grass = Kid.clamp(H * 0.09, 24, 56);
    // Small enough for tall buildings: about 10 floors fit on screen
    C = Math.floor(Kid.clamp(Math.min(W / 9, (H - grass - 24) / 10), 34, 80));
    cols = Math.max(3, Math.floor((W - 16) / C));
    rows = Math.max(3, Math.floor((H - grass - 20) / C));
    ox = Math.round((W - cols * C) / 2);
    groundY = H - grass;
    // Keep what was built if the screen changes size
    const all = [...grid.values()].sort((a, b) => a.r - b.r);
    grid.clear();
    all.forEach((p) => {
      const c = Math.min(p.c, cols - 1);
      let r = Math.min(p.r, rows - 1);
      while (r < rows && at(c, r)) r++;
      if (r < rows) { p.dx = p.dy = 0; put(p, c, r); }
    });
    settle();
  }
  new ResizeObserver(resize).observe(cv);

  /* ---------- Drawing pieces ---------- */
  function shade(hex, amt) {
    const n = [1, 3, 5].map((i) => Kid.clamp(parseInt(hex.slice(i, i + 2), 16) + amt, 0, 255));
    return `rgb(${n.join(',')})`;
  }
  function rr(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }

  // The interlocking toy cube
  function drawCube(g, x, y, s, col, deco) {
    const pad = s * 0.03;
    x += pad; y += pad; s -= pad * 2;
    const t = s * 0.12;           // thickness of the bumpy edge
    const n = 5;                   // bumps per side
    const dark = shade(col, -45);
    rr(g, x, y, s, s, s * 0.07);
    g.fillStyle = col;
    g.fill();
    // notches along the edges, like the clip-together rim
    g.fillStyle = shade(col, -28);
    for (let i = 1; i < n; i += 2) {
      const a = (s * i) / n, w = s / n;
      g.fillRect(x + a, y, w, t * 0.8);
      g.fillRect(x + a, y + s - t * 0.8, w, t * 0.8);
      g.fillRect(x, y + a, t * 0.8, w);
      g.fillRect(x + s - t * 0.8, y + a, t * 0.8, w);
    }
    // bump highlights
    g.fillStyle = 'rgba(255,255,255,.35)';
    for (let i = 0; i < n; i += 2) {
      const a = (s * i) / n;
      g.fillRect(x + a + s * 0.03, y + s * 0.02, s / n - s * 0.06, t * 0.25);
    }
    // raised inner panel
    rr(g, x + t, y + t, s - 2 * t, s - 2 * t, s * 0.05);
    g.fillStyle = shade(col, 12);
    g.fill();
    g.lineWidth = Math.max(1.5, s * 0.025);
    g.strokeStyle = shade(col, -30);
    g.stroke();
    // outline
    rr(g, x, y, s, s, s * 0.07);
    g.lineWidth = Math.max(1.5, s * 0.03);
    g.strokeStyle = dark;
    g.stroke();

    const cx = x + s / 2;
    g.lineCap = 'round';
    if (deco === 'window') {
      const ww = s * 0.46, wh = s * 0.56, wx = cx - ww / 2, wy = y + s * 0.2;
      archPath(g, wx, wy, ww, wh);
      g.fillStyle = '#d8f1ff';
      g.fill();
      g.lineWidth = s * 0.05;
      g.strokeStyle = '#ffffff';
      g.stroke();
      g.lineWidth = s * 0.03;
      g.beginPath();
      g.moveTo(cx, wy + ww * 0.25); g.lineTo(cx, wy + wh);
      g.moveTo(wx, wy + wh * 0.45); g.lineTo(wx + ww, wy + wh * 0.45);
      g.moveTo(wx, wy + wh * 0.72); g.lineTo(wx + ww, wy + wh * 0.72);
      g.stroke();
      g.fillStyle = 'rgba(255,255,255,.6)';
      g.fillRect(wx + ww * 0.1, wy + wh * 0.5, ww * 0.12, wh * 0.18);
    } else if (deco === 'door') {
      const dw = s * 0.42, dh = s * 0.64, dx = cx - dw / 2, dy = y + s - t - dh;
      archPath(g, dx, dy, dw, dh);
      g.fillStyle = '#b8743a';
      g.fill();
      g.lineWidth = s * 0.045;
      g.strokeStyle = '#ffffff';
      g.stroke();
      g.strokeStyle = 'rgba(80,40,10,.35)';
      g.lineWidth = s * 0.02;
      g.beginPath(); g.moveTo(cx, dy + dw * 0.3); g.lineTo(cx, dy + dh); g.stroke();
      g.fillStyle = '#ffd60a';
      g.beginPath(); g.arc(cx + dw * 0.28, dy + dh * 0.6, s * 0.035, 0, Math.PI * 2); g.fill();
    } else if (deco === 'face') {
      const ink = '#2d2a32';
      g.fillStyle = ink;
      rr(g, cx - s * 0.2, y + s * 0.28, s * 0.1, s * 0.18, s * 0.04); g.fill();
      rr(g, cx + s * 0.1, y + s * 0.28, s * 0.1, s * 0.18, s * 0.04); g.fill();
      g.fillStyle = '#fff';
      g.fillRect(cx - s * 0.17, y + s * 0.3, s * 0.035, s * 0.05);
      g.fillRect(cx + s * 0.13, y + s * 0.3, s * 0.035, s * 0.05);
      // big smile with two teeth
      g.beginPath();
      g.moveTo(cx - s * 0.2, y + s * 0.56);
      g.quadraticCurveTo(cx, y + s * 0.8, cx + s * 0.2, y + s * 0.56);
      g.closePath();
      g.fillStyle = ink;
      g.fill();
      g.fillStyle = '#fff';
      g.fillRect(cx - s * 0.09, y + s * 0.565, s * 0.08, s * 0.07);
      g.fillRect(cx + s * 0.01, y + s * 0.565, s * 0.08, s * 0.07);
      g.fillStyle = 'rgba(255,120,150,.45)';
      g.beginPath(); g.arc(cx - s * 0.27, y + s * 0.55, s * 0.05, 0, Math.PI * 2); g.arc(cx + s * 0.27, y + s * 0.55, s * 0.05, 0, Math.PI * 2); g.fill();
    }
  }
  function archPath(g, x, y, w, h) {
    g.beginPath();
    g.moveTo(x, y + h);
    g.lineTo(x, y + w * 0.4);
    g.quadraticCurveTo(x, y, x + w / 2, y);
    g.quadraticCurveTo(x + w, y, x + w, y + w * 0.4);
    g.lineTo(x + w, y + h);
    g.closePath();
  }

  // Roof over a run of n cells (joins neighbours into one big roof)
  function drawRoof(g, x, y, s, n, col) {
    const over = s * 0.12, bottom = y + s, top = y + s * 0.12;
    const x0 = x - over, x1 = x + n * s + over;
    const outline = () => {
      g.beginPath();
      if (n === 1) {
        g.moveTo(x0, bottom); g.lineTo(x + s / 2, top); g.lineTo(x1, bottom);
      } else {
        g.moveTo(x0, bottom); g.lineTo(x + s * 0.55, top); g.lineTo(x + n * s - s * 0.55, top); g.lineTo(x1, bottom);
      }
      g.closePath();
    };
    outline();
    g.fillStyle = col;
    g.fill();
    g.save();
    g.clip();
    g.strokeStyle = shade(col, -40);
    g.lineWidth = Math.max(1, s * 0.025);
    for (let yy = bottom - s * 0.18; yy > top; yy -= s * 0.18) {
      g.beginPath(); g.moveTo(x0, yy); g.lineTo(x1, yy); g.stroke();
      const off = Math.round((bottom - yy) / (s * 0.18)) % 2 ? s * 0.11 : 0;
      for (let xx = x0 + off; xx < x1; xx += s * 0.22) {
        g.beginPath(); g.moveTo(xx, yy); g.lineTo(xx, yy + s * 0.18); g.stroke();
      }
    }
    g.fillStyle = 'rgba(255,255,255,.25)';
    g.fillRect(x0, top, x1 - x0, s * 0.06);
    g.restore();
    outline();
    g.lineWidth = Math.max(1.5, s * 0.035);
    g.lineJoin = 'round';
    g.strokeStyle = shade(col, -60);
    g.stroke();
    // eave board
    rr(g, x0, bottom - s * 0.08, x1 - x0, s * 0.1, s * 0.03);
    g.fillStyle = shade(col, -35);
    g.fill();
  }

  // Palace onion dome
  function drawDome(g, x, y, s, col) {
    const cx = x + s / 2, b = y + s;
    const gold = '#ffc83d';
    rr(g, x + s * 0.12, b - s * 0.2, s * 0.76, s * 0.2, s * 0.03);
    g.fillStyle = gold; g.fill();
    g.lineWidth = Math.max(1.5, s * 0.03); g.strokeStyle = '#b8860b'; g.stroke();
    const bulb = () => {
      g.beginPath();
      g.moveTo(cx - s * 0.36, b - s * 0.2);
      g.bezierCurveTo(cx - s * 0.56, b - s * 0.48, cx - s * 0.12, b - s * 0.6, cx, b - s * 0.84);
      g.bezierCurveTo(cx + s * 0.12, b - s * 0.6, cx + s * 0.56, b - s * 0.48, cx + s * 0.36, b - s * 0.2);
      g.closePath();
    };
    bulb();
    g.fillStyle = col; g.fill();
    g.save(); g.clip();
    g.strokeStyle = 'rgba(255,255,255,.35)';
    g.lineWidth = s * 0.05;
    for (let i = -2; i <= 2; i++) {
      g.beginPath(); g.moveTo(cx + i * s * 0.16, b - s * 0.2); g.quadraticCurveTo(cx + i * s * 0.12, b - s * 0.55, cx, b - s * 0.84); g.stroke();
    }
    g.restore();
    bulb();
    g.lineWidth = Math.max(1.5, s * 0.03); g.strokeStyle = shade(col, -60); g.stroke();
    g.strokeStyle = '#b8860b'; g.lineWidth = s * 0.04;
    g.beginPath(); g.moveTo(cx, b - s * 0.84); g.lineTo(cx, b - s * 0.98); g.stroke();
    g.fillStyle = gold;
    g.beginPath(); g.arc(cx, b - s * 0.9, s * 0.05, 0, Math.PI * 2); g.fill();
  }

  // Castle battlement top
  function drawTower(g, x, y, s, col) {
    const b = y + s, pad = s * 0.03;
    const base = s * 0.38, mh = s * 0.3, mw = s * 0.22;
    g.fillStyle = col;
    g.strokeStyle = shade(col, -50);
    g.lineWidth = Math.max(1.5, s * 0.03);
    const x0 = x + pad, x1 = x + s - pad, top = b - base - mh, mid = b - base, xm = x + s / 2 - mw / 2;
    g.beginPath();
    [[x0, b], [x0, top], [x0 + mw, top], [x0 + mw, mid], [xm, mid], [xm, top], [xm + mw, top], [xm + mw, mid],
      [x1 - mw, mid], [x1 - mw, top], [x1, top], [x1, b]].forEach(([px, py], i) => (i ? g.lineTo(px, py) : g.moveTo(px, py)));
    g.closePath();
    g.fill(); g.stroke();
    g.fillStyle = 'rgba(255,255,255,.3)';
    g.fillRect(x + pad * 2, b - base - mh + 2, s * 0.18, s * 0.04);
    g.fillStyle = shade(col, -60);
    rr(g, x + s / 2 - s * 0.04, b - base * 0.8, s * 0.08, base * 0.55, s * 0.04); g.fill();
  }

  // Waving flag on a pole
  function drawFlag(g, x, y, s, col, t) {
    const px = x + s * 0.3, b = y + s, top = y + s * 0.05;
    g.fillStyle = '#7a7f8a';
    rr(g, px - s * 0.12, b - s * 0.08, s * 0.24, s * 0.08, s * 0.03); g.fill();
    g.strokeStyle = '#5b606b'; g.lineWidth = s * 0.05; g.lineCap = 'round';
    g.beginPath(); g.moveTo(px, b - s * 0.05); g.lineTo(px, top); g.stroke();
    g.fillStyle = '#ffc83d';
    g.beginPath(); g.arc(px, top, s * 0.05, 0, Math.PI * 2); g.fill();
    const fw = s * 0.6, fh = s * 0.36, fy = top + s * 0.06;
    g.beginPath();
    g.moveTo(px, fy);
    for (let i = 0; i <= 10; i++) {
      const xx = px + (fw * i) / 10;
      g.lineTo(xx, fy + Math.sin(t * 5 + i * 0.7) * s * 0.04 * (i / 10));
    }
    for (let i = 10; i >= 0; i--) {
      const xx = px + (fw * i) / 10;
      g.lineTo(xx, fy + fh + Math.sin(t * 5 + i * 0.7) * s * 0.04 * (i / 10));
    }
    g.closePath();
    g.fillStyle = col; g.fill();
    g.lineWidth = Math.max(1, s * 0.025); g.strokeStyle = shade(col, -60); g.stroke();
    g.fillStyle = '#fff';
    g.font = `${s * 0.2}px sans-serif`;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('★', px + fw * 0.45, fy + fh / 2 + Math.sin(t * 5 + 3) * s * 0.02);
  }

  function drawPiece(g, p, x, y, s, t, run) {
    if (p.type === 'cube') drawCube(g, x, y, s, p.color, p.deco);
    else if (p.type === 'roof') drawRoof(g, x, y, s, run || 1, p.color);
    else if (p.type === 'dome') drawDome(g, x, y, s, p.color);
    else if (p.type === 'tower') drawTower(g, x, y, s, p.color);
    else if (p.type === 'flag') drawFlag(g, x, y, s, p.color, t);
  }

  /* ---------- Scene ---------- */
  const clouds = Array.from({ length: 5 }, (_, i) => ({ x: Math.random(), y: 0.08 + i * 0.07, s: 0.7 + Math.random() * 0.6, v: 0.004 + Math.random() * 0.006 }));

  function drawScene(dt) {
    const sky = ctx.createLinearGradient(0, 0, 0, groundY);
    sky.addColorStop(0, '#74ccff');
    sky.addColorStop(1, '#dff4ff');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);
    // clouds
    ctx.fillStyle = 'rgba(255,255,255,.9)';
    clouds.forEach((c) => {
      c.x = (c.x + c.v * dt) % 1.2;
      const x = c.x * (W + 200) - 100, y = c.y * H, s = c.s * C * 0.5;
      ctx.beginPath(); ctx.arc(x, y, s, 0, Math.PI * 2); ctx.arc(x + s, y - s * 0.5, s * 1.2, 0, Math.PI * 2); ctx.arc(x + s * 2.1, y, s, 0, Math.PI * 2); ctx.fill();
    });
    // sun
    ctx.fillStyle = '#ffe14d';
    ctx.beginPath(); ctx.arc(W - C * 1.6, C * 0.9, C * 0.45, 0, Math.PI * 2); ctx.fill();
    // building spots: soft dots
    ctx.fillStyle = 'rgba(255,255,255,.55)';
    for (let c = 0; c <= cols; c++) {
      for (let r = 0; r <= rows; r++) {
        ctx.beginPath(); ctx.arc(cellX(c), groundY - r * C, 2.2, 0, Math.PI * 2); ctx.fill();
      }
    }
    // grass
    ctx.fillStyle = '#6cc644';
    ctx.fillRect(0, groundY, W, H - groundY);
    ctx.fillStyle = '#58b032';
    for (let x = 0; x < W; x += 24) { ctx.beginPath(); ctx.arc(x + 12, groundY + 2, 12, Math.PI, 0); ctx.fill(); }
    ctx.fillStyle = 'rgba(255,255,255,.18)';
    ctx.fillRect(0, groundY + 10, W, 4);
  }

  function drawTrash() {
    if (!drag || !drag.moved) return;
    const t = trash();
    const hot = inTrash(drag);
    ctx.fillStyle = hot ? '#ffcccc' : 'rgba(255,255,255,.85)';
    ctx.beginPath(); ctx.arc(t.x, t.y, t.r * (hot ? 1.15 : 1), 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = hot ? '#ff3b3b' : 'rgba(0,0,0,.25)';
    ctx.lineWidth = 3; ctx.setLineDash([8, 6]); ctx.stroke(); ctx.setLineDash([]);
    ctx.font = `${t.r}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('🗑️', t.x, t.y + 2);
  }
  const trash = () => ({ x: 52, y: 52, r: 38 });
  const inTrash = (d) => Math.hypot(d.x - trash().x, d.y - trash().y) < trash().r + 12;

  function draw(dt) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawScene(dt);
    drawTrash();

    // pieces, bottom row first; settled roofs next to each other join up
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const p = at(c, r);
        if (!p) continue;
        const still = (q) => q && q.type === 'roof' && !q.rot && !q.spin && Math.abs(q.dx) < 0.5 && Math.abs(q.dy) < 0.5;
        if (p.type === 'roof' && still(p)) {
          if (still(at(c - 1, r))) continue; // drawn as part of the run to its left
          let n = 1;
          while (still(at(c + n, r))) n++;
          drawPiece(ctx, p, cellX(c), cellY(r), C, time, n);
          continue;
        }
        const sq = p.sq || 0;
        ctx.save();
        ctx.translate(cellX(c) + p.dx + C / 2, cellY(r) + p.dy + C / 2);
        ctx.rotate(((p.rot || 0) - (p.spin || 0)) * Math.PI / 2);
        ctx.scale(1 + sq * 0.1, 1 - sq * 0.12);
        drawPiece(ctx, p, -C / 2, -C / 2, C, time);
        ctx.restore();
      }
    }

    // selected block: outline + big turn button
    if (selected && grid.get(key(selected.c, selected.r)) === selected && !drag) {
      const x = cellX(selected.c), y = cellY(selected.r);
      ctx.setLineDash([9, 6]);
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#ffd60a';
      rr(ctx, x - 3, y - 3, C + 6, C + 6, 10);
      ctx.stroke();
      ctx.setLineDash([]);
      const h = handlePos();
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = 'rgba(0,0,0,.25)';
      ctx.shadowOffsetY = 4;
      ctx.beginPath(); ctx.arc(h.x, h.y, h.r, 0, Math.PI * 2); ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#ff8c1a';
      ctx.stroke();
      // curved arrow
      ctx.lineWidth = h.r * 0.2;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(h.x, h.y, h.r * 0.5, -Math.PI * 0.9, Math.PI * 0.6); ctx.stroke();
      const ax = h.x + Math.cos(Math.PI * 0.6) * h.r * 0.5, ay = h.y + Math.sin(Math.PI * 0.6) * h.r * 0.5;
      ctx.fillStyle = '#ff8c1a';
      ctx.beginPath(); ctx.moveTo(ax - h.r * 0.32, ay - h.r * 0.05); ctx.lineTo(ax + h.r * 0.12, ay - h.r * 0.3); ctx.lineTo(ax + h.r * 0.1, ay + h.r * 0.22); ctx.closePath(); ctx.fill();
    }

    // dragged piece + where it will land
    if (drag && drag.moved) {
      const tg = inTrash(drag) ? null : target(drag.x, drag.y, drag.piece.type);
      if (tg) {
        ctx.setLineDash([8, 6]);
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#ffffff';
        rr(ctx, cellX(tg.c) + 3, cellY(tg.r) + 3, C - 6, C - 6, 8);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.save();
      ctx.globalAlpha = 0.92;
      ctx.shadowColor = 'rgba(0,0,0,.3)';
      ctx.shadowBlur = 16;
      ctx.shadowOffsetY = 10;
      ctx.translate(drag.x, drag.y);
      ctx.rotate(((drag.piece.rot || 0) - (drag.piece.spin || 0)) * Math.PI / 2);
      ctx.scale(1.1, 1.1);
      drawPiece(ctx, drag.piece, -C / 2, -C / 2, C, time);
      ctx.restore();
    }

    for (let i = poofs.length - 1; i >= 0; i--) {
      const p = poofs[i];
      p.life -= dt;
      if (p.life <= 0) { poofs.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt;
      ctx.fillStyle = `rgba(255,255,255,${p.life * 2})`;
      ctx.beginPath(); ctx.arc(p.x, p.y, 9, 0, Math.PI * 2); ctx.fill();
    }

    if (!grid.size && !drag && !building.length) {
      ctx.font = `bold ${Kid.clamp(W * 0.045, 20, 36)}px ${getComputedStyle(document.body).fontFamily}`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(255,255,255,.8)';
      ctx.fillStyle = '#2d6a12';
      const lines = ctx.measureText('Drag blocks here and build a house! 🏠').width > W - 30
        ? ['Drag blocks here', 'and build a house! 🏠'] : ['Drag blocks here and build a house! 🏠'];
      const lh = Kid.clamp(W * 0.055, 26, 44);
      lines.forEach((msg, i) => {
        const y = H * 0.42 + (i - (lines.length - 1) / 2) * lh;
        ctx.strokeText(msg, W / 2, y);
        ctx.fillText(msg, W / 2, y);
      });
    }
  }

  /* ---------- Sounds ---------- */
  function clack() {
    Kid.tone(900, 0.04, 'square', 0.06);
    Kid.tone(1300, 0.05, 'triangle', 0.15, 0.03);
    Kid.noise(0.03, 0.25, 3000);
  }

  /* ---------- Animation loop ---------- */
  let last = performance.now();
  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    time += dt;
    grid.forEach((p) => {
      if (p.dy < 0) {
        p.vy = (p.vy || 0) + 2600 * dt;
        p.dy = Math.min(0, p.dy + p.vy * dt);
        if (p.dy === 0) { if (p.vy > 150) { clack(); p.sq = 1; } p.vy = 0; }
      } else if (p.dy > 0) {
        p.dy = Math.max(0, p.dy - Math.max(p.dy * 12 * dt, 40 * dt));
        if (p.dy === 0) { clack(); p.sq = 1; }
      }
      if (p.dx) { p.dx += (0 - p.dx) * Math.min(1, dt * 14); if (Math.abs(p.dx) < 0.5) p.dx = 0; }
      if (p.sq > 0) p.sq = Math.max(0, p.sq - dt * 6);
      if (p.spin > 0) p.spin = Math.max(0, p.spin - dt * 6);
    });
    if (drag && drag.piece.spin > 0) drag.piece.spin = Math.max(0, drag.piece.spin - dt * 6);
    draw(dt);
    requestAnimationFrame(frame);
  }

  /* ---------- Placing ---------- */
  function newPiece(def, col) {
    return { type: def.type, deco: def.deco || 'plain', color: col, dx: 0, dy: 0, vy: 0, sq: 0, rot: 0, spin: 0 };
  }

  function placeAt(p, c, r, fromX, fromY) {
    put(p, c, r);
    p.vy = 0;
    if (fromX == null) { p.dx = 0; p.dy = -(cellY(r) + C * 1.2); }
    else { p.dx = fromX - C / 2 - cellX(c); p.dy = fromY - C / 2 - cellY(r); }
  }

  // Turn a block a quarter turn (clockwise)
  function turn(p) {
    if (!p) return;
    p.rot = ((p.rot || 0) + 1) % 4;
    p.spin = 1; // animates from the old angle
    Kid.tone(700, 0.08, 'triangle', 0.15, 0, 1000);
  }
  function handlePos() {
    const r = Kid.clamp(C * 0.36, 22, 30);
    let x = cellX(selected.c) + C + r * 0.3, y = cellY(selected.r) - r * 0.3;
    if (x + r > W - 4) x = cellX(selected.c) - r * 0.3;
    return { x, y: Math.max(y, r + 4), r };
  }
  function onHandle(pt) {
    if (!selected || grid.get(key(selected.c, selected.r)) !== selected) return false;
    const h = handlePos();
    return Math.hypot(pt.x - h.x, pt.y - h.y) < h.r + 8;
  }

  function say(p) {
    if (p.type === 'cube') Kid.say(DECO_WORDS[p.deco]);
    else Kid.say(PIECES.find((d) => d.type === p.type).name);
  }

  function point(e) {
    const r = cv.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  cv.addEventListener('pointerdown', (e) => {
    if (drag) return;
    e.preventDefault();
    const pt = point(e);
    if (onHandle(pt)) { turn(selected); return; }
    const c = Math.floor((pt.x - ox) / C), r = Math.floor((groundY - pt.y) / C);
    const p = at(c, r);
    if (!p || building.length) { selected = null; return; }
    cv.setPointerCapture(e.pointerId);
    take(p);
    drag = { id: e.pointerId, piece: p, x: pt.x, y: pt.y, start: pt, moved: false, origin: { c, r } };
    Kid.tone(520, 0.05, 'triangle', 0.12);
  });

  window.addEventListener('pointermove', (e) => {
    if (drag && e.pointerId === drag.id) {
      const pt = point(e);
      drag.x = pt.x;
      drag.y = pt.y;
      if (Math.hypot(pt.x - drag.start.x, pt.y - drag.start.y) > 10) drag.moved = true;
      return;
    }
    if (e.target === cv && e.pointerType !== 'touch') {
      const pt = point(e);
      cv.style.cursor = onHandle(pt) ? 'var(--cur-tap)'
        : at(Math.floor((pt.x - ox) / C), Math.floor((groundY - pt.y) / C)) ? 'var(--cur-grab)' : 'var(--cur)';
    }
  });

  function release(e) {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag;
    drag = null;
    const p = d.piece;
    const inside = d.x >= 0 && d.x <= W && d.y >= 0 && d.y <= H;

    if (!d.moved) {
      if (d.origin) {
        put(p, d.origin.c, d.origin.r);
        if (selected !== p) {
          // First tap: pick this block (shows the turn button)
          selected = p;
          p.sq = 0.6;
          Kid.sfx.tap();
        } else {
          // Tap again: change its face, or repaint a topper
          if (p.type === 'cube') p.deco = DECOS[(DECOS.indexOf(p.deco) + 1) % DECOS.length];
          else {
            const i = COLORS.findIndex((x) => x.hex === p.color);
            p.color = p.color === color ? COLORS[(i + 1) % COLORS.length].hex : color;
          }
          p.sq = 1;
          Kid.sfx.pop();
          say(p);
        }
      } else {
        // A tap on the tray adds nothing (so it can't spoil a building): show how instead
        d.btn.classList.remove('nudge');
        void d.btn.offsetWidth;
        d.btn.classList.add('nudge');
        Kid.say('Drag me up!');
      }
    } else if (inTrash(d) || !inside) {
      if (selected === p) selected = null;
      poof(d.x, d.y);
      Kid.sfx.whoosh();
    } else {
      const tg = target(d.x, d.y, p.type);
      if (tg) {
        placeAt(p, tg.c, tg.r, d.x, d.y);
        selected = p;
        if (p.type !== 'cube') say(p);
      } else if (d.origin) {
        put(p, d.origin.c, d.origin.r);
        p.dx = d.x - C / 2 - cellX(d.origin.c);
        p.dy = d.y - C / 2 - cellY(d.origin.r);
      }
    }
    settle();
  }
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);

  function poof(x, y) {
    for (let i = 0; i < 12; i++) {
      const a = (Math.PI * 2 * i) / 12;
      poofs.push({ x, y, vx: Math.cos(a) * 170, vy: Math.sin(a) * 170, life: 0.5 });
    }
  }

  /* ---------- Tray ---------- */
  function buildTray() {
    pieceRow.innerHTML = '';
    PIECES.forEach((def) => {
      const b = document.createElement('button');
      b.className = 'block-btn';
      b.setAttribute('aria-label', def.name);
      const c = document.createElement('canvas');
      c.width = c.height = 120;
      const g = c.getContext('2d');
      const shown = newPiece(def, color);
      drawPiece(g, shown, 14, def.type === 'cube' ? 14 : 22, 92, 0.3);
      b.appendChild(c);
      b.addEventListener('pointerdown', (e) => {
        if (drag || building.length) return;
        e.preventDefault();
        b.setPointerCapture(e.pointerId);
        const pt = point(e);
        drag = { id: e.pointerId, piece: newPiece(def, color), x: pt.x, y: pt.y, start: pt, moved: false, origin: null, btn: b };
        Kid.tone(650, 0.05, 'triangle', 0.12);
      });
      pieceRow.appendChild(b);
    });
  }

  COLORS.forEach((col, i) => {
    const b = document.createElement('button');
    b.className = 'swatch' + (i === 0 ? ' sel' : '');
    b.style.background = col.hex;
    b.setAttribute('aria-label', col.name);
    b.onclick = () => {
      color = col.hex;
      colorRow.querySelectorAll('.swatch').forEach((s) => s.classList.remove('sel'));
      b.classList.add('sel');
      buildTray();
      Kid.say(col.name);
    };
    colorRow.appendChild(b);
  });

  /* ---------- Example builds ---------- */
  const W_ = 'window', D_ = 'door', F_ = 'face', P_ = 'plain';
  const IDEAS = [
    { name: 'house', parts: [
      [-1, 0, W_], [0, 0, D_], [1, 0, W_], [-1, 1, P_], [0, 1, F_], [1, 1, P_],
      [-1, 2, 'roof'], [0, 2, 'roof'], [1, 2, 'roof'], [0, 3, 'flag']] },
    { name: 'palace', parts: [
      [-2, 0, W_], [-1, 0, P_], [0, 0, D_], [1, 0, P_], [2, 0, W_],
      [-2, 1, W_], [-1, 1, F_], [0, 1, W_], [1, 1, F_], [2, 1, W_],
      [-2, 2, P_], [-1, 2, 'tower'], [0, 2, P_], [1, 2, 'tower'], [2, 2, P_],
      [-2, 3, 'dome'], [0, 3, W_], [2, 3, 'dome'], [0, 4, 'dome'], [0, 5, 'flag']] },
    { name: 'castle', parts: [
      [-2, 0, P_], [-1, 0, W_], [0, 0, D_], [1, 0, W_], [2, 0, P_],
      [-2, 1, W_], [-1, 1, P_], [0, 1, F_], [1, 1, P_], [2, 1, W_],
      [-2, 2, P_], [-1, 2, 'tower'], [0, 2, 'tower'], [1, 2, 'tower'], [2, 2, P_],
      [-2, 3, 'tower'], [2, 3, 'tower'], [-2, 4, 'flag'], [2, 4, 'flag']] },
  ];
  let ideaIndex = 0;

  function showIdea() {
    if (building.length) return;
    const idea = IDEAS[ideaIndex++ % IDEAS.length];
    grid.clear();
    selected = null;
    const mid = Math.floor(cols / 2);
    const wall = Kid.pick(COLORS.slice(0, 7)).hex;
    let top = Kid.pick(COLORS.filter((c) => c.hex !== wall && c.name !== 'white')).hex;
    building = idea.parts
      .filter(([dc, r]) => mid + dc >= 0 && mid + dc < cols && r < rows)
      .map(([dc, r, kind]) => ({ c: mid + dc, r, kind }));
    Kid.say(`Let's build a ${idea.name}!`);
    const step = () => {
      const b = building.shift();
      if (!b) { Kid.sfx.good(); Kid.say(`Ta-da! A ${idea.name}!`); return; }
      const isCube = DECOS.includes(b.kind);
      const p = newPiece(isCube ? { type: 'cube', deco: b.kind } : { type: b.kind }, isCube ? wall : top);
      if (b.kind === 'flag') p.color = '#e8322b';
      placeAt(p, b.c, b.r);
      setTimeout(step, 170);
    };
    step();
  }

  document.getElementById('example').onclick = showIdea;
  document.getElementById('rotate').onclick = () => {
    if (drag) turn(drag.piece);
    else if (selected && grid.get(key(selected.c, selected.r)) === selected) turn(selected);
    else Kid.say('Tap a block first!');
  };
  // Mouse wheel or R key turns the block you are holding (or the picked one)
  cv.addEventListener('wheel', (e) => {
    const p = drag ? drag.piece : selected;
    if (!p) return;
    e.preventDefault();
    turn(p);
  }, { passive: false });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'r' || e.key === 'R') {
      const p = drag ? drag.piece : selected;
      if (p) turn(p);
    } else if ((e.key === 'Delete' || e.key === 'Backspace') && selected && !drag) {
      if (grid.get(key(selected.c, selected.r)) === selected) {
        take(selected);
        poof(cellX(selected.c) + C / 2, cellY(selected.r) + C / 2);
        selected = null;
        Kid.sfx.whoosh();
        settle();
      }
    }
  });
  document.getElementById('clear').onclick = () => {
    if (building.length) return;
    grid.forEach((p) => poof(cellX(p.c) + C / 2, cellY(p.r) + C / 2));
    grid.clear();
    selected = null;
    Kid.sfx.whoosh();
  };

  resize();
  buildTray();
  requestAnimationFrame(frame);
})();
