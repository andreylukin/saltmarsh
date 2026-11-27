// The Corn Exchange: prices that move with news, supply and your own trades. Plus the morning Gazette.
(function () {
  const G = window.GAME, W = window.WORLD, KEYS = Object.keys(G.ITEMS);
  const byId = (id) => W.EVENTS.find((e) => e.id === id) || W.EVENTS[W.EVENTS.length - 1];
  const el = (tag, text, cls) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; };
  const gauss = (r) => Math.sqrt(-2 * Math.log(r() || 1e-9)) * Math.cos(2 * Math.PI * r());
  const pick = (arr, r) => arr[Math.floor(r() * arr.length)];

  function init(r) {
    const m = { prices: {}, hist: {}, moves: {}, active: [], today: "quiet", tomorrow: pick(W.EVENTS, r).id, dump: null, tips: {} };
    for (const k of KEYS) { const p = Math.round(G.ITEMS[k].value * (0.85 + r() * 0.3)); m.prices[k] = p; m.hist[k] = [p]; m.moves[k] = 0; }
    planTips(m, r); return m;
  }
  function fair(m, k) { let f = G.ITEMS[k].value; for (const a of m.active) { const ev = byId(a.id); if (ev.mult && ev.mult[k]) f *= ev.mult[k]; } return f; }
  function planTips(m, r) {
    const next = byId(m.tomorrow), others = W.EVENTS.filter((e) => e.id !== next.id && e.id !== "quiet");
    m.tips = {};
    for (const p of W.PEOPLE) {
      if (p.id === "marge") continue;
      if (p.id === "okafor") m.tips.okafor = next.source === "institute" ? { id: next.id, honest: true } : { id: null, honest: true };
      else { const honest = r() < p.truth; m.tips[p.id] = { id: honest ? next.id : pick(others, r).id, honest }; }
    }
  }
  function newDay(m, r) {
    m.active = m.active.map((a) => ({ ...a, left: a.left - 1 })).filter((a) => a.left > 0);
    const ev = byId(m.tomorrow); m.today = ev.id; m.active.push({ id: ev.id, left: ev.days });
    m.dump = ev.source !== "rival" && r() < 0.55 ? pick(["glass", "coin", "apple", "jar"], r) : null;
    for (const k of KEYS) {
      const prev = m.prices[k], f = fair(m, k);
      let p = prev + (f - prev) * 0.4 + prev * gauss(r) * 0.06;
      if (ev.shock && ev.shock[k]) p *= ev.shock[k];
      if (m.dump === k) p *= 0.85;
      p = Math.max(Math.ceil(G.ITEMS[k].value * 0.2), Math.round(p));
      m.moves[k] = (p - prev) / prev; m.prices[k] = p;
      m.hist[k].push(p); if (m.hist[k].length > 14) m.hist[k].shift();
    }
    let n; do { n = pick(W.EVENTS, r); } while (n.id === ev.id);
    m.tomorrow = n.id; planTips(m, r);
  }
  const value = (m, k, salted) => Math.max(1, Math.round(m.prices[k] * 0.95 * (salted ? 1.25 : 1)));
  function sellOne(meta, k) {
    const m = meta.market, i = meta.stock.findIndex((s) => s.key === k && s.salted) >= 0 ? meta.stock.findIndex((s) => s.key === k && s.salted) : meta.stock.findIndex((s) => s.key === k);
    if (i < 0) return 0;
    const got = value(m, k, meta.stock[i].salted); meta.stock.splice(i, 1); meta.money += got;
    m.prices[k] = Math.max(Math.ceil(G.ITEMS[k].value * 0.2), Math.round(m.prices[k] * 0.95));
    return got;
  }
  const buyCost = (m, k) => Math.round(m.prices[k] * 1.05) + 1;
  function buyOne(meta, k) {
    const m = meta.market, cost = buyCost(m, k); if (meta.money < cost) return 0;
    meta.money -= cost; meta.stock.push({ key: k, salted: false }); m.prices[k] = Math.round(m.prices[k] * 1.03); return cost;
  }
  function movers(m) {
    const ks = KEYS.slice().sort((a, b) => m.moves[b] - m.moves[a]);
    const fmt = (k) => `${G.ITEMS[k].name} ${m.moves[k] >= 0 ? "▲" : "▼"} ${Math.abs(Math.round(m.moves[k] * 100))}%`;
    return { up: ks.slice(0, 2).filter((k) => m.moves[k] > 0.005).map(fmt), down: ks.slice(-2).reverse().filter((k) => m.moves[k] < -0.005).map(fmt) };
  }
  function tipText(m, pid) {
    if (pid === "marge") { const mv = movers(m); return `Up yesterday: ${mv.up.join(", ") || "nothing much"}. Down: ${mv.down.join(", ") || "nothing much"}.`; }
    const t = m.tips[pid]; if (!t) return "";
    if (!t.id) return "Nothing planned at the Institute this week.";
    return `Tomorrow's paper will say: ${byId(t.id).head}.`;
  }

  function spark(hist) {
    const c = document.createElement("canvas"), d = Math.min(2, window.devicePixelRatio || 1); c.className = "spark"; c.width = 84 * d; c.height = 26 * d;
    const x = c.getContext("2d"); x.scale(d, d);
    const lo = Math.min(...hist), hi = Math.max(...hist), span = hi - lo || 1, up = hist[hist.length - 1] >= hist[Math.max(0, hist.length - 2)];
    x.strokeStyle = up ? "#8fe07a" : "#ff5a52"; x.lineWidth = 1.8; x.beginPath();
    hist.forEach((v, i) => { const px = 2 + (i / Math.max(1, hist.length - 1)) * 80, py = 23 - ((v - lo) / span) * 20; if (i) x.lineTo(px, py); else x.moveTo(px, py); });
    x.stroke(); c.setAttribute("aria-hidden", "true"); return c;
  }

  function exchange(meta, host, onChange) {
    const m = meta.market;
    const draw = () => {
      host.innerHTML = "";
      host.append(el("h2", "CORN EXCHANGE"), el("p", `Today: ${byId(m.today).head}. You sell a little under the board price and buy a little over it. Selling pushes a price down, buying pushes it up. Salted trippings fetch 25% more.`, "dim"));
      const board = el("div", null, "board");
      for (const k of KEYS) {
        const it = G.ITEMS[k], held = meta.stock.filter((s) => s.key === k), salted = held.filter((s) => s.salted).length;
        const row = el("div", null, "lot"), ic = G.iconCanvas(k, 32); ic.className = "icon";
        const nm = el("div"); nm.append(el("strong", it.name), el("div", held.length ? `You hold ${held.length}${salted ? ` (${salted} salted)` : ""}` : "You hold none", "dim"));
        const px = el("div", null, "px"); px.append(`£${m.prices[k]} `); const mv = m.moves[k]; if (Math.abs(mv) > 0.005) px.append(el("span", `${mv > 0 ? "▲" : "▼"}${Math.abs(Math.round(mv * 100))}%`, mv > 0 ? "up" : "down"));
        const acts = el("div", null, "acts");
        const b = (label, fn, off) => { const x = el("button", label, "btn small ghost"); x.type = "button"; x.disabled = off; x.onclick = () => { fn(); onChange(); draw(); }; return x; };
        acts.append(b(held.length ? `Sell £${value(m, k, salted > 0)}` : "Sell", () => { if (sellOne(meta, k)) window.SFX && window.SFX("pick"); }, !held.length),
          b("Sell all", () => { while (meta.stock.some((s) => s.key === k)) sellOne(meta, k); window.SFX && window.SFX("chest"); }, !held.length),
          b(`Buy £${buyCost(m, k)}`, () => { if (buyOne(meta, k)) window.SFX && window.SFX("pop"); }, meta.money < buyCost(m, k)));
        row.append(ic, nm, spark(m.hist[k]), px, acts); board.append(row);
      }
      host.append(board);
    };
    draw();
  }

  async function gazette(meta, sample) {
    const m = meta.market, ev = byId(m.today), mv = movers(m);
    const lines = [m.dump ? `${W.NAMES.rival} offloaded ${G.ITEMS[m.dump].name}s on the Exchange floor.` : `Prices steady at the Corn Exchange.`];
    if (meta.lastDive) lines.push(`${meta.company} came back from the Fair ${meta.lastDive}.`);
    const facts = { headline: ev.head, story: lines.join(" "), up: mv.up, down: mv.down };
    let head = facts.headline, body = facts.story;
    if (sample) {
      try {
        const r = await sample.json(`Write the front page of a small-town English seaside newspaper, The Saltmarsh Gazette, in 1979. The town lives off strange objects ("trippings") dug out of a haunted funfair called the Fair.
Facts you must use, and you must not add new facts or numbers: headline idea: ${JSON.stringify(facts.headline)}; other news: ${JSON.stringify(facts.story)}.
Reply with only JSON: {"headline": "punchy tabloid headline, at most 9 words", "body": "two short sentences in a gossipy local-paper voice"}`, { modelTier: "quick", cache: { gcTime: 86400000 } });
        if (r && r.headline && r.body) { head = String(r.headline); body = String(r.body); }
      } catch (_) {}
    }
    return { head, body, up: mv.up, down: mv.down };
  }

  window.MARKET = { init, newDay, exchange, gazette, tipText, byId, movers };
})();
