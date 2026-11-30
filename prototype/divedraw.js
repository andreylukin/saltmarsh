// Draws the dive state S onto the canvas (480x320 logical, scaled 2x).
(function () {
  const G = window.GAME;
  const C = { sand: "#a88f5f", sandDot: "#bba070", plank: "#6a4e37", plankLine: "#4a3526", wall: "#1d2636", pink: "#ff5f8f", yellow: "#ffd23f", ink: "#efe7d6", red: "#c23b4f", teal: "95,211,198", dark: "#0b1018" };
  let cv, ctx;
  const circle = (x, y, r, fill) => { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = fill; ctx.fill(); };
  const font = (px, w = 600) => `${w} ${px}px "Barlow Condensed", "Arial Narrow", sans-serif`;
  function ensure() { if (!cv) { cv = document.getElementById("cv"); ctx = cv.getContext("2d"); } }

  function floor(room, RW, RH) {
    ctx.fillStyle = C.sand; ctx.fillRect(0, 0, RW, RH);
    let h = (room.x * 7 + room.y * 13 + 1) * 2654435761;
    ctx.fillStyle = C.sandDot;
    for (let i = 0; i < 140; i++) { h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0; ctx.fillRect(h % RW, (h >>> 9) % RH, 1.5, 1.5); }
    ctx.fillStyle = C.plank;
    ctx.fillRect(RW / 2 - 30, 0, 60, RH); ctx.fillRect(0, RH / 2 - 26, RW, 52);
    ctx.strokeStyle = C.plankLine; ctx.lineWidth = 1;
    for (let y = 0; y < RH; y += 10) { ctx.beginPath(); ctx.moveTo(RW / 2 - 30, y + 0.5); ctx.lineTo(RW / 2 + 30, y + 0.5); ctx.stroke(); }
    for (let x = 0; x < RW; x += 10) { ctx.beginPath(); ctx.moveTo(x + 0.5, RH / 2 - 26); ctx.lineTo(x + 0.5, RH / 2 + 26); ctx.stroke(); }
  }
  function walls(S) {
    const D = window.DIVE, RW = D.RW, RH = D.RH, W = D.WALL, GP = D.GAP, room = S.room, locked = room.kind === "boss" && S.enemies.length > 0;
    ctx.fillStyle = C.wall;
    ctx.fillRect(0, 0, RW, W); ctx.fillRect(0, RH - W, RW, W); ctx.fillRect(0, 0, W, RH); ctx.fillRect(RW - W, 0, W, RH);
    for (let x = 0; x < RW; x += 12) { ctx.fillStyle = (x / 12) % 2 ? C.pink : C.ink; ctx.fillRect(x, W - 3, 12, 3); ctx.fillRect(x, RH - W, 12, 3); }
    const gap = (d) => {
      const horiz = d === "n" || d === "s", x = horiz ? RW / 2 - GP : d === "w" ? 0 : RW - W, y = horiz ? (d === "n" ? 0 : RH - W) : RH / 2 - GP;
      const w = horiz ? GP * 2 : W, h = horiz ? W : GP * 2;
      ctx.fillStyle = C.dark; ctx.fillRect(x, y, w, h);
      if (locked || room.gates?.[d]) { ctx.fillStyle = room.gates?.[d] && !locked ? "#d8b773" : C.red; for (let k = 0; k < 6; k++) horiz ? ctx.fillRect(x + 3 + k * (w / 6), y, 3, h) : ctx.fillRect(x, y + 3 + k * (h / 6), w, 3); }
    };
    for (const d of Object.keys(room.doors)) gap(d);
    if (room.kind === "gate") {
      ctx.fillStyle = C.plank; ctx.fillRect(RW / 2 - GP, RH - W, GP * 2, W);
      ctx.fillStyle = C.yellow; ctx.font = font(12, 700); ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("EXIT", RW / 2, RH - W / 2);
    }
  }
  function prop(p) {
    if (p.name === "stall") { ctx.fillStyle = "#2a3346"; ctx.fillRect(p.x, p.y + 6, p.w, p.h - 6); for (let k = 0; k < 6; k++) { ctx.fillStyle = k % 2 ? C.ink : C.pink; ctx.fillRect(p.x + (k * p.w) / 6, p.y, p.w / 6, 8); } }
    else if (p.name === "barrel") { circle(p.x + p.w / 2, p.y + p.h / 2, p.w / 2, "#6b4a30"); ctx.strokeStyle = "#3b2818"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(p.x + p.w / 2, p.y + p.h / 2, p.w / 2 - 3, 0, Math.PI * 2); ctx.stroke(); }
    else if (p.name === "bench") { ctx.fillStyle = "#7a5a3c"; ctx.fillRect(p.x, p.y, p.w, p.h); ctx.fillStyle = "#4a3526"; ctx.fillRect(p.x, p.y + p.h / 2 - 1, p.w, 2); }
    else { ctx.fillStyle = "#8a6a40"; ctx.fillRect(p.x, p.y, p.w, p.h); ctx.strokeStyle = "#4a3526"; ctx.lineWidth = 2; ctx.strokeRect(p.x + 1, p.y + 1, p.w - 2, p.h - 2); ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + p.w, p.y + p.h); ctx.stroke(); }
  }
  function chest(c, t) {
    const x = c.x - 13, y = c.y - 10;
    if (!c.opened) { const g = 0.25 + 0.15 * Math.sin(t / 250); circle(c.x, c.y, 24, `rgba(255,210,63,${g})`); }
    for (let k = 0; k < 4; k++) { ctx.fillStyle = k % 2 ? C.ink : C.red; ctx.fillRect(x + k * 6.5, y + (c.opened ? 6 : 4), 6.5, 16); }
    ctx.fillStyle = c.opened ? "#3a1c24" : C.red; ctx.fillRect(x - 1, c.opened ? y - 2 : y, 28, c.opened ? 6 : 6);
    if (!c.opened) { ctx.fillStyle = C.yellow; ctx.fillRect(c.x - 2, y, 4, 20); }
  }
  function enemy(e, t) {
    const col = G.ENEMIES[e.type].color, shake = e.st === "wind" ? Math.sin(t / 25) * 1.5 : 0, x = e.x + shake, y = e.y;
    ctx.save(); ctx.translate(x, y);
    if (e.type === "crab" || e.type === "boss") {
      const s = e.type === "boss" ? 2.1 : 1, lift = e.st === "wind" ? -4 : 0;
      ctx.scale(s, s);
      ctx.strokeStyle = col; ctx.lineWidth = 2; for (let k = -1; k <= 1; k += 2) for (let j = 0; j < 3; j++) { ctx.beginPath(); ctx.moveTo(k * 6, 2 + j * 2); ctx.lineTo(k * 13, 5 + j * 3); ctx.stroke(); }
      circle(-10, -7 + lift, 4.5, col); circle(10, -7 + lift, 4.5, col);
      ctx.beginPath(); ctx.ellipse(0, 0, 10, 7, 0, 0, Math.PI * 2); ctx.fillStyle = col; ctx.fill();
      circle(-3, -6, 2, C.ink); circle(3, -6, 2, C.ink); circle(-3, -6, 1, "#111"); circle(3, -6, 1, "#111");
      if (e.type === "boss") { for (let k = 0; k < 4; k++) { ctx.fillStyle = k % 2 ? C.ink : C.yellow; ctx.fillRect(-8 + k * 4, -14, 4, 5); } }
    } else if (e.type === "gull") {
      const flap = Math.sin(t / 70 + e.ang) * 4, hover = e.st === "wind" ? 8 : 0;
      ctx.fillStyle = "rgba(0,0,0,.25)"; ctx.beginPath(); ctx.ellipse(0, 8, 6 + hover / 2, 2.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.translate(0, -hover); ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(-10, -2 + flap); ctx.quadraticCurveTo(-4, -6, 0, 0); ctx.quadraticCurveTo(4, -6, 10, -2 + flap); ctx.stroke();
      circle(0, 0, 3, col); circle(2.5, -0.5, 1.2, C.yellow);
    } else {
      const sw = e.st === "wind" ? 1.25 + 0.1 * Math.sin(t / 40) : 1 + 0.05 * Math.sin(t / 300);
      ctx.scale(sw, sw); ctx.globalAlpha = 0.92;
      circle(-5, 1, 7, col); circle(5, 1, 7, col); circle(0, -4, 8, "#ffc2dc"); ctx.globalAlpha = 1;
      circle(-3, -3, 1.6, "#3a1c2c"); circle(3, -3, 1.6, "#3a1c2c");
    }
    ctx.restore();
    if (e.flash > 0) circle(x, y, e.r + 2, "rgba(255,255,255,.7)");
    if (e.st === "wind") { ctx.fillStyle = C.yellow; ctx.font = font(16, 700); ctx.textAlign = "center"; ctx.fillText("!", x, y - e.r - 10); }
    if (e.type !== "boss" && e.hp < e.max) { ctx.fillStyle = "#2a1515"; ctx.fillRect(x - 10, y + e.r + 4, 20, 3); ctx.fillStyle = "#ff5a52"; ctx.fillRect(x - 10, y + e.r + 4, (20 * e.hp) / e.max, 3); }
  }
  function player(p, t) {
    if (p.inv > 0 && Math.floor(t / 70) % 2) return;
    const ang = Math.atan2(p.fy, p.fx);
    if (p.charging) {
      ctx.strokeStyle = p.chargeTier === 2 ? "#ff5f8f" : "#ffd23f"; ctx.lineWidth = p.chargeTier ? 3 : 1;
      ctx.beginPath(); ctx.arc(p.x, p.y, 13 + Math.min(1, p.chargeFrames / 45) * 5, 0, Math.PI * 2); ctx.stroke();
    }
    if (p.swing > 0) {
      const k = 1 - p.swing / 0.16; ctx.strokeStyle = `rgba(255,210,63,${0.9 - k * 0.6})`; ctx.lineWidth = 5; ctx.lineCap = "round";
      ctx.beginPath(); ctx.arc(p.x, p.y, 24, ang - 1.2 + k * 0.4, ang + 1.2 - (1 - k) * 0.4); ctx.stroke();
    }
    ctx.fillStyle = "rgba(0,0,0,.28)"; ctx.beginPath(); ctx.ellipse(p.x, p.y + 7, 8, 3, 0, 0, Math.PI * 2); ctx.fill();
    circle(p.x, p.y, 8, "#2b3242"); circle(p.x, p.y - 3, 4.5, "#efe7d6");
    ctx.strokeStyle = "#c9b48a"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(p.x + p.fx * 5, p.y + p.fy * 5); ctx.lineTo(p.x + p.fx * 15, p.y + p.fy * 15); ctx.stroke();
    circle(p.x - p.fy * 7, p.y + p.fx * 7, 2.5, C.yellow);
  }
  function minimap(S, RW) {
    const rooms = Object.values(S.floor.rooms), s = 9, width = S.floor.width ?? 4, height = S.floor.height ?? 3;
    const ox = RW - width * (s + 2) - 22, oy = 22;
    ctx.save();
    ctx.fillStyle = "#101927e6"; ctx.fillRect(ox - 5, 10, width * 11 + 9, height * 11 + 16);
    ctx.fillStyle = "#d2c7b1"; ctx.font = font(6, 600); ctx.textAlign = "left"; ctx.textBaseline = "alphabetic"; ctx.fillText(S.floor.generated ? "COAST MAP" : "FAIR MAP", ox, 17);
    for (const r of rooms) if (r.seen) {
      const x = ox + r.x * (s + 2), y = oy + r.y * (s + 2);
      for (const side of Object.keys(r.doors)) {
        ctx.fillStyle = r.gates?.[side] ? "#d8b773" : "#88919a";
        if (side === "n" || side === "s") ctx.fillRect(x + 3, side === "n" ? y - 2 : y + s, 3, 2);
        else ctx.fillRect(side === "w" ? x - 2 : x + s, y + 3, 2, 3);
      }
    }
    for (const r of rooms) {
      if (!r.seen && !Object.keys(r.doors).some((d) => { const n = S.floor.rooms[S.floor.key(r.x + { n: 0, s: 0, w: -1, e: 1 }[d], r.y + { n: -1, s: 1, w: 0, e: 0 }[d])]; return n && n.seen; })) continue;
      ctx.fillStyle = r === S.room ? C.yellow : r.seen ? (r.kind === "boss" ? C.pink : "rgba(239,231,214,.55)") : "rgba(239,231,214,.15)";
      const x = ox + r.x * (s + 2), y = oy + r.y * (s + 2);
      ctx.fillRect(x, y, s, s);
      if (r.seen) for (const [side, blocked] of Object.entries(r.gates || {})) if (blocked) {
        ctx.fillStyle = "#d8b773";
        if (side === "n" || side === "s") ctx.fillRect(x + 2, side === "n" ? y - 1 : y + s, 5, 2);
        else ctx.fillRect(side === "w" ? x - 1 : x + s, y + 2, 2, 5);
      }
    }
    ctx.restore();
  }

  function frame(S, t) {
    ensure(); if (!S) return;
    const D = window.DIVE, RW = D.RW, RH = D.RH;
    ctx.setTransform(cv.width / RW, 0, 0, cv.height / RH, 0, 0);
    ctx.clearRect(0, 0, RW, RH);
    ctx.save();
    const shake = S.settings.reducedMotion ? 0 : S.shake * S.settings.shake / 100;
    if (shake > 0.3) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    floor(S.room, RW, RH);
    const tw = 6 + S.tide * 40 + (S.settings.reducedMotion ? 0 : Math.sin(t / 500) * 2);
    ctx.fillStyle = `rgba(${C.teal},${0.12 + S.tide * 0.35})`; ctx.fillRect(0, 0, RW, tw); ctx.fillRect(0, RH - tw, RW, tw); ctx.fillRect(0, 0, tw, RH); ctx.fillRect(RW - tw, 0, tw, RH);
    if (S.floor.generated && S.room.gas) { ctx.fillStyle = "rgba(32,160,120,.23)"; ctx.fillRect(0, 0, RW, RH); }
    walls(S);
    for (const p of S.room.props) prop(p);
    if (S.cup) {
      const c = S.cup; ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.angle);
      circle(0, 0, 17, "#d7c3a5"); circle(0, 0, 13, c.stalled ? "#779aa4" : "#b95d68");
      ctx.fillStyle = "#efe7d6"; ctx.fillRect(-14, -2, 28, 4); ctx.fillRect(-2, -14, 4, 28); ctx.restore();
      circle(c.leverX, c.leverY, 5, c.stalled ? "#77c6a0" : "#ffd23f");
    }
    if (S.room.chest) chest(S.room.chest, t);
    const pass = S.room.explorationPickup;
    if (pass && !pass.claimed) { circle(pass.x, pass.y, 11, "rgba(218,181,100,.3)"); ctx.fillStyle = "#e5c57d"; ctx.fillRect(pass.x - 5, pass.y - 7, 10, 14); ctx.fillStyle = "#423c32"; ctx.fillRect(pass.x - 3, pass.y - 3, 6, 2); }
    const artifact = S.room.artifactPickup;
    if (S.floor.generated && artifact && !artifact.claimed) {
      circle(artifact.x, artifact.y, 12, "rgba(95,211,198,.35)");
      circle(artifact.x, artifact.y, 5, "#8ee5cf");
    }
    for (const it of S.room.loot) { const b = Math.sin(t / 220 + it.x) * 1.5; circle(it.x, it.y + b, 10, "rgba(255,242,168,.22)"); G.drawIcon(ctx, it.key, it.x, it.y + b, 15); }
    for (const s of S.shots) { circle(s.x, s.y, s.r + 1, "rgba(255,159,200,.45)"); circle(s.x, s.y, s.r - 1.5, "#ffd6e8"); }
    for (const e of S.enemies) enemy(e, t);
    player(S.p, t);
    for (const q of S.parts) circle(q.x, q.y, 1.6, q.color);
    ctx.restore();
    const g = ctx.createRadialGradient(S.p.x, S.p.y, 40, S.p.x, S.p.y, 300); g.addColorStop(0, "rgba(6,9,15,0)"); g.addColorStop(1, "rgba(6,9,15,.5)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, RW, RH);
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    for (const tx of S.texts) { ctx.globalAlpha = Math.min(1, tx.life * 2); ctx.font = font(11, 700); ctx.fillStyle = "#0b1018"; ctx.fillText(tx.text, tx.x + 0.8, tx.y + 0.8); ctx.fillStyle = tx.color; ctx.fillText(tx.text, tx.x, tx.y); }
    ctx.globalAlpha = 1;
    minimap(S, RW);
    const boss = S.enemies.find((e) => e.type === "boss");
    if (boss) { ctx.fillStyle = "rgba(11,16,24,.8)"; ctx.fillRect(RW / 2 - 90, 20, 180, 14); ctx.fillStyle = C.pink; ctx.fillRect(RW / 2 - 88, 22, (176 * boss.hp) / boss.max, 10); ctx.fillStyle = C.ink; ctx.font = font(10, 700); ctx.fillText("BIG TILLY", RW / 2, 27); }
    if (S.msg) { ctx.font = font(12, 600); const w = ctx.measureText(S.msg).width + 16; ctx.fillStyle = "rgba(11,16,24,.82)"; ctx.fillRect(20, RH - 40, w, 18); ctx.fillStyle = C.ink; ctx.textAlign = "left"; ctx.fillText(S.msg, 28, RH - 31); }
  }

  window.DIVEDRAW = { frame };
})();
