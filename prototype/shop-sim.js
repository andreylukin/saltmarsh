// Shop pricing and negotiation rules; the caller supplies randomness and presentation.
export function createShopSim(G) {
  const basePrice = (w) => Math.round(G.ITEMS[w.key].value * (w.salted ? 1.25 : 1));

  function prepareWares(wares, ledger) {
    return wares.map((w, i) => {
      const hist = (ledger[w.key] || []).filter((h) => h.mood === "happy" || h.mood === "delighted").map((h) => h.price);
      return { ...w, id: i, price: w.price || (hist.length ? Math.max(...hist) : 20), sold: 0 };
    }).sort((a, b) => basePrice(b) - basePrice(a));
  }

  function customer(per, shown, random) {
    const weights = shown.map((w) => (per.likes.includes(w.key) ? 3 : 1));
    let r = random() * weights.reduce((a, b) => a + b, 0), w = shown[0];
    for (let i = 0; i < shown.length; i++) { r -= weights[i]; if (r <= 0) { w = shown[i]; break; } }
    const max = basePrice(w) * per.gen * (0.9 + random() * 0.2), ratio = w.price / max;
    const mood = ratio <= 0.7 ? "delighted" : ratio <= 1 ? "happy" : ratio <= 1.3 ? "hesitant" : "angry";
    return { per, w, max, mood, offer: Math.round(max * (0.74 + random() * 0.1)), patience: per.patience, bonus: 0, used: new Set() };
  }

  function respond(c, price, tactic) {
    let reaction = null;
    if (tactic && !c.used.has(tactic)) {
      c.used.add(tactic);
      if (tactic === c.per.weak) { c.bonus += 0.12; c.patience += 1; reaction = "happy"; }
      else if (tactic === c.per.hates || tactic === "insult") { c.patience -= 1; c.bonus -= 0.05; reaction = "angry"; }
    }
    const limit = c.max * (1 + c.bonus);
    if (price != null && price <= limit) return { outcome: "accept", reaction };
    c.patience -= price != null ? 1 : 0;
    if (c.patience <= 0) return { outcome: "leave", reaction };
    if (price != null) c.offer = Math.min(Math.round(limit), Math.round(c.offer + (price - c.offer) * 0.4));
    else c.offer = Math.min(Math.round(limit), Math.round(c.offer * (1 + (tactic === c.per.weak ? 0.1 : 0))));
    return { outcome: "counter", reaction };
  }
  return { basePrice, prepareWares, customer, respond };
}
