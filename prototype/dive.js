import { createDiveSim } from "./dive-sim.js";
import { combatAssist } from "./combat-assist.js";
import { routeTo, followRoute, enemyAt, directionTo } from "./mouse-navigation.js";
(function () {
  const RW = 480, RH = 320, WALL = 16, GAP = 26, STEP_TIME = 1 / 60;
  let S = null, raf = 0, last = 0, opts = null, input = null, unbind = [], hudT = 0, accumulator = 0, pointerAim = null, pointerDash = null, path = [], pathRoom = null;
  const sim = createDiveSim(window.GAME, { onSound: (n) => { if (window.SFX) window.SFX(n); }, onEnd: (result) => setTimeout(() => { stop(); opts.onEnd(result); }, 700) });
  function start(o) { opts = o; S = sim.start(o); S.character = o.character; bind(); accumulator = 0; last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(tick); }
  function stop() { cancelAnimationFrame(raf); unbind.forEach((f) => f()); unbind = []; if (input) input.destroy(); input = null; pointerAim = pointerDash = null; path = []; pathRoom = null; }
  function tick(now) {
    raf = requestAnimationFrame(tick);
    accumulator += Math.min(0.05, (now - last) / 1000); last = now;
    while (accumulator >= STEP_TIME) {
      const intent = input.poll();
      S.settings = input.settings;
      if (!S.paused && !S.over) {
        if (intent.pressed.bag) opts.onBag();
        else if (intent.pressed.lifeboat) opts.onLifeboat();
        let aim = pointerAim || (Math.hypot(intent.aim.x, intent.aim.y) > 0.2 ? intent.aim : null);
        const assist = combatAssist(S.p, S.enemies, aim, input.settings);
        const autoAttack = assist.attack && !intent.held.attack && !S.p.charging;
        const attackPressed = intent.pressed.attack || autoAttack;
        if (attackPressed && input.settings.aimAssist !== "off") aim = assist.aim;
        if (!input.settings.mouseOnly || pathRoom !== S.room || Math.hypot(intent.move.x, intent.move.y) > 0.2) path = [];
        const move = pointerDash || (path.length ? followRoute(S.p, path) : intent.move);
        sim.step({ x: move.x, y: move.y, attackPressed, attackHeld: intent.held.attack, dash: intent.pressed.dash || !!pointerDash, mask: intent.pressed.mask, aim }, STEP_TIME);
      }
      pointerAim = pointerDash = null;
      accumulator -= STEP_TIME;
    }
    window.DIVEDRAW.frame(S, now);
    if (now - hudT > 100) { hudT = now; opts.onHud(S); }
  }

  function bind() {
    const on = (t, ev, fn, o) => { t.addEventListener(ev, fn, o); unbind.push(() => t.removeEventListener(ev, fn, o)); };
    const cv = document.getElementById("cv");
    const point = (e) => { const r = cv.getBoundingClientRect(); return window.DIVE_PROJECT_POINTER?.(e.clientX, e.clientY) || { x: ((e.clientX - r.left) / r.width) * RW, y: ((e.clientY - r.top) / r.height) * RH }; };
    input = window.INPUT.create({ surface: cv, pointerFilter: (e) => !input.settings.mouseOnly || (e.button === 0 && !!enemyAt(S.enemies, point(e))) });
    on(cv, "pointerdown", (e) => {
      if (e.pointerType === "touch" || S.paused) return;
      const target = point(e);
      if (input.settings.mouseOnly) {
        if (e.button === 2) { e.preventDefault(); path = []; pointerDash = directionTo(S.p, target); pointerAim = pointerDash; }
        else if (e.button === 0 && !enemyAt(S.enemies, target)) { path = routeTo(S, target); pathRoom = S.room; }
        else if (e.button === 0) { path = []; pointerAim = directionTo(S.p, target); }
      } else pointerAim = directionTo(S.p, target);
    });
    on(cv, "contextmenu", (e) => { if (input.settings.mouseOnly) e.preventDefault(); });
    const pad = document.getElementById("pad"), knob = document.getElementById("knob");
    const padMove = (e) => { const r = pad.getBoundingClientRect(); let x = (e.clientX - r.left - r.width / 2) / (r.width / 2), y = (e.clientY - r.top - r.height / 2) / (r.height / 2); const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } input.setMove(x, y); knob.style.transform = `translate(${x * 30}px, ${y * 30}px)`; };
    const padEnd = () => { input.setMove(0, 0); knob.style.transform = ""; };
    on(pad, "pointerdown", (e) => { pad.setPointerCapture(e.pointerId); padMove(e); });
    on(pad, "pointermove", (e) => { if (e.buttons || e.pointerType === "touch") padMove(e); });
    on(pad, "pointerup", padEnd); on(pad, "pointercancel", padEnd);
    for (const [id, action] of [["tSwing", "attack"], ["tDash", "dash"]]) {
      const button = document.getElementById(id);
      on(button, "pointerdown", (e) => { e.preventDefault(); if (!S.paused) { button.setPointerCapture(e.pointerId); input.setAction(action, true); } });
      on(button, "pointerup", () => input.setAction(action, false));
      on(button, "pointercancel", () => input.setAction(action, false));
    }
  }


  window.DIVE = { start, stop, end: sim.end, swap: sim.swap, drop: sim.drop, toggleMask: sim.toggleMask, pause: (b) => { if (S) { S.paused = b; if (input) input.clear(); pointerAim = pointerDash = null; path = []; if (b) { S.p.charging = false; S.p.chargeFrames = 0; S.p.chargeTier = 0; } } }, get S() { return S; }, get input() { return input; }, RW, RH, WALL, GAP };
})();
