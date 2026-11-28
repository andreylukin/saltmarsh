import { createShopSim } from "./shop-sim.js";

// All times are 60 Hz frames; callers own the clock, rendering, and save data.
export function createRealtimeShop(G, { wares, ledger = {}, seed = 1, onEvent = () => {} }) {
  const rules = createShopSim(G), duration = 180 * 60, arrivalInterval = 12 * 60;
  const slots = [[-3, -1], [3, -1], [-3, 2], [3, 2]];
  const state = {
    frame: 0, duration, open: true, revenue: 0, rngState: seed >>> 0,
    wares: rules.prepareWares(wares, ledger),
    pedestals: slots.map(([x, z], id) => ({ id, x, z, wareId: null, reservedBy: null })),
    customers: [], ledger: Object.fromEntries(Object.entries(ledger).map(([key, entries]) => [key, entries.map((entry) => ({ ...entry }))]))
  };
  let nextArrival = 60, nextCustomerId = 0;
  const events = [];
  function emit(type, data = {}) { const event = { type, frame: state.frame, ...data }; events.push(event); onEvent(event); }
  function random() { let t = state.rngState = (state.rngState + 0x6d2b79f5) >>> 0; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  const wareById = (id) => state.wares.find((w) => w.id === id);
  const pedestalById = (id) => state.pedestals.find((p) => p.id === id);
  function refill() {
    for (const p of state.pedestals) if (p.wareId === null) {
      const next = state.wares.find((w) => !w.sold && !state.pedestals.some((other) => other.wareId === w.id));
      if (next) p.wareId = next.id;
    }
  }
  function release(c, sold = false) {
    const p = pedestalById(c.pedestalId);
    if (!p || p.reservedBy !== c.id) return;
    p.reservedBy = null;
    if (sold) p.wareId = null;
    refill();
  }
  function leave(c, reason) { release(c); c.status = "leaving"; emit("leave", { customerId: c.id, reason }); }
  function walk(c, x, z) {
    const dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz), step = 2 / 60;
    if (d <= step) { c.x = x; c.z = z; return true; }
    c.x += dx / d * step; c.z += dz / d * step; return false;
  }
  function arrive() {
    const per = G.PERSONAS[Math.floor(random() * G.PERSONAS.length)];
    const c = { id: nextCustomerId++, personaId: per.id, per, x: 0, z: 4, status: "entering", mood: null, wareId: null, pedestalId: null, offer: null, patienceFrames: 0, maxPatienceFrames: 0 };
    state.customers.push(c); emit("arrival", { customerId: c.id, personaId: c.personaId });
  }
  function browse(c) {
    const available = state.pedestals.filter((p) => p.wareId !== null && p.reservedBy === null);
    if (!available.length) { leave(c, "no_stock"); return; }
    const deal = rules.customer(c.per, available.map((p) => wareById(p.wareId)), random);
    const p = available.find((slot) => slot.wareId === deal.w.id);
    Object.assign(c, deal, { wareId: deal.w.id, pedestalId: p.id, status: "browsing" });
    p.reservedBy = c.id;
  }
  function pickup(c) {
    const ware = wareById(c.wareId);
    (state.ledger[ware.key] ||= []).push({ price: ware.price, mood: c.mood });
    emit("pickup", { customerId: c.id, pedestalId: c.pedestalId, wareId: c.wareId, mood: c.mood });
    if (c.mood === "angry") leave(c, "price"); else c.status = "toCounter";
  }
  function sell(c, price) {
    const ware = wareById(c.wareId);
    ware.sold = price; state.revenue += price; release(c, true);
    c.status = "leaving";
    emit("sale", { customerId: c.id, wareId: ware.id, key: ware.key, salted: !!ware.salted, price });
  }
  function interact(id, action) {
    const c = state.customers.find((customer) => customer.id === id);
    if (!state.open || !c || c.status !== "waiting" || !action) return false;
    if (action.type === "accept") { sell(c, c.mood === "hesitant" ? c.offer : c.w.price); return true; }
    if (c.mood !== "hesitant" || !["counter", "pitch"].includes(action.type)) return false;
    const price = action.type === "counter" ? action.price : (action.price ?? null);
    if (price !== null && (!Number.isFinite(price) || price <= 0)) return false;
    const roundedPrice = price === null ? null : Math.round(price);
    if (roundedPrice !== null && roundedPrice < 1) return false;
    const result = rules.respond(c, roundedPrice, action.type === "pitch" ? action.tactic : null);
    if (result.outcome === "accept" && roundedPrice !== null) sell(c, roundedPrice);
    else if (result.outcome === "leave") leave(c, "haggle");
    else emit("counter", { customerId: c.id, offer: c.offer, reaction: result.reaction });
    return true;
  }
  function setPrice(id, price) {
    const p = pedestalById(id);
    if (!state.open || !p || p.wareId === null || p.reservedBy !== null || !Number.isFinite(price) || price < 1) return false;
    wareById(p.wareId).price = Math.round(price); emit("price", { pedestalId: id, wareId: p.wareId, price: wareById(p.wareId).price }); return true;
  }
  function tick() {
    if (!state.open) return;
    state.frame++;
    if (state.frame >= duration) {
      state.open = false;
      for (const c of state.customers) if (c.status !== "leaving") leave(c, "closed");
      emit("closed", { revenue: state.revenue }); return;
    }
    if (state.frame >= nextArrival) { arrive(); nextArrival += arrivalInterval; }
    for (const c of state.customers) {
      if (c.status === "entering" && walk(c, 0, 3)) browse(c);
      else if (c.status === "browsing") { const p = pedestalById(c.pedestalId); if (walk(c, p.x, p.z)) pickup(c); }
      else if (c.status === "toCounter" && walk(c, 0, -4)) { c.status = "waiting"; emit("counter", { customerId: c.id, offer: c.offer, mood: c.mood }); }
      else if (c.status === "leaving") walk(c, 0, 4);
    }
    state.customers = state.customers.filter((c) => c.status !== "leaving" || c.x !== 0 || c.z !== 4);
  }
  refill();
  return { state, tick, interact, setPrice, drainEvents() { return events.splice(0); } };
}
