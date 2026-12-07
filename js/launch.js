/* Launch: fling rocks, bombs and balloons at a random block building (Matter.js physics). */
(function () {
  'use strict';

  const { Engine, Bodies, Body, Composite, Events, Vector, Sleeping } = Matter;

  const cv = document.getElementById('world');
  const ctx = cv.getContext('2d');
  const ammoEl = document.getElementById('ammo');

  const MATS = {
    wood: { color: '#dba264', edge: '#8a5a2b', density: 0.0016, strength: 7.5 },
    stone: { color: '#a3a8b0', edge: '#5b6068', density: 0.0045, strength: 12 },
    glass: { color: '#a8e6ff', edge: '#4aa3d6', density: 0.0009, strength: 3.8 },
    roof: { color: '#e8503a', edge: '#922a1c', density: 0.0016, strength: 8 },
  };
  const AMMO = [
    { id: 'rock', e: '🪨', name: 'Rock' },
    { id: 'bomb', e: '💣', name: 'Bomb' },
    { id: 'balloon', e: '🎈', name: 'Balloon' },
  ];
  const BALLOON_COLORS = ['#ff3b3b', '#ff6fb5', '#9b59f6', '#1e7bff', '#2ecc40', '#ff8c1a'];
  const G = 0.278; // Matter's gravity per step (px / step²) at gravity 1

  const engine = Engine.create({ enableSleeping: true, positionIterations: 16, velocityIterations: 10 });
  let W = 0, H = 0, dpr = 1, S = 30, groundY = 0, ground = null;
  let ammo = 'rock';
  let loaded = true, reloadIn = 0;
  let aim = null;          // { x, y } while pulling the slingshot
  let flying = [];          // launched projectiles still doing something
  const parts = [];
  const rings = [];
  let calm = 0;             // seconds to ignore breaking (while a new building settles)
  let lastBuild = '';
  // Camera: zoom in/out and slide sideways (the ground always stays at the bottom)
  const ZOOMS = [0.6, 0.8, 1, 1.4, 2];
  let zi = 2, zoom = 1, camX = 0, camY = 0;
  let camMode = 'sling', camFree = 0, idle = 0;
  let pan = null;
  const FUSE = 3;           // seconds a bomb waits after it lands

  const rnd = (a, b) => a + Math.random() * (b - a);
  const blocks = () => Composite.allBodies(engine.world).filter((b) => b.plugin.mat);

  /* ---------- Layout ---------- */
  function resize() {
    const r = cv.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = r.width;
    H = r.height;
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
    S = Kid.clamp(Math.min(H * 0.065, W * 0.042), 21, 44);
    groundY = H - Kid.clamp(H * 0.1, 28, 64);
    const sig = Math.round(W / 40) + 'x' + Math.round(H / 40);
    if (sig !== lastBuild) { lastBuild = sig; build(); }
  }
  new ResizeObserver(resize).observe(cv);

  const sling = () => {
    const x = Kid.clamp(W * 0.14, S * 3, W * 0.2);
    const fork = groundY - S * 3.4;
    return { x, base: groundY, fork, ax: x, ay: fork - S * 0.2 };
  };
  const maxPull = () => S * 4.2;
  const power = () => Math.sqrt(W * 0.95 * G) / maxPull();

  /* ---------- Random building ---------- */
  function block(x, y, w, h, mat, opts = {}) {
    const b = Bodies.rectangle(x, y, w, h, Object.assign({
      density: MATS[mat].density, friction: 0.9, frictionStatic: 1.2, restitution: 0.05,
      chamfer: { radius: Math.min(3, h * 0.15) },
    }, opts));
    b.plugin.mat = mat;
    b.plugin.seed = Math.random() * 100;
    return b;
  }

  function build() {
    Composite.clear(engine.world, false);
    flying = [];
    parts.length = 0;
    ground = Bodies.rectangle(W / 2, groundY + 200, W * 4, 400, { isStatic: true, friction: 1, label: 'ground' });
    const list = [ground];

    const left = Math.max(W * 0.4, sling().x + S * 7), right = W - S * 1.2;
    const floorH = S * 2.5;
    const maxFloors = Kid.clamp(Math.floor((groundY - S * 4) / floorH), 1, 5);
    let x = left + rnd(0, S);
    while (x < right - S * 2.2) {
      const w = Math.min(S * Kid.rand(2, 4), right - x);
      if (w < S * 2) break;
      const floors = Kid.rand(1, Kid.clamp(Math.round(w / S), 1, maxFloors)); // keep towers sturdy
      const mat = Kid.pick(['wood', 'wood', 'stone', 'glass']);
      let y = groundY;
      for (let f = 0; f < floors; f++) {
        const pm = Math.random() < 0.25 ? Kid.pick(['wood', 'stone', 'glass']) : mat;
        list.push(block(x + S * 0.3, y - S, S * 0.6, S * 2, pm));
        list.push(block(x + w - S * 0.3, y - S, S * 0.6, S * 2, pm));
        // something inside the room
        const inside = Math.random();
        if (inside < 0.3 && w >= S * 2.5) list.push(block(x + w / 2, y - S * 0.45, S * 0.9, S * 0.9, 'glass'));
        else if (inside < 0.5 && w >= S * 2.5) {
          const ball = Bodies.circle(x + w / 2, y - S * 0.5, S * 0.48, { density: 0.0012, friction: 0.5, restitution: 0.3 });
          ball.plugin.mat = 'wood';
          ball.plugin.ball = Kid.pick(['#ff3b3b', '#1e7bff', '#ffd60a', '#2ecc40']);
          list.push(ball);
        }
        list.push(block(x + w / 2, y - S * 2.25, w + S * 0.5, S * 0.5, Math.random() < 0.2 ? 'stone' : mat));
        y -= floorH;
      }
      // something on top
      const top = Math.random();
      if (top < 0.45) {
        const rw = w + S * 0.4, rh = S * 1.3;
        const roof = Bodies.fromVertices(x + w / 2, y + S * 0.0 - rh / 3, [[{ x: 0, y: -rh }, { x: rw / 2, y: 0 }, { x: -rw / 2, y: 0 }]], {
          density: MATS.roof.density, friction: 0.9,
        });
        Body.setPosition(roof, { x: x + w / 2, y: y - rh / 3 - 1 });
        roof.plugin.mat = 'roof';
        list.push(roof);
      } else if (top < 0.75) {
        list.push(block(x + w / 2, y - S * 0.5, S, S, Kid.pick(['wood', 'glass', 'stone'])));
        if (Math.random() < 0.5) list.push(block(x + w / 2, y - S * 1.5, S, S, Kid.pick(['wood', 'glass'])));
      }
      x += w + S * rnd(0.5, 1.4);
    }
    Composite.add(engine.world, list);
    calm = 2;
    loaded = true;
  }

  /* ---------- Breaking & explosions ---------- */
  function burst(x, y, n, colors, speed, kind = 'chip', size = [3, 7], life = [0.6, 1.2]) {
    for (let i = 0; i < n; i++) {
      const a = rnd(0, Math.PI * 2), v = rnd(speed * 0.3, speed);
      parts.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - speed * 0.25, kind,
        color: Kid.pick(colors), size: rnd(size[0], size[1]), life: rnd(life[0], life[1]), rot: rnd(0, 6), vr: rnd(-8, 8),
      });
    }
  }

  // a removed block may have been holding sleeping blocks up: wake them so they fall
  function wakeAll() { blocks().forEach((o) => Sleeping.set(o, false)); }

  let lastCrack = 0;
  function breakBlock(b) {
    if (!b.plugin.mat || b.plugin.broken) return;
    b.plugin.broken = true;
    Composite.remove(engine.world, b);
    wakeAll();
    const m = MATS[b.plugin.mat];
    burst(b.position.x, b.position.y, 12, [m.color, m.edge, '#ffffff'], 260);
    const now = performance.now();
    if (now - lastCrack < 50) return;
    lastCrack = now;
    if (b.plugin.mat === 'glass') { Kid.tone(rnd(1800, 2600), 0.12, 'triangle', 0.1); Kid.noise(0.15, 0.3, 6000); }
    else if (b.plugin.mat === 'stone') Kid.noise(0.2, 0.45, 500);
    else { Kid.noise(0.12, 0.4, 1400); Kid.tone(260, 0.08, 'square', 0.05); }
  }

  function explode(x, y, R, strength, breaks) {
    blocks().concat(flying.map((f) => f.body)).forEach((b) => {
      if (b.isStatic) return;
      const d = Math.hypot(b.position.x - x, b.position.y - y);
      if (d > R) return;
      const k = 1 - d / R;
      if (breaks && b.plugin.mat) {
        const limit = b.plugin.mat === 'stone' ? 0.25 : b.plugin.mat === 'glass' ? 0.65 : 0.45;
        if (k > 1 - limit) { breakBlock(b); return; }
      }
      const dir = Vector.normalise(Vector.sub(b.position, { x, y: y + S * 0.5 }));
      Sleeping.set(b, false);
      Body.setVelocity(b, Vector.add(b.velocity, Vector.mult(dir, strength * k)));
      Body.setAngularVelocity(b, b.angularVelocity + rnd(-0.3, 0.3) * k);
    });
    rings.push({ x, y, r: R, t: 0 });
  }

  /* ---------- Projectiles ---------- */
  function launch(from, vel) {
    let body;
    const r = S * (ammo === 'rock' ? 0.6 : 0.55);
    const opt = { frictionAir: 0.002, restitution: 0.25, friction: 0.6 };
    if (ammo === 'rock') body = Bodies.circle(from.x, from.y, r, Object.assign(opt, { density: 0.012 }));
    if (ammo === 'bomb') body = Bodies.circle(from.x, from.y, r, Object.assign(opt, { density: 0.006 }));
    if (ammo === 'balloon') body = Bodies.circle(from.x, from.y, r, Object.assign(opt, { density: 0.002, restitution: 0.5 }));
    body.plugin.ammo = ammo;
    body.plugin.color = Kid.pick(BALLOON_COLORS);
    Composite.add(engine.world, body);
    Body.setVelocity(body, vel);
    flying.push({ body, kind: ammo, t: 0, state: 'fly', r, fuse: null });
    camMode = 'follow';
    // only keep a few old rocks around
    const rocks = flying.filter((f) => f.kind === 'rock');
    if (rocks.length > 5) removeShot(rocks[0]);
    loaded = false;
    reloadIn = 0.8;
    Kid.tone(500, 0.18, 'sawtooth', 0.08, 0, 160);
    Kid.noise(0.15, 0.25, 900);
  }

  function removeShot(f) {
    Composite.remove(engine.world, f.body);
    flying = flying.filter((x) => x !== f);
  }

  function detonate(f) {
    const p = f.body.position;
    removeShot(f);
    explode(p.x, p.y, S * 5.5, S * 0.75, true);
    burst(p.x, p.y, 34, ['#ffd60a', '#ff8c1a', '#ff3b3b', '#fff3a0'], 420, 'fire', [4, 10], [0.4, 0.9]);
    burst(p.x, p.y, 16, ['#777', '#999', '#555'], 120, 'smoke', [10, 22], [0.9, 1.8]);
    shake(16);
    Kid.sfx.boom();
  }

  function startInflate(f) {
    if (f.state !== 'fly') return;
    f.state = 'grow';
    f.t = 0;
    Body.setStatic(f.body, true);
    Kid.tone(300, 1.3, 'triangle', 0.08, 0, 900);
  }

  function popBalloon(f) {
    const p = f.body.position;
    removeShot(f);
    explode(p.x, p.y, f.r * 1.8, S * 0.35, false);
    burst(p.x, p.y, 30, BALLOON_COLORS.concat(['#ffd60a']), 360, 'confetti', [5, 10]);
    burst(p.x, p.y, 10, [f.body.plugin.color], 250, 'chip', [6, 12]);
    Kid.sfx.pop();
    Kid.noise(0.12, 0.6, 2500);
  }

  function updateShots(dt) {
    flying.slice().forEach((f) => {
      f.t += dt;
      const b = f.body;
      if (b.position.y > H + 300 || b.position.x < -W * 0.5 - 300 || b.position.x > W * 1.5 + 300) { removeShot(f); return; }
      if (f.kind === 'bomb') {
        if (f.fuse == null && f.t > 6) { f.fuse = FUSE; f.tick = FUSE; }   // never hit anything: start anyway
        if (f.fuse != null) {
          f.fuse -= dt;
          if (f.fuse < f.tick - 1 && f.fuse > 0) { f.tick -= 1; Kid.tone(900 + (FUSE - f.tick) * 200, 0.08, 'square', 0.08); }
          if (f.fuse <= 0) { detonate(f); return; }
        }
      }
      if (f.kind === 'balloon') {
        if (f.state === 'fly' && f.t > 3) startInflate(f);
        if (f.state === 'grow') {
          const target = S * 3.4;
          const nr = Math.min(target, f.r + (target - S * 0.5) * dt / 1.3);
          Body.scale(b, nr / f.r, nr / f.r);
          f.r = nr;
          blocks().forEach((o) => { if (Math.hypot(o.position.x - b.position.x, o.position.y - b.position.y) < nr + S * 2) Sleeping.set(o, false); });
          if (nr >= target) { f.state = 'full'; f.t = 0; }
        }
        if (f.state === 'full' && f.t > 0.35) popBalloon(f);
      }
    });
  }

  Events.on(engine, 'collisionStart', (e) => {
    e.pairs.forEach((pair) => {
      const a = pair.bodyA.parent, b = pair.bodyB.parent;
      const v = Vector.magnitude(Vector.sub(a.velocity, b.velocity));
      // projectile hits
      [[a, b], [b, a]].forEach(([p, o]) => {
        const f = flying.find((x) => x.body === p);
        if (!f) return;
        if (f.kind === 'bomb' && f.fuse == null && f.t > 0.05) { f.fuse = FUSE; f.tick = FUSE; Kid.tone(900, 0.08, 'square', 0.08); }
        if (f.kind === 'balloon' && f.state === 'fly' && f.t > 0.1) startInflate(f);
        if (f.kind === 'rock' && v > 3) { Kid.sfx.thud(); }
      });
      if (calm > 0) return;
      // blocks break when hit hard enough
      [[a, b], [b, a]].forEach(([blk, other]) => {
        if (!blk.plugin.mat || blk.isStatic) return;
        const heavy = other.isStatic ? 1 : Kid.clamp(Math.sqrt(other.mass / blk.mass), 0.4, 3);
        if (v * heavy > MATS[blk.plugin.mat].strength) setTimeout(() => breakBlock(blk), 0);
        else if (v > 2.5) knock(v);
      });
    });
  });
  let lastKnock = 0;
  function knock(v) {
    const now = performance.now();
    if (now - lastKnock < 60) return;
    lastKnock = now;
    Kid.tone(rnd(500, 900), 0.06, 'triangle', Kid.clamp(v / 30, 0.04, 0.18));
  }

  function shake(p) {
    const wrap = cv.parentElement;
    if (!wrap.animate) return;
    const k = [];
    for (let i = 0; i < 6; i++) k.push({ transform: `translate(${rnd(-p, p)}px, ${rnd(-p, p)}px)` });
    k.push({ transform: 'none' });
    wrap.animate(k, { duration: 350, easing: 'ease-out' });
  }

  /* ---------- Drawing ---------- */
  function shade(hex, amt) {
    const n = [1, 3, 5].map((i) => Kid.clamp(parseInt(hex.slice(i, i + 2), 16) + amt, 0, 255));
    return `rgb(${n.join(',')})`;
  }

  function drawScene() {
    const x0 = camX - 20, x1 = camX + W / zoom + 20, y0 = camY - 20;
    const sky = ctx.createLinearGradient(0, Math.min(0, y0), 0, groundY);
    sky.addColorStop(0, '#7ccfff');
    sky.addColorStop(1, '#e3f6ff');
    ctx.fillStyle = sky;
    ctx.fillRect(x0, y0, x1 - x0, H - y0 + 20);
    ctx.fillStyle = '#ffe14d';
    ctx.beginPath(); ctx.arc(W * 0.12, H * 0.15, S * 1.3, 0, Math.PI * 2); ctx.fill();
    // hills
    ctx.fillStyle = '#a9e28c';
    const hx0 = Math.floor(x0 / 20) * 20;
    ctx.beginPath(); ctx.moveTo(hx0, groundY);
    for (let x = hx0; x <= x1 + 20; x += 20) ctx.lineTo(x, groundY - S * 2.2 - Math.sin(x / (W * 0.18)) * S * 1.4);
    ctx.lineTo(x1 + 20, groundY); ctx.fill();
    // ground
    ctx.fillStyle = '#6cc644';
    ctx.fillRect(x0, groundY, x1 - x0, H - groundY + 20);
    ctx.fillStyle = '#9b6b3d';
    ctx.fillRect(x0, groundY + Math.min(14, (H - groundY) * 0.35), x1 - x0, H);
  }

  function drawSling(back) {
    const s = sling();
    const lx = s.x - S * 0.55, rx = s.x + S * 0.55, py = s.fork - S * 0.5;
    if (back) {
      ctx.strokeStyle = '#7a4a22';
      ctx.lineCap = 'round';
      ctx.lineWidth = S * 0.42;
      ctx.beginPath();
      ctx.moveTo(s.x, s.base); ctx.lineTo(s.x, s.fork);
      ctx.moveTo(s.x, s.fork + S * 0.1); ctx.lineTo(lx, py);
      ctx.moveTo(s.x, s.fork + S * 0.1); ctx.lineTo(rx, py);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.25)';
      ctx.lineWidth = S * 0.1;
      ctx.beginPath(); ctx.moveTo(s.x - S * 0.08, s.base); ctx.lineTo(s.x - S * 0.08, s.fork); ctx.stroke();
    }
    if (!loaded) {
      if (back) { ctx.strokeStyle = '#3b2412'; ctx.lineWidth = S * 0.16; ctx.beginPath(); ctx.moveTo(rx, py); ctx.lineTo(lx, py); ctx.stroke(); }
      return;
    }
    const p = aim || { x: s.ax, y: s.ay };
    ctx.strokeStyle = '#3b2412';
    ctx.lineWidth = S * 0.18;
    ctx.beginPath();
    if (back) { ctx.moveTo(rx, py); ctx.lineTo(p.x, p.y); }
    else { ctx.moveTo(lx, py); ctx.lineTo(p.x, p.y); }
    ctx.stroke();
    if (!back) drawAmmo(ammo, p.x, p.y, S * (ammo === 'rock' ? 0.6 : 0.55), 0, BALLOON_COLORS[0], performance.now() / 1000);
  }

  function drawAmmo(kind, x, y, r, angle, color, t) {
    ctx.save();
    ctx.translate(x, y);
    if (kind === 'rock') {
      ctx.rotate(angle);
      ctx.fillStyle = '#8d8f99';
      ctx.beginPath();
      for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2, rr = r * (0.9 + 0.12 * Math.sin(i * 2.7)); i ? ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#4f515a'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#6e707a';
      ctx.beginPath(); ctx.arc(r * 0.3, r * 0.2, r * 0.18, 0, Math.PI * 2); ctx.arc(-r * 0.35, -r * 0.1, r * 0.12, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.3)';
      ctx.beginPath(); ctx.arc(-r * 0.3, -r * 0.4, r * 0.2, 0, Math.PI * 2); ctx.fill();
    } else if (kind === 'bomb') {
      ctx.rotate(angle);
      ctx.fillStyle = '#2d2a32';
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#55525c';
      ctx.fillRect(-r * 0.3, -r * 1.2, r * 0.6, r * 0.35);
      ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(0, -r * 1.2); ctx.quadraticCurveTo(r * 0.4, -r * 1.7, r * 0.6, -r * 1.5); ctx.stroke();
      ctx.fillStyle = Math.sin(t * 30) > 0 ? '#ffd60a' : '#ff8c1a';
      ctx.beginPath(); ctx.arc(r * 0.62, -r * 1.52, r * 0.22, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.35)';
      ctx.beginPath(); ctx.arc(-r * 0.35, -r * 0.35, r * 0.25, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.strokeStyle = '#666'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(0, r * 1.05); ctx.quadraticCurveTo(-r * 0.4, r * 1.6, r * 0.1, r * 2.2); ctx.stroke();
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.ellipse(0, -r * 0.05, r * 0.92, r, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-r * 0.15, r * 0.9); ctx.lineTo(r * 0.15, r * 0.9); ctx.lineTo(0, r * 1.1); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.45)';
      ctx.beginPath(); ctx.ellipse(-r * 0.35, -r * 0.4, r * 0.18, r * 0.3, 0.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  function drawBlock(b) {
    const m = MATS[b.plugin.mat];
    if (b.plugin.ball) {
      ctx.save();
      ctx.translate(b.position.x, b.position.y);
      ctx.rotate(b.angle);
      const r = b.circleRadius;
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = b.plugin.ball;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, r, 0, Math.PI / 2); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, r, Math.PI, Math.PI * 1.5); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#444'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
      return;
    }
    const v = b.vertices;
    const path = () => { ctx.beginPath(); ctx.moveTo(v[0].x, v[0].y); for (let i = 1; i < v.length; i++) ctx.lineTo(v[i].x, v[i].y); ctx.closePath(); };
    path();
    ctx.fillStyle = b.plugin.mat === 'glass' ? 'rgba(168,230,255,.75)' : m.color;
    ctx.fill();
    ctx.save();
    path();
    ctx.clip();
    ctx.translate(b.position.x, b.position.y);
    ctx.rotate(b.angle);
    if (b.plugin.mat === 'wood') {
      ctx.strokeStyle = 'rgba(110,60,20,.25)'; ctx.lineWidth = 1.5;
      for (let i = -4; i <= 4; i++) { ctx.beginPath(); ctx.moveTo(-S * 3, i * S * 0.18 + (b.plugin.seed % 5)); ctx.lineTo(S * 3, i * S * 0.18 + (b.plugin.seed % 5) + 2); ctx.stroke(); }
    } else if (b.plugin.mat === 'stone') {
      ctx.fillStyle = 'rgba(70,75,85,.25)';
      for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(((b.plugin.seed * (i + 3)) % (S * 2)) - S, ((b.plugin.seed * (i + 7)) % S) - S / 2, S * 0.08, 0, Math.PI * 2); ctx.fill(); }
    } else if (b.plugin.mat === 'glass') {
      ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = S * 0.12;
      ctx.beginPath(); ctx.moveTo(-S, S * 0.6); ctx.lineTo(S * 0.2, -S * 0.8); ctx.stroke();
    } else if (b.plugin.mat === 'roof') {
      ctx.strokeStyle = 'rgba(0,0,0,.18)'; ctx.lineWidth = 1.5;
      for (let i = -4; i <= 4; i++) { ctx.beginPath(); ctx.moveTo(-S * 3, i * S * 0.28); ctx.lineTo(S * 3, i * S * 0.28); ctx.stroke(); }
    }
    ctx.restore();
    path();
    ctx.strokeStyle = m.edge;
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  function drawAimLine() {
    if (!aim) return;
    const s = sling();
    const v = { x: (s.ax - aim.x) * power(), y: (s.ay - aim.y) * power() };
    let x = aim.x, y = aim.y, vx = v.x, vy = v.y;
    ctx.fillStyle = 'rgba(255,255,255,.9)';
    for (let i = 0; i < 26; i++) {
      for (let k = 0; k < 3; k++) { vy += G; x += vx; y += vy; }
      if (y > groundY) break;
      ctx.beginPath(); ctx.arc(x, y, Math.max(2, S * 0.14 - i * 0.12), 0, Math.PI * 2); ctx.fill();
    }
  }

  function drawParts(dt) {
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.life -= dt;
      if (p.life <= 0) { parts.splice(i, 1); continue; }
      if (p.kind === 'smoke') { p.vy -= 60 * dt; p.vx *= 0.97; p.size += 14 * dt; }
      else if (p.kind === 'fire') { p.vy += 200 * dt; p.vx *= 0.96; }
      else p.vy += 900 * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
      if (p.y > groundY && p.kind !== 'smoke') { p.y = groundY; p.vy *= -0.3; p.vx *= 0.7; }
      ctx.globalAlpha = Math.min(1, p.life * 2) * (p.kind === 'smoke' ? 0.5 : 1);
      ctx.fillStyle = p.color;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      if (p.kind === 'smoke' || p.kind === 'fire') { ctx.beginPath(); ctx.arc(0, 0, p.size, 0, Math.PI * 2); ctx.fill(); }
      else ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.66);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    for (let i = rings.length - 1; i >= 0; i--) {
      const r = rings[i];
      r.t += dt;
      if (r.t > 0.35) { rings.splice(i, 1); continue; }
      ctx.globalAlpha = 1 - r.t / 0.35;
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(r.x, r.y, r.r * (r.t / 0.35), 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }

  function updateCamera(dt) {
    zoom += (ZOOMS[zi] - zoom) * (1 - Math.exp(-dt * 8));
    const vw = W / zoom, vh = H / zoom;
    camY = H - vh;
    const s = sling();
    const latest = flying[flying.length - 1];
    if (aim) camMode = 'sling';
    if (flying.length || !loaded) idle = 0; else idle += dt;
    if (camMode === 'follow' && !latest && idle > 1.5) camMode = 'sling';
    if (camMode === 'free' && !pan && idle > 6) camMode = 'sling';
    let target = camX;
    if (camMode === 'sling') target = s.x - S * 2.5;
    else if (camMode === 'follow' && latest) target = latest.body.position.x - vw * 0.45;
    else if (camMode === 'free') target = camFree;
    target = vw >= W ? (W - vw) / 2 : Kid.clamp(target, 0, W - vw);
    if (camMode === 'free') camX = target;
    else camX += (target - camX) * (1 - Math.exp(-dt * (camMode === 'follow' ? 6 : 3)));
  }

  function draw(dt) {
    updateCamera(dt);
    ctx.setTransform(dpr * zoom, 0, 0, dpr * zoom, -camX * zoom * dpr, -camY * zoom * dpr);
    drawScene();
    drawSling(true);
    blocks().forEach(drawBlock);
    const t = performance.now() / 1000;
    flying.forEach((f) => {
      drawAmmo(f.kind, f.body.position.x, f.body.position.y, f.r, f.body.angle, f.body.plugin.color, t * (f.fuse != null ? 2.5 : 1));
      if (f.kind === 'bomb' && f.fuse != null) {
        // big countdown bubble: 3, 2, 1
        const x = f.body.position.x, y = f.body.position.y - f.r * 2.6;
        const pulse = 1 + 0.15 * Math.max(0, (f.fuse % 1) - 0.7) / 0.3;
        ctx.fillStyle = f.fuse < 1 ? '#ff3b3b' : '#fff';
        ctx.beginPath(); ctx.arc(x, y, S * 0.6 * pulse, 0, Math.PI * 2); ctx.fill();
        ctx.lineWidth = 3; ctx.strokeStyle = '#2d2a32'; ctx.stroke();
        ctx.fillStyle = f.fuse < 1 ? '#fff' : '#2d2a32';
        ctx.font = `800 ${S * 0.8 * pulse}px system-ui, sans-serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(String(Math.ceil(f.fuse)), x, y + 1);
      }
    });
    drawSling(false);
    drawAimLine();
    drawParts(dt);
    if (loaded && !aim && !flying.length && blocks().length && t % 2 < 1.4) {
      const s = sling();
      ctx.font = `${S * 1.2}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('👈', s.ax + S * 2.4 + Math.sin(t * 6) * 6, s.ay);
    }
  }

  /* ---------- Loop ---------- */
  let last = performance.now(), acc = 0, wakeTimer = 0;
  const STEP = 1000 / 60;
  function frame(now) {
    const ms = Math.min(now - last, 100);
    last = now;
    acc += ms;
    while (acc >= STEP) {
      Engine.update(engine, STEP);
      acc -= STEP;
    }
    const dt = ms / 1000;
    if (calm > 0) calm -= dt;
    if (!loaded) { reloadIn -= dt; if (reloadIn <= 0) loaded = true; }
    updateShots(dt);
    if (flying.length || rings.length) { wakeTimer -= dt; if (wakeTimer <= 0) { wakeAll(); wakeTimer = 0.2; } }
    blocks().forEach((b) => { if (b.position.y > H + 300 || b.position.x < -W * 0.5 - 300 || b.position.x > W * 1.5 + 300) Composite.remove(engine.world, b); });
    draw(dt);
    requestAnimationFrame(frame);
  }

  /* ---------- Input ---------- */
  function point(e) {
    const r = cv.getBoundingClientRect();
    return { x: camX + (e.clientX - r.left) / zoom, y: camY + (e.clientY - r.top) / zoom };
  }
  let aimId = null;
  cv.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    const p = point(e);
    const s = sling();
    const grabR = S * 2.6 / Math.min(zoom, 1);
    if (loaded && aimId === null && Math.hypot(p.x - s.ax, p.y - s.ay) < grabR) {
      cv.setPointerCapture(e.pointerId);
      aimId = e.pointerId;
      aim = { x: s.ax, y: s.ay };
      Kid.tone(400, 0.1, 'triangle', 0.08, 0, 300);
      return;
    }
    // Tap while a balloon flies: it starts to blow up
    const active = flying.filter((f) => f.kind === 'balloon' && f.state === 'fly');
    if (active.length) { startInflate(active[active.length - 1]); return; }
    // Otherwise drag to look around (when zoomed in)
    if (pan === null) {
      cv.setPointerCapture(e.pointerId);
      pan = { id: e.pointerId, sx: e.clientX, cam: camX };
    }
  });
  cv.addEventListener('pointermove', (e) => {
    const p = point(e);
    if (pan && e.pointerId === pan.id) {
      if (Math.abs(e.clientX - pan.sx) > 6) { camMode = 'free'; idle = 0; }
      camFree = pan.cam - (e.clientX - pan.sx) / zoom;
      return;
    }
    if (e.pointerId === aimId) {
      const s = sling();
      const d = Vector.sub(p, { x: s.ax, y: s.ay });
      const len = Vector.magnitude(d);
      const k = len > maxPull() ? maxPull() / len : 1;
      aim = { x: Math.max(S * 0.7, s.ax + d.x * k), y: Math.min(s.ay + d.y * k, groundY - S * 0.6) };
      return;
    }
    if (e.pointerType !== 'touch') {
      const s = sling();
      cv.style.cursor = loaded && Math.hypot(p.x - s.ax, p.y - s.ay) < S * 2.6 / Math.min(zoom, 1) ? 'var(--cur-grab)' : 'var(--cur)';
    }
  });
  function release(e) {
    if (pan && e.pointerId === pan.id) { pan = null; return; }
    if (e.pointerId !== aimId) return;
    aimId = null;
    const s = sling();
    const pull = Math.hypot(aim.x - s.ax, aim.y - s.ay);
    if (pull > S * 0.7) launch({ ...aim }, { x: (s.ax - aim.x) * power(), y: (s.ay - aim.y) * power() });
    aim = null;
  }
  cv.addEventListener('pointerup', release);
  cv.addEventListener('pointercancel', release);

  /* ---------- Buttons ---------- */
  AMMO.forEach((a, i) => {
    const b = document.createElement('button');
    b.className = 'tool-btn' + (i === 0 ? ' sel' : '');
    b.setAttribute('aria-label', a.name);
    b.innerHTML = `<span class="e">${a.e}</span><span class="t">${a.name}</span>`;
    b.onclick = () => {
      ammo = a.id;
      ammoEl.querySelectorAll('.tool-btn').forEach((x) => x.classList.toggle('sel', x === b));
      Kid.say(a.name);
    };
    ammoEl.appendChild(b);
  });
  const zIn = document.getElementById('zoomIn'), zOut = document.getElementById('zoomOut');
  function setZoom(i) {
    zi = Kid.clamp(i, 0, ZOOMS.length - 1);
    zIn.disabled = zi === ZOOMS.length - 1;
    zOut.disabled = zi === 0;
    Kid.tone(zi * 120 + 400, 0.1, 'triangle', 0.08);
  }
  zIn.onclick = () => setZoom(zi + 1);
  zOut.onclick = () => setZoom(zi - 1);
  let wheelAt = 0;
  cv.addEventListener('wheel', (e) => {
    e.preventDefault();
    const now = performance.now();
    if (now - wheelAt < 200) return;
    wheelAt = now;
    setZoom(zi + (e.deltaY < 0 ? 1 : -1));
  }, { passive: false });

  document.getElementById('newBuilding').onclick = () => {
    build();
    camMode = 'sling';
    Kid.sfx.whoosh();
    Kid.say('A new building!');
  };

  resize();
  requestAnimationFrame(frame);
  window.__launch = { count: () => blocks().length, build, moved: () => blocks().filter((b) => b.speed > 0.3 || Math.abs(b.angle) > 0.1).length };
})();
