import { generateCoast, toDiveFloor } from "./coast-gen.js";

// Browser-independent dive rules. A simulation instance owns its state and random stream.
export function createDiveSim(G, { onSound = () => {}, onEnd = () => {} } = {}) {
  const RW = 480, RH = 320, WALL = 16, GAP = 26;
  const OPP = { n: "s", s: "n", w: "e", e: "w" }, STEP = { n: [0, -1], s: [0, 1], w: [-1, 0], e: [1, 0] };
  const LIGHTS = [{ startup: 5, active: 3, recovery: 10 }, { startup: 6, active: 3, recovery: 12 }, { startup: 8, active: 4, recovery: 18 }];
  let S = null, input = { x: 0, y: 0 };
  const sfx = onSound;
  function rand() { let t = S.rngState = (S.rngState + 0x6d2b79f5) >>> 0; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  function genFloor() {
    // Keep the connected map recognizable between dives; encounter RNG stays
    // separate and still varies by night in start().
    const r = rng(980), rooms = {}, key = (x, y) => x + "," + y;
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
    const q = [start]; const seen = new Set([start]), parent = new Map();
    while (q.length) { const c = q.shift(); for (const d of Object.keys(c.doors)) { const n = rooms[key(c.x + STEP[d][0], c.y + STEP[d][1])]; if (n && !seen.has(n)) { n.depth = c.depth + 1; parent.set(n, c); seen.add(n); q.push(n); } } }
    const deep = list.slice(1).sort((a, b) => b.depth - a.depth);
    deep[0].kind = "boss";
    const mid = deep.slice(1).filter((x) => x.depth >= 2); if (mid.length) mid[Math.floor(r() * mid.length)].kind = "treasure";
    // The maintenance pass is always off the boss path, so reaching the
    // barrier first naturally sends the player back to explore another branch.
    const boss = deep[0], bossPath = new Set();
    for (let room = boss; room; room = parent.get(room)) bossPath.add(room);
    let passRoom = list.filter((room) => !bossPath.has(room)).sort((a, b) => b.depth - a.depth)[0];
    if (!passRoom) {
      for (const from of list.slice().sort((a, b) => a.depth - b.depth)) {
        if (from === boss) continue;
        for (const [dir, [dx, dy]] of Object.entries(STEP)) {
          const x = from.x + dx, y = from.y + dy;
          if (x < 0 || y < 0 || x > 3 || y > 2 || rooms[key(x, y)]) continue;
          passRoom = mk(x, y); passRoom.depth = from.depth + 1;
          rooms[key(x, y)] = passRoom; list.push(passRoom);
          from.doors[dir] = true; passRoom.doors[OPP[dir]] = true; break;
        }
        if (passRoom) break;
      }
    }
    const beforeBoss = parent.get(boss);
    const gateDirection = Object.keys(beforeBoss.doors).find((d) => beforeBoss.x + STEP[d][0] === boss.x && beforeBoss.y + STEP[d][1] === boss.y);
    const gate = { from: key(beforeBoss.x, beforeBoss.y), to: key(boss.x, boss.y), direction: gateDirection };
    // The pass also opens a service connection from the relay to the boss
    // approach, creating a useful loop without bypassing the boss gate.
    const shortcutDirection = Object.keys(STEP).find((d) => passRoom.x + STEP[d][0] === beforeBoss.x && passRoom.y + STEP[d][1] === beforeBoss.y && !passRoom.doors[d]);
    let shortcut = null;
    if (shortcutDirection) {
      passRoom.doors[shortcutDirection] = true; beforeBoss.doors[OPP[shortcutDirection]] = true;
      shortcut = { from: key(passRoom.x, passRoom.y), to: gate.from, direction: shortcutDirection };
    }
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
    passRoom.kind = "relay"; passRoom.cleared = true; passRoom.props = []; passRoom.spec = []; passRoom.chest = null; passRoom.wantsChest = false;
    return { rooms, start, key, gate, shortcut, passRoom: key(passRoom.x, passRoom.y) };
  }

  function walls(room, locked) {
    const s = [], open = (d) => room.doors[d] && !locked && !room.gates?.[d], gate = room.kind === "gate";
    const h = (y, d) => { if (open(d) || (gate && d === "s")) s.push([0, y, RW / 2 - GAP, WALL], [RW / 2 + GAP, y, RW / 2 - GAP, WALL]); else s.push([0, y, RW, WALL]); };
    const v = (x, d) => { if (open(d)) s.push([x, 0, WALL, RH / 2 - GAP], [x, RH / 2 + GAP, WALL, RH / 2 - GAP]); else s.push([x, 0, WALL, RH]); };
    h(0, "n"); h(RH - WALL, "s"); v(0, "w"); v(RW - WALL, "e");
    return s;
  }
  const combatLocked = () => S.room.kind === "boss" && S.enemies.length > 0;
  const solids = () => walls(S.room, combatLocked()).concat(S.room.props.map((p) => [p.x, p.y, p.w, p.h]));
  // Flood currents lead toward the exit through accessible passages. A
  // shortcut or locked gate can make the original room depths misleading.
  function exitDirection(room) {
    if (room.kind === "gate") return "s";
    if (combatLocked()) return null;
    const seen = new Set([room]), queue = [{ room, first: null }];
    for (let i = 0; i < queue.length; i++) {
      const item = queue[i];
      for (const dir of Object.keys(item.room.doors)) {
        if (item.room.gates?.[dir]) continue;
        const next = S.floor.rooms[S.floor.key(item.room.x + STEP[dir][0], item.room.y + STEP[dir][1])];
        if (!next || next.gates?.[OPP[dir]] || seen.has(next)) continue;
        const first = item.first || dir;
        if (next.kind === "gate") return first;
        seen.add(next); queue.push({ room: next, first });
      }
    }
    return null;
  }
  const touches = (o, q) => o.x + o.r > q[0] && o.x - o.r < q[0] + q[2] && o.y + o.r > q[1] && o.y - o.r < q[1] + q[3];
  // Match the non-animated edge of the water shown by tide-visual.js.
  function inWater(o) {
    if (S.tide < 0.5) return false;
    const stage = S.tide >= 0.9 ? 3 : S.tide >= 0.75 ? 2 : 1;
    const edge = 6 + Math.min(1, S.tide) * 40 + [0, 7, 15, 25][stage];
    return o.x < edge || o.x > RW - edge || o.y < edge || o.y > RH - edge;
  }
  function moveBox(o, dx, dy, rects) {
    o.x += dx; for (const q of rects) if (touches(o, q)) o.x = dx > 0 ? q[0] - o.r : q[0] + q[2] + o.r;
    o.y += dy; for (const q of rects) if (touches(o, q)) o.y = dy > 0 ? q[1] - o.r : q[1] + q[3] + o.r;
  }

  function spawn(type, x, y) { const e = G.ENEMIES[type]; return { type, x, y, r: e.r, hp: e.hp, max: e.hp, st: "walk", tm: 0.8 + rand(), ang: rand() * 6.28, flash: 0, kx: 0, ky: 0, lx: 0, ly: 0 }; }
  function clearRoom(room) {
    room.cleared = true; sfx("clear"); S.msg = room.kind === "boss" ? "Big Tilly folds up like a deckchair." : room.gates && Object.values(room.gates).some(Boolean) ? "Quiet again. The maintenance gate needs a pass from another room." : "Quiet again. The doors creak open.";
    if (S.settings.tide === "slack") S.tide = Math.min(0.95, S.tide + 1 / Object.keys(S.floor.rooms).length);
    if (room.wantsChest) room.chest = { x: 240, y: 160, opened: false };
  }
  function enter(room, via) {
    // Ordinary rooms can be left during combat. Preserve the surviving
    // enemies rather than spawning a fresh full encounter on return.
    if (S.room && S.room !== room && !S.room.cleared) {
      S.room.residents = S.enemies.filter((enemy) => !enemy.dead);
      if (!S.room.residents.length) clearRoom(S.room);
    }
    S.room = room; room.seen = true; S.shots = []; S.enemies = []; S.cup = null;
    if (S.coast && room.coastSignalRoom && S.coast.hasUpgrade) S.coast.upgradeUsed = true;
    if (S.coast) S.coast.inGas = !!room.gas;
    const p = S.p;
    if (via === "n") { p.y = RH - WALL - p.r - 4; p.x = RW / 2; } else if (via === "s") { p.y = WALL + p.r + 4; p.x = RW / 2; }
    else if (via === "w") { p.x = RW - WALL - p.r - 4; p.y = RH / 2; } else if (via === "e") { p.x = WALL + p.r + 4; p.y = RH / 2; }
    // An enemy left near a doorway may still be there when the player returns.
    // Give the player time to see and react to the restored encounter.
    if (via) p.inv = Math.max(p.inv, 0.5);
    if (!room.cleared && Array.isArray(room.residents)) S.enemies = room.residents;
    else if (!room.cleared) for (const t of room.spec) {
      let x, y, g = 0; do { x = 60 + rand() * (RW - 120); y = 50 + rand() * (RH - 100); g++; } while (g < 40 && (Math.hypot(x - p.x, y - p.y) < 130 || room.props.some((q) => touches({ x, y, r: 14 }, [q.x, q.y, q.w, q.h]))));
      S.enemies.push(spawn(t, x, y));
    }
    if (S.enemies.length) { S.msg = room.kind === "boss" ? "Big Tilly. The doors slam shut behind you." : "Something moves in the dark. Fight or move on."; if (room.kind === "boss") sfx("lock"); }
    else if (S.coast && room.artifactPickup && !room.artifactPickup.claimed) S.msg = room.gas ? "Gas ahead. Press G for your mask. Find the visitor artifact and return to shore." : "Find the visitor artifact and return to shore.";
    else if (room.explorationPickup && !room.explorationPickup.claimed) S.msg = "A maintenance pass lies here. Walk over it to take it.";
    else if (room.gates && Object.values(room.gates).some(Boolean)) S.msg = "The maintenance gate is locked. Find the pass in another room.";
    else S.msg = room.kind === "gate" ? "The gate. Walk back through it to get out." : "";
  }

  function start(o) {
    const generated = o.coast && o.coastSeed !== undefined;
    const floor = generated ? toDiveFloor(generateCoast({ seed: o.coastSeed })) : genFloor();
    const discovered = Array.isArray(o.discoveredRooms) ? new Set(o.discoveredRooms.slice(0, 12)) : new Set();
    const hasPass = o.maintenancePass === true;
    const gate = floor.gate;
    for (const edge of floor.passGates ?? [gate, floor.shortcut].filter(Boolean)) {
      (floor.rooms[edge.from].gates ||= {})[edge.direction] = !hasPass;
      (floor.rooms[edge.to].gates ||= {})[OPP[edge.direction]] = !hasPass;
    }
    if (!hasPass) floor.rooms[floor.passRoom].explorationPickup = { x: 240, y: 160, claimed: false };
    else if (generated) delete floor.rooms[floor.passRoom].explorationPickup;
    if (o.coast && !generated) {
      floor.start.props = [{ x: 150, y: 220, w: 28, h: 28, name: "crate" }, { x: 396, y: 238, w: 18, h: 18, name: "barrel" }];
      const artifactRoom = floor.rooms[gate.to];
      artifactRoom.gas = true;
      artifactRoom.kind = "fight";
      artifactRoom.spec = ["crab"];
      artifactRoom.props = [];
      artifactRoom.wantsChest = false;
      artifactRoom.artifactPickup = { x: 240, y: 160, claimed: false };
      // The researched signal key opens a new branch on later expeditions.
      const relay = floor.rooms[floor.passRoom], chamberKey = floor.key(relay.x + 1, relay.y);
      if (!floor.rooms[chamberKey] && relay.x < 3) {
        const chamber = { x: relay.x + 1, y: relay.y, doors: { w: true }, gates: { w: o.coastUpgrade !== true }, props: [], cleared: false, spec: ["crab"], chest: null, chestTier: 0, wantsChest: false, kind: "fight", loot: [], seen: false, depth: relay.depth + 1, gas: true, coastSignalRoom: true, artifactPickup: { x: 240, y: 160, claimed: false, kind: "signal" } };
        relay.doors.e = true;
        (relay.gates ||= {}).e = o.coastUpgrade !== true;
        floor.rooms[chamberKey] = chamber;
        floor.signalRoom = chamberKey;
      }
    }
    for (const [key, room] of Object.entries(floor.rooms)) if (discovered.has(key)) room.seen = true;
    S = { floor, exploration: { hasPass, initiallyOwned: hasPass, gate, passRoom: floor.passRoom }, room: null, enemies: [], shots: [], parts: [], texts: [], shake: 0, stop: 0, paused: false, over: null, t: 0, tide: 0, tideStage: 0, msg: "", settings: { tide: 1, shake: 100, reducedMotion: false }, rngState: (o.seed ?? (o.night * 977 + 3)) >>> 0,
      p: { x: RW / 2, y: RH - 60, r: 8, fx: 0, fy: -1, hp: o.hearts, max: o.hearts, inv: 0, dash: 0, dashCd: 0, dodgeFrame: 0, attack: null, swingBuffer: 0, dashBuffer: 0, chargeFrames: 0, chargeTier: 0, charging: false, heavyBuffer: 0, heavyTier: 0, dx: 0, dy: 0, swing: 0, kx: 0, ky: 0, dmg: o.dmg },
      bag: Array(o.cols * o.rows).fill(null), cols: o.cols, rows: o.rows, fullWarn: 0 };
    if (o.coast) S.coast = { maskOn: false, filter: 100, exposure: 0, inGas: false, artifactFound: false, artifactRoom: floor.artifactRoom ?? gate.to, hasUpgrade: o.coastUpgrade === true, upgradeUsed: false, signalFound: false, damageTimer: 0 };
    enter(floor.start, null); S.msg = hasPass ? "Low tide. The maintenance gate is open. Explore the Fair." : "Low tide. Explore the Fair and find a way past the maintenance gate.";
    if (S.coast) S.msg = hasPass ? "Find the artifact past the open gate; G toggles mask. Return to shore." : "Find the maintenance pass, open the gate, recover the artifact, and return. G toggles mask.";
    return S;
  }
  function end(kind) {
    if (S.over) return; S.over = kind;
    let bag = S.bag.slice();
    if (kind === "dead") bag = bag.map((k, i) => (i < S.cols ? k : null));
    if (kind === "swept") bag = bag.map((k) => (k && rand() < 0.5 ? k : null));
    sfx(kind === "out" || kind === "lifeboat" ? "out" : "hurt");
    const safe = kind === "out" || kind === "lifeboat";
    const discoveredRooms = Object.keys(S.floor.rooms).filter((key) => S.floor.rooms[key].seen);
    onEnd({ kind, bag, cols: S.cols, rows: S.rows, discoveredRooms, exploration: { maintenancePass: S.exploration.initiallyOwned || (S.exploration.hasPass && safe), passLost: S.exploration.hasPass && !S.exploration.initiallyOwned && !safe }, ...(S.coast ? { coast: { recovered: safe && S.coast.artifactFound, lost: !safe && S.coast.artifactFound, upgradeUsed: S.coast.upgradeUsed, signalRecovered: safe && S.coast.signalFound, signalLost: !safe && S.coast.signalFound } } : {}) });
  }

  function toggleMask() {
    if (!S?.coast || S.paused || S.over) return;
    S.coast.maskOn = !S.coast.maskOn;
    S.msg = S.coast.maskOn ? "Mask on. The filter drains more slowly in clean air." : "Mask off. Put it on before entering gas.";
  }

  function burst(x, y, color, n, sp = 90) { for (let i = 0; i < n; i++) { const a = rand() * 6.28, v = sp * (0.4 + rand()); S.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.35 + rand() * 0.3, color }); } }
  const say = (x, y, text, color = "#efe7d6") => S.texts.push({ x, y, text, color, life: 1.1 });
  function hurt(ux, uy) {
    const p = S.p; p.hp -= 1; p.inv = 1; p.kx = ux * 240; p.ky = uy * 240; S.shake = 7; S.stop = 0.06; burst(p.x, p.y, "#ff5a52", 10); sfx("hurt");
    if (p.hp <= 0) { S.msg = "You go down in the dark."; end("dead"); }
  }
  function kill(e) {
    e.dead = true; burst(e.x, e.y, G.ENEMIES[e.type].color, e.type === "boss" ? 30 : 12, 120); sfx("pop");
    const room = S.room;
    if (e.type === "boss") { S.cup = null; room.loot.push({ x: e.x - 12, y: e.y, key: "ribbon" }, { x: e.x + 12, y: e.y, key: "shell" }); }
    else if (rand() < G.ENEMIES[e.type].drop) room.loot.push({ x: e.x, y: e.y, key: rand() < 0.72 ? "glass" : "coin" });
  }
  function swing() {
    const p = S.p, attack = p.attack;
    for (const e of S.enemies) {
      if (e.dead || attack.hit.has(e)) continue;
      const dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy) || 1;
      if (d > 30 + e.r || (d > e.r + 6 && (dx * p.fx + dy * p.fy) / d < 0.35)) continue;
      attack.hit.add(e); e.hp -= p.dmg * (attack.heavy ? attack.tier + 1 : 1) * (e.type === "boss" && e.phase === 2 ? 2 : 1); e.flash = 0.12; const k = (e.type === "boss" ? 70 : 220) * (attack.chain === 2 ? 2 : 1); e.kx = (dx / d) * k; e.ky = (dy / d) * k;
      if (attack.heavy) { e.st = "rest"; e.tm = 0.9; }
      else if (e.st === "wind" && e.type !== "boss") { e.st = "rest"; e.tm = 0.5; }
      S.stop = 0.045; S.shake = Math.max(S.shake, 3); burst(e.x, e.y, "#ffd23f", 6); sfx("hit");
      if (e.hp <= 0) kill(e);
    }
    const c = S.room.chest; if (c && !c.opened && Math.hypot(c.x - p.x, c.y - p.y) < 34) openChest(c);
    const cup = S.cup;
    if (cup && !attack.leverHit) {
      const dx = cup.leverX - p.x, dy = cup.leverY - p.y, d = Math.hypot(dx, dy) || 1;
      if (d < 34 && (d <= 6 || (dx * p.fx + dy * p.fy) / d >= 0.35)) {
        attack.leverHit = true; cup.stallFrames = 180; cup.stalled = true; sfx("brake");
      }
    }
  }
  function dash() {
    const p = S.p; if (p.dashCd > 0 || S.over) return;
    const ix = p.bufferedDashDirection?.x ?? axis("x"), iy = p.bufferedDashDirection?.y ?? axis("y"), l = Math.hypot(ix, iy);
    p.dx = l ? ix / l : p.fx; p.dy = l ? iy / l : p.fy; p.dodgeFrame = 1; p.dash = 18 / 60; p.dashCd = 0.55; p.attack = null; sfx("dash");
  }
  function openChest(c) {
    c.opened = true; sfx("chest"); burst(c.x, c.y, "#ffd23f", 16, 120);
    const room = S.room, tier = G.CHEST[room.chestTier], n = room.kind === "boss" ? 3 : room.kind === "treasure" ? 2 : 1 + (rand() < 0.4 ? 1 : 0);
    for (let i = 0; i < n; i++) room.loot.push({ x: c.x - 16 * (n - 1) / 2 + i * 16, y: c.y + 22, key: tier[Math.floor(rand() * tier.length)] });
  }
  function axis(a) { return a === "x" ? input.x : input.y; }

  function update(dt) {
    const p = S.p, room = S.room; S.t += dt;
    if (S.coast) {
      const coast = S.coast;
      coast.inGas = !!room.gas;
      const protectedNow = coast.maskOn && coast.filter > 0;
      if (coast.maskOn) coast.filter = Math.max(0, coast.filter - dt * (coast.inGas ? 1 : 0.15));
      coast.exposure = coast.inGas && !protectedNow ? Math.min(10, coast.exposure + dt) : Math.max(0, coast.exposure - 2 * dt);
      coast.damageTimer = Math.max(0, coast.damageTimer - dt);
      if (coast.exposure >= 3 && coast.damageTimer === 0) { coast.damageTimer = 2; hurt(0, 0); if (S.over) return; }
    }
    if (S.settings.tide !== "slack") S.tide += dt / (G.RULES.tideSeconds * S.settings.tide);
    if (S.tide >= 1) { S.msg = "The sea comes in over the Fair. The lifeboat drags you out."; end("swept"); return; }
    S.tideStage = S.tide >= 0.9 ? 3 : S.tide >= 0.75 ? 2 : S.tide >= 0.5 ? 1 : 0;
    p.inWater = inWater(p);
    if (room.artifactPickup && !room.artifactPickup.claimed && Math.hypot(p.x - room.artifactPickup.x, p.y - room.artifactPickup.y) < 18) {
      room.artifactPickup.claimed = true;
      if (room.artifactPickup.kind === "signal") { S.coast.signalFound = true; S.msg = "Signal fragment found. Return to shore to secure it."; }
      else { S.coast.artifactFound = true; S.msg = "Artifact recovered. Return to the shore exit to secure it."; }
      sfx("pick");
    }
    p.inv -= dt; p.dashCd -= dt; S.shake *= 0.86;
    let ix = axis("x"), iy = axis("y"); const l = Math.hypot(ix, iy); if (l > 1) { ix /= l; iy /= l; }
    if (p.attack) {
      const move = LIGHTS[p.attack.chain];
      if (p.attack.frame > move.startup && p.attack.frame <= move.startup + move.active) {
        if (!p.attack.move) p.attack.move = { x: ix, y: iy };
        ix = p.attack.move.x; iy = p.attack.move.y;
      }
    }
    let vx, vy;
    if (p.dodgeFrame) { const speed = p.inWater ? 270 * 0.85 : 270; vx = p.dx * speed; vy = p.dy * speed; if (rand() < 0.6) S.parts.push({ x: p.x, y: p.y + 4, vx: 0, vy: 0, life: 0.25, color: "#cbb07b" }); }
    else { vx = ix * 100; vy = iy * 100; const n = Math.hypot(ix, iy); const active = p.attack && p.attack.frame > LIGHTS[p.attack.chain].startup && p.attack.frame <= LIGHTS[p.attack.chain].startup + LIGHTS[p.attack.chain].active; if (n > 0.2 && !active) { p.fx = ix / n; p.fy = iy / n; } }
    if (p.inWater && S.tideStage >= 2) {
      const exit = exitDirection(room);
      if (exit) { const strength = S.tideStage === 3 ? 32 : 16; vx += STEP[exit][0] * strength; vy += STEP[exit][1] * strength; }
    }
    vx += p.kx; vy += p.ky; p.kx *= 0.82; p.ky *= 0.82;
    const rects = solids(); moveBox(p, vx * dt, vy * dt, rects);
    p.inWater = inWater(p);
    const pickup = room.explorationPickup;
    if (pickup && !pickup.claimed && Math.hypot(p.x - pickup.x, p.y - pickup.y) < 18) {
      pickup.claimed = true; S.exploration.hasPass = true;
      for (const edge of S.floor.passGates ?? [S.exploration.gate, S.floor.shortcut].filter(Boolean)) {
        S.floor.rooms[edge.from].gates[edge.direction] = false;
        S.floor.rooms[edge.to].gates[OPP[edge.direction]] = false;
      }
      S.msg = S.floor.generated ? "Maintenance pass found. The gates are open." : "Maintenance pass found. The gates are open; extract to keep the pass."; sfx("pick");
    }
    if (p.attack) { const move = LIGHTS[p.attack.chain]; if (p.attack.frame > move.startup && p.attack.frame <= move.startup + move.active) swing(); }
    const go = (d) => { const n = S.floor.rooms[S.floor.key(room.x + STEP[d][0], room.y + STEP[d][1])]; if (n) enter(n, d); };
    if (p.y > RH - 3 && room.kind === "gate") { S.msg = "You climb back over the gate."; end("out"); return; }
    const exitDir = p.y < 3 ? "n" : p.y > RH - 3 ? "s" : p.x < 3 ? "w" : p.x > RW - 3 ? "e" : null;
    if (exitDir) { go(exitDir); return; }
    // Enemies stay in their room even when players can pass through doors.
    const wallsOnly = [[0, 0, RW, WALL], [0, RH - WALL, RW, WALL], [0, 0, WALL, RH], [RW - WALL, 0, WALL, RH]];
    const enemySolids = wallsOnly.concat(room.props.map((prop) => [prop.x, prop.y, prop.w, prop.h]));
    for (const e of S.enemies) {
      if (e.dead) continue;
      if (e.type === "boss" && e.phase !== 2 && e.hp <= e.max / 2) { e.phase = 2; e.st = "walk"; e.tm = 0.6; S.cup = { x: e.x, y: e.y, angle: 0, stalled: false, stallFrames: 0, leverX: e.x + (e.x + 36 <= RW - WALL ? 36 : -36), leverY: e.y }; }
      const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d, big = e.type === "boss";
      e.wet = e.type === "floss" && inWater(e);
      if (e.wet) { e.wetTime = (e.wetTime || 0) + dt; if (e.wetTime >= 1) { e.wetTime -= 1; e.hp--; e.flash = 0.12; if (e.hp <= 0) { kill(e); continue; } } }
      else e.wetTime = 0;
      const sp = G.ENEMIES[e.type].speed * (e.wet ? 0.5 : 1) * (big && e.phase === 2 ? 1.6 : 1);
      // Crabs and gulls telegraph a committed lunge; their wind-up and recovery
      // are safe openings rather than invisible contact attacks.
      const contactAttack = (e.type !== "crab" && e.type !== "gull") || e.st === "lunge";
      e.tm -= dt; e.flash -= dt; let mx = 0, my = 0;
      if (e.type === "crab" || big) {
        if (e.st === "walk") { const wob = Math.sin(S.t * 3 + e.ang) * 0.7; if (!big || e.phase === 2) { mx = (ux - uy * wob) * sp; my = (uy + ux * wob) * sp; } if (e.tm <= 0 && (big || d < 80)) { if (!big) { e.st = "sidestep"; e.tm = 0.2; e.side = 1; sfx("crabStep"); } else if (e.phase !== 2) { e.st = "spray"; e.tm = 0.2; e.clicks = 1; sfx("crabStep"); } else { e.st = "wind"; e.tm = 0.6; e.lx = ux; e.ly = uy; } } }
        else if (e.st === "sidestep") { const dir = e.side === 1 ? 1 : -1; mx = -uy * sp * 1.5 * dir; my = ux * sp * 1.5 * dir; if (e.tm <= 0) { if (e.side === 1) { e.side = 2; e.tm = 0.2; sfx("crabStep"); } else { e.st = "wind"; e.tm = 0.45; e.lx = ux; e.ly = uy; } } }
        else if (e.st === "wind") { if (e.tm <= 0) { e.st = "lunge"; e.tm = big ? 0.42 : 0.26; sfx("snap"); } }
        else if (e.st === "lunge") { mx = e.lx * (big ? 230 : 190); my = e.ly * (big ? 230 : 190); if (e.tm <= 0) { e.st = "rest"; e.tm = big ? 0.8 : 0.6; } }
        else if (e.st === "spray") { if (e.tm <= 0) { if (e.clicks < 3) { e.clicks++; e.tm = 0.2; sfx("crabStep"); } else { for (let k = 0; k < 10; k++) { const a = (k / 10) * 6.283; S.shots.push({ x: e.x, y: e.y, vx: Math.cos(a) * 95, vy: Math.sin(a) * 95, r: 5, life: 4 }); } sfx("puff"); e.st = "rest"; e.tm = 1; } } }
        else if (e.tm <= 0) { e.st = "walk"; e.tm = (big ? 1 : 0.7) + rand(); }
      } else if (e.type === "gull") {
        if (e.st === "walk") { e.ang -= dt * 1.7; const tx = p.x + Math.cos(e.ang) * 85, ty = p.y + Math.sin(e.ang) * 65, gx = tx - e.x, gy = ty - e.y, gd = Math.hypot(gx, gy) || 1; mx = (gx / gd) * sp; my = (gy / gd) * sp; if (e.tm <= 0) { e.st = "wind"; e.tm = 0.55; sfx("caw"); } }
        else if (e.st === "wind") { e.lx = ux; e.ly = uy; if (e.tm <= 0) { e.st = "lunge"; e.tm = 0.45; } }
        else if (e.st === "lunge") { mx = e.lx * 245; my = e.ly * 245; if (e.tm <= 0) { e.st = "walk"; e.tm = 1.8 + rand() * 1.4; } }
        else if (e.tm <= 0) e.st = "walk";
      } else {
        if (e.st === "walk") { const want = d < 100 ? -1 : d > 150 ? 1 : 0, strafe = e.wet ? 7 : 14; mx = ux * sp * want - uy * strafe; my = uy * sp * want + ux * strafe; if (e.tm <= 0) { e.st = "wind"; e.tm = 0.55; } }
        else if (e.st === "wind") { if (e.tm <= 0) { S.shots.push({ x: e.x, y: e.y, vx: ux * 95, vy: uy * 95, r: 5, life: 4, kind: "sugar" }); sfx("puff"); e.st = "walk"; e.tm = 1.8 + rand(); } }
        else if (e.tm <= 0) e.st = "walk";
      }
      mx += e.kx; my += e.ky; e.kx *= 0.85; e.ky *= 0.85;
      moveBox(e, mx * dt, my * dt, e.type === "gull" ? wallsOnly : enemySolids);
      if (contactAttack && Math.hypot(p.x - e.x, p.y - e.y) < e.r + p.r - 2 && p.inv <= 0 && !(p.dodgeFrame >= 2 && p.dodgeFrame <= 12) && !S.over) hurt(ux, uy);
    }
    S.enemies = S.enemies.filter((e) => !e.dead);
    if (S.cup?.stallFrames > 0) S.cup.stallFrames--;
    else if (S.cup) S.cup.stalled = false;
    if (S.cup && !S.cup.stalled) {
      S.cup.angle = (S.cup.angle + 3 * dt) % (2 * Math.PI);
      const dx = p.x - S.cup.x, dy = p.y - S.cup.y, d = Math.hypot(dx, dy) || 1;
      if (d < 22 + p.r && p.inv <= 0 && !(p.dodgeFrame >= 2 && p.dodgeFrame <= 12) && !S.over) hurt(dx / d, dy / d);
    }
    if (!room.cleared && S.enemies.length === 0) {
      clearRoom(room);
    }
    for (const s of S.shots) {
      s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
      if (s.kind === "sugar" && inWater(s)) s.life = 0;
      if (rects.some((q) => touches(s, q))) s.life = 0;
      const dx = p.x - s.x, dy = p.y - s.y, distance = Math.hypot(dx, dy);
      if (s.life > 0 && distance < s.r + p.r && p.inv <= 0 && !(p.dodgeFrame >= 2 && p.dodgeFrame <= 12) && !S.over) { s.life = 0; hurt(distance ? dx / distance : 0, distance ? dy / distance : 0); }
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


  function step(intent, dt) {
    if (!S || S.paused || S.over) return;
    if (intent.mask) toggleMask();
    input = intent;
    const p = S.p;
    if (intent.swing) p.swingBuffer = 8;
    if (intent.attackPressed) {
      if (intent.attackHeld) { p.charging = true; p.chargeFrames = 0; p.chargeTier = 0; }
      else p.swingBuffer = 8;
    }
    if (p.charging && !intent.attackHeld) {
      if (p.chargeTier) { p.heavyTier = p.chargeTier; p.heavyBuffer = 8; }
      else p.swingBuffer = 8;
      p.charging = false; p.chargeFrames = 0; p.chargeTier = 0;
    }
    if (intent.dash) { p.dashBuffer = 8; p.bufferedDashDirection = { x: axis("x"), y: axis("y") }; }
    if (S.stop > 0) { S.stop -= dt; return; }
    if (p.charging) {
      p.chargeFrames++;
      if (p.chargeFrames === 20 || p.chargeFrames === 45) { p.chargeTier = p.chargeFrames === 20 ? 1 : 2; sfx("charge" + p.chargeTier); }
    }
    const move = p.attack && LIGHTS[p.attack.chain];
    const recovery = move && p.attack.frame > move.startup + move.active;
    if (p.dashBuffer && !p.dodgeFrame && p.dashCd <= 0 && (!p.attack || recovery)) { dash(); p.dashBuffer = 0; }
    else if (p.heavyBuffer && !p.dodgeFrame && !p.attack) {
      p.attack = { chain: 2, heavy: true, tier: p.heavyTier, frame: 1, hit: new Set() }; p.heavyBuffer = 0; sfx("swing");
    }
    else if (p.swingBuffer && !p.dodgeFrame && (!p.attack || (!p.attack.heavy && p.attack.chain < 2 && recovery && p.attack.frame >= move.startup + move.active + 4))) {
      p.attack = { chain: p.attack ? p.attack.chain + 1 : 0, frame: 1, hit: new Set() }; p.swingBuffer = 0; sfx("swing");
    }
    if (p.swingBuffer) p.swingBuffer--;
    if (p.dashBuffer) p.dashBuffer--;
    if (p.heavyBuffer) p.heavyBuffer--;
    const current = p.attack && LIGHTS[p.attack.chain];
    const active = current && p.attack.frame > current.startup && p.attack.frame <= current.startup + current.active;
    if (intent.aim && !active) { p.fx = intent.aim.x; p.fy = intent.aim.y; }
    p.swing = active ? 0.16 : 0;
    update(dt);
    if (p.attack && ++p.attack.frame > LIGHTS[p.attack.chain].startup + LIGHTS[p.attack.chain].active + LIGHTS[p.attack.chain].recovery) p.attack = null;
    if (p.dodgeFrame) { if (++p.dodgeFrame > 18) p.dodgeFrame = 0; p.dash = p.dodgeFrame ? (19 - p.dodgeFrame) / 60 : 0; }
  }
  function swap(i, j) { if (S) [S.bag[i], S.bag[j]] = [S.bag[j], S.bag[i]]; }
  function drop(i) { if (!S || !S.bag[i]) return; S.room.loot.push({ x: S.p.x + 18, y: S.p.y, key: S.bag[i] }); S.bag[i] = null; S.fullWarn = 1.5; }
  return { start, step, end, swap, drop, toggleMask, get state() { return S; } };
}
