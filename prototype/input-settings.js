/* Mount inside an existing modal; the caller owns opening and closing it. */
(function () {
  function show(container, input, close) {
    let frame = 0, listening = false;
    input.setEnabled(false);
    const card = document.createElement("div"); card.className = "card wide";
    const heading = document.createElement("h2"); heading.textContent = "CONTROLS";
    const status = document.createElement("p"); status.setAttribute("role", "status"); status.textContent = "Choose a binding, then press a key, mouse button or pad button.";
    const rows = document.createElement("div"); rows.style.cssText = "display:grid;gap:6px;max-height:45vh;overflow:auto";
    const options = document.createElement("div"); options.className = "row";
    const tideLabel = document.createElement("label"); tideLabel.textContent = "Tide time ";
    const tide = document.createElement("select"); tide.className = "field"; tide.style.width = "auto";
    [["1", "Normal"], ["1.5", "150%"], ["2", "200%"], ["slack", "Slack water"]].forEach(([value, label]) => { const item = document.createElement("option"); item.value = value; item.textContent = label; tide.append(item); });
    tide.value = String(input.settings.tide); tide.onchange = () => input.setSetting("tide", tide.value === "slack" ? "slack" : Number(tide.value)); tideLabel.append(tide);
    const shakeLabel = document.createElement("label"); shakeLabel.textContent = "Screen shake ";
    const shake = document.createElement("input"); shake.type = "range"; shake.min = "0"; shake.max = "100"; shake.value = input.settings.shake;
    const shakeValue = document.createElement("span"); shakeValue.textContent = shake.value + "%"; shake.oninput = () => { input.setSetting("shake", Number(shake.value)); shakeValue.textContent = shake.value + "%"; }; shakeLabel.append(shake, shakeValue);
    const motionLabel = document.createElement("label"); const motion = document.createElement("input"); motion.type = "checkbox"; motion.checked = input.settings.reducedMotion; motion.onchange = () => input.setSetting("reducedMotion", motion.checked); motionLabel.append(motion, document.createTextNode(" Reduced motion"));
    const attackLabel = document.createElement("label"); const attack = document.createElement("input"); attack.type = "checkbox"; attack.checked = input.settings.autoAttack; attack.onchange = () => input.setSetting("autoAttack", attack.checked); attackLabel.append(attack, document.createTextNode(" Auto-attack"));
    const aimLabel = document.createElement("label"); aimLabel.textContent = "Aim assist "; const aim = document.createElement("select"); aim.className = "field"; aim.style.width = "auto";
    [["off", "Off"], ["gentle", "Gentle"], ["snap", "Snap"]].forEach(([value, label]) => { const item = document.createElement("option"); item.value = value; item.textContent = label; aim.append(item); }); aim.value = input.settings.aimAssist; aim.onchange = () => input.setSetting("aimAssist", aim.value); aimLabel.append(aim);
    const mouseLabel = document.createElement("label"); const mouse = document.createElement("input"); mouse.type = "checkbox"; mouse.checked = input.settings.mouseOnly; mouse.onchange = () => input.setSetting("mouseOnly", mouse.checked); mouseLabel.append(mouse, document.createTextNode(" Mouse movement (middle click: actions)"));
    options.append(tideLabel, shakeLabel, motionLabel, attackLabel, aimLabel, mouseLabel);
    const code = document.createElement("textarea"); code.className = "field"; code.rows = 2; code.setAttribute("aria-label", "Controls code");
    const actions = document.createElement("div"); actions.className = "row";
    function button(label, action) { const b = document.createElement("button"); b.type = "button"; b.className = "btn ghost small"; b.textContent = label; b.onclick = action; return b; }
    function finishCapture() { listening = false; input.cancelCapture(); cancelAnimationFrame(frame); }
    function draw() {
      rows.replaceChildren();
      Object.entries(input.bindings).forEach(([action, slots]) => {
        const row = document.createElement("div"); row.className = "row";
        const label = document.createElement("span"); label.textContent = window.INPUT.names[action]; label.style.minWidth = "110px"; row.append(label);
        slots.forEach((binding, slot) => {
          const b = button(binding || "Unassigned", () => {
            finishCapture(); listening = true; status.textContent = "Press a key, mouse button or pad button for " + window.INPUT.names[action] + ".";
            input.capture((value) => {
              const conflicts = input.conflicts(value, action, slot); input.bind(action, slot, value); finishCapture(); draw();
              status.textContent = conflicts.length ? "Also used by: " + conflicts.join(", ") + "." : "Binding saved.";
            });
            const tick = () => { if (listening) { input.poll(); frame = requestAnimationFrame(tick); } }; frame = requestAnimationFrame(tick);
          });
          b.setAttribute("aria-label", window.INPUT.names[action] + ", binding " + (slot + 1) + ": " + (binding || "unassigned")); row.append(b);
          if (binding) row.append(button("Clear", () => { finishCapture(); input.bind(action, slot, null); draw(); }));
        }); rows.append(row);
      });
    }
    actions.append(button("Export code", () => { code.value = input.exportCode(); code.select(); status.textContent = "Copy the controls code."; }),
      button("Import code", () => { try { input.importCode(code.value); draw(); status.textContent = "Controls imported."; } catch (_) { status.textContent = "That controls code is invalid."; } }),
      button("Left hand", () => { finishCapture(); input.preset("left"); draw(); status.textContent = "Left-hand controls applied."; }),
      button("Right hand", () => { finishCapture(); input.preset("right"); draw(); status.textContent = "Right-hand controls applied."; }),
      button("Reset", () => { finishCapture(); input.reset(); draw(); status.textContent = "Default controls restored."; }),
      button("Done", () => { finishCapture(); input.setEnabled(true); close(); }));
    card.append(heading, options, status, rows, code, actions); container.replaceChildren(card); draw();
    return finishCapture;
  }
  window.INPUT_SETTINGS = { show };
})();
