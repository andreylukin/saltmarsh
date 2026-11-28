// The dive's mapped pause action opens a small, keyboard-accessible pause menu.
(function () {
  const diveSection = document.getElementById("dive"), modal = document.getElementById("modal"), canvas = document.getElementById("cv");
  const overlay = document.createElement("div"); overlay.className = "modal"; overlay.hidden = true;
  overlay.setAttribute("role", "dialog"); overlay.setAttribute("aria-modal", "true"); overlay.setAttribute("aria-label", "Paused");
  const card = document.createElement("div"); card.className = "card";
  const heading = document.createElement("h2"); heading.textContent = "PAUSED";
  const resume = document.createElement("button"); resume.type = "button"; resume.className = "btn"; resume.textContent = "Resume";
  card.append(heading, resume); overlay.append(card); document.body.append(overlay);
  let previousFocus = null, buttons = new Set(), pending = null;
  function available() { return window.DIVE?.S && !window.DIVE.S.over && !diveSection.hidden && modal.hidden; }
  function open() {
    if (!available() || window.DIVE.S.paused) return;
    previousFocus = document.activeElement; window.DIVE.pause(true); overlay.hidden = false; resume.focus();
  }
  function close() {
    if (overlay.hidden) return;
    overlay.hidden = true; window.DIVE.pause(false);
    if (previousFocus && previousFocus.isConnected && previousFocus !== document.body) previousFocus.focus();
    else { canvas.tabIndex = -1; canvas.focus(); }
  }
  resume.onclick = close;
  const bindings = () => window.DIVE?.input?.bindings.pause || [];
  function toggle() { if (overlay.hidden) open(); else close(); }
  window.addEventListener("keydown", (event) => {
    if (!overlay.hidden && event.key === "Tab") { event.preventDefault(); resume.focus(); return; }
    if (event.repeat || !available() || !bindings().includes("key:" + event.code)) return;
    if (overlay.hidden && window.DIVE.S.paused) return;
    if (overlay.hidden && event.target.closest?.("input, textarea, select, button, [contenteditable=true]")) return;
    event.preventDefault(); event.stopImmediatePropagation(); toggle();
  }, true);
  window.addEventListener("pointerdown", (event) => {
    if (!available() || !overlay.hidden || event.target !== canvas || event.pointerType === "touch" || !bindings().includes("mouse:" + event.button)) return;
    event.preventDefault(); event.stopImmediatePropagation(); open();
  }, true);
  function tick() {
    requestAnimationFrame(tick);
    const now = new Set();
    for (const pad of navigator.getGamepads?.() || []) if (pad?.mapping === "standard") pad.buttons.forEach((button, i) => { if (button.pressed) now.add(i); });
    for (const index of now) if (!buttons.has(index) && available() && (bindings().includes("pad:" + index) || (!overlay.hidden && (index === 0 || index === 1)))) pending = index;
    if (pending !== null && buttons.has(pending) && !now.has(pending)) {
      if (available() && (bindings().includes("pad:" + pending) || (!overlay.hidden && (pending === 0 || pending === 1)))) toggle();
      pending = null;
    }
    buttons = now;
  }
  requestAnimationFrame(tick);
})();
