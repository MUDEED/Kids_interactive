/* Shower: dig through the dirt so the water reaches the princess's shower.
   The tap holds a limited amount of water and can be turned on and off. Yucky green
   water hides in the dirt and spoils clean water it touches. Fill the princess's tub to win.
   The water is a small grid (each square is empty, dirt, rock or water), not separate
   particles, so it stays smooth on phones however much water there is. */
(function () {
  'use strict';

  const wrap = document.getElementById('showerWrap');
  const cv = document.getElementById('field');
  const ctx = cv.getContext('2d');
  const EMOJI = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';

  const EMPTY = 0, DIRT = 1, ROCK = 2, WATER = 3, DRAIN = 4, GOO = 5;
  const tapBtn = document.getElementById('tap');
  const resetBtn = document.getElementById('reset');

  let W = 0, H = 0, dpr = 1;
  let cols = 0, rows = 0, cell = 6;   // grid size, size of one square in CSS pixels
  let ui = 6;                          // the coarse square size, used to size the tap, pipe and hints
  const R = 2;                         // each level square is split into R x R water squares
  let FW = 0, FH = 0;                 // the dirt field (top or left part)
  let B = null;                        // the bathroom (bottom or right part)
  let side = false;                    // bathroom on the right (wide screens)
  let grid, stamp, shade;              // cell types, "moved this step" marks, dirt/rock texture
  let tick = 1;
  let supply = 0, supplyMax = 0, got = 0, goal = 1;  // water left in the tap, water that reached the tub
  let tapOpen = false, everOpened = false;
  let src = 0, drainCells = [];
  let won = false, failed = false, dug = false;
  let lastFlow = -1e9, lastType = WATER, lastYuck = -1e9, emptyAt = 0;
  let pipe = [], head = { x: 0, y: 0 };

  const img = document.createElement('canvas');
  const ictx = img.getContext('2d');
  let pixels, buf32;

  const idx = (x, y) => y * cols + x;
  const rnd = (a, b) => a + Math.random() * (b - a);

  /* ---------- Colors (as 0xAABBGGRR for the pixel buffer) ---------- */
  const rgba = (r, g, b) => (255 << 24) | (b << 16) | (g << 8) | r;
  const TUNNEL = rgba(74, 47, 30);
  const DIRT_C = [rgba(176, 116, 64), rgba(166, 107, 58), rgba(186, 125, 70), rgba(158, 100, 54)];
  const DIRT_EDGE = rgba(120, 76, 40);
  const ROCK_C = [rgba(128, 132, 140), rgba(112, 116, 124), rgba(142, 146, 154), rgba(100, 104, 112)];
  const WATER_C = [rgba(40, 150, 255), rgba(30, 136, 240), rgba(52, 160, 255)];
  const WATER_TOP = rgba(150, 215, 255);
  const DRAIN_C = rgba(40, 40, 48);
  const GOO_C = [rgba(126, 196, 40), rgba(108, 178, 30), rgba(140, 208, 56)];
  const GOO_TOP = rgba(196, 240, 110);
  const isLiquid = (g) => g === WATER || g === GOO;

  /* ---------- Level ---------- */
  function newLevel() {
    W = wrap.clientWidth; H = wrap.clientHeight;
    if (!W || !H) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    side = W > H * 1.15;
    if (side) { FW = Math.round(W * 0.68); FH = H; B = { x: FW, y: 0, w: W - FW, h: H }; }
    else { FW = W; FH = Math.round(H * 0.62); B = { x: 0, y: FH, w: W, h: H - FH }; }

    // Build the level on a coarse grid, then split every square for smoother water
    ui = cell = Kid.clamp(Math.round(Math.min(FW, FH) / 62), 4, 9);
    cols = Math.floor(FW / cell); rows = Math.floor(FH / cell);
    grid = new Uint8Array(cols * rows);
    supplyMax = supply = Kid.clamp(Math.round(cols * rows * 0.15), 450, 1200) * R * R;
    goal = Math.round(supply * 0.4);
    got = 0; won = false; failed = false; dug = false;
    tapOpen = false; everOpened = false; lastFlow = -1e9;
    syncTap(); resetBtn.classList.remove('pulse');

    for (let tries = 0; tries < 30; tries++) { carve(); if (reachable()) break; }
    refine();

    // Pipe from the drain to the shower head, drawn in CSS pixels
    const d = drainPoint();
    head = { x: B.x + B.w * 0.58, y: B.y + B.h * (side ? 0.2 : 0.15) };
    if (side) {
      const lx = B.x + B.w * 0.14, ly = B.y + B.h * 0.07;
      pipe = [d, { x: lx, y: d.y }, { x: lx, y: ly }, { x: head.x, y: ly }, head];
    } else {
      const ly = B.y + B.h * 0.08;
      pipe = [d, { x: d.x, y: ly }, { x: head.x, y: ly }, head];
    }
  }

  function refine() {
    const fc = cols * R, fr = rows * R, fine = new Uint8Array(fc * fr);
    for (let y = 0; y < fr; y++) {
      for (let x = 0; x < fc; x++) fine[y * fc + x] = grid[((y / R) | 0) * cols + ((x / R) | 0)];
    }
    drainCells = [];
    for (let i = 0; i < fine.length; i++) if (fine[i] === DRAIN) drainCells.push(i);
    grid = fine; cols = fc; rows = fr; cell = ui / R;
    src = src * R + (R >> 1);
    stamp = new Uint32Array(cols * rows);
    shade = new Uint8Array(cols * rows);
    for (let i = 0; i < shade.length; i++) shade[i] = (Math.random() * 4) | 0;
    img.width = cols; img.height = rows;
    pixels = ictx.createImageData(cols, rows);
    buf32 = new Uint32Array(pixels.data.buffer);
  }

  function blob(cx, cy, rx, ry, type, keep) {
    for (let y = Math.max(1, Math.floor(cy - ry)); y <= Math.min(rows - 2, Math.ceil(cy + ry)); y++) {
      for (let x = Math.max(1, Math.floor(cx - rx)); x <= Math.min(cols - 2, Math.ceil(cx + rx)); x++) {
        const dx = (x - cx) / rx, dy = (y - cy) / ry;
        if (dx * dx + dy * dy <= 1 && !(keep && keep(x, y))) grid[idx(x, y)] = type;
      }
    }
  }

  function carve() {
    grid.fill(DIRT);
    for (let x = 0; x < cols; x++) { grid[idx(x, 0)] = ROCK; grid[idx(x, rows - 1)] = ROCK; }
    for (let y = 0; y < rows; y++) { grid[idx(0, y)] = ROCK; grid[idx(cols - 1, y)] = ROCK; }

    // Water source near the top, drain at the bottom (or right wall on wide screens)
    src = Math.round(rnd(0.15, side ? 0.55 : 0.85) * cols);
    let dx = 0, dy = 0;
    if (side) { dy = rows - 4; }
    else {
      do { dx = Math.round(rnd(0.12, 0.88) * cols); } while (Math.abs(dx - src) < cols * 0.3);
    }
    drainCells = [];
    for (let k = -2; k <= 2; k++) {
      if (side) drainCells.push(idx(cols - 1, dy + k));
      else drainCells.push(idx(dx + k, rows - 1));
    }

    const pocket = (x, y) => (Math.abs(x - src) < 7 && y < 9) ||
      (side ? (x > cols - 9 && Math.abs(y - dy) < 6) : (Math.abs(x - dx) < 7 && y > rows - 9));

    // Rock shelves, spaced apart so they can't seal the field together
    const band0 = 10, band1 = rows - 10;
    const nShelves = Kid.clamp(Math.floor((band1 - band0) / 9), 1, 5);
    const used = [];
    for (let s = 0; s < nShelves; s++) {
      const y = Math.round(band0 + (band1 - band0) * ((s + rnd(0.2, 0.8)) / nShelves));
      const len = Math.round(cols * rnd(0.25, 0.55));
      const x0 = Math.random() < 0.5 ? Kid.rand(1, Math.round(cols * 0.15)) : Kid.rand(Math.round(cols * 0.3), cols - 1 - len);
      const th = Kid.rand(2, 3);
      for (let x = x0; x < x0 + len; x++) {
        const wob = Math.random() < 0.3 ? 1 : 0;
        for (let t = 0; t < th + wob; t++) {
          const yy = y + t;
          if (yy > 0 && yy < rows - 1 && x > 0 && x < cols - 1 && !pocket(x, yy)) grid[idx(x, yy)] = ROCK;
        }
      }
      used.push(y);
    }
    // A few round boulders away from the shelves
    for (let b = 0; b < Kid.rand(1, 3); b++) {
      const by = Kid.rand(band0, Math.max(band0, band1));
      if (used.some((u) => Math.abs(u - by) < 6)) continue;
      blob(Kid.rand(4, cols - 5), by, rnd(1.5, 3.2), rnd(1.5, 3), ROCK, pocket);
    }
    // Some empty caves already dug out
    for (let c = 0; c < Kid.rand(2, 4); c++) {
      blob(Kid.rand(4, cols - 5), Kid.rand(10, rows - 6), rnd(2, 5), rnd(1.5, 3), EMPTY);
    }
    // Pockets of yucky green water hidden in the dirt
    for (let g = 0; g < Kid.rand(2, 3); g++) {
      blob(Kid.rand(5, cols - 6), Kid.rand(12, Math.max(12, rows - 12)), rnd(2.5, 4.5), rnd(1.5, 2.5), GOO, pocket);
    }
    // Room around the source and in front of the drain
    blob(src, 3, 4.5, 3.2, EMPTY);
    if (side) blob(cols - 3, dy, 3, 3, EMPTY); else blob(dx, rows - 3, 4, 2.5, EMPTY);
    for (const i of drainCells) grid[i] = DRAIN;
  }

  // Is there a path through anything that isn't rock from the source to the drain?
  function reachable() {
    const seen = new Uint8Array(cols * rows);
    const q = [idx(src, 2)]; seen[q[0]] = 1;
    while (q.length) {
      const i = q.pop();
      if (grid[i] === DRAIN) return true;
      const x = i % cols, y = (i / cols) | 0;
      for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
        if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
        const j = idx(nx, ny);
        if (!seen[j] && grid[j] !== ROCK) { seen[j] = 1; q.push(j); }
      }
    }
    return false;
  }

  function drainPoint() {
    let x = 0, y = 0;
    for (const i of drainCells) { x += i % cols; y += (i / cols) | 0; }
    x /= drainCells.length; y /= drainCells.length;
    const ox = (FW - cols * cell) / 2, oy = (FH - rows * cell) / 2;
    return side ? { x: FW, y: oy + (y + 0.5) * cell } : { x: ox + (x + 0.5) * cell, y: FH };
  }

  /* ---------- Water ---------- */
  function drained(type) {
    const now = performance.now();
    lastFlow = now; lastType = type;
    if (type === GOO) {
      if (now - lastYuck > 2500) { lastYuck = now; Kid.sfx.oops(); Kid.say('Yucky!'); }
      return;
    }
    got++;
    if (!won && got >= goal) {
      won = true; failed = false;
      resetBtn.classList.remove('pulse');
      Kid.sfx.win(); Kid.confetti(120);
      setTimeout(() => Kid.say('Hooray! The princess is all clean!'), 400);
    }
  }

  function syncTap() {
    tapBtn.classList.toggle('tap-open', tapOpen);
    tapBtn.classList.toggle('pulse', !everOpened);
  }
  function toggleTap() {
    if (!supply) { Kid.sfx.oops(); return; }
    tapOpen = !tapOpen; everOpened = true;
    syncTap();
    if (tapOpen) Kid.tone(500, 0.2, 'sine', 0.15, 0, 900); else Kid.tone(700, 0.15, 'sine', 0.15, 0, 300);
  }
  tapBtn.addEventListener('click', toggleTap);

  // Move water at i to j (j is empty or the drain). Returns true if it moved.
  function flowTo(i, j) {
    const t = grid[j];
    if (t === EMPTY) { grid[j] = grid[i]; grid[i] = EMPTY; stamp[j] = tick; return true; }
    if (t === DRAIN) { const g = grid[i]; grid[i] = EMPTY; drained(g); return true; }
    return false;
  }

  function step() {
    tick++;
    const flip = tick & 1;
    for (let y = rows - 2; y >= 1; y--) {
      const row = y * cols;
      for (let n = 1; n < cols - 1; n++) {
        const x = flip ? n : cols - 1 - n;
        const i = row + x;
        const g = grid[i];
        if ((g !== WATER && g !== GOO) || stamp[i] === tick) continue;
        // Clean water that touches yucky water turns yucky too
        if (g === WATER && (grid[i - 1] === GOO || grid[i + 1] === GOO || grid[i - cols] === GOO || grid[i + cols] === GOO) && Math.random() < 0.3) {
          grid[i] = GOO;
        }
        // Fall
        if (flowTo(i, i + cols)) continue;
        // Slide down a slope
        const d = Math.random() < 0.5 ? 1 : -1;
        if (flowTo(i, i + cols + d) || flowTo(i, i + cols - d)) continue;
        // Spread sideways a few squares
        let moved = false;
        for (const dir of [d, -d]) {
          let j = i, k = 0;
          while (k < 4) {
            const t = grid[j + dir];
            if (t === DRAIN) { const g2 = grid[i]; grid[i] = EMPTY; drained(g2); moved = true; break; }
            if (t !== EMPTY) break;
            j += dir; k++;
            if (grid[j + cols] === EMPTY) break; // found a way down: stop there
          }
          if (moved) break;
          if (k) { grid[j] = grid[i]; grid[i] = EMPTY; stamp[j] = tick; moved = true; break; }
        }
      }
    }
    // Pour from the tap (after moving, so the stream stays unbroken) while it's open, has water left and isn't blocked
    for (let k = 1 - R; k <= 0 && tapOpen; k++) {
      const p = idx(src + k, R);
      if (grid[p] === EMPTY) {
        grid[p] = WATER; supply--;
        if (!supply) { tapOpen = false; emptyAt = performance.now(); syncTap(); }
      }
    }
  }

  /* ---------- Digging ---------- */
  let last = null, lastSound = 0;
  function dig(px, py) {
    const ox = (FW - cols * cell) / 2, oy = (FH - rows * cell) / 2;
    const gx = (px - ox) / cell, gy = (py - oy) / cell;
    const r = Math.max(2.2, 20 / cell);
    let any = false;
    for (let y = Math.max(1, Math.floor(gy - r)); y <= Math.min(rows - 2, Math.ceil(gy + r)); y++) {
      for (let x = Math.max(1, Math.floor(gx - r)); x <= Math.min(cols - 2, Math.ceil(gx + r)); x++) {
        const dx = x + 0.5 - gx, dy = y + 0.5 - gy;
        const i = idx(x, y);
        if (dx * dx + dy * dy <= r * r && grid[i] === DIRT) { grid[i] = EMPTY; any = true; }
      }
    }
    if (any) {
      dug = true;
      const now = performance.now();
      if (now - lastSound > 110) { lastSound = now; Kid.noise(0.05, 0.12, 500 + Math.random() * 300); }
    }
  }
  function digLine(a, b) {
    const dist = Math.hypot(b.x - a.x, b.y - a.y);
    const n = Math.max(1, Math.ceil(dist / (cell * 1.5)));
    for (let k = 1; k <= n; k++) dig(a.x + (b.x - a.x) * k / n, a.y + (b.y - a.y) * k / n);
  }
  const pos = (e) => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  cv.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    const p = pos(e), tp = tapPos();
    if (Math.hypot(p.x - tp.x, p.y - tp.y) < Math.max(30, ui * 4.5)) { toggleTap(); return; }
    cv.setPointerCapture(e.pointerId);
    last = p; dig(last.x, last.y);
  });
  cv.addEventListener('pointermove', (e) => {
    if (!last) return;
    const p = pos(e); digLine(last, p); last = p;
  });
  const up = () => { last = null; };
  cv.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', up);

  /* ---------- Drawing ---------- */
  function paintGrid(t) {
    const wave = (t / 160) | 0;
    for (let y = 0; y < rows; y++) {
      const row = y * cols;
      for (let x = 0; x < cols; x++) {
        const i = row + x, g = grid[i];
        let c;
        if (g === EMPTY) c = TUNNEL;
        else if (g === WATER) c = (y > 0 && grid[i - cols] !== WATER && grid[i - cols] !== ROCK && grid[i - cols] !== DIRT) ? WATER_TOP : WATER_C[(x + y + wave) % 3];
        else if (g === DIRT) {
          const open = (x > 0 && grid[i - 1] !== DIRT && grid[i - 1] !== ROCK) || (x < cols - 1 && grid[i + 1] !== DIRT && grid[i + 1] !== ROCK) ||
            (y > 0 && grid[i - cols] !== DIRT && grid[i - cols] !== ROCK) || (y < rows - 1 && grid[i + cols] !== DIRT && grid[i + cols] !== ROCK);
          c = open ? DIRT_EDGE : DIRT_C[shade[i]];
        } else if (g === ROCK) c = ROCK_C[shade[i]];
        else if (g === GOO) c = (y > 0 && !isLiquid(grid[i - cols]) && grid[i - cols] !== ROCK && grid[i - cols] !== DIRT) ? GOO_TOP : GOO_C[(x + y + wave) % 3];
        else c = DRAIN_C;
        buf32[i] = c;
      }
    }
    ictx.putImageData(pixels, 0, 0);
    ctx.fillStyle = '#6b6f78';
    ctx.fillRect(0, 0, FW, FH);
    ctx.imageSmoothingEnabled = false;
    const ox = (FW - cols * cell) / 2, oy = (FH - rows * cell) / 2;
    ctx.drawImage(img, ox, oy, cols * cell, rows * cell);
  }

  function tapPos() {
    const ox = (FW - cols * cell) / 2, oy = (FH - rows * cell) / 2;
    return { x: ox + (src + 0.5) * cell, y: oy + ui * 3 };
  }

  function drawTap(t) {
    const oy = (FH - rows * cell) / 2;
    const { x, y } = tapPos();
    const top = oy + ui;
    ctx.fillStyle = '#9aa3ad';
    ctx.strokeStyle = '#5c636b'; ctx.lineWidth = 3;
    roundRect(x - ui * 1.6, 0, ui * 3.2, top + ui * 0.6, 6); ctx.fill(); ctx.stroke();
    // Valve wheel: green when on, red when off. Pulses until first opened.
    const r = Math.max(13, ui * 2.2);
    if (!everOpened) {
      ctx.strokeStyle = `rgba(255,214,10,${0.5 + 0.5 * Math.sin(t / 180)})`; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(x, y, r + 6 + Math.sin(t / 180) * 3, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.fillStyle = tapOpen ? '#2ecc40' : '#ff3b3b'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.save(); ctx.translate(x, y); ctx.rotate(tapOpen ? t / 300 : 0);
    ctx.lineWidth = 3; ctx.beginPath();
    for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3; ctx.moveTo(Math.cos(a) * r * 0.7, Math.sin(a) * r * 0.7); ctx.lineTo(-Math.cos(a) * r * 0.7, -Math.sin(a) * r * 0.7); }
    ctx.stroke(); ctx.restore();
    // How much water is left in the tank
    const gw = Math.max(14, ui * 2), gh = Math.max(50, ui * 9);
    const gx = x + r + 10, gy = 6;
    ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.strokeStyle = '#5c636b'; ctx.lineWidth = 2;
    roundRect(gx, gy, gw, gh, 5); ctx.fill(); ctx.stroke();
    const f = supply / supplyMax;
    if (f > 0) { ctx.fillStyle = '#2a96ff'; roundRect(gx + 2, gy + 2 + (gh - 4) * (1 - f), gw - 4, (gh - 4) * f, 3); ctx.fill(); }
    ctx.font = `${gw * 0.9}px ${EMOJI}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('💧', gx + gw / 2, gy + gh + gw * 0.6);
  }

  function drawPipe(t) {
    const w = Math.max(10, ui * 2.2);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.beginPath(); pipe.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.strokeStyle = '#5c636b'; ctx.lineWidth = w + 6; ctx.stroke();
    ctx.strokeStyle = '#9aa3ad'; ctx.lineWidth = w; ctx.stroke();
    const flowing = t - lastFlow < 600, yuck = lastType === GOO;
    ctx.strokeStyle = flowing ? (yuck ? '#7ec428' : '#2a96ff') : '#3a3f46'; ctx.lineWidth = w * 0.5; ctx.stroke();
    if (flowing) {
      ctx.setLineDash([w * 0.5, w * 0.9]);
      ctx.lineDashOffset = -t / 25;
      ctx.strokeStyle = yuck ? '#c4f06e' : '#9fdcff'; ctx.lineWidth = w * 0.25; ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  function drawBathroom(t) {
    const { x, y, w, h } = B;
    // Tiles
    ctx.fillStyle = '#ffe3f1'; ctx.fillRect(x, y, w, h);
    const tile = Math.max(18, Math.min(w, h) / 7);
    ctx.strokeStyle = '#f7c4dd'; ctx.lineWidth = 2;
    ctx.beginPath();
    for (let tx = x; tx < x + w; tx += tile) { ctx.moveTo(tx, y); ctx.lineTo(tx, y + h); }
    for (let ty = y; ty < y + h; ty += tile) { ctx.moveTo(x, ty); ctx.lineTo(x + w, ty); }
    ctx.stroke();
    // Floor
    const floorY = y + h * 0.9;
    ctx.fillStyle = '#c99bd9'; ctx.fillRect(x, floorY, w, h - (floorY - y));

    drawPipe(t);

    // Shower head
    const hw = Math.max(26, Math.min(w, h) * 0.16);
    ctx.fillStyle = '#c0c7cf'; ctx.strokeStyle = '#5c636b'; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(head.x - hw / 2, head.y + hw * 0.35);
    ctx.lineTo(head.x + hw / 2, head.y + hw * 0.35);
    ctx.lineTo(head.x + hw * 0.18, head.y - 2);
    ctx.lineTo(head.x - hw * 0.18, head.y - 2);
    ctx.closePath(); ctx.fill(); ctx.stroke();

    // Princess in a bathtub
    const ps = Math.min(w * 0.42, h * (side ? 0.42 : 0.32));
    const tubW = Math.min(w * 0.86, ps * 2.3), tubH = ps * 0.62;
    const tubX = head.x - tubW / 2, tubY = floorY - tubH;
    const flowing = t - lastFlow < 600, yuck = flowing && lastType === GOO;
    const bob = (flowing || won) ? Math.sin(t / 260) * ps * 0.04 : 0;
    ctx.font = `${ps}px ${EMOJI}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('👸', head.x, tubY - ps * 0.4 + bob);

    // Shower spray: worked out from the clock, so nothing piles up in memory
    if (flowing) {
      const top = head.y + hw * 0.4, len = tubY - top + tubH * 0.3;
      ctx.strokeStyle = yuck ? 'rgba(126,196,40,0.9)' : 'rgba(80,170,255,0.85)'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
      ctx.beginPath();
      for (let k = 0; k < 28; k++) {
        const p = ((t / 700) + k * 0.6180339) % 1;
        const sx = (((k * 37) % 28) / 27 - 0.5);
        const xx = head.x + sx * hw * 0.8 * (1 + p * 1.4), yy = top + p * len;
        ctx.moveTo(xx, yy); ctx.lineTo(xx + sx * 2, yy + 9);
      }
      ctx.stroke();
    }

    // Tub (in front of the princess)
    ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#b9c2cc'; ctx.lineWidth = 3;
    roundRect(tubX, tubY, tubW, tubH, tubH * 0.4); ctx.fill();
    // The tub fills up as clean water arrives
    const fill = Math.min(1, got / goal);
    if (fill > 0) {
      ctx.save(); roundRect(tubX, tubY, tubW, tubH, tubH * 0.4); ctx.clip();
      const wy = tubY + tubH * (1 - fill * 0.92);
      ctx.fillStyle = '#6cc4ff'; ctx.fillRect(tubX, wy, tubW, tubY + tubH - wy);
      ctx.fillStyle = '#b5e3ff'; ctx.fillRect(tubX, wy, tubW, 4);
      ctx.restore();
    }
    roundRect(tubX, tubY, tubW, tubH, tubH * 0.4); ctx.stroke();
    ctx.fillStyle = '#b9c2cc';
    ctx.fillRect(tubX + tubW * 0.15, floorY - 2, 6, h * 0.05); ctx.fillRect(tubX + tubW * 0.85 - 6, floorY - 2, 6, h * 0.05);
    ctx.font = `${ps * 0.36}px ${EMOJI}`;
    ctx.fillText('🦆', tubX + tubW * 0.85, tubY - ps * 0.1);

    // Bubbles and a happy note, or a hopeful little cloud while waiting
    if (yuck) {
      ctx.font = `${ps * 0.34}px ${EMOJI}`;
      ctx.fillText('🤢', head.x - ps * 0.7, tubY - ps * 0.6);
    } else if (won) {
      for (let k = 0; k < 5; k++) {
        const a = t / 700 + k * Math.PI * 2 / 5;
        ctx.font = `${ps * 0.22}px ${EMOJI}`;
        ctx.fillText('✨', head.x + Math.cos(a) * ps * 0.75, tubY - ps * 0.45 + Math.sin(a) * ps * 0.45);
      }
    }
    if (failed && !won) {
      ctx.font = `${ps * 0.3}px ${EMOJI}`;
      ctx.fillText('😢', head.x - ps * 0.7, tubY - ps * 0.6 + Math.sin(t / 400) * 4);
    } else if (flowing && !yuck) {
      for (let k = 0; k < 9; k++) {
        const p = ((t / 2400) + k / 9) % 1;
        const bx = tubX + tubW * (0.1 + ((k * 0.37) % 0.8)) + Math.sin(t / 400 + k) * 6;
        const by = tubY + tubH * 0.1 - p * ps * 0.9;
        ctx.globalAlpha = 1 - p;
        ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.strokeStyle = '#8fd0ff'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(bx, by, 4 + (k % 3) * 3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.font = `${ps * 0.32}px ${EMOJI}`;
      ctx.fillText(Math.floor(t / 600) % 2 ? '🎶' : '🫧', head.x + ps * 0.62, tubY - ps * 0.7);
    } else if (!won && !yuck) {
      ctx.font = `${ps * 0.3}px ${EMOJI}`;
      ctx.fillText('💧?', head.x - ps * 0.7, tubY - ps * 0.6 + Math.sin(t / 400) * 4);
    }
  }

  function drawHint(t) {
    if (dug && everOpened) return;
    const ox = (FW - cols * cell) / 2, oy = (FH - rows * cell) / 2;
    let x, y;
    if (!everOpened) { const tp = tapPos(); x = tp.x + ui * 3; y = tp.y + ui * 5 + Math.abs(Math.sin(t / 250)) * 10; }
    else { x = ox + (src + 0.5) * cell + Math.sin(t / 500) * ui * 6; y = oy + rows * cell * 0.3 + Math.abs(Math.sin(t / 250)) * 10; }
    ctx.font = `${Math.max(36, ui * 7)}px ${EMOJI}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('👆', x, y);
  }

  /* ---------- Loop ---------- */
  const STEP = 1000 / 60;
  let acc = 0, prev = performance.now();
  function frame(now) {
    // Never try to catch up more than a few steps, so a slow phone slows down instead of freezing
    acc = Math.min(acc + (now - prev), STEP * 3);
    prev = now;
    while (acc >= STEP) { for (let k = 0; k < 2 * R; k++) step(); acc -= STEP; }
    // Out of water and nothing reaching the tub for a while: let the princess say so
    if (!supply && !won && !failed && now - emptyAt > 5000 && now - lastFlow > 5000) {
      failed = true; resetBtn.classList.add('pulse');
      Kid.sfx.oops(); Kid.say('Oh no, the water ran out! Try again!');
    }
    paintGrid(now);
    drawTap(now);
    drawBathroom(now);
    drawHint(now);
    requestAnimationFrame(frame);
  }

  document.getElementById('reset').addEventListener('click', () => { newLevel(); Kid.sfx.whoosh(); });
  let rt = 0;
  window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(newLevel, 250); });

  newLevel();
  requestAnimationFrame(frame);
  window.__shower = { get supply() { return supply; }, get got() { return got; }, get goal() { return goal; }, get won() { return won; },
    get failed() { return failed; }, get cells() { return cols * rows; }, toggleTap,
    open() { for (let i = 0; i < grid.length; i++) if (grid[i] === DIRT || grid[i] === GOO) grid[i] = EMPTY; } };
})();
