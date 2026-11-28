import { unpackBag } from "./bag-rules.js";

// The estimate uses item base values and the current bag's rust/salt rules.
// Actual sale prices can differ from these base values.
export function createDiveHud(host, items) {
  const doc = host.ownerDocument;
  const root = doc.createElement("div"); root.className = "fair-dive-hud";
  const style = doc.createElement("style");
  style.textContent = `
    .fair-dive-hud { display:flex; flex-wrap:wrap; align-items:center; gap:12px; color:#f5e8ca; font:600 13px/1.2 sans-serif; }
    .fair-dive-hud .fdh-health, .fair-dive-hud .fdh-loot { display:flex; align-items:center; gap:5px; }
    .fair-dive-hud .fdh-tickets { display:flex; flex-wrap:wrap; gap:3px; }
    .fair-dive-hud .fdh-ticket { display:inline-grid; place-items:center; width:25px; height:19px; color:#4e2228; background:#f3b89c; border:1px dashed #7c413d; border-radius:3px; font-size:7px; line-height:1; letter-spacing:.02em; transition:opacity .2s, transform .2s; }
    .fair-dive-hud .fdh-ticket.fdh-lost { opacity:.35; transform:rotate(-8deg); }
    .fair-dive-hud .fdh-loot { padding:5px 8px; color:#3d3024; background:#d4b789; border:1px solid #8c6b45; border-radius:3px 3px 6px 6px; }
    .fair-dive-hud.fdh-reduced .fdh-ticket { transition:none; transform:none; }
    @media (prefers-reduced-motion: reduce) { .fair-dive-hud .fdh-ticket { transition:none; transform:none; } }
  `;
  const health = doc.createElement("div"); health.className = "fdh-health"; health.setAttribute("role", "status");
  const tickets = doc.createElement("span"); tickets.className = "fdh-tickets"; tickets.setAttribute("aria-hidden", "true");
  const numeric = doc.createElement("span"); numeric.setAttribute("aria-hidden", "true");
  health.append(tickets, numeric);
  const loot = doc.createElement("div"); loot.className = "fdh-loot"; loot.setAttribute("role", "status");
  root.append(style, health, loot); host.append(root);
  let maximum = -1, previousHealth = -1, previousLoot = "";
  return {
    element: root,
    update({ hp, maxHp, bag, cols, reducedMotion = false }) {
      const max = Math.max(0, Math.floor(maxHp));
      const current = Math.max(0, Math.min(max, Math.floor(hp)));
      root.classList.toggle("fdh-reduced", Boolean(reducedMotion));
      if (max !== maximum) {
        tickets.replaceChildren();
        for (let i = 0; i < max; i++) {
          const ticket = doc.createElement("span"); ticket.className = "fdh-ticket"; ticket.textContent = "ADMIT 1"; tickets.append(ticket);
        }
        maximum = max; previousHealth = -1;
      }
      if (current !== previousHealth) {
        Array.from(tickets.children).forEach((ticket, index) => ticket.classList.toggle("fdh-lost", index >= current));
        numeric.textContent = `${current}/${max}`;
        health.setAttribute("aria-label", `Health ${current} of ${max}`);
        previousHealth = current;
      }
      const { found } = unpackBag(bag, cols, items);
      const estimate = found.reduce((total, item) => total + items[item.key].value * (item.salted ? 1.25 : 1), 0);
      const text = `Bag ${bag.filter(Boolean).length}/${bag.length} · base estimate £${Math.round(estimate)}`;
      if (text !== previousLoot) { loot.textContent = text; previousLoot = text; }
    },
    dispose() { root.remove(); },
  };
}
