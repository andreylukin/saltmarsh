import "./market.js";
import { unpackBag } from "./bag-rules.js";
import { createFairAudio } from "./fair-audio.js";
import { createTideClock } from "./tide-clock.js";
import { createDiveHud } from "./dive-hud.js";
import { normalizeCharacter } from "./character.js";
import { DEFAULT_COAST_SEED } from "./coast-gen.js";
import { createCoastHouse } from "./coast-house.js";
// Low Tide Holdings: morning paper, the village by day, the Fair by night. Save data, pop-ups and sound live here.
(function () {
  const G = window.GAME, R = G.RULES, W = window.WORLD;
  const flags = new URLSearchParams(location.search);
  const coastMode = flags.has("coast");
  const generatedCoast = coastMode && flags.has("gen");
  const seedParam = flags.get("seed");
  const parsedSeed = seedParam && /^-?\d+$/.test(seedParam) ? Number(seedParam) : NaN;
  const coastSeed = Number.isSafeInteger(parsedSeed) ? parsedSeed : DEFAULT_COAST_SEED;
  const $ = (id) => document.getElementById(id);
  const fullscreen = $("fullscreen");
  if (document.fullscreenEnabled) {
    fullscreen.hidden = false;
    fullscreen.onclick = async () => {
      try { if (document.fullscreenElement) await document.exitFullscreen(); else await document.documentElement.requestFullscreen(); }
      catch (error) { console.warn("Fullscreen unavailable", error); }
    };
    document.addEventListener("fullscreenchange", () => { fullscreen.textContent = document.fullscreenElement ? "Exit full screen" : "Full screen"; });
  }
  const tideClock = createTideClock($("tideClock"));
  const diveHud = createDiveHud($("diveHud"), G.ITEMS);
  const el = (tag, text, cls) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; };
  const KEY = "lowtide-holdings-2", OLD_KEY = "lowtide-holdings-1";
  const fresh = () => ({ v: 2, company: "", character: normalizeCharacter(), money: 60, day: 1, up: { bag: 0, hook: 0, coat: 0, stall: 0 }, ledger: {}, stock: [], talk: {}, market: null, privateDay: 0, lastDive: "", muted: false, paper: null });
  let migrationWriteFailed = false, unreadableV2 = false, storageReadFailed = false;
  let meta = (() => {
    try {
      let saved, old;
      try { saved = localStorage.getItem(KEY); old = saved === null ? localStorage.getItem(OLD_KEY) : null; }
      catch (_) { storageReadFailed = true; return fresh(); }
      const data = saved ?? old;
      let parsed = {};
      if (data !== null) {
        try { parsed = JSON.parse(data); }
        catch (error) { if (saved !== null) { unreadableV2 = true; return fresh(); } throw error; }
      }
      const result = Object.assign(fresh(), parsed, { v: 2 });
      if (old !== null) { try { localStorage.setItem(KEY, JSON.stringify(result)); } catch (_) { migrationWriteFailed = true; } }
      return result;
    } catch (_) { return fresh(); }
  })();
  const readOnly = unreadableV2 || storageReadFailed;
  const saveNotice = el("div"), saveMessage = el("span", storageReadFailed ? "Saved progress could not be read. This session is read-only; check browser storage and reload before saving." : unreadableV2 ? "The existing save could not be read and has not been changed. This session is read-only; progress cannot be saved until the save is recovered and the page is reloaded." : "Progress could not be saved. Keep this tab open and retry to avoid losing changes."), saveRetry = el("button", "Retry saving progress", "btn small");
  saveNotice.setAttribute("role", "status"); saveNotice.setAttribute("aria-live", "polite");
  Object.assign(saveNotice.style, { position: "fixed", top: "8px", right: "8px", zIndex: "30", maxWidth: "320px", padding: "10px", background: "#251b20", color: "#fff", border: "1px solid #e6a9ae" });
  saveRetry.type = "button"; saveRetry.disabled = readOnly; saveNotice.append(saveMessage, saveRetry); saveNotice.hidden = !migrationWriteFailed && !readOnly; document.body.append(saveNotice);
  let resultSaveRecovered = null;
  const save = () => { if (readOnly) { saveNotice.hidden = false; return false; } try { localStorage.setItem(KEY, JSON.stringify(meta)); saveNotice.hidden = true; if (resultSaveRecovered) { resultSaveRecovered(); resultSaveRecovered = null; } return true; } catch (_) { saveNotice.hidden = false; return false; } };
  saveRetry.onclick = () => save();
  const validTomFairTalk = (value) => value && typeof value === "object" && ["open", "private"].includes(value.choice) && Number.isInteger(value.day) && value.day > 0;
  function saveTomFairTalk(choice) {
    if (validTomFairTalk(meta.tomFairTalk) || !["open", "private"].includes(choice) || !Number.isInteger(meta.day) || meta.day < 1) return false;
    const hadField = Object.prototype.hasOwnProperty.call(meta, "tomFairTalk"), previous = meta.tomFairTalk;
    meta.tomFairTalk = { choice, day: meta.day };
    if (save()) return true;
    if (hadField) meta.tomFairTalk = previous; else delete meta.tomFairTalk; return false;
  }
  function saveTomVoucher(choice) {
    if (!["available", "declined"].includes(choice) || ["available", "declined", "spent"].includes(meta.tomVoucher) || !validTomFairTalk(meta.tomFairTalk) || !Number.isInteger(meta.day) || meta.day <= meta.tomFairTalk.day) return false;
    const hadField = Object.prototype.hasOwnProperty.call(meta, "tomVoucher"), previous = meta.tomVoucher;
    meta.tomVoucher = choice;
    if (save()) return true;
    if (hadField) meta.tomVoucher = previous; else delete meta.tomVoucher; return false;
  }
  let sample = null;
  (window.claude && window.claude.use ? window.claude.use("sample") : Promise.resolve(null)).then((f) => { sample = f; }).catch(() => {});

  // Sound: tiny synthesized blips, started by the first click.
  let ac = null, fairAudio = null;
  function tone(f1, f2, dur, type = "square", vol = 0.06) { const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + dur + 0.02); }
  function noise(dur, vol = 0.05, hp = 800) { const n = Math.floor(ac.sampleRate * dur), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n); const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); f.type = "highpass"; f.frequency.value = hp; g.gain.value = vol; s.buffer = b; s.connect(f).connect(g).connect(ac.destination); s.start(); }
  window.SFX = (n) => {
    if (!ac || meta.muted) return;
    if (n === "brake") { tone(600, 180, 0.16, "square", 0.06); return; }
    try { ({ swing: () => noise(0.07, 0.05, 2500), hit: () => tone(260, 110, 0.08), hurt: () => tone(160, 50, 0.22, "sine", 0.12), dash: () => noise(0.09, 0.04, 400), charge1: () => tone(440, 660, 0.12, "triangle"), charge2: () => tone(660, 990, 0.18, "triangle"), crabStep: () => tone(850, 650, 0.045, "square", 0.035), pick: () => { tone(660, 660, 0.06, "triangle"); setTimeout(() => tone(990, 990, 0.08, "triangle"), 60); }, chest: () => [523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, f, 0.1, "triangle", 0.07), i * 70)), pop: () => tone(300, 700, 0.09, "triangle"), lock: () => tone(110, 90, 0.16), clear: () => [392, 523].forEach((f, i) => setTimeout(() => tone(f, f, 0.12, "triangle"), i * 90)), snap: () => tone(500, 200, 0.05), caw: () => tone(900, 500, 0.12, "sawtooth", 0.03), puff: () => noise(0.12, 0.03, 300), out: () => tone(523, 784, 0.25, "sine", 0.08) }[n] || (() => {}))(); } catch (_) {}
  };
  const audioOn = () => { try { if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === "suspended") ac.resume(); } catch (_) {} };
  window.addEventListener("keydown", (e) => { if (e.code === "KeyM" && !(e.target.closest && e.target.closest("input"))) { meta.muted = !meta.muted; if (fairAudio) fairAudio.setMuted(meta.muted); save(); } });

  function purse() { $("money").textContent = meta.money; $("day").textContent = meta.day; $("where").textContent = (meta.company ? meta.company + " · " : "") + "Saltmarsh Bay, 1979"; $("stockCount").textContent = meta.stock.length; }
  function modal(card) { const m = $("modal"); m.innerHTML = ""; m.append(card); m.hidden = false; const b = card.querySelector("input, button:not([disabled])"); if (b) b.focus(); }
  function closeModal() { const m = $("modal"); m.hidden = true; m.innerHTML = ""; if (document.activeElement) document.activeElement.blur(); }
  const button = (text, cls, fn) => { const b = el("button", text, cls || "btn"); b.type = "button"; b.onclick = fn; return b; };
  const show = (id) => ["village", "dive", "shop"].forEach((s) => { $(s).hidden = s !== id; });

  function characterCreator(returnTo) {
    const current = normalizeCharacter(meta.character), card = el("div", null, "card");
    card.append(el("h2", "YOUR GLEANER"), el("p", "Choose who goes into the Fair. Your background changes what you can discuss with Old Tom."));
    const canvas = el("canvas"); canvas.width = canvas.height = 220; canvas.setAttribute("aria-label", "Character appearance preview"); canvas.style.cssText = "width:220px;height:220px;max-width:100%;justify-self:center;background:#111c2d"; card.append(canvas);
    const field = (label, control) => { const wrapper = el("label", label); wrapper.style.display = "grid"; wrapper.style.gap = "4px"; wrapper.append(control); card.append(wrapper); };
    const name = el("input", null, "field"); name.maxLength = 28; name.value = current.name; name.placeholder = "Your name"; field("Name", name);
    const select = (label, values, selected) => { const s = el("select", null, "field"); values.forEach(([value, text]) => { const option = el("option", text); option.value = value; s.append(option); }); s.value = selected; field(label, s); return s; };
    const appearance = select("Appearance", [["hooded", "Hooded gleaner"], ["bareheaded", "Bareheaded gleaner"]], current.appearance);
    const background = select("Background", [["unspecified", "Prefer not to say"], ["local", "Saltmarsh local"], ["newcomer", "New arrival"]], current.background);
    const status = el("p", "Loading character preview…", "dim"); card.append(status);
    let preview, closed = false;
    const update = () => preview?.setAppearance(appearance.value).then(() => { if (!closed) status.textContent = ""; }).catch(() => { if (!closed) status.textContent = "Preview unavailable; your choice will still be saved."; });
    appearance.onchange = update;
    import("./character-preview.js").then(({ createCharacterPreview }) => { if (closed) return; preview = createCharacterPreview(canvas); update(); }).catch(() => { if (!closed) status.textContent = "Preview unavailable; your choice will still be saved."; });
    const finish = (commit) => { closed = true; preview?.dispose(); if (commit) { meta.character = normalizeCharacter({ name: name.value, appearance: appearance.value, background: background.value }); save(); } returnTo(); };
    const actions = el("div", null, "row"); actions.append(button("Save character", "btn pink", () => finish(true)), button("Cancel", "btn ghost", () => finish(false))); card.append(actions); modal(card);
  }

  function title(companyDraft) {
    show(null);
    const card = el("div", null, "card");
    card.append(el("h2", "LOW TIDE HOLDINGS"));
    if (coastMode) card.append(el("p", "For five years, strange visitor fragments have washed ashore. Nobody saw the visitors arrive or knows why the finds keep returning."), el("p", "Scavenge the dangerous coast, study your finds with your team, and sell to dockside buyers."));
    else card.append(el("p", "Twelve summers ago something stopped on Saltmarsh Bay's seafront for one night. The old funfair has been wrong ever since, and full of trippings: strange things worth real money."), el("p", "Run a digging company. By day, work the village and play the Corn Exchange. By night, go into the Fair yourself."));
    const params = new URLSearchParams(location.search);
    if (coastMode) {
      card.append(el("p", "Coast prototype: find the maintenance pass, open the gate, collect the artifact in the gas and return to shore. G toggles your mask.", "dim"));
      card.append(button("Play coastal expedition", "btn pink", () => { audioOn(); if (!meta.company) meta.company = "Saltmarsh Recovery Co."; closeModal(); night(); }));
      card.append(button("Visit team house", "btn ghost", () => { audioOn(); if (!meta.company) meta.company = "Saltmarsh Recovery Co."; coastHouse(); }));
    }
    if (params.has("adult") && !params.has("2d")) card.append(el("p", "Experimental adult model in the Fair. Oilskin is unfinished; appearance choices and preview apply to the standard character only.", "dim"));
    if (meta.company) {
      card.append(el("p", `${meta.company} · day ${meta.day} · £${meta.money}`, "dim"));
      if (normalizeCharacter(meta.character).name) card.append(el("p", `Gleaner: ${normalizeCharacter(meta.character).name}`, "dim"));
      card.append(el("div", null, "row")); card.lastChild.append(button("Carry on", "btn pink", () => { audioOn(); closeModal(); morning(true); }), button("Customize character", "btn ghost", () => characterCreator(title)), button("Start a new company", "btn ghost", () => { meta = fresh(); save(); purse(); title(); }));
      return modal(card);
    }
    const inp = el("input", null, "field"); inp.id = "companyName"; inp.maxLength = 32; inp.value = companyDraft ?? "Hightower & Daughters"; inp.setAttribute("aria-label", "Company name");
    const sug = el("div", null, "row"); ["Hightower & Daughters", "Saltmarsh Recovery Co.", "Low Water Ltd."].forEach((n) => sug.append(button(n, "btn small ghost", () => { inp.value = n; })));
    card.append(el("p", "Name your company:"), inp, sug, el("p", "WASD or arrows to walk · E to enter or talk · in the Fair: J or click to swing, Space to dash, Tab for your bag · M mutes", "dim"));
    card.append(button("Customize character", "btn ghost", () => characterCreator(() => title(inp.value))), button("Register the company", "btn pink", () => { audioOn(); meta.company = inp.value.trim().slice(0, 32) || "Hightower & Daughters"; save(); purse(); closeModal(); morning(false); }));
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
    if (t.kind === "person") { const per = W.PEOPLE.find((p) => p.id === t.id); window.VILLAGE.talk(card, per, { meta, sample, faceFn: window.SHOP.drawFace, onTomFairTalk: saveTomFairTalk, onTomVoucher: saveTomVoucher, onClose: () => { save(); back(); } }); return modal(card); }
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
  async function privateSale() {
    window.VILLAGE.stop(); show("shop");
    const legacy = () => {
      const original = meta.stock.slice();
      window.SHOP.start({ wares: original, tables: R.tables + meta.up.stall, customers: 4, ledger: meta.ledger, day: meta.day,
        onSale: (p, wareId) => { const index = meta.stock.indexOf(original[wareId]); if (index < 0) return; meta.stock.splice(index, 1); meta.money += p; save(); purse(); },
        onEnd: (unsold) => { meta.stock = unsold.map(({ key, salted }) => ({ key, salted })); save(); village(); } });
    };
    if (new URLSearchParams(location.search).has("2d")) return legacy();
    const original = meta.stock.slice();
    try {
      const { startShop3d } = await import("./shop3d.js");
      await startShop3d($("shop"), G, { wares: original, ledger: meta.ledger, day: meta.day,
        onSale: (price, wareId) => { const index = meta.stock.indexOf(original[wareId]); if (index >= 0) meta.stock.splice(index, 1); meta.money += price; save(); purse(); },
        onLedger: (ledger) => { meta.ledger = ledger; save(); },
        onEnd: (unsold) => { meta.stock = unsold; save(); village(); },
      });
    } catch (error) { console.warn("3D shop unavailable; using the original shop.", error); legacy(); }
  }

  let houseView = null;
  function leaveHouse() { if (houseView) { houseView.dispose(); houseView = null; } }
  function night() {
    leaveHouse();
    window.VILLAGE.stop(); show("dive"); purse();
    if (ac) { fairAudio = createFairAudio(ac); fairAudio.setMuted(meta.muted); }
    window.DIVE.start({ coast: coastMode, coastSeed: generatedCoast ? coastSeed : undefined, coastUpgrade: !generatedCoast && meta.coastUpgrade === true, character: normalizeCharacter(meta.character), maintenancePass: !generatedCoast && meta.maintenancePass === true, discoveredRooms: generatedCoast ? undefined : meta.discoveredRooms, night: meta.day, hearts: R.hearts + meta.up.coat, dmg: 1 + meta.up.hook, cols: R.bagCols, rows: R.bagRows + meta.up.bag, onHud: hud, onEnd: results, onBag: bagScreen, onLifeboat: lifeboat });
  }
  function coastHouse() {
    closeModal(); show("village"); purse();
    if (houseView) { houseView.resume(); return; }
    try {
      houseView = createCoastHouse($("village"), (station) => {
        if (station === "exit") { night(); return; }
        coastHouseMenu(station);
      });
    } catch (error) {
      console.warn("House view unavailable; using menu.", error);
      show(null); coastHouseMenu("all");
    }
  }
  function coastHouseMenu(station = "all") {
    houseView?.pause(); purse();
    const fragments = Number.isSafeInteger(meta.coastFragments) && meta.coastFragments > 0 ? meta.coastFragments : 0;
    const card = el("div", null, "card");
    card.append(el("h2", station === "research" ? "RESEARCH TABLE" : station === "market" ? "DOCKSIDE BUYER" : "THE TEAM HOUSE"), el("p", `Visitor fragments: ${fragments} · Funds: £${meta.money}`));
    if (generatedCoast) card.append(el("p", "Bring a fragment back to sell at the dock."));
    else if (meta.coastSignalSecured) card.append(el("p", "The signal fragment is safe. The team has a new mystery to study."));
    else if (meta.coastUpgrade) card.append(el("p", "The signal key is ready. Return to the relay and open its east service door."));
    else if (meta.coastResearch) card.append(el("p", "The team has cataloged the fragment and designed a signal key for the relay's east service door."));
    else card.append(el("p", "Bring a visitor fragment home. The team can study it, or you can sell it to a dockside buyer."));

    if (!generatedCoast && station !== "market" && fragments > 0 && !meta.coastResearch) card.append(button("Research a fragment", "btn", () => { meta.coastFragments = fragments - 1; meta.coastResearch = true; save(); coastHouseMenu(station); }));
    if (station !== "research" && fragments > 0) {
      card.append(el("p", "Dockside offers", "dim"));
      for (const [buyer, price] of [["Local trader", 30], ["Equipment buyer", 40]]) {
        card.append(button(`Sell one to ${buyer} · £${price}`, "btn ghost", () => { meta.coastFragments = fragments - 1; meta.money += price; save(); coastHouseMenu(station); }));
      }
    }
    if (!generatedCoast && station !== "market" && meta.coastResearch && !meta.coastUpgrade) {
      const build = button("Build signal key · £20", "btn", () => { if (meta.money < 20) return; meta.money -= 20; meta.coastUpgrade = true; save(); coastHouseMenu(station); });
      build.disabled = meta.money < 20; card.append(build);
    }
    card.append(button("Begin expedition", "btn pink", () => { closeModal(); night(); }), button(houseView ? "Back to house" : "Back to title", "btn ghost", () => { if (houseView) { closeModal(); houseView.resume(); } else title(); }));
    modal(card);
  }
  function hud(S) {
    if (!S) return;
    if (fairAudio) fairAudio.update({ tide: S.tide, combat: S.enemies.length > 0, boss: S.enemies.some((e) => e.type === "boss"), paused: S.paused || !!S.over });
    diveHud.update({ hp: S.p.hp, maxHp: S.p.max, bag: S.bag, cols: S.cols, reducedMotion: S.settings.reducedMotion });
    tideClock.update({ tide: S.tide, speed: S.settings.tide, tideSeconds: R.tideSeconds, reducedMotion: S.settings.reducedMotion });
    const chargeText = S.p.charging ? (S.p.chargeTier === 2 ? "Heavy ready: full charge" : S.p.chargeTier === 1 ? "Heavy ready" : "Charging") : "";
    if (chargeNote.textContent !== chargeText) chargeNote.textContent = chargeText;
    if (S.coast) {
      const coast = S.coast;
      maskButton.textContent = `Mask ${coast.maskOn ? "ON" : "OFF"} · filter ${Math.ceil(coast.filter)}%`;
      maskButton.setAttribute("aria-pressed", String(coast.maskOn));
      const warning = coast.inGas ? (coast.maskOn && coast.filter > 0 ? "Gas: protected · " : "GAS: EXPOSED · ") : "";
      const objective = coast.signalFound ? "Signal fragment found: return to shore" : coast.hasUpgrade ? (coast.upgradeUsed ? "Find the signal fragment" : "Use the signal key at the relay") : coast.artifactFound ? "Artifact found: return to shore" : S.exploration.hasPass ? "Find the artifact beyond the gate" : "Find the maintenance pass";
      coastStatus.textContent = `${warning}${objective}`;
    }
  }
  $("bagBtn").onclick = () => bagScreen(); $("outBtn").onclick = () => lifeboat();
  const chargeNote = el("span", "", "loot"); chargeNote.setAttribute("role", "status"); $("diveHud").after(chargeNote);
  const coastStatus = el("span", "", "loot"); coastStatus.setAttribute("role", "status"); coastStatus.hidden = !coastMode; chargeNote.after(coastStatus);
  const maskButton = button("Mask OFF · filter 100%", "btn ghost", () => { window.DIVE.toggleMask(); maskButton.blur(); }); maskButton.hidden = !coastMode; maskButton.setAttribute("aria-label", "Toggle gas mask (G)"); maskButton.setAttribute("aria-pressed", "false"); $("outBtn").after(maskButton);
  const controlsButton = button("Controls", "btn ghost", () => {
    if (!window.DIVE.S || window.DIVE.S.over || !window.DIVE.input) return;
    window.DIVE.pause(true);
    const host = $("modal"); host.hidden = false;
    window.INPUT_SETTINGS.show(host, window.DIVE.input, () => { closeModal(); window.DIVE.pause(false); const canvas = $("cv"); canvas.tabIndex = -1; canvas.focus(); });
    host.querySelector("button").focus();
  });
  $("outBtn").after(controlsButton);
  function bagScreen() {
    const S = window.DIVE.S; if (!S || S.over) return;
    window.DIVE.pause(true); window.DIVE.input.setEnabled(false);
    const bagInput = window.INPUT.create(); let pick = -1, cursor = 0, frame = 0, direction = "", canClose = false;
    const card = el("div", null, "card"), info = el("p", "Tap an item, then another pocket to swap them.", "dim");
    const draw = () => {
      card.innerHTML = "";
      card.append(el("h2", "YOUR BAG"), el("p", "Top row is your safe pocket: if you go down, the lifeboat crew saves what's in it.", "legend"), el("p", "Rusty Key ruins the item to its right when you get home. Backwards Shell salts its neighbours: they sell for 25% more. Cold Kettle protects its neighbours from rust.", "legend"));
      const grid = el("div", null, "bag");
      for (let r = 0; r < S.rows; r++) { const row = el("div", null, "bagrow"); for (let c = 0; c < S.cols; c++) { const i = r * S.cols + c, key = S.bag[i], b = el("button", null, "slot" + (key ? " full" : "") + (r === 0 ? " keep" : "") + (i === pick ? " pick" : "")); b.type = "button"; b.setAttribute("aria-label", key ? G.ITEMS[key].name : "Empty pocket"); if (key) { b.append(G.iconCanvas(key, 40)); if (G.ITEMS[key].trait) b.append(el("span", G.ITEMS[key].trait, "tag")); } b.onfocus = () => { cursor = i; }; b.onclick = () => { cursor = i; if (pick < 0) { if (key) { pick = i; info.textContent = `${G.ITEMS[key].name}: ${G.ITEMS[key].note}`; } } else { window.DIVE.swap(pick, i); pick = -1; info.textContent = "Swapped."; } draw(); card.querySelectorAll(".slot")[cursor].focus(); }; row.append(b); } grid.append(row); }
      card.append(grid, info);
      const row = el("div", null, "row"), drop = button("Drop it here", "btn ghost", () => { if (pick >= 0) { window.DIVE.drop(pick); pick = -1; info.textContent = "Dropped."; draw(); } }); drop.disabled = pick < 0;
      row.append(button("Back to the Fair", "btn", close), drop); card.append(row);
    };
    const close = () => { cancelAnimationFrame(frame); bagInput.destroy(); window.DIVE.input.setEnabled(true); window.removeEventListener("keydown", keyClose); closeModal(); window.DIVE.pause(false); const canvas = $("cv"); canvas.tabIndex = -1; canvas.focus(); };
    const keyClose = (e) => { if (e.code === "Tab" || e.code === "Escape") { e.preventDefault(); close(); } };
    const tick = () => {
      const intent = bagInput.poll(), x = intent.move.x, y = intent.move.y;
      const next = Math.abs(x) > 0.5 ? (x > 0 ? "right" : "left") : Math.abs(y) > 0.5 ? (y > 0 ? "down" : "up") : "";
      if (next && next !== direction) {
        const col = cursor % S.cols, row = Math.floor(cursor / S.cols);
        if (next === "left" && col > 0) cursor--;
        if (next === "right" && col < S.cols - 1) cursor++;
        if (next === "up" && row > 0) cursor -= S.cols;
        if (next === "down" && row < S.rows - 1) cursor += S.cols;
        card.querySelectorAll(".slot")[cursor].focus();
      }
      direction = next;
      if (intent.pressed.interact) card.querySelectorAll(".slot")[cursor].click();
      if (!intent.held.bag) canClose = true;
      if (canClose && (intent.pressed.bag || intent.pressed.pause)) { close(); return; }
      frame = requestAnimationFrame(tick);
    };
    setTimeout(() => window.addEventListener("keydown", keyClose), 0); draw(); modal(card); frame = requestAnimationFrame(tick);
  }
  function lifeboat() {
    const S = window.DIVE.S; if (!S || S.over) return; window.DIVE.pause(true);
    const card = el("div", null, "card"), row = el("div", null, "row");
    const voucher = meta.tomVoucher === "available";
    const charge = Math.min(R.lifeboatFee, Math.max(0, meta.money));
    card.append(el("h2", "SIGNAL THE LIFEBOAT?"), el("p", voucher ? "The crew pulls you out with everything you're carrying. Tom's voucher covers this rescue." : `The crew pulls you out with everything you're carrying. The usual fare is £${R.lifeboatFee}; you'll pay £${charge}.`), row);
    row.append(button(voucher ? "Signal (use voucher)" : `Signal (£${charge})`, "btn pink", () => { closeModal(); window.DIVE.pause(false); window.DIVE.end("lifeboat"); }), button("Keep going", "btn ghost", () => { closeModal(); window.DIVE.pause(false); }));
    modal(card);
  }
  function results(res) {
    if (fairAudio) { fairAudio.dispose(); fairAudio = null; }
    const { kind, bag, cols } = res, { found, lost } = unpackBag(bag, cols, G.ITEMS);
    if (res.coast?.recovered) {
      meta.coastArtifacts = (Number.isSafeInteger(meta.coastArtifacts) && meta.coastArtifacts >= 0 ? meta.coastArtifacts : 0) + 1;
      meta.coastFragments = (Number.isSafeInteger(meta.coastFragments) && meta.coastFragments >= 0 ? meta.coastFragments : 0) + 1;
    }
    if (res.coast?.signalRecovered) meta.coastSignalSecured = true;
    if (!generatedCoast && Array.isArray(res.discoveredRooms)) meta.discoveredRooms = res.discoveredRooms;
    const newPass = !generatedCoast && res.exploration?.maintenancePass === true && meta.maintenancePass !== true;
    if (newPass) meta.maintenancePass = true;
    meta.stock.push(...found);
    const usedVoucher = kind === "lifeboat" && meta.tomVoucher === "available";
    const charge = kind === "lifeboat" && !usedVoucher ? Math.min(R.lifeboatFee, Math.max(0, meta.money)) : 0;
    if (usedVoucher) meta.tomVoucher = "spent";
    else if (kind === "lifeboat") meta.money = Math.max(0, meta.money - charge);
    meta.lastDive = kind === "dead" ? "half-drowned, with only a pocketful" : kind === "swept" ? "soaked to the skin" : found.length ? `with ${found.length} trippings` : "empty-handed";
    meta.day += 1; const saved = save(); purse(); show(null);
    const card = el("div", null, "card");
    card.append(el("h2", { out: "SAFE OUT", lifeboat: "PULLED OUT", dead: "WASHED UP", swept: "THE SEA CAME IN" }[kind]),
      el("p", { out: "You climb back over the gate, pockets clinking.", lifeboat: usedVoucher ? "The lifeboat crew hauls you aboard. Tom's voucher covered the fare." : `The lifeboat crew hauls you aboard. £${charge} for their trouble.`, dead: "You went down in the dark. The lifeboat crew found you at dawn, and only your safe pocket.", swept: "The tide caught you. Half your bag went with it." }[kind]));
    if (res.coast?.recovered) card.append(el("p", "Coast expedition complete: visitor artifact secured."));
    else if (res.coast?.lost) card.append(el("p", "The visitor artifact was lost. Return to find another."));
    else if (res.coast && !res.coast.signalRecovered && !res.coast.signalLost) card.append(el("p", "The visitor artifact is still on the coast."));
    if (res.coast?.signalRecovered) card.append(el("p", "The signal fragment is safe. The team can study it at home."));
    else if (res.coast?.signalLost) card.append(el("p", "The signal fragment was lost. Return to recover another."));
    if (newPass) card.append(el("p", "Maintenance pass secured. You can use it on future dives."));
    if (res.exploration?.passLost) card.append(el("p", "The maintenance pass was lost. Find it again on your next dive."));
    if (!saved) {
      const warning = el("p", `Your dive result${usedVoucher ? " and voucher use" : ""} could not be saved and may be lost if you reload.`, "dim"); warning.setAttribute("role", "alert");
      const retry = button("Retry save", "btn ghost", () => { if (!save()) warning.textContent = `Still unable to save your dive result${usedVoucher ? " and voucher use" : ""}. Please try again.`; });
      resultSaveRecovered = () => { warning.textContent = "Dive result saved."; retry.remove(); };
      card.append(warning, retry);
    }
    const list = el("div", null, "row"); found.forEach((w) => { const t = el("span", null, "row"); t.append(G.iconCanvas(w.key, 28), el("span", G.ITEMS[w.key].name + (w.salted ? " (salted)" : ""))); list.append(t); });
    card.append(found.length ? list : el("p", "Nothing to show for it.", "dim"));
    if (lost.length) card.append(el("p", `Rust got into: ${lost.join(", ")}.`, "dim"));
    if (res.coast) card.append(el("p", "Take your finds to the team house to research them or compare dockside offers.", "dim"), button("Return to team house", "btn pink", () => { resultSaveRecovered = null; coastHouse(); }));
    else card.append(el("p", "It all goes in the warehouse. Sell at the Corn Exchange, or hold out for a better price.", "dim"), button("Sleep till morning", "btn pink", () => { resultSaveRecovered = null; closeModal(); morning(false); }));
    modal(card);
  }

  const hot = window.claude && window.claude.hot;
  if (hot && hot.snapshot) hot.snapshot(() => ({ meta }));
  const start = (data) => { if (data && data.meta) meta = Object.assign(fresh(), data.meta); purse(); title(); };
  if (hot && hot.ready) hot.ready(start); else start(hot && hot.data ? hot.data : {});
})();
