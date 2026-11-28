// Accessible controls for the real-time shop. The caller owns ticking and closing.
export function createShopOverlay(host, shop, game, { onClose = () => {} } = {}) {
  const el = (tag, text) => { const node = document.createElement(tag); if (text != null) node.textContent = text; return node; };
  const button = (text, fn) => { const b = el("button", text); b.type = "button"; b.className = "btn ghost"; b.onclick = fn; return b; };
  const root = el("section"); root.setAttribute("aria-label", "Shop controls"); root.className = "card wide";
  const heading = el("h2", "YOUR SHOP"), clock = el("p"), announce = el("p"); announce.setAttribute("role", "status");
  const displayTitle = el("h3", "Displays"), displays = el("div"), customerTitle = el("h3", "At the counter"), customers = el("div"), detail = el("div"); customers.setAttribute("aria-live", "polite");
  const close = button("Close shop", onClose); close.className = "btn";
  root.append(heading, clock, announce, displayTitle, displays, customerTitle, customers, detail, close); host.replaceChildren(root);
  const displayRows = new Map(), customerButtons = new Map();
  let selected = null, detailKey = "";
  const wareById = (id) => shop.state.wares.find((ware) => ware.id === id);
  const wareName = (ware) => ware ? (game.ITEMS[ware.key]?.name || ware.key) + (ware.salted ? " (salted)" : "") : "Empty";
  const customerName = (customer) => game.PERSONAS.find((person) => person.id === customer.personaId)?.name || "Customer";
  function updateDetails(customer) {
    const key = customer ? [customer.id, customer.status, customer.mood, customer.offer, customer.wareId].join(":") : "";
    if (key === detailKey) return;
    detailKey = key; detail.replaceChildren();
    if (!customer) return;
    const ware = wareById(customer.wareId), name = customerName(customer);
    detail.append(el("p", `${name}: ${wareName(ware)} · ${customer.mood} · offer £${customer.offer}`));
    const accept = button(customer.mood === "hesitant" ? `Accept £${customer.offer}` : `Sell for £${ware.price}`, () => {
      if (shop.interact(customer.id, { type: "accept" })) announce.textContent = "Sale agreed.";
      else announce.textContent = "That customer is no longer waiting.";
      update();
    }); detail.append(accept);
    if (customer.mood !== "hesitant") return;
    const label = el("label", "Counter-offer (£) "), price = el("input"); price.type = "number"; price.min = "1"; price.step = "1"; price.value = customer.offer; label.append(price); detail.append(label);
    detail.append(button("Counter", () => {
      if (shop.interact(customer.id, { type: "counter", price: Number(price.value) })) announce.textContent = "Offer made.";
      else announce.textContent = "Enter a valid offer for a waiting customer.";
      update();
    }));
    const tacticLabel = el("label", "Pitch "), tactic = el("select");
    [["story", "Tell a story"], ["flattery", "Flatter"], ["pressure", "Apply pressure"]].forEach(([value, name]) => { const option = el("option", name); option.value = value; tactic.append(option); });
    tacticLabel.append(tactic); detail.append(tacticLabel, button("Make pitch", () => {
      if (shop.interact(customer.id, { type: "pitch", tactic: tactic.value })) announce.textContent = "Pitch made.";
      else announce.textContent = "That customer is no longer waiting.";
      update();
    }));
  }
  function update() {
    const state = shop.state, seconds = Math.max(0, Math.ceil((state.duration - state.frame) / 60));
    clock.textContent = state.open ? `Shop closes in ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")} · Takings £${state.revenue}` : `Shop closed · Takings £${state.revenue}`;
    close.textContent = state.open ? "Close shop" : "Leave shop";
    const displayIds = new Set();
    for (const pedestal of state.pedestals) {
      displayIds.add(pedestal.id);
      let row = displayRows.get(pedestal.id);
      if (!row) {
        const node = el("div"), name = el("span"), label = el("label", " Price (£) "), price = el("input");
        price.type = "number"; price.min = "1"; price.step = "1"; label.append(price);
        const set = button("Set price", () => {
          if (shop.setPrice(pedestal.id, Number(price.value))) { announce.textContent = "Price updated."; row.dirty = false; }
          else announce.textContent = "Price could not be changed.";
          update();
        }); node.append(name, label, set); displays.append(node); row = { node, name, price, set, dirty: false, wareId: null }; price.oninput = () => { row.dirty = true; }; displayRows.set(pedestal.id, row);
      }
      const ware = wareById(pedestal.wareId), disabled = !state.open || !ware || pedestal.reservedBy !== null;
      row.name.textContent = `Display ${pedestal.id + 1}: ${wareName(ware)}`;
      row.price.setAttribute("aria-label", `Display ${pedestal.id + 1} price in pounds`);
      if (row.wareId !== pedestal.wareId) { row.wareId = pedestal.wareId; row.dirty = false; }
      if (!row.dirty && document.activeElement !== row.price) row.price.value = ware ? ware.price : "";
      row.price.disabled = disabled; row.set.disabled = disabled;
    }
    for (const [id, row] of displayRows) if (!displayIds.has(id)) { row.node.remove(); displayRows.delete(id); }
    const waiting = state.customers.filter((customer) => customer.status === "waiting"), ids = new Set(waiting.map((customer) => customer.id));
    for (const customer of waiting) {
      let b = customerButtons.get(customer.id);
      if (!b) { b = button("", () => { selected = customer.id; detailKey = ""; update(); }); customers.append(b); customerButtons.set(customer.id, b); }
      const text = `${customerName(customer)} · ${customer.mood} · £${customer.offer}`;
      if (b.textContent !== text) b.textContent = text;
      b.setAttribute("aria-pressed", String(customer.id === selected));
    }
    for (const [id, b] of customerButtons) if (!ids.has(id)) { b.remove(); customerButtons.delete(id); }
    if (!ids.has(selected)) selected = null;
    updateDetails(waiting.find((customer) => customer.id === selected));
  }
  update();
  return { update, destroy() { root.remove(); } };
}
