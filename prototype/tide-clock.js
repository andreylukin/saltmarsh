// A standalone HUD component. Tide is elapsed fraction; speed is the
// simulation's duration multiplier, or "slack" for room-based progression.
export function createTideClock(host) {
  const doc = host.ownerDocument;
  const root = doc.createElement("div");
  root.className = "fair-tide-clock";
  const style = doc.createElement("style");
  style.textContent = `
    .fair-tide-clock { display:flex; align-items:center; gap:.55rem; color:#f5e8ca; font:600 13px/1.2 sans-serif; }
    .fair-tide-clock .ftc-face { width:54px; height:54px; flex:none; border:4px solid #a17b3d; border-radius:50%; box-shadow:inset 0 0 0 2px #493620,0 2px 4px #0008; display:grid; place-items:center; background:conic-gradient(#5eaeb0 calc(var(--tide) * 1%),#302d29 0); transition:background .2s; }
    .fair-tide-clock .ftc-center { width:36px; height:36px; display:grid; place-items:center; border-radius:50%; background:#eee0b8; color:#3a3022; font-size:10px; text-transform:uppercase; letter-spacing:.03em; }
    .fair-tide-clock .ftc-copy { display:grid; gap:2px; }
    .fair-tide-clock .ftc-label { color:#e7c88a; text-transform:uppercase; letter-spacing:.08em; font-size:10px; }
    .fair-tide-clock.ftc-warning .ftc-face { border-color:#f2a24e; }
    .fair-tide-clock.ftc-critical .ftc-face { border-color:#f27760; }
    .fair-tide-clock.ftc-reduced .ftc-face { transition:none; }
    @media (prefers-reduced-motion: reduce) { .fair-tide-clock .ftc-face { transition:none; } }
    .fair-tide-clock .ftc-sr { position:absolute; width:1px; height:1px; padding:0; margin:-1px; overflow:hidden; clip:rect(0,0,0,0); white-space:nowrap; border:0; }
  `;
  const face = doc.createElement("div"); face.className = "ftc-face"; face.setAttribute("aria-hidden", "true");
  const center = doc.createElement("span"); center.className = "ftc-center"; center.textContent = "Tide"; face.append(center);
  const copy = doc.createElement("div"); copy.className = "ftc-copy";
  const label = doc.createElement("span"); label.className = "ftc-label"; label.textContent = "Sea comes in";
  const time = doc.createElement("span");
  copy.append(label, time);
  const progress = doc.createElement("span"); progress.className = "ftc-sr";
  progress.setAttribute("role", "progressbar"); progress.setAttribute("aria-label", "Incoming tide");
  progress.setAttribute("aria-valuemin", "0"); progress.setAttribute("aria-valuemax", "100");
  const announcement = doc.createElement("span"); announcement.className = "ftc-sr";
  announcement.setAttribute("role", "status"); announcement.setAttribute("aria-live", "polite");
  root.append(style, face, copy, progress, announcement); host.append(root);
  let lastStage = 0;
  return {
    element: root,
    update({ tide, speed = 1, tideSeconds = 240, reducedMotion = false }) {
      const level = Math.max(0, Math.min(1, Number.isFinite(tide) ? tide : 0));
      const percent = Math.round(level * 100);
      const stage = level >= 0.9 ? 3 : level >= 0.75 ? 2 : level >= 0.5 ? 1 : 0;
      const seconds = speed === "slack" ? null : Math.max(0, Math.ceil((1 - level) * tideSeconds * speed));
      const display = seconds === null ? "Slack water" : `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")} left`;
      time.textContent = display;
      face.style.setProperty("--tide", String(percent));
      root.classList.toggle("ftc-warning", stage === 2);
      root.classList.toggle("ftc-critical", stage === 3);
      root.classList.toggle("ftc-reduced", Boolean(reducedMotion));
      progress.setAttribute("aria-valuenow", String(percent));
      progress.setAttribute("aria-valuetext", `${percent}% in, ${display}`);
      if (stage !== lastStage) {
        announcement.textContent = speed === "slack"
          ? ["Tide is low.", "Tide is halfway in.", "Tide is high.", "Tide nearly in."][stage]
          : ["Tide is low.", "Tide is halfway in.", "Tide is high. Time to head back.", "Tide nearly in. Leave now."][stage];
        lastStage = stage;
      }
    },
    dispose() { root.remove(); },
  };
}
