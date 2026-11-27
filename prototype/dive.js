// The night dive: real-time rooms, fighting, loot. Logic only; divedraw.js draws S.
(function () {
  const G = window.GAME, RW = 480, RH = 320, WALL = 16, GAP = 26;
  const OPP = { n: "s", s: "n", w: "e", e: "w" }, STEP = { n: [0, -1], s: [0, 1], w: [-1, 0], e: [1, 0] };
  let S = null, raf = 0, last = 0, opts = null, keys = new Set(), joy = { x: 0, y: 0 }, unbind = [], hudT = 0;
  const sfx = (n) => { if (window.SFX) window.SFX(n); };
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  function genFloor(night) {
    const r = rng(night * 977 + 3), rooms = {}, key = (x, y) => x + "," + y;
    const mk = (x, y) => ({ x, y, doors: {}, props: [], cleared: false, spec: [], chest: null, chestTier: 0, wantsChest: false, kind: "fight", loot: [], seen: false, depth: 0 });
    rooms[key(1, 2)] = mk(1, 2);
    const list = [rooms[key(1, 2)]];
    for (let guard = 0; list.length < 7 && guard < 400; guard++) {
      const from = list[Math.floor(r() * list.length)], [dir, [dx, dy]] = Object.entries(STEP)[Math.floor(r() * 4)];
      const nx = from.x + dx, ny = from.y + dy;
      if (nx < 0 || ny < 0 || nx > 3 || ny > 2 || rooms[key(nx, ny)]) continue;
      const n = mk(nx, ny); rooms[key(nx, ny)] = n; list.push(n); from.doors[dir] = true; n.doors[OPP[dir]] = true;
    }
    const start = list[0]; start.kind = "gate"; start.cleared = true; start.seen = true;
    const q = [start]; const seen = new Set([start]);
    while (q.length) { const c = q.shift(); for (const d of Object.keys(c.doors)) { const n = rooms[key(c.x + STEP[d][0], c.y + STEP[d][1])]; if (n && !seen.has(n)) { n.depth = c.depth + 1; seen.add(n); q.push(n); } } }
    const deep = list.slice(1).sort((a, b) => b.depth - a.depth);
    deep[0].kind = "boss";
    const mid = deep.slice(1).filter((x) => x.depth >= 2); if (mid.length) mid[Math.floor(r() * mid.length)].kind = "treasure";
    const quads = [[40, 40, 150, 70], [290, 40, 150, 70], [40, 206, 150, 70], [290, 206, 150, 70]];
    const shapes = [[48, 22, "stall"], [18, 18, "barrel"], [58, 12, "bench"], [28, 28, "crate"]];
    for (const room of list) {
      if (room.kind !== "gate") for (const [qx, qy, qw, qh] of quads) if (r() < 0.65) { const [w, h, name] = shapes[Math.floor(r() * shapes.length)]; room.props.push({ x: qx + r() * (qw - w), y: qy + r() * (qh - h), w, h, name }); }
      const d = room.depth, pool = d <= 1 ? ["crab", "gull"] : d === 2 ? ["crab", "gull", "floss"] : ["crab", "gull", "floss", "floss"];
      if (room.kind === "fight") { const n = 2 + Math.floor(r() * 2) + Math.min(2, d - 1); for (let i = 0; i < n; i++) room.spec.push(pool[Math.floor(r() * pool.length)]); room.wantsChest = r() < 0.6; }
      if (room.kind === "boss") { room.spec = ["boss", "crab", "crab"]; room.wantsChest = true; }
      if (room.kind === "treasure") { room.cleared = true; room.chest = { x: 240, y: 160, opened: false }; }
      room.chestTier = room.kind === "boss" ? 2 : Math.max(0, Math.min(2, d - 1));
    }
    return { rooms, start, key };
  }

  function walls(room, locked) {
    const s = [], open = (d) => room.doors[d] && !locked, gate = room.kind === "gate";
    const h = (y, d) => { if (open(d) || (gate && d === "s")) s.push([0, y, RW / 2 - GAP, WALL], [RW / 2 + GAP, y, RW / 2 - GAP, WALL]); else s.push([0, y, RW, WALL]); };
    const v = (x, d) => { if (open(d)) s.push([x, 0, WALL, RH / 2 - GAP], [x, RH / 2 + GAP, WALL, RH / 2 - GAP]); else s.push([x, 0, WALL, RH]); };
    h(0, "n"); h(RH - WALL, "s"); v(0, "w"); v(RW - WALL, "e");
    return s;
  }
  const solids = () => walls(S.room, S.enemies.length > 0).concat(S.room.props.map((p) => [p.x, p.y, p.w, p.h]));
  const touches = (o, q) => o.x + o.r > q[0] && o.x - o.r < q[0] + q[2] && o.y + o.r > q[1] && o.y - o.r < q[1] + q[3];
  function moveBox(o, dx, dy, rects) {
    o.x += dx; for (const q of rects) if (touches(o, q)) o.x = dx > 0 ? q[0] - o.r : q[0] + q[2] + o.r;
    o.y += dy; for (const q of rects) if (touches(o, q)) o.y = dy > 0 ? q[1] - o.r : q[1] + q[3] + o.r;
  }

  function spawn(type, x, y) { const e = G.ENEMIES[type]; return { type, x, y, r: e.r, hp: e.hp, max: e.hp, st: "walk", tm: 0.8 + Math.random(), ang: Math.random() * 6.28, flash: 0, kx: 0, ky: 0, lx: 0, ly: 0 }; }
  function enter(room, via) {
    S.room = room; room.seen = true; S.shots = []; S.enemies = [];
    const p = S.p;
    if (via === "n") { p.y = RH - WALL - p.r - 4; p.x = RW / 2; } else if (via === "s") { p.y = WALL + p.r + 4; p.x = RW / 2; }
    else if (via === "w") { p.x = RW - WALL - p.r - 4; p.y = RH / 2; } else if (via === "e") { p.x = WALL + p.r + 4; p.y = RH / 2; }
    if (!room.cleared) for (const t of room.spec) {
      let x, y, g = 0; do { x = 60 + Math.random() * (RW - 120); y = 50 + Math.random() * (RH - 100); g++; } while (g < 40 && (Math.hypot(x - p.x, y - p.y) < 130 || room.props.some((q) => touches({ x, y, r: 14 }, [q.x, q.y, q.w, q.h]))));
      S.enemies.push(spawn(t, x, y));
    }
    if (S.enemies.length) { S.msg = room.kind === "boss" ? "Big Tilly. The doors slam shut behind you." : "The doors slam shut."; sfx("lock"); }
    else S.msg = room.kind === "gate" ? "The gate. Walk back through it to get out." : "";
  }

  function start(o) {
    opts = o;
    const floor = genFloor(o.night);
    S = { floor, room: null, enemies: [], shots: [], parts: [], texts: [], shake: 0, stop: 0, paused: false, over: null, t: 0, tide: 0, msg: "",
      p: { x: RW / 2, y: RH - 60, r: 8, fx: 0, fy: -1, hp: o.hearts, max: o.hearts, inv: 0, dash: 0, dashCd: 0, dx: 0, dy: 0, swing: 0, swingCd: 0, kx: 0, ky: 0, dmg: o.dmg },
      bag: Array(o.cols * o.rows).fill(null), cols: o.cols, rows: o.rows, fullWarn: 0 };
    enter(floor.start, null); S.msg = "Low tide. The Fair is open. Find things worth selling.";
    bind(); last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(tick);
  }
  function stop() { cancelAnimationFrame(raf); unbind.forEach((f) => f()); unbind = []; keys.clear(); joy = { x: 0, y: 0 }; }
  function end(kind) {
    if (S.over) return; S.over = kind;
    let bag = S.bag.slice();
    if (kind === "dead") bag = bag.map((k, i) => (i < S.cols ? k : null));
    if (kind === "swept") bag = bag.map((k) => (k && Math.random() < 0.5 ? k : null));
    sfx(kind === "out" || kind === "lifeboat" ? "out" : "hurt");
    setTimeout(() => { stop(); opts.onEnd({ kind, bag, cols: S.cols, rows: S.rows }); }, 700);
  }

  function burst(x, y, color, n, sp = 90) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = sp * (0.4 + Math.random()); S.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.35 + Math.random() * 0.3, color }); } }
  const say = (x, y, text, color = "#efe7d6") => S.texts.push({ x, y, text, color, life: 1.1 });
  function hurt(ux, uy) {
    const p = S.p; p.hp -= 1; p.inv = 1; p.kx = -ux * 240; p.ky = -uy * 240; S.shake = 7; S.stop = 0.06; burst(p.x, p.y, "#ff5a52", 10); sfx("hurt");
    if (p.hp <= 0) { S.msg = "You go down in the dark."; end("dead"); }
  }
  function kill(e) {
    e.dead = true; burst(e.x, e.y, G.ENEMIES[e.type].color, e.type === "boss" ? 30 : 12, 120); sfx("pop");
    const room = S.room;
    if (e.type === "boss") { room.loot.push({ x: e.x - 12, y: e.y, key: "ribbon" }, { x: e.x + 12, y: e.y, key: "shell" }); }
    else if (Math.random() < G.ENEMIES[e.type].drop) room.loot.push({ x: e.x, y: e.y, key: Math.random() < 0.72 ? "glass" : "coin" });
  }
  function swing() {
    const p = S.p; if (p.swingCd > 0 || S.over) return;
    p.swing = 0.16; p.swingCd = 0.3; sfx("swing");
    for (const e of S.enemies) {
      if (e.dead) continue;
      const dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy) || 1;
      if (d > 30 + e.r || (d > e.r + 6 && (dx * p.fx + dy * p.fy) / d < 0.35)) continue;
      e.hp -= p.dmg; e.flash = 0.12; const k = e.type === "boss" ? 70 : 220; e.kx = (dx / d) * k; e.ky = (dy / d) * k;
      if (e.st === "wind" && e.type !== "boss") { e.st = "rest"; e.tm = 0.5; }
      S.stop = 0.045; S.shake = Math.max(S.shake, 3); burst(e.x, e.y, "#ffd23f", 6); sfx("hit");
      if (e.hp <= 0) kill(e);
    }
    const c = S.room.chest; if (c && !c.opened && Math.hypot(c.x - p.x, c.y - p.y) < 34) openChest(c);
  }
  function dash() {
    const p = S.p; if (p.dashCd > 0 || S.over) return;
    const ix = axis("x"), iy = axis("y"), l = Math.hypot(ix, iy);
    p.dx = l ? ix / l : p.fx; p.dy = l ? iy / l : p.fy; p.dash = 0.16; p.dashCd = 0.55; sfx("dash");
  }
  function openChest(c) {
    c.opened = true; sfx("chest"); burst(c.x, c.y, "#ffd23f", 16, 120);
    const room = S.room, tier = G.CHEST[room.chestTier], n = room.kind === "boss" ? 3 : room.kind === "treasure" ? 2 : 1 + (Math.random() < 0.4 ? 1 : 0);
    for (let i = 0; i < n; i++) room.loot.push({ x: c.x - 16 * (n - 1) / 2 + i * 16, y: c.y + 22, key: tier[Math.floor(Math.random() * tier.length)] });
  }
  function axis(a) {
    const k = (c) => keys.has(c);
    const v = a === "x" ? (k("ArrowRight") || k("KeyD") ? 1 : 0) - (k("ArrowLeft") || k("KeyA") ? 1 : 0) + joy.x : (k("ArrowDown") || k("KeyS") ? 1 : 0) - (k("ArrowUp") || k("KeyW") ? 1 : 0) + joy.y;
    return Math.max(-1, Math.min(1, v));
  }

  function update(dt) {
    const p = S.p, room = S.room; S.t += dt;
    S.tide += dt / G.RULES.tideSeconds;
    if (S.tide >= 1) { S.msg = "The sea comes in over the Fair. The lifeboat drags you out."; end("swept"); return; }
    p.inv -= dt; p.dashCd -= dt; p.swingCd -= dt; p.swing -= dt; S.shake *= 0.86;
    let ix = axis("x"), iy = axis("y"); const l = Math.hypot(ix, iy); if (l > 1) { ix /= l; iy /= l; }
    let vx, vy;
    if (p.dash > 0) { p.dash -= dt; vx = p.dx * 270; vy = p.dy * 270; if (Math.random() < 0.6) S.parts.push({ x: p.x, y: p.y + 4, vx: 0, vy: 0, life: 0.25, color: "#cbb07b" }); }
    else { vx = ix * 100; vy = iy * 100; const n = Math.hypot(ix, iy); if (n > 0.2) { p.fx = ix / n; p.fy = iy / n; } }
    vx += p.kx; vy += p.ky; p.kx *= 0.82; p.ky *= 0.82;
    const rects = solids(); moveBox(p, vx * dt, vy * dt, rects);
    const go = (d) => { const n = S.floor.rooms[S.floor.key(room.x + STEP[d][0], room.y + STEP[d][1])]; if (n) enter(n, d); };
    if (p.y > RH - 3 && room.kind === "gate") { S.msg = "You climb back over the gate."; end("out"); return; }
    const exitDir = p.y < 3 ? "n" : p.y > RH - 3 ? "s" : p.x < 3 ? "w" : p.x > RW - 3 ? "e" : null;
    if (exitDir) { go(exitDir); return; }
    const wallsOnly = walls(S.room, S.enemies.length > 0);
    for (const e of S.enemies) {
      if (e.dead) continue;
      const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d, big = e.type === "boss", sp = G.ENEMIES[e.type].speed;
      e.tm -= dt; e.flash -= dt; let mx = 0, my = 0;
      if (e.type === "crab" || big) {
        if (e.st === "walk") { const wob = Math.sin(S.t * 3 + e.ang) * 0.7; mx = (ux - uy * wob) * sp; my = (uy + ux * wob) * sp; if (e.tm <= 0 && d < (big ? 170 : 80)) { if (big && Math.random() < 0.45) { e.st = "spray"; e.tm = 0.7; } else { e.st = "wind"; e.tm = big ? 0.6 : 0.45; e.lx = ux; e.ly = uy; } } }
        else if (e.st === "wind") { if (e.tm <= 0) { e.st = "lunge"; e.tm = big ? 0.42 : 0.26; sfx("snap"); } }
        else if (e.st === "lunge") { mx = e.lx * (big ? 230 : 190); my = e.ly * (big ? 230 : 190); if (e.tm <= 0) { e.st = "rest"; e.tm = big ? 0.8 : 0.6; } }
        else if (e.st === "spray") { if (e.tm <= 0) { for (let k = 0; k < 10; k++) { const a = (k / 10) * 6.283 + S.t; S.shots.push({ x: e.x, y: e.y, vx: Math.cos(a) * 95, vy: Math.sin(a) * 95, r: 5, life: 4 }); } sfx("puff"); e.st = "rest"; e.tm = 1; } }
        else if (e.tm <= 0) { e.st = "walk"; e.tm = (big ? 1 : 0.7) + Math.random(); }
      } else if (e.type === "gull") {
        if (e.st === "walk") { e.ang += dt * 1.7; const tx = p.x + Math.cos(e.ang) * 85, ty = p.y + Math.sin(e.ang) * 65, gx = tx - e.x, gy = ty - e.y, gd = Math.hypot(gx, gy) || 1; mx = (gx / gd) * sp; my = (gy / gd) * sp; if (e.tm <= 0) { e.st = "wind"; e.tm = 0.55; } }
        else if (e.st === "wind") { e.lx = ux; e.ly = uy; if (e.tm <= 0) { e.st = "lunge"; e.tm = 0.45; sfx("caw"); } }
        else if (e.st === "lunge") { mx = e.lx * 245; my = e.ly * 245; if (e.tm <= 0) { e.st = "walk"; e.tm = 1.8 + Math.random() * 1.4; } }
        else if (e.tm <= 0) e.st = "walk";
      } else {
        if (e.st === "walk") { const want = d < 100 ? -1 : d > 150 ? 1 : 0; mx = ux * sp * want - uy * 14; my = uy * sp * want + ux * 14; if (e.tm <= 0) { e.st = "wind"; e.tm = 0.55; } }
        else if (e.st === "wind") { if (e.tm <= 0) { S.shots.push({ x: e.x, y: e.y, vx: ux * 95, vy: uy * 95, r: 5, life: 4 }); sfx("puff"); e.st = "walk"; e.tm = 1.8 + Math.random(); } }
        else if (e.tm <= 0) e.st = "walk";
      }
      mx += e.kx; my += e.ky; e.kx *= 0.85; e.ky *= 0.85;
      moveBox(e, mx * dt, my * dt, e.type === "gull" ? wallsOnly : rects);
      if (d < e.r + p.r - 2 && p.inv <= 0 && p.dash <= 0 && !S.over) hurt(ux, uy);
    }
    S.enemies = S.enemies.filter((e) => !e.dead);
    if (!room.cleared && S.enemies.length === 0) {
      room.cleared = true; sfx("clear"); S.msg = room.kind === "boss" ? "Big Tilly folds up like a deckchair." : "Quiet again. The doors creak open.";
      if (room.wantsChest) room.chest = { x: 240, y: 160, opened: false };
    }
    for (const s of S.shots) {
      s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
      if (wallsOnly.some((q) => touches(s, q))) s.life = 0;
      if (s.life > 0 && Math.hypot(s.x - p.x, s.y - p.y) < s.r + p.r && p.inv <= 0 && p.dash <= 0 && !S.over) { s.life = 0; hurt((p.x - s.x) / 10, (p.y - s.y) / 10); }
    }
    S.shots = S.shots.filter((s) => s.life > 0);
    const c = room.chest; if (c && !c.opened && Math.hypot(c.x - p.x, c.y - p.y) < 18) openChest(c);
    S.fullWarn -= dt;
    room.loot = room.loot.filter((it) => {
      if (Math.hypot(it.x - p.x, it.y - p.y) > 15) return true;
      const slot = S.bag.indexOf(null);
      if (slot < 0) { if (S.fullWarn <= 0) { say(p.x, p.y - 16, "Bag full: Tab to sort", "#ff5a52"); S.fullWarn = 1.5; } return true; }
      S.bag[slot] = it.key; say(it.x, it.y - 10, "+" + G.ITEMS[it.key].name, "#ffd23f"); sfx("pick"); return false;
    });
    for (const q of S.parts) { q.x += q.vx * dt; q.y += q.vy * dt; q.vx *= 0.9; q.vy *= 0.9; q.life -= dt; }
    S.parts = S.parts.filter((q) => q.life > 0);
    for (const t of S.texts) { t.y -= 18 * dt; t.life -= dt; }
    S.texts = S.texts.filter((t) => t.life > 0);
  }

  function tick(now) {
    raf = requestAnimationFrame(tick);
    let dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (S && !S.paused && !S.over) { if (S.stop > 0) { S.stop -= dt; dt = 0; } if (dt > 0) update(dt); }
    window.DIVEDRAW.frame(S, now);
    if (now - hudT > 100) { hudT = now; opts.onHud(S); }
  }

  function bind() {
    const on = (t, ev, fn, o) => { t.addEventListener(ev, fn, o); unbind.push(() => t.removeEventListener(ev, fn, o)); };
    const cv = document.getElementById("cv");
    on(window, "keydown", (e) => {
      if (e.target.closest && e.target.closest("input, textarea")) return;
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space", "Tab"].includes(e.code)) e.preventDefault();
      if (S.paused) return;
      if (e.code === "Space") { if (!e.repeat) dash(); }
      else if (e.code === "KeyJ" || e.code === "KeyK" || e.code === "Enter") { if (!e.repeat) swing(); }
      else if (e.code === "Tab") opts.onBag();
      else if (e.code === "KeyQ") opts.onLifeboat();
      else keys.add(e.code);
    });
    on(window, "keyup", (e) => keys.delete(e.code));
    on(window, "blur", () => keys.clear());
    on(cv, "pointerdown", (e) => {
      if (e.pointerType === "touch" || S.paused) return;
      const r = cv.getBoundingClientRect(), mx = ((e.clientX - r.left) / r.width) * RW, my = ((e.clientY - r.top) / r.height) * RH;
      const dx = mx - S.p.x, dy = my - S.p.y, d = Math.hypot(dx, dy) || 1; S.p.fx = dx / d; S.p.fy = dy / d; swing();
    });
    const pad = document.getElementById("pad"), knob = document.getElementById("knob");
    const padMove = (e) => { const r = pad.getBoundingClientRect(); let x = (e.clientX - r.left - r.width / 2) / (r.width / 2), y = (e.clientY - r.top - r.height / 2) / (r.height / 2); const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } joy = { x, y }; knob.style.transform = `translate(${x * 30}px, ${y * 30}px)`; };
    const padEnd = () => { joy = { x: 0, y: 0 }; knob.style.transform = ""; };
    on(pad, "pointerdown", (e) => { pad.setPointerCapture(e.pointerId); padMove(e); });
    on(pad, "pointermove", (e) => { if (e.buttons || e.pointerType === "touch") padMove(e); });
    on(pad, "pointerup", padEnd); on(pad, "pointercancel", padEnd);
    on(document.getElementById("tSwing"), "pointerdown", (e) => { e.preventDefault(); if (!S.paused) swing(); });
    on(document.getElementById("tDash"), "pointerdown", (e) => { e.preventDefault(); if (!S.paused) dash(); });
  }

  function swap(i, j) { if (!S) return; [S.bag[i], S.bag[j]] = [S.bag[j], S.bag[i]]; }
  function drop(i) { if (!S || !S.bag[i]) return; S.room.loot.push({ x: S.p.x + 18, y: S.p.y, key: S.bag[i] }); S.bag[i] = null; S.fullWarn = 1.5; }
  window.DIVE = { start, stop, end, swap, drop, pause: (b) => { if (S) { S.paused = b; keys.clear(); } }, get S() { return S; }, RW, RH, WALL, GAP };
})();
