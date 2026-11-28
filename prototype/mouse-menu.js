// Middle-click opens the same actions as the dive HUD when mouse movement is enabled.
(function () {
  const canvas = document.getElementById("cv"), stage = canvas.parentElement;
  const menu = document.createElement("div");
  menu.hidden = true; menu.setAttribute("role", "dialog"); menu.setAttribute("aria-label", "Dive actions");
  menu.style.cssText = "position:fixed;z-index:19;display:grid;gap:6px;padding:10px;background:var(--panel);border:2px solid var(--line);border-radius:4px";
  let previousFocus = null, wasPaused = false;
  function close() {
    if (menu.hidden) return;
    menu.hidden = true;
    window.DIVE.pause(wasPaused);
    if (previousFocus && previousFocus.isConnected && previousFocus !== document.body) previousFocus.focus();
    else { canvas.tabIndex = -1; canvas.focus(); }
  }
  function button(text, action) {
    const b = document.createElement("button"); b.type = "button"; b.className = "btn ghost"; b.textContent = text;
    b.onclick = () => { close(); if (action) document.getElementById(action).click(); };
    return b;
  }
  menu.append(button("Bag", "bagBtn"), button("Signal the lifeboat", "outBtn"), button("Cancel"));
  stage.append(menu);
  window.addEventListener("pointerdown", (event) => {
    const dive = window.DIVE;
    if (event.target !== canvas || event.pointerType === "touch" || event.button !== 1 || !dive?.S || dive.S.over || dive.S.paused || !dive.input?.settings.mouseOnly) return;
    event.preventDefault(); event.stopPropagation();
    previousFocus = document.activeElement; wasPaused = dive.S.paused; dive.pause(true);
    menu.hidden = false;
    const box = menu.getBoundingClientRect();
    menu.style.left = Math.max(0, Math.min(event.clientX, window.innerWidth - box.width)) + "px";
    menu.style.top = Math.max(0, Math.min(event.clientY, window.innerHeight - box.height)) + "px";
    menu.querySelector("button").focus();
  }, true);
  canvas.addEventListener("auxclick", (event) => { if (event.button === 1 && window.DIVE?.input?.settings.mouseOnly) event.preventDefault(); });
  document.addEventListener("keydown", (event) => {
    if (menu.hidden) return;
    if (event.key === "Escape") { event.preventDefault(); close(); }
    else if (event.key === "Tab") {
      const buttons = menu.querySelectorAll("button"), first = buttons[0], last = buttons[buttons.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
  });
})();
