// Native HTML menus stay usable with a keyboard; standard pads can focus and activate them too.
(function () {
  const modal = document.getElementById("modal");
  if (!modal) return;
  const controls = () => Array.from(modal.querySelectorAll("button:not([disabled]), input:not([disabled]):not([type=hidden]), select:not([disabled]), textarea:not([disabled]), a[href]"));
  const active = () => !modal.hidden && !modal.querySelector(".bag") && !modal.querySelector(".slot") && !Array.from(modal.querySelectorAll("h2")).some((h) => h.textContent === "CONTROLS");
  function ensureFocus() {
    if (!active() || modal.contains(document.activeElement)) return;
    const first = controls()[0]; if (first) first.focus();
  }
  new MutationObserver(ensureFocus).observe(modal, { subtree: true, childList: true, attributes: true, attributeFilter: ["hidden"] });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Tab" || !active()) return;
    const items = controls(); if (!items.length) return;
    const first = items[0], last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
  let previous = new Set(), direction = "", pending = null;
  function tick() {
    requestAnimationFrame(tick);
    if (!active()) { previous.clear(); direction = ""; pending = null; return; }
    const pads = navigator.getGamepads ? navigator.getGamepads() : [], buttons = new Set(); let x = 0, y = 0;
    for (const pad of pads || []) if (pad && pad.mapping === "standard") {
      pad.buttons.forEach((b, i) => { if (b.pressed) buttons.add(i); });
      x += pad.axes[0] || 0; y += pad.axes[1] || 0;
    }
    const next = buttons.has(12) || y < -0.5 ? "previous" : buttons.has(13) || y > 0.5 ? "next" : buttons.has(14) || x < -0.5 ? "previous" : buttons.has(15) || x > 0.5 ? "next" : "";
    if (next && next !== direction) {
      const items = controls(), current = items.indexOf(document.activeElement);
      if (items.length) items[(current + (next === "next" ? 1 : -1) + items.length) % items.length].focus();
    }
    direction = next;
    for (const index of [0, 1]) {
      if (buttons.has(index) && !previous.has(index)) {
        const target = index === 0 ? document.activeElement : controls().find((b) => b.tagName === "BUTTON" && /^(back|keep going|not yet|cancel)/i.test(b.textContent.trim()));
        pending = target && modal.contains(target) ? { index, target } : null;
      }
      if (!buttons.has(index) && previous.has(index) && pending?.index === index) {
        if (modal.contains(pending.target) && !pending.target.disabled) pending.target.click();
        pending = null;
      }
    }
    previous = buttons;
  }
  ensureFocus(); requestAnimationFrame(tick);
})();
