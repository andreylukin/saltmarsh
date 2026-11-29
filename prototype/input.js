/* One action map for keyboard, mouse, pad and the on-screen controls. */
(function () {
  const STORAGE = "lowtide-controls-1";
  const ACCESSIBILITY = "lowtide-accessibility-1";
  const defaults = {
    up: ["key:KeyW", "key:ArrowUp"], down: ["key:KeyS", "key:ArrowDown"],
    left: ["key:KeyA", "key:ArrowLeft"], right: ["key:KeyD", "key:ArrowRight"],
    attack: ["key:KeyJ", "mouse:0", "pad:2"], dash: ["key:Space", "pad:1"],
    interact: ["key:KeyE", "pad:0"], bag: ["key:Tab", "pad:9"],
    lifeboat: ["key:KeyQ", "pad:8"], pause: ["key:Escape", "pad:7"], mask: ["key:KeyG", "pad:3"]
  };
  const names = { up: "Move up", down: "Move down", left: "Move left", right: "Move right", attack: "Swing", dash: "Dash", interact: "Interact", bag: "Bag", lifeboat: "Lifeboat", pause: "Pause", mask: "Gas mask" };
  const presets = {
    left: { up: "KeyW", down: "KeyS", left: "KeyA", right: "KeyD", attack: "KeyR", dash: "Space", interact: "KeyE", bag: "KeyF", lifeboat: "KeyQ", pause: "Escape" },
    right: { up: "Numpad8", down: "Numpad5", left: "Numpad4", right: "Numpad6", attack: "Numpad1", dash: "Numpad0", interact: "Numpad2", bag: "Numpad3", lifeboat: "Numpad7", pause: "Escape" }
  };
  const copy = (v) => JSON.parse(JSON.stringify(v));
  function valid(binding) { return binding === null || (typeof binding === "string" && /^(key:[A-Za-z0-9]+|mouse:[0-4]|pad:(?:[0-9]|1[0-9]))$/.test(binding)); }
  function parse(value) {
    const input = typeof value === "string" ? JSON.parse(value) : value;
    if (!input || input.v !== 1 || !input.bindings) throw new Error("Invalid controls code");
    const result = {};
    for (const action of Object.keys(defaults)) {
      const slots = action === "mask" && input.bindings[action] === undefined ? defaults.mask : input.bindings[action];
      if (!Array.isArray(slots) || (slots.length !== 2 && !(action === "attack" && slots.length === 3)) || !slots.every(valid)) throw new Error("Invalid controls code");
      result[action] = slots.slice();
      if (action === "attack" && slots.length === 2) result[action].push("pad:2");
    }
    return result;
  }
  function create(options = {}) {
    let bindings = copy(defaults), active = new Set(), edges = new Set(), padDown = new Set(), touch = new Set(), move = { x: 0, y: 0 }, aim = { x: 0, y: 0 }, capture = null, enabled = true;
    const reduced = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
    let settings = { tide: 1, shake: reduced ? 0 : 100, reducedMotion: reduced, autoAttack: false, aimAssist: "off", mouseOnly: false };
    try { const saved = localStorage.getItem(STORAGE); if (saved) bindings = parse(saved); } catch (_) { /* Storage may be unavailable or corrupt. */ }
    try { const saved = JSON.parse(localStorage.getItem(ACCESSIBILITY)); if (saved && [1, 1.5, 2, "slack"].includes(saved.tide) && Number.isFinite(saved.shake) && saved.shake >= 0 && saved.shake <= 100 && typeof saved.reducedMotion === "boolean") settings = { ...settings, tide: saved.tide, shake: saved.shake, reducedMotion: saved.reducedMotion, autoAttack: saved.autoAttack === true, aimAssist: ["off", "gentle", "snap"].includes(saved.aimAssist) ? saved.aimAssist : "off", mouseOnly: saved.mouseOnly === true }; } catch (_) {}
    const target = options.target || window, surface = options.surface || target, listeners = [];
    const on = (el, type, fn, opts) => { el.addEventListener(type, fn, opts); listeners.push(() => el.removeEventListener(type, fn, opts)); };
    const save = () => { try { localStorage.setItem(STORAGE, exportCode()); } catch (_) {} };
    const exportCode = () => JSON.stringify({ v: 1, bindings });
    const actionFor = (binding) => Object.keys(bindings).filter((action) => bindings[action].includes(binding));
    const press = (binding) => { if (!active.has(binding)) actionFor(binding).forEach((action) => edges.add(action)); active.add(binding); };
    const release = (binding) => active.delete(binding);
    const clear = () => { active.clear(); edges.clear(); touch.clear(); padDown.clear(); move = { x: 0, y: 0 }; };
    const editing = (event) => event.target && event.target.closest && event.target.closest("input, textarea, select, button, [contenteditable=true]");
    on(target, "keydown", (event) => {
      if (capture) { event.preventDefault(); capture("key:" + event.code); return; }
      if (!enabled || editing(event)) return;
      const binding = "key:" + event.code;
      if (actionFor(binding).length) { event.preventDefault(); press(binding); }
    });
    on(target, "keyup", (event) => release("key:" + event.code));
    on(target, "blur", clear);
    on(target, "pointerdown", (event) => {
      if (capture && event.pointerType !== "touch") { event.preventDefault(); capture("mouse:" + event.button); }
    }, true);
    on(surface, "pointerdown", (event) => {
      if (!enabled || event.pointerType === "touch") return;
      const binding = "mouse:" + event.button;
      if (capture) return;
      if (options.pointerFilter && !options.pointerFilter(event)) return;
      if (actionFor(binding).length) { event.preventDefault(); press(binding); }
    });
    on(target, "pointerup", (event) => release("mouse:" + event.button));
    on(surface, "contextmenu", (event) => { if (actionFor("mouse:2").length) event.preventDefault(); });
    function poll() {
      const pads = typeof navigator !== "undefined" && navigator.getGamepads ? navigator.getGamepads() : [];
      const now = new Set(); let px = 0, py = 0, ax = 0, ay = 0;
      for (const pad of pads || []) if (pad && pad.mapping === "standard") {
        pad.buttons.forEach((button, i) => { if (button.pressed) now.add("pad:" + i); });
        const deadzone = (n) => Math.abs(n || 0) < 0.2 ? 0 : n;
        px += deadzone(pad.axes[0]); py += deadzone(pad.axes[1]); ax += deadzone(pad.axes[2]); ay += deadzone(pad.axes[3]);
        px += (pad.buttons[15]?.pressed ? 1 : 0) - (pad.buttons[14]?.pressed ? 1 : 0);
        py += (pad.buttons[13]?.pressed ? 1 : 0) - (pad.buttons[12]?.pressed ? 1 : 0);
      }
      now.forEach((b) => { if (!padDown.has(b)) { if (capture) capture(b); else if (enabled) press(b); } });
      padDown.forEach((b) => { if (!now.has(b)) release(b); }); padDown = now;
      const held = (action) => touch.has(action) || bindings[action].some((b) => active.has(b));
      let x = (held("right") ? 1 : 0) - (held("left") ? 1 : 0) + px + move.x;
      let y = (held("down") ? 1 : 0) - (held("up") ? 1 : 0) + py + move.y;
      const length = Math.hypot(x, y); if (length > 1) { x /= length; y /= length; }
      const result = { move: { x, y }, aim: Math.hypot(ax, ay) > 0 ? { x: ax, y: ay } : { ...aim }, held: {}, pressed: {} };
      for (const action of Object.keys(defaults)) { result.held[action] = held(action); result.pressed[action] = edges.has(action); }
      edges.clear(); return result;
    }
    function bind(action, slot, binding) {
      if (!(action in bindings) || !Number.isInteger(slot) || slot < 0 || slot >= bindings[action].length || !valid(binding)) throw new Error("Invalid binding");
      bindings[action][slot] = binding; clear(); save();
    }
    function conflicts(binding, action, slot) {
      if (!binding) return [];
      return Object.keys(bindings).flatMap((a) => bindings[a].flatMap((b, i) => b === binding && (a !== action || i !== slot) ? [names[a]] : []));
    }
    return { poll, clear, bind, conflicts, exportCode, importCode(code) { bindings = parse(code); clear(); save(); }, reset() { bindings = copy(defaults); clear(); save(); },
      preset(name) { if (!presets[name]) throw new Error("Unknown preset"); bindings = copy(defaults); Object.keys(presets[name]).forEach((a) => { bindings[a][0] = "key:" + presets[name][a]; if (["up", "down", "left", "right"].includes(a)) bindings[a][1] = null; }); clear(); save(); },
      get bindings() { return copy(bindings); },
      get settings() { return { ...settings }; },
      setSetting(name, value) {
        if (name === "tide" && [1, 1.5, 2, "slack"].includes(value)) settings.tide = value;
        else if (name === "shake" && Number.isFinite(value) && value >= 0 && value <= 100) settings.shake = value;
        else if (name === "reducedMotion" && typeof value === "boolean") settings.reducedMotion = value;
        else if (name === "autoAttack" && typeof value === "boolean") settings.autoAttack = value;
        else if (name === "aimAssist" && ["off", "gentle", "snap"].includes(value)) settings.aimAssist = value;
        else if (name === "mouseOnly" && typeof value === "boolean") settings.mouseOnly = value;
        else throw new Error("Invalid setting");
        try { localStorage.setItem(ACCESSIBILITY, JSON.stringify(settings)); } catch (_) {}
      },
      setMove(x, y) { move = { x, y }; }, setAim(x, y) { aim = { x, y }; },
      setAction(action, down) { if (!(action in bindings)) return; if (down && !touch.has(action)) edges.add(action); if (down) touch.add(action); else touch.delete(action); },
      capture(fn) { clear(); capture = fn; }, cancelCapture() { capture = null; }, setEnabled(value) { enabled = value; clear(); },
      destroy() { clear(); listeners.forEach((off) => off()); } };
  }
  window.INPUT = { create, names, defaults: copy(defaults) };
})();
