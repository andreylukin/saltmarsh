// The village square: walk around, visit buildings, talk to people (voiced by Claude, facts from the game).
(function () {
  const W = window.WORLD, RW = 480, RH = 320;
  let cv, ctx, raf = 0, last = 0, S = null, opts = null, input = null, unbind = [];
  const el = (tag, text, cls) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; };
  const circle = (x, y, r, f) => { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = f; ctx.fill(); };
  const font = (px, w = 700) => `${w} ${px}px "Barlow Condensed", "Arial Narrow", sans-serif`;
  const EPS = 1e-6; // so rounding never pins you to a wall you are sliding along
  const touches = (o, q) => o.x + o.r > q[0] + EPS && o.x - o.r < q[0] + q[2] - EPS && o.y + o.r > q[1] + EPS && o.y - o.r < q[1] + q[3] - EPS;
  function solids() {
    const s = W.BUILDINGS.filter((b) => b.id !== "gate").map((b) => [b.x, b.y, b.w, b.h]);
    s.push([222, 142, 36, 36], [0, -10, RW, 10], [-10, 0, 10, RH], [RW, 0, 10, RH], [0, 300, 214, 30], [266, 300, 214, 30]);
    return s;
  }
  function moveBox(o, dx, dy, rects) {
    o.x += dx; for (const q of rects) if (touches(o, q)) o.x = dx > 0 ? q[0] - o.r : q[0] + q[2] + o.r;
    o.y += dy; for (const q of rects) if (touches(o, q)) o.y = dy > 0 ? q[1] - o.r : q[1] + q[3] + o.r;
  }
  const targets = () => W.BUILDINGS.map((b) => ({ kind: "building", id: b.id, name: b.name, x: b.door[0], y: b.door[1] })).concat(W.PEOPLE.map((p) => ({ kind: "person", id: p.id, name: p.name, x: p.x, y: p.y })));

  // Click-to-walk: breadth-first search on a 4 px grid around the buildings, then cut corners where the way is clear.
  const CELL = 4, GW = RW / CELL, GH = RH / CELL, ARRIVE = 20;
  const STEPS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  let grid = null; // open cells; the buildings never move
  const mid = (i) => ({ x: (i % GW) * CELL + CELL / 2, y: Math.floor(i / GW) * CELL + CELL / 2 });
  function route(p, goal) {
    const rects = solids(), r = p.r;
    const free = (x, y) => !rects.some((q) => touches({ x, y, r }, q));
    const clear = (a, b) => { const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 2); for (let i = 1; i <= n; i++) if (!free(a.x + ((b.x - a.x) * i) / n, a.y + ((b.y - a.y) * i) / n)) return false; return true; };
    if (!grid) { grid = new Uint8Array(GW * GH); for (let i = 0; i < grid.length; i++) { const m = mid(i); grid[i] = free(m.x, m.y) ? 1 : 0; } }
    const cl = (v, n) => Math.max(0, Math.min(n - 1, Math.floor(v / CELL)));
    const start = cl(p.x, GW) + cl(p.y, GH) * GW, prev = new Int32Array(GW * GH).fill(-1), queue = [start];
    prev[start] = start;
    let end = -1;
    for (let h = 0; h < queue.length; h++) {
      const i = queue[h], m = mid(i), cx = i % GW, cy = (i - cx) / GW;
      if (Math.hypot(m.x - goal.x, m.y - goal.y) < ARRIVE - 4) { end = i; break; }
      for (const [dx, dy] of STEPS) {
        const nx = cx + dx, ny = cy + dy, j = nx + ny * GW;
        if (nx < 0 || ny < 0 || nx >= GW || ny >= GH || prev[j] >= 0 || !grid[j]) continue;
        if (dx && dy && !(grid[cx + dx + cy * GW] && grid[cx + ny * GW])) continue;
        prev[j] = i; queue.push(j);
      }
    }
    if (end < 0) return [];
    const pts = []; for (let i = end; i !== start; i = prev[i]) pts.unshift(mid(i));
    const out = []; let from = { x: p.x, y: p.y };
    for (let k = 0; k < pts.length; ) {
      let far = k; for (let j = pts.length - 1; j > k; j--) if (clear(from, pts[j])) { far = j; break; }
      out.push(pts[far]); from = pts[far]; k = far + 1;
    }
    return out;
  }

  function update(dt) {
    const p = S.p, intent = input.poll();
    let ix = intent.move.x, iy = intent.move.y;
    if (intent.pressed.interact && S.near) { visit(S.near); return; }
    const l = Math.hypot(ix, iy); if (l) { ix /= l; iy /= l; p.fx = ix; p.fy = iy; S.path = null; }
    let sp = 95 * dt;
    if (S.goal) {
      if (Math.hypot(S.goal.x - p.x, S.goal.y - p.y) < ARRIVE) { const g = S.goal; S.goal = null; S.path = null; visit(g); }
      else if (!l) {
        if (!S.path) S.path = route(p, S.goal);
        while (S.path.length && Math.hypot(S.path[0].x - p.x, S.path[0].y - p.y) < 0.01) { p.x = S.path[0].x; p.y = S.path[0].y; S.path.shift(); }
        const w = S.path[0] || S.goal, wx = w.x - p.x, wy = w.y - p.y, wd = Math.hypot(wx, wy) || 1;
        ix = wx / wd; iy = wy / wd; p.fx = ix; p.fy = iy; sp = Math.min(sp, wd); // land on each waypoint, don't clip the corner
      }
    }
    const ox = p.x, oy = p.y;
    moveBox(p, ix * sp, iy * sp, solids());
    // Pushed against something on a click-walk: try a fresh route, and give up after a second.
    if (S.goal && !l && Math.hypot(p.x - ox, p.y - oy) < sp * 0.1) { S.stuck = (S.stuck || 0) + 1; if (S.stuck % 10 === 0) S.path = null; if (S.stuck > 60) { S.goal = null; S.path = null; } } else S.stuck = 0;
    let best = null, bd = 28; for (const t of targets()) { const d = Math.hypot(t.x - p.x, t.y - p.y); if (d < bd) { bd = d; best = t; } }
    S.near = best;
  }
  function draw(t) {
    ctx.setTransform(cv.width / RW, 0, 0, cv.height / RH, 0, 0);
    ctx.fillStyle = "#5a5752"; ctx.fillRect(0, 0, RW, RH);
    ctx.fillStyle = "#635f59"; for (let y = 0; y < 300; y += 10) for (let x = (y / 10) % 2 ? 5 : 0; x < RW; x += 10) ctx.fillRect(x + 1, y + 1, 8, 8);
    ctx.fillStyle = "#2c6c74"; ctx.fillRect(0, 300, RW, 20);
    ctx.strokeStyle = "rgba(214,243,239,.4)"; ctx.lineWidth = 1; ctx.beginPath(); for (let x = 0; x <= RW; x += 6) ctx.lineTo(x, 308 + Math.sin(t / 500 + x / 20) * 2); ctx.stroke();
    ctx.fillStyle = "#6a4e37"; ctx.fillRect(220, 296, 40, 24);
    for (const b of W.BUILDINGS) {
      if (b.id === "gate") { for (let k = 0; k < 6; k++) { ctx.fillStyle = k % 2 ? "#efe7d6" : "#c23b4f"; ctx.fillRect(b.x + k * (b.w / 6), b.y, b.w / 6, 6); } ctx.fillStyle = "#ffd23f"; ctx.font = font(10); ctx.textAlign = "center"; ctx.fillText(b.sign, b.x + b.w / 2, b.y + 18); continue; }
      ctx.fillStyle = b.wall; ctx.fillRect(b.x, b.y, b.w, b.h); ctx.fillStyle = b.roof; ctx.fillRect(b.x, b.y, b.w, 14);
      ctx.fillStyle = "rgba(255,210,63,.55)"; for (let wx = b.x + 10; wx < b.x + b.w - 14; wx += 22) ctx.fillRect(wx, b.y + 24, 10, 10);
      ctx.fillStyle = "#efe7d6"; ctx.font = font(10); ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(b.sign, b.x + b.w / 2, b.y + 7);
      const [dx, dy] = b.door, side = dx === b.x || dx === b.x + b.w; ctx.fillStyle = "#1a120c";
      if (side) ctx.fillRect(dx === b.x ? b.x : b.x + b.w - 4, dy - 9, 4, 18); else ctx.fillRect(dx - 9, b.y + b.h - 4, 18, 4);
    }
    circle(240, 160, 18, "#7d7a74"); circle(240, 160, 13, "#3f8f98"); circle(240, 160 + Math.sin(t / 300) * 1.5, 3, "#d6f3ef");
    for (const [lx, ly] of [[180, 120], [300, 120], [180, 220], [300, 220]]) { circle(lx, ly, 12, "rgba(255,210,63,.12)"); circle(lx, ly, 3, "#ffd23f"); }
    for (const p of W.PEOPLE) person(p, t);
    const p = S.p;
    ctx.fillStyle = "rgba(0,0,0,.28)"; ctx.beginPath(); ctx.ellipse(p.x, p.y + 7, 8, 3, 0, 0, Math.PI * 2); ctx.fill();
    circle(p.x, p.y, 8, "#2b3242"); circle(p.x, p.y - 3, 4.5, "#efe7d6"); circle(p.x - p.fy * 7, p.y + p.fx * 7, 2.5, "#ffd23f");
    const g = ctx.createRadialGradient(240, 160, 120, 240, 160, 330); g.addColorStop(0, "rgba(6,9,15,0)"); g.addColorStop(1, "rgba(6,9,15,.45)"); ctx.fillStyle = g; ctx.fillRect(0, 0, RW, RH);
    const n = S.near || S.hover;
    if (n) { const label = (S.near ? "Interact: " : "") + (n.kind === "building" && n.id === "gate" ? "Into the Fair (ends the day)" : n.name); ctx.font = font(12); const w = ctx.measureText(label).width + 12; ctx.fillStyle = "rgba(11,16,24,.85)"; ctx.fillRect(n.x - w / 2, n.y - 30, w, 16); ctx.fillStyle = "#ffd23f"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(label, n.x, n.y - 22); }
  }
  function person(p, t) {
    const bob = Math.sin(t / 400 + p.x) * 0.8;
    ctx.fillStyle = "rgba(0,0,0,.28)"; ctx.beginPath(); ctx.ellipse(p.x, p.y + 7, 8, 3, 0, 0, Math.PI * 2); ctx.fill();
    circle(p.x, p.y + bob, 8, p.coat); circle(p.x, p.y - 3 + bob, 4.5, p.skin);
    ctx.fillStyle = p.hair; ctx.fillRect(p.x - 4.5, p.y - 8 + bob, 9, 3);
    if (p.hat === "hat") { ctx.fillStyle = "#5a2236"; ctx.fillRect(p.x - 7, p.y - 9 + bob, 14, 2.5); }
    if (p.hat === "cap") { ctx.fillStyle = "#4a4f57"; ctx.fillRect(p.x - 5, p.y - 9 + bob, 10, 3); }
  }

  function visit(t) { if (!S || S.paused) return; S.paused = true; input.setEnabled(false); opts.onVisit(t); }
  function tick(now) {
    raf = requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!S.paused) update(dt);
    draw(now);
  }
  function start(o) {
    opts = o; cv = document.getElementById("town"); ctx = cv.getContext("2d");
    S = { p: { x: 240, y: 232, r: 8, fx: 0, fy: 1 }, near: null, hover: null, goal: null, paused: false };
    input = window.INPUT.create({ surface: cv });
    const on = (tg, ev, fn) => { tg.addEventListener(ev, fn); unbind.push(() => tg.removeEventListener(ev, fn)); };
    const at = (e) => { const r = cv.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * RW, y = ((e.clientY - r.top) / r.height) * RH;
      const person = W.PEOPLE.find((p) => Math.hypot(p.x - x, p.y - y) < 14); if (person) return targets().find((t) => t.id === person.id);
      const b = W.BUILDINGS.find((q) => x >= q.x && x <= q.x + q.w && y >= q.y && y <= q.y + q.h); return b ? targets().find((t) => t.id === b.id) : null; };
    on(cv, "pointermove", (e) => { S.hover = at(e); cv.style.cursor = S.hover ? "pointer" : "default"; });
    on(cv, "pointerdown", (e) => { const t = at(e); if (t) { S.goal = t; S.path = null; S.stuck = 0; } });
    cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(tick);
  }
  function stop() { cancelAnimationFrame(raf); unbind.forEach((f) => f()); unbind = []; if (input) input.destroy(); input = null; }
  function resume() { if (S) { S.paused = false; input.setEnabled(true); S.goal = null; S.path = null; moveBox(S.p, 0, Math.max(0, Math.min(10, 286 - S.p.y)), solids()); } }

  // A conversation with one villager. Facts and tips come from the game; Claude only gives them a voice.
  function talk(host, person, ctx2) {
    const { meta, sample, faceFn, onClose, onTomFairTalk, onTomVoucher } = ctx2;
    const log = (meta.talk[person.id] = meta.talk[person.id] || []);
    host.innerHTML = "";
    const wrap = el("div", null, "chat"), face = el("canvas"); faceFn(face, person, "happy");
    const right = el("div"); right.style.display = "grid"; right.style.gap = "8px"; right.style.minWidth = "0";
    const who = el("p", null, "who"); who.textContent = person.name; who.append(el("small", person.role));
    const box = el("div", null, "log"); box.setAttribute("aria-live", "polite");
    const add = (role, text) => { const b = el("p", text, "say" + (role === "me" ? " me" : "")); box.append(b); box.scrollTop = box.scrollHeight; return b; };
    log.slice(-6).forEach((m) => add(m.role, m.text));
    if (!log.length) add("them", { tom: "Pull up a stool, nipper.", marge: "Buying or selling, love?", okafor: "Ah. Good to see you.", vera: "Darling. Come to concede?" }[person.id]);
    const recorded = meta.tomFairTalk;
    const validChoice = recorded && typeof recorded === "object" && ["open", "private"].includes(recorded.choice) && Number.isInteger(recorded.day) && recorded.day > 0;
    if (person.id === "tom" && validChoice && Number.isInteger(meta.day) && meta.day > recorded.day) {
      add("them", recorded.choice === "open" ? "You said you'd talk about the Fair. I'm listening, if you want to." : "I remember. What happens at the Fair is your business.");
    }
    const tip = window.MARKET.tipText(meta.market, person.id), m = meta.market;
    const prices = Object.keys(m.prices).map((k) => `${window.GAME.ITEMS[k].name} £${m.prices[k]}`).join(", ");
    const lie = person.id === "vera" && m.tips.vera && !m.tips.vera.honest;
    const background = meta.character?.background;
    const backgroundFact = background === "local" ? "The player grew up in Saltmarsh." : background === "newcomer" ? "The player is new to Saltmarsh." : "The player's background is not established.";
    const choiceFact = validChoice ? (recorded.choice === "open" ? "The player said they would talk to Old Tom about the Fair, but has not necessarily done so." : "The player told Old Tom they prefer to keep their Fair experiences private.") : "";
    const rules = `You are playing ${person.name}, ${person.role}, in a game set in Saltmarsh Bay, an English seaside town in 1979 that lives off strange objects called trippings, dug out of a haunted funfair called the Fair. The player runs a small excavation company called ${meta.company}.
MANNER: ${person.manner}
WHAT YOU KNOW: ${person.facts} ${backgroundFact} ${person.id === "tom" ? choiceFact : ""} Today's Gazette headline: ${window.MARKET.byId(m.today).head}. Corn Exchange prices today: ${prices}.
YOUR TIP: ${tip} ${lie ? "This tip is false. You want the player to believe it. Say it convincingly and never admit it." : "Share it if the player asks about news, tips, prices or tomorrow."}
Stay in character. Reply in one or two short spoken sentences, under 35 words. No narration, no stage directions, no quotation marks. Do not invent prices, events or facts beyond the above. Never mention being an AI or a game.`;
    const send = async (q, chipLine, fixed = false) => {
      log.push({ role: "me", text: q }); add("me", q);
      const b = add("them", "…"); b.classList.add("wait");
      let reply = null;
      if (sample && !fixed) {
        try {
          const turns = [{ role: "user", content: rules }];
          for (const x of log.slice(-8)) turns.push({ role: x.role === "me" ? "user" : "assistant", content: x.text });
          const r = await sample(turns, { modelTier: "quick", cache: false, onText: ({ text }) => { b.textContent = text; b.classList.remove("wait"); } });
          reply = r.text.trim();
        } catch (_) { reply = null; }
      }
      reply = reply || chipLine || { tom: "Can't help you there, nipper.", marge: "Ask me something I can sell, love.", okafor: "I couldn't say.", vera: "Wouldn't you like to know, darling." }[person.id];
      b.textContent = reply; b.classList.remove("wait"); log.push({ role: "them", text: reply }); if (log.length > 20) log.splice(0, log.length - 20);
    };
    const chips = el("div", null, "chips");
    const chip = (label, line, fixed = false) => { const c = el("button", label, "chip"); c.type = "button"; c.onclick = () => send(label, line, fixed); return c; };
    const lead = { tom: "Between you and me, nipper. ", marge: "Board says it all, love. ", okafor: "Strictly between us. ", vera: "A little bird told me, darling. " }[person.id];
    chips.append(chip(person.id === "marge" ? "What moved yesterday?" : "Heard anything about tomorrow?", lead + tip), chip("What do you make of Cormorant Salvage?", null));
    if (person.id === "tom" && background === "local") chips.append(chip("What do the old stories miss?", "You've grown up with the stories, but hearing them won't keep you safe. The tide doesn't care whose family is from here.", true));
    if (person.id === "tom" && background === "newcomer") chips.append(chip("What should a newcomer know?", "First lesson: the Fair isn't the town's old playground anymore. Watch the tide, and don't go in thinking you know it.", true));
    if (person.id === "tom" && !validChoice && typeof onTomFairTalk === "function") {
      const choice = el("div"), question = el("p", "Will you talk to me about the Fair afterwards?"), options = el("div", null, "chips"), status = el("p");
      status.setAttribute("role", "status");
      [["open", "I'll talk to you about it.", "All right. I'll be here when you're ready."], ["private", "I'd rather keep that private.", "Fair enough. Your business is your own."]].forEach(([value, label, line]) => {
        const option = el("button", label, "chip"); option.type = "button";
        option.onclick = () => {
          if (!onTomFairTalk(value)) { status.textContent = "Your choice could not be saved. Please try again."; return; }
          choice.remove(); send(label, line, true);
        };
        options.append(option);
      });
      choice.append(question, options, status); chips.append(choice);
    }
    if (person.id === "tom" && validChoice && Number.isInteger(meta.day) && meta.day > recorded.day && !["available", "declined", "spent"].includes(meta.tomVoucher) && typeof onTomVoucher === "function") {
      const offer = el("div"), question = el("p", "Tom has a spare lifeboat voucher. Take one free rescue, or leave it for another gleaner?"), options = el("div", null, "chips"), status = el("p");
      status.setAttribute("role", "status");
      [["available", "Take the rescue voucher", "Take it. One trip on the lifeboat, fare covered."], ["declined", "Leave it for someone else", "Fair enough. I'll see it goes to someone who needs it."]].forEach(([value, label, line]) => {
        const option = el("button", label, "chip"); option.type = "button";
        option.onclick = () => { if (!onTomVoucher(value)) { status.textContent = "Your choice could not be saved. Please try again."; return; } offer.remove(); send(label, line, true); };
        options.append(option);
      });
      offer.append(question, options, status); chips.append(offer);
    }
    const form = el("form", null, "talk"), inp = el("input"); inp.id = "talk-" + person.id; inp.placeholder = "Say something…"; inp.autocomplete = "off";
    const go = el("button", "Say", "btn ghost"); go.type = "submit"; form.append(inp, go);
    form.onsubmit = (e) => { e.preventDefault(); const q = inp.value.trim(); if (q) { inp.value = ""; send(q, null); } };
    const bye = el("button", "Back to the square", "btn"); bye.type = "button"; bye.onclick = onClose;
    right.append(who, box, chips, form, bye); wrap.append(face, right); host.append(wrap);
  }

  window.VILLAGE = { start, stop, resume, talk };
})();
