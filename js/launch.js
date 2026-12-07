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
    ice: { color: '#dff6ff', edge: '#7cc4e4', density: 0.0012, strength: 5, friction: 0.35 },
    metal: { color: '#7d8a99', edge: '#3a4350', density: 0.007, strength: 20 },
  };
  const AMMO = [
    { id: 'rock', e: '🪨', name: 'Rock' },
    { id: 'bomb', e: '💣', name: 'Bomb' },
    { id: 'balloon', e: '🎈', name: 'Balloon' },
    { id: 'bouncy', e: '🏀', name: 'Bouncy' },
    { id: 'melon', e: '🍉', name: 'Melon' },
    { id: 'triple', e: '✨', name: 'Triple' },
    { id: 'bowling', e: '🎳', name: 'Bowling' },
  ];
  // size (x S) and physics for each kind of shot
  const SHOT = {
    rock: { r: 0.6, density: 0.012, restitution: 0.25 },
    bomb: { r: 0.55, density: 0.006, restitution: 0.25 },
    balloon: { r: 0.55, density: 0.002, restitution: 0.5 },
    bouncy: { r: 0.55, density: 0.004, restitution: 0.95, friction: 0.1 },
    melon: { r: 0.68, density: 0.005, restitution: 0.1 },
    triple: { r: 0.5, density: 0.012, restitution: 0.25 },
    mini: { r: 0.42, density: 0.014, restitution: 0.25 },
    bowling: { r: 0.9, density: 0.02, restitution: 0.15 },
  };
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
  const FUSE = 2;           // seconds a bomb waits after it lands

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
  // On narrow phones the slingshot sits close to the screen edge, so a full pull must fit there
  const maxPull = () => Math.min(S * 5, Math.max(S * 2.5, sling().x * 1.2));
  // a full pull at 45° flies about 1.7 screens: lots of room to aim short or long
  const power = () => Math.sqrt(W * 1.7 * G) / maxPull();

  /* ---------- Random building ---------- */
  function block(x, y, w, h, mat, opts = {}) {
    const b = Bodies.rectangle(x, y, w, h, Object.assign({
      density: MATS[mat].density, friction: MATS[mat].friction || 0.9, frictionStatic: MATS[mat].friction ? 0.6 : 1.2, restitution: 0.05,
      chamfer: { radius: Math.min(3, h * 0.15) },
    }, opts));
    b.plugin.mat = mat;
    b.plugin.seed = Math.random() * 100;
    b.plugin.w = w;
    b.plugin.h = h;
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
    // as tall as the screen allows (tall phone screens are narrow, so keep those towers lower)
    const maxFloors = Math.min(Kid.clamp(Math.floor((groundY - S * 2.5) / floorH), 1, 8), W > H ? 8 : 4);
    const extra = W > H ? 1 : 0;
    const anyMat = () => Kid.pick(['wood', 'wood', 'stone', 'glass', 'ice', 'metal']);
    const add = (b) => list.push(b);
    const ball = (x, y) => {
      const b = Bodies.circle(x, y, S * 0.48, { density: 0.0012, friction: 0.5, restitution: 0.3 });
      b.plugin.mat = 'wood';
      b.plugin.ball = Kid.pick(['#ff3b3b', '#1e7bff', '#ffd60a', '#2ecc40']);
      return b;
    };
    const roof = (cx, y, w, tall) => {
      const rw = w, rh = S * (tall ? 2.2 : 1.3);
      const b = Bodies.fromVertices(cx, y, [[{ x: 0, y: -rh }, { x: rw / 2, y: 0 }, { x: -rw / 2, y: 0 }]], { density: MATS.roof.density, friction: 0.9 });
      Body.setPosition(b, { x: cx, y: y - rh / 3 - 1 });
      b.plugin.mat = 'roof';
      return b;
    };
    // one room: two (or three) pillars and a plank on top; returns the new floor height
    const room = (x, y, w, mat, middle) => {
      const pm = Math.random() < 0.25 ? anyMat() : mat;
      add(block(x + S * 0.3, y - S, S * 0.6, S * 2, pm));
      add(block(x + w - S * 0.3, y - S, S * 0.6, S * 2, pm));
      if (middle) add(block(x + w / 2, y - S, S * 0.6, S * 2, pm));
      const inside = Math.random();
      const roomW = middle ? w / 2 : w;
      if (roomW >= S * 2.5) {
        if (inside < 0.3) add(block(x + roomW / 2, y - S * 0.45, S * 0.9, S * 0.9, 'glass'));
        else if (inside < 0.5) add(ball(x + roomW / 2, y - S * 0.5));
      }
      add(block(x + w / 2, y - S * 2.25, w + S * 0.5, S * 0.5, Math.random() < 0.2 ? 'stone' : mat));
      return y - floorH;
    };
    // something on top of a building
    const topper = (x, y, w) => {
      const t = Math.random();
      if (t < 0.35) add(roof(x + w / 2, y, w + S * 0.4, false));
      else if (t < 0.45 && w <= S * 3) add(roof(x + w / 2, y, w + S * 0.2, true));
      else if (t < 0.65) {
        // castle battlements
        const n = Math.max(2, Math.round(w / S / 1.3));
        for (let i = 0; i < n; i++) add(block(x + S * 0.1 + (w - S * 0.2) * (i + 0.5) / n, y - S * 0.35, S * 0.6, S * 0.7, 'stone'));
      } else if (t < 0.85) {
        add(block(x + w / 2, y - S * 0.5, S, S, Kid.pick(['wood', 'glass', 'stone'])));
        if (Math.random() < 0.5) add(block(x + w / 2, y - S * 1.5, S, S, Kid.pick(['wood', 'glass'])));
      } else add(ball(x + w / 2, y - S * 0.5));
    };

    const STYLES = {
      // classic house: floors of rooms, upper floors sometimes get narrower
      house(x, room_w) {
        const mat = anyMat();
        let w = room_w, cx = x, y = groundY;
        const floors = Kid.rand(2, Kid.clamp(Math.round(w / S) + extra, 2, maxFloors));
        for (let f = 0; f < floors; f++) {
          y = room(cx, y, w, mat, false);
          if (f < floors - 1 && Math.random() < 0.35 && w - S >= S * 2) { cx += S * 0.5; w -= S; }
        }
        topper(cx, y, w);
      },
      // wide hall with a middle pillar
      hall(x, w) {
        const mat = anyMat();
        let y = groundY;
        const floors = Kid.rand(1, Math.min(3, maxFloors));
        for (let f = 0; f < floors; f++) y = room(x, y, w, mat, true);
        topper(x, y, w);
      },
      // stepped pyramid of cubes
      pyramid(x, w) {
        const n = Math.floor(w / S);
        const mat = anyMat();
        for (let row = 0; row < n; row++) {
          for (let i = 0; i < n - row; i++) {
            const m = Math.random() < 0.2 ? anyMat() : mat;
            add(block(x + (row + 1) * S / 2 + i * S + (w - n * S) / 2, groundY - S / 2 - row * S, S * 0.98, S * 0.98, m));
          }
        }
        if (Math.random() < 0.6) add(ball(x + w / 2, groundY - n * S - S * 0.5));
      },
      // a tall thin tower of cubes and slabs
      column(x, w) {
        const n = Kid.rand(3, Math.max(3, Math.min(9, maxFloors * 2 - 1)));
        let y = groundY;
        for (let i = 0; i < n; i++) {
          const big = i % 2 === 0;
          const h = big ? S * 1.2 : S * 0.5;
          add(block(x + w / 2, y - h / 2, big ? S * 1.2 : S * 1.8, h, big ? Kid.pick(['stone', 'wood', 'glass', 'ice', 'metal']) : Kid.pick(['wood', 'metal'])));
          y -= h;
        }
        topper(x + w / 2 - S * 0.9, y, S * 1.8);
      },
      // skyscraper: heavy metal or stone floors at the bottom, light glass or ice ones higher up
      tower(x, w) {
        const floors = Kid.rand(Math.min(4, maxFloors), maxFloors);
        const low = Kid.pick(['metal', 'stone']), high = Kid.pick(['glass', 'ice', 'wood']);
        let y = groundY;
        for (let f = 0; f < floors; f++) y = room(x, y, w, f < floors / 2 ? low : high, w >= S * 4);
        topper(x, y, w);
      },
      // two towers with a bridge between them
      bridge(x, w) {
        const mat = anyMat();
        const tw = S * 2;
        const yl = room(x, groundY, tw, mat, false);
        room(x + w - tw, groundY, tw, mat, false);
        add(block(x + w / 2, yl - S * 0.25, w - S * 0.2, S * 0.5, Math.random() < 0.5 ? 'wood' : 'stone'));
        if (Math.random() < 0.5) add(block(x + w / 2, yl - S, S, S, Kid.pick(['glass', 'wood'])));
        else topper(x + w / 2 - S, yl - S * 0.5, S * 2);
      },
    };
    const WIDTH = {
      house: () => S * Kid.rand(2, 4),
      hall: () => S * rnd(4.5, 6),
      pyramid: () => S * Kid.rand(3, 5),
      column: () => S * 2,
      tower: () => S * rnd(3.5, 4.5),
      bridge: () => S * rnd(5, 6.5),
    };

    let x = left + rnd(0, S);
    while (x < right - S * 2.2) {
      const style = Kid.pick(['house', 'house', 'tower', 'hall', 'pyramid', 'column', 'bridge']);
      let w = WIDTH[style]();
      if (x + w > right) {
        w = right - x;
        if (w < S * 2) break;
        if (style !== 'house' && style !== 'pyramid') { STYLES.house(x, Math.min(w, S * 4)); break; }
      }
      STYLES[style](x, w);
      x += w + S * rnd(0.6, 1.4);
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
    else if (b.plugin.mat === 'ice') { Kid.tone(rnd(1200, 1600), 0.1, 'sine', 0.1, 0, 700); Kid.noise(0.12, 0.3, 4000); }
    else if (b.plugin.mat === 'metal') { Kid.tone(rnd(300, 420), 0.5, 'triangle', 0.12); Kid.tone(rnd(700, 900), 0.35, 'sine', 0.06); }
    else { Kid.noise(0.12, 0.4, 1400); Kid.tone(260, 0.08, 'square', 0.05); }
  }

  function explode(x, y, R, strength, breaks) {
    blocks().concat(flying.map((f) => f.body)).forEach((b) => {
      if (b.isStatic) return;
      const d = Math.hypot(b.position.x - x, b.position.y - y);
      if (d > R) return;
      const k = 1 - d / R;
      if (breaks && b.plugin.mat) {
        const limit = { stone: 0.25, metal: 0.12, glass: 0.65, ice: 0.55 }[b.plugin.mat] || 0.45;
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
    shoot(ammo, from, vel);
    camMode = 'follow';
    loaded = false;
    reloadIn = 0.8;
    Kid.tone(500, 0.18, 'sawtooth', 0.08, 0, 160);
    Kid.noise(0.15, 0.25, 900);
  }

  function shoot(kind, from, vel) {
    const k = SHOT[kind];
    const r = S * k.r;
    const body = Bodies.circle(from.x, from.y, r, {
      frictionAir: kind === 'balloon' ? 0.004 : 0.001, friction: k.friction || 0.6, restitution: k.restitution, density: k.density,
    });
    body.plugin.color = Kid.pick(BALLOON_COLORS);
    Composite.add(engine.world, body);
    Body.setVelocity(body, vel);
    Body.setAngularVelocity(body, rnd(-0.1, 0.1));
    const f = { body, kind, t: 0, state: 'fly', r, fuse: null };
    flying.push(f);
    // only keep a few old shots lying around
    const old = flying.filter((x) => ['rock', 'bouncy', 'mini', 'bowling', 'triple'].includes(x.kind));
    if (old.length > 8) removeShot(old[0]);
    return f;
  }

  // Triple: split into three small rocks
  function split(f) {
    if (f.state !== 'fly') return;
    const p = f.body.position, v = f.body.velocity;
    removeShot(f);
    [-0.2, 0, 0.2].forEach((a) => {
      const c = Math.cos(a), sn = Math.sin(a);
      shoot('mini', { x: p.x, y: p.y }, { x: v.x * c - v.y * sn, y: v.x * sn + v.y * c });
    });
    burst(p.x, p.y, 14, ['#ffd60a', '#fff3a0', '#ffffff'], 200, 'confetti', [3, 6], [0.3, 0.6]);
    Kid.tone(1200, 0.15, 'triangle', 0.1, 0, 1800);
  }

  // Melon: splat into juice and seeds
  function splat(f) {
    const p = f.body.position;
    removeShot(f);
    explode(p.x, p.y, S * 2.8, S * 0.35, true);
    burst(p.x, p.y, 30, ['#ff4d6d', '#ff758f', '#e5383b'], 300, 'chip', [4, 9], [0.6, 1.2]);
    burst(p.x, p.y, 10, ['#2ecc40', '#1b8a2b'], 260, 'chip', [6, 12], [0.6, 1.2]);
    burst(p.x, p.y, 10, ['#222'], 220, 'chip', [2, 4], [0.6, 1.2]);
    Kid.noise(0.25, 0.6, 700);
    Kid.tone(180, 0.2, 'sine', 0.15, 0, 80);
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
        if (f.fuse == null && f.t > 6) f.fuse = FUSE;   // never hit anything: start anyway
        if (f.fuse != null) {
          f.fuse -= dt;
          if (f.fuse <= 0) { detonate(f); return; }
        }
      }
      if (f.kind === 'triple' && f.t > 0.45) { split(f); return; }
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
        if (f.kind === 'bomb' && f.fuse == null && f.t > 0.05) { f.fuse = FUSE; Kid.tone(900, 0.08, 'square', 0.08); }
        if (f.kind === 'balloon' && f.state === 'fly' && f.t > 0.1) startInflate(f);
        if (f.kind === 'triple' && f.t > 0.05) setTimeout(() => flying.includes(f) && split(f), 0);
        if (f.kind === 'melon' && f.t > 0.05 && v > 2) setTimeout(() => flying.includes(f) && splat(f), 0);
        if (f.kind === 'bouncy' && v > 2) Kid.tone(rnd(500, 700), 0.1, 'sine', 0.12, 0, 900);
        if ((f.kind === 'rock' || f.kind === 'bowling') && v > 3) { Kid.sfx.thud(); }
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
    if (!back) drawAmmo(ammo, p.x, p.y, S * SHOT[ammo].r, 0, BALLOON_COLORS[0], performance.now() / 1000);
  }

  function drawAmmo(kind, x, y, r, angle, color, t) {
    ctx.save();
    ctx.translate(x, y);
    if (kind === 'bouncy') {
      ctx.rotate(angle);
      ctx.fillStyle = '#ff8c1a';
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#5a2a00'; ctx.lineWidth = Math.max(1.5, r * 0.08);
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.moveTo(-r, 0); ctx.lineTo(r, 0); ctx.moveTo(0, -r); ctx.lineTo(0, r);
      ctx.moveTo(-r * 0.7, -r * 0.7); ctx.quadraticCurveTo(-r * 0.2, 0, -r * 0.7, r * 0.7);
      ctx.moveTo(r * 0.7, -r * 0.7); ctx.quadraticCurveTo(r * 0.2, 0, r * 0.7, r * 0.7);
      ctx.stroke();
    } else if (kind === 'melon') {
      ctx.rotate(angle);
      ctx.fillStyle = '#2e9e3e';
      ctx.beginPath(); ctx.ellipse(0, 0, r * 1.08, r, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#1b6b27'; ctx.lineWidth = r * 0.14;
      for (const k of [-0.55, 0, 0.55]) { ctx.beginPath(); ctx.ellipse(0, 0, r * 1.05 * Math.abs(Math.cos(k * 1.4)) + 0.5, r * 0.98, 0, 0, Math.PI * 2); ctx.stroke(); }
      ctx.fillStyle = 'rgba(255,255,255,.3)';
      ctx.beginPath(); ctx.ellipse(-r * 0.4, -r * 0.45, r * 0.25, r * 0.15, -0.5, 0, Math.PI * 2); ctx.fill();
    } else if (kind === 'bowling') {
      ctx.rotate(angle);
      const g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
      g.addColorStop(0, '#6c63ff'); g.addColorStop(1, '#2a1f7a');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#16113f';
      [[0.15, -0.45], [0.45, -0.25], [0.35, 0.1]].forEach(([a, b]) => { ctx.beginPath(); ctx.arc(r * a, r * b, r * 0.12, 0, Math.PI * 2); ctx.fill(); });
    } else if (kind === 'triple' || kind === 'mini') {
      ctx.rotate(angle);
      ctx.fillStyle = kind === 'triple' ? '#ffcf33' : '#f5b800';
      ctx.beginPath();
      for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2, rr = i % 2 ? r * 0.55 : r * 1.05; i ? ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#a86f00'; ctx.lineWidth = 2; ctx.stroke();
      if (kind === 'triple') { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, r * 0.22, 0, Math.PI * 2); ctx.fill(); }
    } else if (kind === 'rock') {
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
    ctx.fillStyle = b.plugin.mat === 'glass' ? 'rgba(168,230,255,.75)' : b.plugin.mat === 'ice' ? 'rgba(223,246,255,.92)' : m.color;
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
    } else if (b.plugin.mat === 'ice') {
      // frosty cracks and a shine
      ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = S * 0.09;
      ctx.beginPath(); ctx.moveTo(-S * 0.8, -S * 0.1); ctx.lineTo(-S * 0.2, -S * 0.6); ctx.stroke();
      ctx.strokeStyle = 'rgba(90,170,210,.45)'; ctx.lineWidth = 1.2;
      const sd = b.plugin.seed;
      ctx.beginPath(); ctx.moveTo((sd % 10) - 5, -S); ctx.lineTo((sd % 6) - 2, 0); ctx.lineTo((sd % 14) - 4, S); ctx.moveTo((sd % 6) - 2, 0); ctx.lineTo(S * 0.5, S * 0.2); ctx.stroke();
    } else if (b.plugin.mat === 'metal') {
      // steel sheen and rivets in the corners
      const w = b.plugin.w, h = b.plugin.h;
      const g = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
      g.addColorStop(0, 'rgba(255,255,255,.35)'); g.addColorStop(0.5, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,.2)');
      ctx.fillStyle = g;
      ctx.fillRect(-w / 2, -h / 2, w, h);
      ctx.fillStyle = '#4b5563';
      const ri = Math.min(w, h) * 0.12, ox = w / 2 - ri * 2, oy = h / 2 - ri * 2;
      [[-ox, -oy], [ox, -oy], [-ox, oy], [ox, oy]].forEach(([a, c]) => { ctx.beginPath(); ctx.arc(a, c, ri, 0, Math.PI * 2); ctx.fill(); });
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
    const v = { x: aim.pull.x * power(), y: aim.pull.y * power() };
    let x = aim.x, y = aim.y, vx = v.x, vy = v.y;
    ctx.fillStyle = 'rgba(255,255,255,.9)';
    for (let i = 0; i < 40; i++) {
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
        // the bomb glows red faster and faster until it goes boom
        const blink = Math.sin((FUSE - f.fuse) * (8 + (FUSE - f.fuse) * 14));
        if (blink > 0) {
          ctx.globalAlpha = 0.5;
          ctx.fillStyle = '#ff3b3b';
          ctx.beginPath(); ctx.arc(f.body.position.x, f.body.position.y, f.r * 1.05, 0, Math.PI * 2); ctx.fill();
          ctx.globalAlpha = 1;
        }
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
      aim = { x: s.ax, y: s.ay, pull: { x: 0, y: 0 } };
      Kid.tone(400, 0.1, 'triangle', 0.08, 0, 300);
      return;
    }
    // Tap while a balloon flies: it starts to blow up
    const active = flying.filter((f) => (f.kind === 'balloon' || f.kind === 'triple') && f.state === 'fly');
    if (active.length) {
      const f = active[active.length - 1];
      if (f.kind === 'triple') split(f); else startInflate(f);
      return;
    }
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
      // the power comes from the full pull, even when the finger goes below the ground or off the edge
      aim = {
        x: Math.max(S * 0.7, s.ax + d.x * k), y: Math.min(s.ay + d.y * k, groundY - S * 0.6),
        pull: { x: -d.x * k, y: -d.y * k },
      };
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
    const pull = Math.hypot(aim.pull.x, aim.pull.y);
    if (pull > S * 0.7) launch({ x: aim.x, y: aim.y }, { x: aim.pull.x * power(), y: aim.pull.y * power() });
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
