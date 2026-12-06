/* Wooden blocks: free building with real physics (Matter.js). */
(function () {
  'use strict';

  const { Engine, Bodies, Body, Composite, Constraint, Query, Events, Vector, Sleeping } = Matter;

  const cv = document.getElementById('room');
  const ctx = cv.getContext('2d');
  const trayEl = document.getElementById('tray');

  const WOOD = ['#e9b97c', '#dca468', '#cf9358', '#f2c992', '#e3ad72'];
  const PAINT = ['#ff5a5a', '#ffad1f', '#ffd93b', '#4cc46b', '#3d8bff', '#9b6bf2', '#ff7fbf', '#20c5c5'];
  const MAX_BLOCKS = 80;

  const engine = Engine.create({ enableSleeping: true, positionIterations: 10, velocityIterations: 8 });
  let W = 0, H = 0, dpr = 1, S = 50, floorH = 30, walls = [];
  let painted = false, gravityOn = true, lastBody = null, started = false;
  const drags = new Map(); // pointerId -> drag info
  let lastTap = { body: null, time: 0 };

  /* ---------- Shapes (sizes in units of S) ---------- */
  const SHAPES = {
    cube: { icon: '<rect x="15" y="15" width="30" height="30" rx="3"/>', make: (x, y) => rect(x, y, S, S) },
    brick: { icon: '<rect x="5" y="19" width="50" height="24" rx="3"/>', make: (x, y) => rect(x, y, 2 * S, S) },
    plank: { icon: '<rect x="2" y="25" width="56" height="10" rx="2"/>', make: (x, y) => rect(x, y, 3 * S, 0.4 * S) },
    pillar: { icon: '<rect x="22" y="4" width="16" height="52" rx="2"/>', make: (x, y) => rect(x, y, 0.5 * S, 1.9 * S) },
    triangle: {
      icon: '<polygon points="30,10 56,48 4,48" stroke-linejoin="round"/>',
      make: (x, y) => Bodies.fromVertices(x, y, [[{ x: 0, y: -0.75 * S }, { x: S, y: 0.65 * S }, { x: -S, y: 0.65 * S }]], opts()),
    },
    half: {
      icon: '<path d="M6 44 A24 24 0 0 1 54 44 Z"/>',
      make: (x, y) => {
        const pts = [];
        for (let i = 0; i <= 16; i++) {
          const a = (Math.PI * i) / 16;
          pts.push({ x: Math.cos(a) * S, y: -Math.sin(a) * S });
        }
        return Bodies.fromVertices(x, y, [pts], opts());
      },
    },
    ball: { icon: '<circle cx="30" cy="30" r="18"/>', make: (x, y) => Bodies.circle(x, y, 0.6 * S, opts()) },
    arch: {
      icon: '<path d="M5 14 H55 V48 H43 V31 H17 V48 H5Z" stroke-linejoin="round"/>',
      make: (x, y) => {
        const parts = [
          rect(x, y - 0.45 * S, 2.2 * S, 0.5 * S),
          rect(x - 0.85 * S, y + 0.25 * S, 0.5 * S, 0.9 * S),
          rect(x + 0.85 * S, y + 0.25 * S, 0.5 * S, 0.9 * S),
        ];
        return Body.create(Object.assign(opts(), { parts }));
      },
    },
  };

  function opts() {
    return {
      friction: 0.8,
      frictionStatic: 1.2,
      restitution: 0.05,
      density: 0.002,
      frictionAir: gravityOn ? 0.012 : 0.18,
    };
  }
  function rect(x, y, w, h) {
    return Bodies.rectangle(x, y, w, h, Object.assign(opts(), { chamfer: { radius: Math.min(5, h * 0.18) } }));
  }

  /* ---------- World ---------- */
  function buildWalls() {
    Composite.remove(engine.world, walls);
    const t = 200;
    const o = { isStatic: true, friction: 1, label: 'wall' };
    walls = [
      Bodies.rectangle(W / 2, H - floorH + t / 2, W + 2 * t, t, o), // floor
      Bodies.rectangle(-t / 2, H / 2, t, H * 4, o), // left
      Bodies.rectangle(W + t / 2, H / 2, t, H * 4, o), // right
      Bodies.rectangle(W / 2, -t / 2, W + 2 * t, t, o), // ceiling
    ];
    Composite.add(engine.world, walls);
  }

  function resize() {
    const r = cv.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = r.width;
    H = r.height;
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
    if (!started) S = Kid.clamp(Math.min(W, H) * 0.1, 32, 76);
    floorH = Kid.clamp(H * 0.08, 26, 54);
    buildWalls();
    blocks().forEach((b) => {
      if (b.position.x > W - 10 || b.position.y > H - floorH) {
        Body.setPosition(b, { x: Kid.clamp(b.position.x, S, W - S), y: S * 1.5 });
      }
    });
  }

  const blocks = () => Composite.allBodies(engine.world).filter((b) => !b.isStatic && b.parent === b);

  function spawn(kind, x, y) {
    const b = SHAPES[kind].make(x, y);
    Body.setPosition(b, { x, y });
    const pal = painted ? PAINT : WOOD;
    b.plugin.color = Kid.pick(pal);
    b.plugin.seed = Math.random() * 100;
    Composite.add(engine.world, b);
    const all = blocks();
    if (all.length > MAX_BLOCKS) Composite.remove(engine.world, all[0]);
    started = true;
    return b;
  }

  /* ---------- Sounds ---------- */
  let lastKnock = 0;
  function knock(v) {
    const now = performance.now();
    if (now - lastKnock < 70) return;
    lastKnock = now;
    const vol = Kid.clamp(v / 12, 0.05, 0.35);
    Kid.tone(600 + Math.random() * 500, 0.07, 'triangle', vol);
    Kid.noise(0.04, vol * 1.5, 2400);
  }
  Events.on(engine, 'collisionStart', (e) => {
    e.pairs.forEach((p) => {
      const a = p.bodyA.parent, b = p.bodyB.parent;
      const v = Vector.magnitude(Vector.sub(a.velocity, b.velocity));
      if (v > 2.2) knock(v);
    });
  });

  /* ---------- Dragging ---------- */
  function point(e) {
    const r = cv.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }
  function clampPoint(p) {
    return { x: Kid.clamp(p.x, 8, W - 8), y: Kid.clamp(p.y, 8, H - floorH - 8) };
  }
  const trash = () => ({ x: W - 50, y: 50, r: 38 });
  const inTrash = (p) => { const t = trash(); return Math.hypot(p.x - t.x, p.y - t.y) < t.r + 10; };

  function grab(body, p, e, fromTray) {
    Sleeping.set(body, false);
    const c = Constraint.create({
      pointA: clampPoint(p),
      bodyB: body,
      pointB: Vector.sub(p, body.position),
      stiffness: 0.25,
      damping: 0.1,
      angularStiffness: 1,
      length: 0,
    });
    Composite.add(engine.world, c);
    drags.set(e.pointerId, { c, body, start: p, moved: false, fromTray });
    lastBody = body;
  }

  cv.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    const p = point(e);
    const hits = Query.point(blocks(), p);
    if (!hits.length) return;
    const body = hits[hits.length - 1];
    cv.setPointerCapture(e.pointerId);
    // Double-tap a block to turn it
    const now = performance.now();
    if (lastTap.body === body && now - lastTap.time < 380) {
      turn(body);
      lastTap = { body: null, time: 0 };
    } else {
      lastTap = { body, time: now };
    }
    grab(body, p, e, false);
    Kid.tone(500, 0.05, 'triangle', 0.12);
  });

  window.addEventListener('pointermove', (e) => {
    const d = drags.get(e.pointerId);
    if (d) {
      const p = point(e);
      d.c.pointA = clampPoint(p);
      if (Math.hypot(p.x - d.start.x, p.y - d.start.y) > 10) d.moved = true;
      Sleeping.set(d.body, false);
      return;
    }
    // Mouse / pen hover: show an open hand over blocks
    if (e.target === cv && e.pointerType !== 'touch') {
      const over = Query.point(blocks(), point(e)).length > 0;
      cv.style.cursor = over ? 'var(--cur-grab)' : 'var(--cur)';
    }
  });

  function release(e) {
    const d = drags.get(e.pointerId);
    if (!d) return;
    drags.delete(e.pointerId);
    Composite.remove(engine.world, d.c);
    const p = point(e);
    if (inTrash(p) && d.moved) {
      Composite.remove(engine.world, d.body);
      poof(d.body.position);
      Kid.sfx.whoosh();
      return;
    }
    if (d.fromTray && !d.moved) {
      // A quick tap on the tray drops the block from the top
      Body.setPosition(d.body, { x: Kid.clamp(W / 2 + (Math.random() - 0.5) * W * 0.4, S * 1.5, W - S * 1.5), y: S * 1.4 });
      Body.setVelocity(d.body, { x: 0, y: 0 });
    }
    // Calm the block down so it doesn't fly away when let go
    Body.setVelocity(d.body, Vector.mult(d.body.velocity, 0.4));
    Body.setAngularVelocity(d.body, 0);
  }
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);

  function turn(body) {
    if (!body) return;
    Sleeping.set(body, false);
    Body.setAngle(body, body.angle + Math.PI / 4);
    Body.setPosition(body, { x: body.position.x, y: Math.min(body.position.y - 4, H - floorH - S) });
    Kid.tone(800, 0.08, 'triangle', 0.15, 0, 1100);
  }

  const poofs = [];
  function poof(pos) {
    for (let i = 0; i < 12; i++) {
      const a = (Math.PI * 2 * i) / 12;
      poofs.push({ x: pos.x, y: pos.y, vx: Math.cos(a) * 160, vy: Math.sin(a) * 160, life: 0.5 });
    }
  }

  /* ---------- Tray ---------- */
  function buildTray() {
    trayEl.innerHTML = '';
    Object.entries(SHAPES).forEach(([kind, s], i) => {
      const b = document.createElement('button');
      b.className = 'block-btn';
      b.setAttribute('aria-label', kind);
      const fill = painted ? PAINT[i % PAINT.length] : WOOD[i % WOOD.length];
      b.innerHTML = `<svg viewBox="0 0 60 60"><g fill="${fill}" stroke="#7a5230" stroke-width="2.5">${s.icon}</g></svg>`;
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        const p = point(e);
        const start = { x: Kid.clamp(p.x, S * 1.5, W - S * 1.5), y: H - floorH - S * 1.6 };
        const body = spawn(kind, start.x, start.y);
        grab(body, start, e, true);
        drags.get(e.pointerId).start = p;
        Kid.tone(650, 0.06, 'triangle', 0.15);
      });
      trayEl.appendChild(b);
    });
  }

  /* ---------- Drawing ---------- */
  function shade(hex, amt) {
    const n = [1, 3, 5].map((i) => Kid.clamp(parseInt(hex.slice(i, i + 2), 16) + amt, 0, 255));
    return `rgb(${n.join(',')})`;
  }
  function partPath(part) {
    ctx.beginPath();
    if (part.circleRadius) {
      ctx.arc(part.position.x, part.position.y, part.circleRadius, 0, Math.PI * 2);
    } else {
      const v = part.vertices;
      ctx.moveTo(v[0].x, v[0].y);
      for (let i = 1; i < v.length; i++) ctx.lineTo(v[i].x, v[i].y);
      ctx.closePath();
    }
  }
  function drawBody(b, lifted) {
    const parts = b.parts.length > 1 ? b.parts.slice(1) : [b];
    const col = b.plugin.color;
    if (lifted) {
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,.3)';
      ctx.shadowBlur = 14;
      ctx.shadowOffsetY = 8;
    }
    parts.forEach((p) => { partPath(p); ctx.fillStyle = col; ctx.fill(); });
    if (lifted) ctx.restore();
    // wood grain
    parts.forEach((p) => {
      ctx.save();
      partPath(p);
      ctx.clip();
      ctx.translate(b.position.x, b.position.y);
      ctx.rotate(b.angle);
      ctx.strokeStyle = 'rgba(110,60,20,.16)';
      ctx.lineWidth = 2;
      for (let i = -6; i <= 6; i++) {
        const y = i * S * 0.2 + (b.plugin.seed % 7);
        ctx.beginPath();
        ctx.moveTo(-S * 2, y);
        ctx.bezierCurveTo(-S * 0.6, y - 6, S * 0.6, y + 6, S * 2, y);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(255,255,255,.18)';
      ctx.fillRect(-S * 2, -S * 2, S * 4, S * 0.15 + 2);
      ctx.restore();
    });
    ctx.lineWidth = 2.5;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = shade(col, -80);
    parts.forEach((p) => { partPath(p); ctx.stroke(); });
  }

  function drawRoom() {
    // wall
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#fff4e2');
    g.addColorStop(1, '#ffe2bf');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    // window with sky
    const ww = Math.min(W * 0.22, 180), wh = ww * 0.75, wx = W * 0.08, wy = H * 0.12;
    ctx.fillStyle = '#bfe9ff';
    ctx.fillRect(wx, wy, ww, wh);
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(wx + ww * 0.35, wy + wh * 0.45, wh * 0.13, 0, Math.PI * 2); ctx.arc(wx + ww * 0.5, wy + wh * 0.38, wh * 0.17, 0, Math.PI * 2); ctx.arc(wx + ww * 0.65, wy + wh * 0.45, wh * 0.13, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#c98f55';
    ctx.lineWidth = 8;
    ctx.strokeRect(wx, wy, ww, wh);
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(wx + ww / 2, wy); ctx.lineTo(wx + ww / 2, wy + wh); ctx.moveTo(wx, wy + wh / 2); ctx.lineTo(wx + ww, wy + wh / 2); ctx.stroke();
    // floor boards
    const fy = H - floorH;
    ctx.fillStyle = '#b8814f';
    ctx.fillRect(0, fy, W, floorH);
    ctx.fillStyle = '#9c6a3d';
    ctx.fillRect(0, fy, W, 5);
    ctx.strokeStyle = 'rgba(80,45,15,.3)';
    ctx.lineWidth = 2;
    for (let x = 60; x < W; x += 120) { ctx.beginPath(); ctx.moveTo(x, fy + 5); ctx.lineTo(x, H); ctx.stroke(); }
  }

  function drawTrash() {
    const dragging = drags.size > 0;
    const t = trash();
    let hot = false;
    drags.forEach((d) => { if (d.moved && inTrash(d.c.pointA)) hot = true; });
    ctx.globalAlpha = dragging ? 1 : 0.35;
    ctx.fillStyle = hot ? '#ffcccc' : '#ffffff';
    ctx.beginPath();
    ctx.arc(t.x, t.y, t.r * (hot ? 1.15 : 1), 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = hot ? '#ff3b3b' : 'rgba(0,0,0,.2)';
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 6]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.font = `${t.r}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🗑️', t.x, t.y + 2);
    ctx.globalAlpha = 1;
  }

  function draw(dt) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawRoom();
    drawTrash();
    const lifted = new Set([...drags.values()].map((d) => d.body));
    blocks().forEach((b) => { if (!lifted.has(b)) drawBody(b, false); });
    lifted.forEach((b) => drawBody(b, true));

    for (let i = poofs.length - 1; i >= 0; i--) {
      const p = poofs[i];
      p.life -= dt;
      if (p.life <= 0) { poofs.splice(i, 1); continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      ctx.fillStyle = `rgba(200,170,130,${p.life * 2})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 8, 0, Math.PI * 2);
      ctx.fill();
    }

    if (!started) {
      ctx.font = `bold ${Kid.clamp(W * 0.045, 20, 36)}px ${getComputedStyle(document.body).fontFamily}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#7a5230';
      ctx.fillText('Drag a block up here! 👆', W / 2, H * 0.55);
    }
  }

  /* ---------- Loop ---------- */
  let last = performance.now(), acc = 0;
  const STEP = 1000 / 60;
  function frame(now) {
    const ms = Math.min(now - last, 100);
    last = now;
    acc += ms;
    while (acc >= STEP) {
      Engine.update(engine, STEP);
      acc -= STEP;
    }
    // Rescue blocks that escaped the room
    blocks().forEach((b) => {
      const p = b.position;
      if (p.y > H + 100 || p.x < -100 || p.x > W + 100 || p.y < -200) {
        Body.setPosition(b, { x: Kid.clamp(p.x, S * 1.5, W - S * 1.5), y: S * 1.5 });
        Body.setVelocity(b, { x: 0, y: 0 });
      }
    });
    draw(ms / 1000);
    requestAnimationFrame(frame);
  }

  /* ---------- Buttons ---------- */
  const gBtn = document.getElementById('gravity');
  gBtn.onclick = () => {
    gravityOn = !gravityOn;
    engine.gravity.y = gravityOn ? 1 : 0;
    gBtn.textContent = gravityOn ? '🍎' : '🎈';
    gBtn.classList.toggle('on', gravityOn);
    blocks().forEach((b) => {
      b.frictionAir = gravityOn ? 0.012 : 0.18;
      Sleeping.set(b, false);
      if (!gravityOn) { Body.setVelocity(b, { x: 0, y: 0 }); Body.setAngularVelocity(b, 0); }
    });
    Kid.say(gravityOn ? 'Blocks fall down' : 'Blocks float');
  };
  const pBtn = document.getElementById('paint');
  pBtn.onclick = () => {
    painted = !painted;
    pBtn.classList.toggle('on', painted);
    buildTray();
    Kid.say(painted ? 'Colorful blocks' : 'Wooden blocks');
  };
  document.getElementById('rotate').onclick = () => turn(lastBody && blocks().includes(lastBody) ? lastBody : null);
  document.getElementById('clear').onclick = () => {
    blocks().forEach((b) => poof(b.position));
    Composite.remove(engine.world, blocks());
    lastBody = null;
    Kid.sfx.whoosh();
  };

  new ResizeObserver(resize).observe(cv);
  resize();
  buildTray();
  requestAnimationFrame(frame);
})();
