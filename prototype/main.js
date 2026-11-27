// Low Tide Holdings: morning paper, the village by day, the Fair by night. Save data, pop-ups and sound live here.
(function () {
  const G = window.GAME, R = G.RULES, W = window.WORLD;
  const $ = (id) => document.getElementById(id);
  const el = (tag, text, cls) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; };
  const KEY = "lowtide-holdings-1";
  const fresh = () => ({ company: "", money: 60, day: 1, up: { bag: 0, hook: 0, coat: 0, stall: 0 }, ledger: {}, stock: [], talk: {}, market: null, privateDay: 0, lastDive: "", muted: false, paper: null });
  let meta = (() => { try { return Object.assign(fresh(), JSON.parse(localStorage.getItem(KEY)) || {}); } catch (_) { return fresh(); } })();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(meta)); } catch (_) {} };
  let sample = null;
  (window.claude && window.claude.use ? window.claude.use("sample") : Promise.resolve(null)).then((f) => { sample = f; }).catch(() => {});

  // Sound: tiny synthesized blips, started by the first click.
  let ac = null;
  function tone(f1, f2, dur, type = "square", vol = 0.06) { const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + dur + 0.02); }
  function noise(dur, vol = 0.05, hp = 800) { const n = Math.floor(ac.sampleRate * dur), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n); const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); f.type = "highpass"; f.frequency.value = hp; g.gain.value = vol; s.buffer = b; s.connect(f).connect(g).connect(ac.destination); s.start(); }
  window.SFX = (n) => {
    if (!ac || meta.muted) return;
    try { ({ swing: () => noise(0.07, 0.05, 2500), hit: () => tone(260, 110, 0.08), hurt: () => tone(160, 50, 0.22, "sine", 0.12), dash: () => noise(0.09, 0.04, 400), pick: () => { tone(660, 660, 0.06, "triangle"); setTimeout(() => tone(990, 990, 0.08, "triangle"), 60); }, chest: () => [523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, f, 0.1, "triangle", 0.07), i * 70)), pop: () => tone(300, 700, 0.09, "triangle"), lock: () => tone(110, 90, 0.16), clear: () => [392, 523].forEach((f, i) => setTimeout(() => tone(f, f, 0.12, "triangle"), i * 90)), snap: () => tone(500, 200, 0.05), caw: () => tone(900, 500, 0.12, "sawtooth", 0.03), puff: () => noise(0.12, 0.03, 300), out: () => tone(523, 784, 0.25, "sine", 0.08) }[n] || (() => {}))(); } catch (_) {}
  };
  const audioOn = () => { try { if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === "suspended") ac.resume(); } catch (_) {} };
  window.addEventListener("keydown", (e) => { if (e.code === "KeyM" && !(e.target.closest && e.target.closest("input"))) { meta.muted = !meta.muted; save(); } });

  function purse() { $("money").textContent = meta.money; $("day").textContent = meta.day; $("where").textContent = (meta.company ? meta.company + " · " : "") + "Saltmarsh Bay, 1979"; $("stockCount").textContent = meta.stock.length; }
  function modal(card) { const m = $("modal"); m.innerHTML = ""; m.append(card); m.hidden = false; const b = card.querySelector("input, button:not([disabled])"); if (b) b.focus(); }
  function closeModal() { const m = $("modal"); m.hidden = true; m.innerHTML = ""; if (document.activeElement) document.activeElement.blur(); }
  const button = (text, cls, fn) => { const b = el("button", text, cls || "btn"); b.type = "button"; b.onclick = fn; return b; };
  const show = (id) => ["village", "dive", "shop"].forEach((s) => { $(s).hidden = s !== id; });

  function title() {
    show(null);
    const card = el("div", null, "card");
    card.append(el("h2", "LOW TIDE HOLDINGS"),
      el("p", "Twelve summers ago something stopped on Saltmarsh Bay's seafront for one night. The old funfair has been wrong ever since, and full of trippings: strange things worth real money."),
      el("p", "Run a digging company. By day, work the village and play the Corn Exchange. By night, go into the Fair yourself."));
    if (meta.company) {
      card.append(el("p", `${meta.company} · day ${meta.day} · £${meta.money}`, "dim"));
      card.append(el("div", null, "row")); card.lastChild.append(button("Carry on", "btn pink", () => { audioOn(); closeModal(); morning(true); }), button("Start a new company", "btn ghost", () => { meta = fresh(); save(); purse(); title(); }));
      return modal(card);
    }
    const inp = el("input", null, "field"); inp.id = "companyName"; inp.maxLength = 32; inp.value = "Hightower & Daughters"; inp.setAttribute("aria-label", "Company name");
    const sug = el("div", null, "row"); ["Hightower & Daughters", "Saltmarsh Recovery Co.", "Low Water Ltd."].forEach((n) => sug.append(button(n, "btn small ghost", () => { inp.value = n; })));
    card.append(el("p", "Name your company:"), inp, sug, el("p", "WASD or arrows to walk · E to enter or talk · in the Fair: J or click to swing, Space to dash, Tab for your bag · M mutes", "dim"));
    card.append(button("Register the company", "btn pink", () => { audioOn(); meta.company = inp.value.trim().slice(0, 32) || "Hightower & Daughters"; save(); purse(); closeModal(); morning(false); }));
    modal(card);
  }

  async function morning(resume) {
    if (!meta.market) { meta.market = window.MARKET.init(Math.random); window.MARKET.newDay(meta.market, Math.random); meta.paper = null; }
    else if (!resume) { window.MARKET.newDay(meta.market, Math.random); meta.paper = null; }
    save(); purse();
    const paper = el("div", null, "gazette");
    paper.append(el("div", null, "mast")); paper.firstChild.append(el("span", "The Saltmarsh Gazette"), el("span", `Day ${meta.day} · 2p`));
    const h = el("h3", window.MARKET.byId(meta.market.today).head), body = el("p", "Hot off the press…");
    paper.append(h, body); modal(paper);
    if (!meta.paper) { meta.paper = await window.MARKET.gazette(meta, sample); save(); }
    h.textContent = meta.paper.head; body.textContent = meta.paper.body;
    const mv = el("div", null, "movers"); if (meta.paper.up.length) mv.append(el("span", "Up: " + meta.paper.up.join(", "))); if (meta.paper.down.length) mv.append(el("span", "Down: " + meta.paper.down.join(", "))); if (mv.childNodes.length) paper.append(mv);
    paper.append(button("Out into the square", "btn", () => { closeModal(); village(); }));
  }

  function village() {
    show("village"); purse();
    const nl = $("newsLine"); nl.innerHTML = ""; nl.append(el("small", "Gazette"), el("span", meta.paper ? meta.paper.head : window.MARKET.byId(meta.market.today).head));
    window.VILLAGE.start({ onVisit: visit });
  }
  const back = () => { closeModal(); purse(); window.VILLAGE.resume(); };
  function visit(t) {
    const card = el("div", null, "card");
    if (t.kind === "person") { const per = W.PEOPLE.find((p) => p.id === t.id); window.VILLAGE.talk(card, per, { meta, sample, faceFn: window.SHOP.drawFace, onClose: () => { save(); back(); } }); return modal(card); }
    if (t.id === "exchange") { card.classList.add("wide"); const host = el("div"); host.style.display = "grid"; host.style.gap = "10px"; card.append(host, button("Back to the square", "btn", back)); window.MARKET.exchange(meta, host, () => { save(); purse(); }); return modal(card); }
    if (t.id === "office") return office(card);
    if (t.id === "gate") {
      card.append(el("h2", "THE PIER GATE"), el("p", "Low tide tonight. Go into the Fair? You can only do it once a day, and the day ends when you come back."));
      card.append(el("div", null, "row")); card.lastChild.append(button("Go in", "btn pink", () => { closeModal(); night(); }), button("Not yet", "btn ghost", back));
      return modal(card);
    }
    const blurbs = {
      pub: ["THE DROWNED GULL", "Gleaners drink here. The hiring board is empty for now; crews are coming soon.", "tom", "Talk to Old Tom"],
      gazette: ["THE GAZETTE", "The press is still warm. Today's front page is pinned in the window.", null, null],
      rival: ["CORMORANT SALVAGE", "A receptionist smiles without warmth. Mrs. Cormorant is out on the square.", "vera", "Find Vera"],
      institute: ["THE INSTITUTE", "Corridors of humming crates. Dr. Okafor is out front, taking the air.", "okafor", "Talk to Dr. Okafor"],
    }[t.id];
    card.append(el("h2", blurbs[0]), el("p", blurbs[1]));
    if (t.id === "gazette" && meta.paper) card.append(el("p", `“${meta.paper.head}” ${meta.paper.body}`, "dim"));
    const row = el("div", null, "row");
    if (blurbs[2]) row.append(button(blurbs[3], "btn", () => visit({ kind: "person", id: blurbs[2] })));
    row.append(button("Back to the square", blurbs[2] ? "btn ghost" : "btn", back)); card.append(row);
    modal(card);
  }
  function office(card) {
    const draw = () => {
      card.innerHTML = "";
      card.append(el("h2", "YOUR OFFICE"), el("p", `${meta.company}. In the tin: £${meta.money}.`));
      const counts = {}; meta.stock.forEach((s) => { counts[s.key] = (counts[s.key] || 0) + 1; });
      const ware = el("div", null, "row");
      Object.keys(counts).forEach((k) => { const t = el("span", null, "row"); t.append(G.iconCanvas(k, 26), el("span", `${G.ITEMS[k].name} ×${counts[k]}`)); ware.append(t); });
      card.append(el("p", "Warehouse", "dim"), meta.stock.length ? ware : el("p", "Empty. The Fair is through the pier gate.", "dim"));
      const done = meta.privateDay === meta.day;
      const inv = button(done ? "Private buyers came today" : "Invite private buyers", "btn pink", () => { closeModal(); meta.privateDay = meta.day; save(); privateSale(); });
      inv.disabled = done || !meta.stock.length; card.append(el("p", "Private buyers haggle face to face. Watch their faces, talk your wares up.", "dim"), inv);
      card.append(el("p", "Company improvements", "dim"));
      for (const u of G.UPGRADES) {
        const lvl = meta.up[u.id], row = el("div", null, "upg"), txt = el("div");
        txt.append(el("strong", `${u.name}${lvl ? ` (${lvl}/${u.max})` : ""}`), el("div", u.id === "stall" ? "Private buyers see one more item." : u.text, "dim"));
        const b = button(lvl >= u.max ? "Maxed" : `£${u.cost}`, "btn small ghost", () => { meta.money -= u.cost; meta.up[u.id] += 1; save(); purse(); window.SFX("chest"); draw(); });
        b.disabled = lvl >= u.max || meta.money < u.cost; row.append(txt, b); card.append(row);
      }
      card.append(button("Back to the square", "btn", back));
    };
    draw(); modal(card);
  }
  function privateSale() {
    window.VILLAGE.stop(); show("shop");
    window.SHOP.start({ wares: meta.stock, tables: R.tables + meta.up.stall, customers: 4, ledger: meta.ledger, day: meta.day,
      onSale: (p) => { meta.money += p; save(); purse(); },
      onEnd: (unsold) => { meta.stock = unsold.map(({ key, salted }) => ({ key, salted })); save(); village(); } });
  }

  function night() {
    window.VILLAGE.stop(); show("dive"); purse();
    window.DIVE.start({ night: meta.day, hearts: R.hearts + meta.up.coat, dmg: 1 + meta.up.hook, cols: R.bagCols, rows: R.bagRows + meta.up.bag, onHud: hud, onEnd: results, onBag: bagScreen, onLifeboat: lifeboat });
  }
  function hud(S) {
    if (!S) return;
    $("hearts").textContent = "♥".repeat(Math.max(0, S.p.hp)) + "♡".repeat(Math.max(0, S.p.max - Math.max(0, S.p.hp)));
    const left = Math.max(0, Math.ceil((1 - S.tide) * R.tideSeconds));
    $("tideNote").textContent = `sea comes in, ${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;
    $("tideBar").style.width = Math.min(100, S.tide * 100) + "%"; $("gauge").classList.toggle("warn", S.tide > 0.8);
    $("bagCount").textContent = `${S.bag.filter(Boolean).length}/${S.bag.length}`;
  }
  $("bagBtn").onclick = () => bagScreen(); $("outBtn").onclick = () => lifeboat();
  function bagScreen() {
    const S = window.DIVE.S; if (!S || S.over) return;
    window.DIVE.pause(true); let pick = -1;
    const card = el("div", null, "card"), info = el("p", "Tap an item, then another pocket to swap them.", "dim");
    const draw = () => {
      card.innerHTML = "";
      card.append(el("h2", "YOUR BAG"), el("p", "Top row is your safe pocket: if you go down, the lifeboat crew saves what's in it.", "legend"), el("p", "Rusty Key ruins the item to its right when you get home. Backwards Shell salts its neighbours: they sell for 25% more.", "legend"));
      const grid = el("div", null, "bag");
      for (let r = 0; r < S.rows; r++) { const row = el("div", null, "bagrow"); for (let c = 0; c < S.cols; c++) { const i = r * S.cols + c, key = S.bag[i], b = el("button", null, "slot" + (key ? " full" : "") + (r === 0 ? " keep" : "") + (i === pick ? " pick" : "")); b.type = "button"; b.setAttribute("aria-label", key ? G.ITEMS[key].name : "Empty pocket"); if (key) { b.append(G.iconCanvas(key, 40)); if (G.ITEMS[key].trait) b.append(el("span", G.ITEMS[key].trait, "tag")); } b.onclick = () => { if (pick < 0) { if (key) { pick = i; info.textContent = `${G.ITEMS[key].name}: ${G.ITEMS[key].note}`; } } else { window.DIVE.swap(pick, i); pick = -1; info.textContent = "Swapped."; } draw(); }; row.append(b); } grid.append(row); }
      card.append(grid, info);
      const row = el("div", null, "row"), drop = button("Drop it here", "btn ghost", () => { if (pick >= 0) { window.DIVE.drop(pick); pick = -1; info.textContent = "Dropped."; draw(); } }); drop.disabled = pick < 0;
      row.append(button("Back to the Fair", "btn", close), drop); card.append(row);
    };
    const close = () => { window.removeEventListener("keydown", keyClose); closeModal(); window.DIVE.pause(false); };
    const keyClose = (e) => { if (e.code === "Tab" || e.code === "Escape") { e.preventDefault(); close(); } };
    setTimeout(() => window.addEventListener("keydown", keyClose), 0); draw(); modal(card);
  }
  function lifeboat() {
    const S = window.DIVE.S; if (!S || S.over) return; window.DIVE.pause(true);
    const card = el("div", null, "card"), row = el("div", null, "row");
    card.append(el("h2", "SIGNAL THE LIFEBOAT?"), el("p", `The crew pulls you out with everything you're carrying, for £${R.lifeboatFee}.`), row);
    row.append(button(`Signal (£${R.lifeboatFee})`, "btn pink", () => { closeModal(); window.DIVE.pause(false); window.DIVE.end("lifeboat"); }), button("Keep going", "btn ghost", () => { closeModal(); window.DIVE.pause(false); }));
    modal(card);
  }
  function results(res) {
    const { kind, bag, cols } = res, ruined = new Set(), salted = new Set();
    bag.forEach((k, i) => { if (k === "key" && (i % cols) < cols - 1 && bag[i + 1]) ruined.add(i + 1); });
    bag.forEach((k, i) => { if (k !== "shell") return; [i - cols, i + cols, (i % cols) ? i - 1 : -1, (i % cols) < cols - 1 ? i + 1 : -1].forEach((j) => { if (j >= 0 && j < bag.length && bag[j]) salted.add(j); }); });
    const found = [], lost = [];
    bag.forEach((k, i) => { if (!k) return; if (ruined.has(i)) lost.push(G.ITEMS[k].name); else found.push({ key: k, salted: salted.has(i) && k !== "shell" }); });
    meta.stock.push(...found);
    if (kind === "lifeboat") meta.money = Math.max(0, meta.money - R.lifeboatFee);
    meta.lastDive = kind === "dead" ? "half-drowned, with only a pocketful" : kind === "swept" ? "soaked to the skin" : found.length ? `with ${found.length} trippings` : "empty-handed";
    meta.day += 1; save(); purse(); show(null);
    const card = el("div", null, "card");
    card.append(el("h2", { out: "SAFE OUT", lifeboat: "PULLED OUT", dead: "WASHED UP", swept: "THE SEA CAME IN" }[kind]),
      el("p", { out: "You climb back over the gate, pockets clinking.", lifeboat: `The lifeboat crew hauls you aboard. £${R.lifeboatFee} for their trouble.`, dead: "You went down in the dark. The lifeboat crew found you at dawn, and only your safe pocket.", swept: "The tide caught you. Half your bag went with it." }[kind]));
    const list = el("div", null, "row"); found.forEach((w) => { const t = el("span", null, "row"); t.append(G.iconCanvas(w.key, 28), el("span", G.ITEMS[w.key].name + (w.salted ? " (salted)" : ""))); list.append(t); });
    card.append(found.length ? list : el("p", "Nothing to show for it.", "dim"));
    if (lost.length) card.append(el("p", `Rust got into: ${lost.join(", ")}.`, "dim"));
    card.append(el("p", "It all goes in the warehouse. Sell at the Corn Exchange, or hold out for a better price.", "dim"), button("Sleep till morning", "btn pink", () => { closeModal(); morning(false); }));
    modal(card);
  }

  const hot = window.claude && window.claude.hot;
  if (hot && hot.snapshot) hot.snapshot(() => ({ meta }));
  const start = (data) => { if (data && data.meta) meta = Object.assign(fresh(), data.meta); purse(); title(); };
  if (hot && hot.ready) hot.ready(start); else start(hot && hot.data ? hot.data : {});
})();
