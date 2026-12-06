(function () {
  'use strict';

  const cv = document.getElementById('game');
  const ctx = cv.getContext('2d');
  const countEl = document.getElementById('count');
  const bestEl = document.getElementById('best');

  const COLORS = ['#ff3b3b', '#ff8c1a', '#ffd60a', '#2ecc40', '#1e7bff', '#9b59f6', '#ff6fb5', '#00c2c7'];
  const NUMBER_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];

  let W = 0, H = 0, dpr = 1, BW = 140, BH = 50, groundY = 0;
  let blocks = [];        // landed blocks: { x, color, face, squash }
  let falling = null;     // block being dropped
  let flying = [];        // missed / knocked-down blocks
  let crane = { t: 0, x: 0, color: COLORS[0], face: 0, ready: true, wait: 0 };
  let camY = 0;
  let started = false;
  let best = parseInt(Kid.load('kid-tower-best') || '0', 10);
  let clouds = [];
  bestEl.textContent = '🏆 ' + best;

  function resize() {
    const r = cv.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = r.width;
    H = r.height;
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
    BW = Kid.clamp(W * 0.3, 100, 180);
    BH = Kid.clamp(H * 0.08, 38, 58);
    groundY = H - Kid.clamp(H * 0.1, 40, 80);
    clouds = [];
    for (let i = 0; i < 60; i++) {
      clouds.push({ x: Math.random() * W, y: groundY - 140 - i * 160 - Math.random() * 80, s: 0.6 + Math.random() * 0.8 });
    }
  }
  new ResizeObserver(resize).observe(cv);
  resize();

  const topY = () => groundY - blocks.length * BH;                    // y of the top surface of the tower
  const hangY = () => topY() - BH - Kid.clamp(H * 0.34, 140, 260);   // y of the block on the crane
  const craneSpeed = () => 1.1 + Math.min(blocks.length, 25) * 0.035;

  function newCraneBlock() {
    crane.color = Kid.pick(COLORS.filter((c) => c !== crane.color));
    crane.face = Kid.rand(0, 2);
    crane.ready = true;
  }

  function drop() {
    if (!crane.ready || falling) return;
    started = true;
    crane.ready = false;
    falling = { x: crane.x, y: hangY(), vy: 0, color: crane.color, face: crane.face };
    Kid.sfx.whoosh();
  }

  function land() {
    const f = falling;
    falling = null;
    const top = blocks[blocks.length - 1];
    const dx = top ? f.x - top.x : 0;
    if (top && Math.abs(dx) > BW * 0.72) {
      // Missed: block tumbles off
      flying.push({ x: f.x, y: topY() - BH, vx: Math.sign(dx) * 160, vy: -120, rot: 0, vr: Math.sign(dx) * 4, color: f.color, face: 1 });
      Kid.sfx.oops();
      Kid.say('Oops! Try again!');
    } else {
      // Landed: nudge it a little toward the middle so it's forgiving
      const x = top ? f.x - dx * 0.3 : Kid.clamp(f.x, BW / 2, W - BW / 2);
      blocks.push({ x, color: f.color, face: f.face, squash: 1 });
      Kid.sfx.thud();
      const n = blocks.length;
      countEl.textContent = '🧱 ' + n;
      if (n > best) {
        best = n;
        bestEl.textContent = '🏆 ' + best;
        Kid.save('kid-tower-best', best);
      }
      if (n % 5 === 0) {
        Kid.sfx.good();
        Kid.confetti(50);
        Kid.say((NUMBER_WORDS[n] || n) + '! Wow, so tall!');
      } else {
        Kid.say(NUMBER_WORDS[n] || String(n));
      }
    }
    crane.wait = 0.45;
  }

  function knockDown() {
    if (!blocks.length) return;
    Kid.sfx.boom();
    Kid.say('Crash! Build it again!');
    blocks.forEach((b, i) => {
      flying.push({
        x: b.x, y: groundY - (i + 1) * BH,
        vx: (Math.random() - 0.5) * 600, vy: -200 - Math.random() * 400,
        rot: 0, vr: (Math.random() - 0.5) * 10, color: b.color, face: 1,
      });
    });
    blocks = [];
    falling = null;
    countEl.textContent = '🧱 0';
    crane.wait = 0.8;
    crane.ready = false;
  }

  /* ---------- Drawing ---------- */
  function lerp(a, b, t) { return a + (b - a) * t; }
  function mix(c1, c2, t) {
    const p = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
    const a = p(c1), b = p(c2);
    return `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], t))).join(',')})`;
  }
  function shade(hex, amt) {
    const n = [1, 3, 5].map((i) => Kid.clamp(parseInt(hex.slice(i, i + 2), 16) + amt, 0, 255));
    return `rgb(${n.join(',')})`;
  }
  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  // Draw a block centered at (cx, cy) in screen space
  function drawBlock(cx, cy, color, face, rot = 0, sx = 1, sy = 1) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.scale(sx, sy);
    const w = BW, h = BH;
    roundRect(-w / 2, -h / 2, w, h, 10);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = shade(color, -60);
    ctx.stroke();
    roundRect(-w / 2 + 6, -h / 2 + 5, w - 12, h * 0.22, 6);
    ctx.fillStyle = 'rgba(255,255,255,.35)';
    ctx.fill();
    // face
    ctx.fillStyle = '#2d2a32';
    const ey = -h * 0.05, ex = w * 0.13, er = Math.max(3, h * 0.08);
    if (face === 2) {
      ctx.beginPath(); ctx.arc(-ex, ey, er, 0, Math.PI * 2); ctx.fill();
      ctx.lineWidth = 3; ctx.strokeStyle = '#2d2a32';
      ctx.beginPath(); ctx.moveTo(ex - er, ey); ctx.lineTo(ex + er, ey); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.arc(-ex, ey, er, 0, Math.PI * 2); ctx.arc(ex, ey, er, 0, Math.PI * 2); ctx.fill();
    }
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#2d2a32';
    ctx.beginPath();
    if (face === 1) ctx.arc(0, h * 0.2, h * 0.1, 0, Math.PI * 2);
    else ctx.arc(0, h * 0.08, h * 0.16, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    // cheeks
    ctx.fillStyle = 'rgba(255,255,255,.35)';
    ctx.beginPath(); ctx.arc(-ex * 1.8, h * 0.12, er, 0, Math.PI * 2); ctx.arc(ex * 1.8, h * 0.12, er, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawCloud(x, y, s) {
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    ctx.beginPath();
    ctx.arc(x, y, 22 * s, 0, Math.PI * 2);
    ctx.arc(x + 26 * s, y - 12 * s, 28 * s, 0, Math.PI * 2);
    ctx.arc(x + 54 * s, y, 22 * s, 0, Math.PI * 2);
    ctx.fill();
  }

  function draw(time) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const height = Kid.clamp(-camY / 2500, 0, 1);
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, mix('#6cc8ff', '#0b1240', height));
    g.addColorStop(1, mix('#dff5ff', '#3a4a9a', height));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // Stars appear when the tower is very tall
    if (height > 0.3) {
      ctx.fillStyle = `rgba(255,255,255,${(height - 0.3) * 1.4})`;
      for (let i = 0; i < 40; i++) {
        const sx = (i * 97.3) % W, sy = (i * 53.7 + time * 0.002 * (i % 3)) % H;
        ctx.fillRect(sx, sy, 3, 3);
      }
    }

    ctx.save();
    ctx.translate(0, -camY);

    clouds.forEach((c) => {
      const y = c.y + camY * 0.4; // parallax
      if (y - camY > -60 && y - camY < H + 60) drawCloud(c.x, y, c.s);
    });

    // Ground
    if (groundY - camY < H + 10) {
      ctx.fillStyle = '#7ad151';
      ctx.fillRect(-10, groundY, W + 20, H + 400);
      ctx.fillStyle = '#5fb83d';
      for (let x = 0; x < W; x += 28) {
        ctx.beginPath();
        ctx.arc(x + 14, groundY, 14, Math.PI, 0);
        ctx.fill();
      }
      ['🌼', '🌷', '🌻'].forEach((f, i) => {
        ctx.font = '28px sans-serif';
        ctx.fillText(f, W * (0.08 + i * 0.4), groundY + 34);
      });
    }

    // Tower
    blocks.forEach((b, i) => {
      const cy = groundY - i * BH - BH / 2;
      const sq = b.squash || 0;
      drawBlock(b.x, cy + (BH * 0.08 * sq), b.color, b.face, 0, 1 + 0.1 * sq, 1 - 0.14 * sq);
    });

    // Crane rope + block
    const hy = hangY();
    ctx.strokeStyle = '#6b4a2b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(crane.x, camY - 10);
    ctx.lineTo(crane.x, hy - BH / 2 - 8);
    ctx.stroke();
    ctx.fillStyle = '#8a8a99';
    roundRect(crane.x - 18, hy - BH / 2 - 14, 36, 12, 5);
    ctx.fill();
    if (crane.ready) drawBlock(crane.x, hy, crane.color, crane.face, Math.sin(crane.t * 3) * 0.04);

    if (falling) drawBlock(falling.x, falling.y, falling.color, falling.face);
    flying.forEach((f) => drawBlock(f.x, f.y, f.color, f.face, f.rot));

    ctx.restore();

    if (!started) {
      ctx.fillStyle = 'rgba(255,255,255,.9)';
      ctx.font = `bold ${Kid.clamp(W * 0.06, 22, 40)}px ${getComputedStyle(document.body).fontFamily}`;
      ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(0,0,0,.35)';
      ctx.lineWidth = 6;
      const msg = '👆 Tap to drop!';
      ctx.strokeText(msg, W / 2, H * 0.62);
      ctx.fillText(msg, W / 2, H * 0.62);
      ctx.textAlign = 'start';
    }
  }

  /* ---------- Loop ---------- */
  let last = performance.now();
  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.033);
    last = now;

    crane.t += dt * craneSpeed();
    const range = Math.max(0, W / 2 - BW / 2 - 16);
    if (crane.ready || !falling) crane.x = W / 2 + Math.sin(crane.t) * range;
    if (!crane.ready && !falling) {
      crane.wait -= dt;
      if (crane.wait <= 0) newCraneBlock();
    }

    if (falling) {
      falling.vy += 2400 * dt;
      falling.y += falling.vy * dt;
      if (falling.y + BH / 2 >= topY()) {
        falling.y = topY() - BH / 2;
        land();
      }
    }

    flying.forEach((f) => {
      f.vy += 1800 * dt;
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.rot += f.vr * dt;
    });
    flying = flying.filter((f) => f.y < Math.max(groundY, camY + H) + 300);

    blocks.forEach((b) => { if (b.squash > 0) b.squash = Math.max(0, b.squash - dt * 5); });

    const target = Math.min(0, hangY() - BH - 70);
    camY += (target - camY) * Math.min(1, dt * 3);

    draw(now);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  cv.addEventListener('pointerdown', (e) => { e.preventDefault(); drop(); });
  document.addEventListener('keydown', (e) => { if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); drop(); } });
  document.getElementById('knock').onclick = knockDown;
})();
