// The day: price your finds, then customers come to the counter one by one. Code decides every price; Claude only voices them.
(function () {
  const G = window.GAME;
  const $ = (id) => document.getElementById(id);
  const el = (tag, text, cls) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; };
  const VERDICT = { delighted: "a steal", happy: "fair", hesitant: "pricey", angry: "too high" };
  let o = null, wares = [], queue = [], cur = null, sample = null, aiOff = false;
  const samplePromise = (window.claude && window.claude.use ? window.claude.use("sample") : Promise.resolve(null)).then((f) => { sample = f; if (!f) aiOff = true; return f; }).catch(() => { aiOff = true; return null; });

  function drawFace(canvas, per, mood) {
    const d = Math.min(2, window.devicePixelRatio || 1), W = 120; canvas.width = W * d; canvas.height = W * d;
    const c = canvas.getContext("2d"); c.scale(d, d);
    const disc = (x, y, r, f) => { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fillStyle = f; c.fill(); };
    c.fillStyle = mood === "angry" ? "#3a1f26" : mood === "delighted" ? "#1f3a2c" : "#1b2535"; c.fillRect(0, 0, W, W);
    c.fillStyle = per.coat; c.beginPath(); c.ellipse(60, 128, 50, 40, 0, 0, Math.PI * 2); c.fill();
    if (per.hat === "collar") { c.fillStyle = "#f4f1ea"; c.fillRect(52, 90, 16, 8); }
    if (per.hat === "mop" || per.hat === "bun" || per.hat === "hat" || per.hat === "specs" || per.hat === "sunhat") disc(60, 50, 31, per.hair);
    disc(60, 58, 27, per.skin);
    if (per.hat === "bun") disc(60, 22, 12, per.hair);
    if (per.hat === "mop") { c.fillStyle = per.hair; c.fillRect(31, 34, 58, 14); }
    if (per.hat === "cap") { c.fillStyle = "#4a4f57"; c.beginPath(); c.ellipse(60, 36, 30, 11, 0, Math.PI, 0); c.fill(); c.fillRect(30, 34, 52, 6); }
    if (per.hat === "hat" || per.hat === "sunhat") { c.fillStyle = per.hat === "sunhat" ? "#e8c45a" : "#5a2236"; c.beginPath(); c.ellipse(60, 34, 44, 9, 0, 0, Math.PI * 2); c.fill(); c.fillRect(40, 16, 40, 18); if (per.hat === "hat") disc(76, 26, 4, "#ff9fb8"); }
    if (per.hat === "tophat") { c.fillStyle = "#15171c"; c.fillRect(38, 30, 44, 6); c.fillRect(44, 4, 32, 28); }
    const brow = { delighted: -3, happy: -1, hesitant: 0, angry: 4, neutral: 0 }[mood] || 0;
    c.strokeStyle = "#1b1410"; c.lineWidth = 2.5; c.lineCap = "round";
    c.beginPath(); c.moveTo(44, 48 - brow * (mood === "angry" ? -0.6 : 1)); c.lineTo(54, 48 + (mood === "angry" ? 3 : mood === "hesitant" ? -2 : 0)); c.stroke();
    c.beginPath(); c.moveTo(66, 48 + (mood === "angry" ? 3 : 0)); c.lineTo(76, 48 - brow * (mood === "angry" ? -0.6 : 1)); c.stroke();
    disc(49, 56, 3, "#1b1410"); disc(71, 56, 3, "#1b1410");
    if (per.hat === "specs") { c.lineWidth = 2; c.beginPath(); c.arc(49, 56, 7, 0, Math.PI * 2); c.moveTo(78, 56); c.arc(71, 56, 7, 0, Math.PI * 2); c.moveTo(56, 56); c.lineTo(64, 56); c.stroke(); }
    if (mood === "angry") { disc(44, 66, 5, "rgba(220,60,60,.45)"); disc(76, 66, 5, "rgba(220,60,60,.45)"); }
    c.lineWidth = 3; c.beginPath();
    if (mood === "delighted") { c.arc(60, 68, 10, 0.15, Math.PI - 0.15); c.fillStyle = "#6b2230"; c.fill(); }
    else if (mood === "happy") c.arc(60, 66, 8, 0.3, Math.PI - 0.3);
    else if (mood === "angry") c.arc(60, 80, 9, Math.PI + 0.4, -0.4);
    else if (mood === "hesitant") { c.moveTo(52, 73); c.lineTo(68, 70); }
    else { c.moveTo(54, 72); c.lineTo(66, 72); }
    c.stroke();
    if (mood === "delighted") { c.fillStyle = "#ffd23f"; c.font = "700 20px sans-serif"; c.fillText("£", 92, 30); }
  }

  const basePrice = (w) => Math.round(G.ITEMS[w.key].value * (w.salted ? 1.25 : 1));
  function render() {
    const shelf = $("shelf"); shelf.innerHTML = "";
    const shown = wares.filter((w) => !w.sold).slice(0, o.tables);
    wares.forEach((w) => {
      const it = G.ITEMS[w.key], card = el("div", null, "ware" + (w.sold ? " sold" : ""));
      const nm = el("div", null, "nm"); nm.append(G.iconCanvas(w.key, 32), el("span", it.name + (w.salted ? " (salted)" : "")));
      card.append(nm);
      if (w.sold) card.append(el("div", `Sold for £${w.sold}`, "memo"));
      else {
        const pr = el("div", null, "price"), minus = el("button", "−"), inp = el("input"), plus = el("button", "+");
        minus.type = plus.type = "button"; inp.type = "number"; inp.min = "1"; inp.id = "price-" + w.id; inp.value = w.price; inp.setAttribute("aria-label", "Price for " + it.name);
        minus.setAttribute("aria-label", "Lower price"); plus.setAttribute("aria-label", "Raise price");
        const set = (v) => { w.price = Math.max(1, Math.round(v)); inp.value = w.price; };
        minus.onclick = () => set(w.price - 5); plus.onclick = () => set(w.price + 5); inp.onchange = () => set(+inp.value || 1);
        pr.append(el("span", "£"), inp, minus, plus); card.append(pr);
        const hist = (o.ledger[w.key] || []).slice(-3).map((h) => `£${h.price} ${VERDICT[h.mood]}`).join(" · ");
        card.append(el("div", shown.includes(w) ? (hist || "On the table. No sales yet.") : "In the back room until a table frees up.", "memo"));
      }
      shelf.append(card);
    });
    const led = $("ledger"); led.innerHTML = "";
    const ks = Object.keys(o.ledger);
    if (!ks.length) led.append(el("div", "Every reaction gets written here, so you learn what things are worth.", "dim"));
    ks.forEach((k) => { const last = o.ledger[k][o.ledger[k].length - 1], row = el("div"); row.append(el("span", G.ITEMS[k].name)); const v = el("span", `£${last.price}: ${VERDICT[last.mood]}`, "mood-" + last.mood); row.append(v); led.append(row); });
  }

  function setLine(text, wait) { const s = $("say"); s.textContent = text; s.classList.toggle("wait", !!wait); }
  async function voice(prompt, fallback) {
    const f = sample || (await Promise.race([samplePromise, new Promise((r) => setTimeout(() => r(null), 1500))]));
    if (!f || aiOff) return fallback;
    try { const r = await f(prompt, { modelTier: "quick" }); return r.text.trim().replace(/^["']|["']$/g, "") || fallback; }
    catch (e) { if (["not_granted", "sampling_disabled", "not_declared", "capability_disabled", "capability_removed"].includes(e && e.code)) aiOff = true; return fallback; }
  }
  const setting = "a cosy, slightly eerie junk shop on an English seaside promenade in 1979, selling odd things found in a haunted funfair";
  const reactPrompt = (c, w, mood, offer) => `You voice a customer in a game set in ${setting}.
Customer: ${c.per.name}. ${c.per.blurb}
They are looking at: ${G.ITEMS[w.key].name} (${G.ITEMS[w.key].note}). The shopkeeper asks £${w.price}.
Their honest reaction: ${mood === "delighted" ? "thrilled, it is a bargain, they buy it at once" : mood === "happy" ? "content, they buy it" : mood === "hesitant" ? `tempted but it is too dear; they offer £${offer} instead` : "offended by the price; they leave without buying"}.
Write ONE short spoken line, at most 18 words, in character, that shows exactly this reaction${mood === "hesitant" ? ` and names the price £${offer}` : ""}. 1970s British seaside voice, light humour. No quotation marks, no stage directions.`;

  function nextCustomer() {
    $("acts").innerHTML = ""; $("offer").textContent = ""; $("talk").hidden = true;
    const shown = wares.filter((w) => !w.sold).slice(0, o.tables);
    if (!queue.length || !shown.length) return finish();
    const per = queue.shift();
    $("queue").textContent = queue.length ? `${queue.length} more waiting outside.` : "Last customer of the day.";
    const weights = shown.map((w) => (per.likes.includes(w.key) ? 3 : 1)); let r = Math.random() * weights.reduce((a, b) => a + b, 0), w = shown[0];
    for (let i = 0; i < shown.length; i++) { r -= weights[i]; if (r <= 0) { w = shown[i]; break; } }
    const max = basePrice(w) * per.gen * (0.9 + Math.random() * 0.2), ratio = w.price / max;
    const mood = ratio <= 0.7 ? "delighted" : ratio <= 1 ? "happy" : ratio <= 1.3 ? "hesitant" : "angry";
    cur = { per, w, max, mood, offer: Math.round(max * (0.74 + Math.random() * 0.1)), patience: per.patience, bonus: 0, used: new Set() };
    const who = $("who"); who.textContent = per.name; who.append(el("small", per.blurb));
    drawFace($("face"), per, "neutral");
    setLine(`Picks up the ${G.ITEMS[w.key].name} and checks the price…`, true);
    (o.ledger[w.key] = o.ledger[w.key] || []).push({ price: w.price, mood }); render();
    const fallback = { delighted: `£${w.price}? I'll take it before you change your mind!`, happy: `£${w.price}. Fair enough, wrap it up.`, hesitant: `£${w.price} is steep. I'll give you £${cur.offer}.`, angry: `£${w.price}?! You must think I'm made of money.` }[mood];
    setTimeout(async () => {
      drawFace($("face"), per, mood);
      const line = await voice(reactPrompt(cur, w, mood, cur.offer), fallback);
      setLine(line);
      if (mood === "delighted" || mood === "happy") sell(w.price, 1300);
      else if (mood === "angry") leave(1500);
      else haggle();
    }, 700);
  }
  function sell(price, delay) {
    const { w } = cur; w.sold = price; o.onSale(price); $("acts").innerHTML = ""; $("talk").hidden = true;
    $("offer").innerHTML = ""; $("offer").append("Sold for ", el("b", `£${price}`)); render(); window.SFX && window.SFX("chest");
    setTimeout(nextCustomer, delay);
  }
  function leave(delay) { $("acts").innerHTML = ""; $("talk").hidden = true; $("offer").textContent = "They walk out."; setTimeout(nextCustomer, delay); }
  function haggle() {
    const acts = $("acts"); acts.innerHTML = ""; $("talk").hidden = false;
    $("offer").innerHTML = ""; $("offer").append("They offer ", el("b", `£${cur.offer}`), ` · you asked £${cur.w.price}`);
    const accept = el("button", `Accept £${cur.offer}`, "btn"), counter = el("button", "Counter", "btn ghost"), no = el("button", "No deal", "btn ghost");
    const inp = el("input"); inp.type = "number"; inp.id = "counter-in"; inp.value = Math.round((cur.offer + cur.w.price) / 2); inp.style.cssText = "width:70px;font:600 18px var(--f-ui);background:#0d131c;color:var(--ink);border:1px solid var(--line);border-radius:3px;padding:6px";
    inp.setAttribute("aria-label", "Your counter-offer in pounds");
    [accept, counter, no].forEach((b) => (b.type = "button"));
    accept.onclick = () => sell(cur.offer, 1200);
    counter.onclick = () => respond(+inp.value || cur.offer, null);
    no.onclick = () => { setLine("Suit yourself."); leave(1100); };
    acts.append(accept, el("span", "£"), inp, counter, no);
  }
  async function respond(price, tactic, lines) {
    const c = cur;
    if (tactic && !c.used.has(tactic)) {
      c.used.add(tactic);
      if (tactic === c.per.weak) { c.bonus += 0.12; c.patience += 1; drawFace($("face"), c.per, "happy"); }
      else if (tactic === c.per.hates || tactic === "insult") { c.patience -= 1; c.bonus -= 0.05; drawFace($("face"), c.per, "angry"); }
    }
    const limit = c.max * (1 + c.bonus);
    if (price != null && price <= limit) { setLine(lines ? lines.accept.replace(/\{P\}/g, price) : `£${price}. Go on then, you've twisted my arm.`); return sell(price, 1500); }
    c.patience -= price != null ? 1 : 0;
    if (c.patience <= 0) { setLine(lines ? lines.leave : "No. I'll find it cheaper down the pier."); drawFace($("face"), c.per, "angry"); return leave(1500); }
    if (price != null) c.offer = Math.min(Math.round(limit), Math.round(c.offer + (price - c.offer) * 0.4));
    else c.offer = Math.min(Math.round(limit), Math.round(c.offer * (1 + (tactic === c.per.weak ? 0.1 : 0))));
    setLine(lines ? lines.counter.replace(/\{P\}/g, c.offer) : `Meet me halfway. £${c.offer}, final offer.`);
    drawFace($("face"), c.per, "hesitant"); haggle();
  }
  async function talk(msg) {
    const c = cur, f = sample || (await samplePromise);
    if (!f || aiOff) { setLine("They squint at you. Try a number instead."); return; }
    setLine("…", true);
    const prompt = `You voice a customer in a game set in ${setting}.
Customer: ${c.per.name}. ${c.per.blurb}
They want: ${G.ITEMS[c.w.key].name} (${G.ITEMS[c.w.key].note}). Asking price £${c.w.price}; their last offer £${c.offer}.
The shopkeeper says: ${JSON.stringify(msg.slice(0, 300))}
Classify the shopkeeper's tactic as exactly one of: flattery (compliments the customer), story (a tale about the item's history or powers), pressure (other buyers, scarcity, urgency), insult, neutral.
If the shopkeeper proposes a price in pounds, give it as a number, else null.
Then write three short replies in character, at most 18 words each, 1970s British seaside voice: accept (agrees to buy at £{P}), counter (wants it cheaper and names £{P}), leave (walks out). Write the literal text {P} where the price goes.
Reply with only JSON: {"tactic": "...", "price": null, "accept": "...", "counter": "...", "leave": "..."}`;
    try {
      const r = await f.json(prompt, { modelTier: "quick", cache: false });
      const tactic = ["flattery", "story", "pressure", "insult", "neutral"].includes(r && r.tactic) ? r.tactic : "neutral";
      const price = r && typeof r.price === "number" && r.price > 0 ? Math.round(r.price) : null;
      const lines = { accept: String(r.accept || "Go on then, £{P}."), counter: String(r.counter || "£{P}, and that's me being generous."), leave: String(r.leave || "I've heard enough.") };
      respond(price, tactic, lines);
    } catch (e) {
      if (["not_granted", "sampling_disabled", "not_declared", "capability_disabled", "capability_removed"].includes(e && e.code)) aiOff = true;
      setLine("They didn't quite catch that. Make them an offer.");
    }
  }
  function finish() {
    $("acts").innerHTML = ""; $("talk").hidden = true; $("offer").textContent = "";
    $("who").textContent = "Closed for the day"; setLine("That's everyone for today.");
    drawFace($("face"), { coat: "#2b3242", skin: "#1b2535", hair: "#1b2535", hat: "none" }, "neutral");
    setTimeout(() => o.onEnd(wares.filter((w) => !w.sold).map(({ key, salted, price }) => ({ key, salted, price }))), 900);
  }

  function start(opts) {
    o = opts; cur = null;
    wares = opts.wares.map((w, i) => {
      const hist = (opts.ledger[w.key] || []).filter((h) => h.mood === "happy" || h.mood === "delighted").map((h) => h.price);
      return { ...w, id: i, price: w.price || (hist.length ? Math.max(...hist) : 20), sold: 0 };
    }).sort((a, b) => basePrice(b) - basePrice(a));
    queue = G.PERSONAS.slice().sort(() => Math.random() - 0.5).slice(0, opts.customers);
    const root = $("shop"); root.innerHTML = ""; root.hidden = false;
    const left = el("div", null, "panel"), right = el("div", null, "panel"), wrap = el("div", null, "shop");
    left.append(el("h3", `Private buyers at your office · day ${opts.day}`));
    const shelf = el("div", null, "shelf"); shelf.id = "shelf"; left.append(shelf);
    left.append(el("p", `Customers only see the first ${opts.tables} items. Set your prices, then open up. You'll learn what things are worth from their faces.`, "dim"));
    const open = el("button", "Open the shop", "btn pink"); open.type = "button"; open.id = "openBtn"; left.append(open);
    right.append(el("h3", "At the counter"));
    const counter = el("div", null, "counter"), face = el("canvas", null, "face"); face.id = "face";
    const txt = el("div"); const who = el("p", "Nobody yet", "who"); who.id = "who"; const say = el("p", wares.length ? "The bell over the door is quiet." : "Nothing to sell today. Open up anyway and close early.", "say"); say.id = "say";
    const offer = el("p", null, "offer"); offer.id = "offer"; txt.append(who, say, offer); counter.append(face, txt); right.append(counter);
    const acts = el("div", null, "row"); acts.id = "acts"; right.append(acts);
    const form = el("form", null, "talk"); form.id = "talk"; form.hidden = true;
    const ti = el("input"); ti.id = "talkIn"; ti.placeholder = "Talk it up: \"This shell once sang to a duchess…\""; ti.autocomplete = "off";
    const tb = el("button", "Say it", "btn ghost"); tb.type = "submit"; form.append(ti, tb);
    form.onsubmit = (e) => { e.preventDefault(); const m = ti.value.trim(); if (!m || !cur) return; ti.value = ""; talk(m); };
    right.append(form);
    const q = el("p", null, "dim"); q.id = "queue"; right.append(q, el("h3", "Price book"));
    const led = el("div", null, "ledger"); led.id = "ledger"; right.append(led);
    wrap.append(left, right); root.append(wrap);
    drawFace(face, { coat: "#2b3242", skin: "#1b2535", hair: "#1b2535", hat: "none" }, "neutral");
    open.onclick = () => { open.disabled = true; open.textContent = "Open"; nextCustomer(); };
    render();
  }

  window.SHOP = { start, drawFace };
})();
