import { createMarketSim } from "./market-sim.js";
// The Corn Exchange and morning Gazette presentation.
(function () {
  const G = window.GAME, W = window.WORLD, KEYS = Object.keys(G.ITEMS);
  const { init, newDay, byId, movers, tipText, value, sellOne, buyCost, buyOne } = createMarketSim(G, W);
  const el = (tag, text, cls) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; };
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
