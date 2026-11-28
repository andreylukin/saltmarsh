// Market rules with explicit game data and random source.
export function createMarketSim(G, W) {
  const KEYS = Object.keys(G.ITEMS);
  const byId = (id) => W.EVENTS.find((e) => e.id === id) || W.EVENTS[W.EVENTS.length - 1];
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

  return { init, newDay, byId, movers, tipText, value, sellOne, buyCost, buyOne };
}
