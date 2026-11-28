// Content for Daytrippers: leftovers, creatures, customers, upgrades, and the item icons.
(function () {
  const ITEMS = {
    glass: { name: "Sea Glass", value: 8, color: "#7fd1b9", note: "Smooth as a boiled sweet. Everyone has some." },
    coin: { name: "Grin Coin", value: 22, color: "#ffd23f", note: "Always lands smiling side up." },
    apple: { name: "Glass Apple", value: 40, color: "#9fe3d0", note: "Warm. Hums when nobody looks at it." },
    jar: { name: "Floating Jar", value: 55, color: "#cfe8ff", note: "Wants to go up. Keep the lid on." },
    key: { name: "Rusty Key", value: 60, color: "#c77b4a", note: "Rusts the item to its right when you get home.", trait: "rust" },
    kettle: { name: "Cold Kettle", value: 70, color: "#9bb7c9", note: "Frosted over. Protects neighbouring items from rust.", trait: "frost" },
    shell: { name: "Backwards Shell", value: 85, color: "#ff9fb8", note: "Salty: items beside it sell for 25% more.", trait: "salt" },
    ribbon: { name: "Ribbon of Noon", value: 120, color: "#fff2a8", note: "A strip of daylight. Folds like paper." },
  };
  // What chests hold, by how deep the room is (0 = near the gate).
  const CHEST = [
    ["glass", "glass", "coin", "coin", "apple", "jar"],
    ["coin", "apple", "jar", "key", "kettle", "shell"],
    ["jar", "key", "kettle", "shell", "ribbon", "ribbon"],
  ];
  const ENEMIES = {
    crab: { name: "crab", hp: 3, r: 10, speed: 40, color: "#e05a3a", drop: 0.55 },
    gull: { name: "gull", hp: 1, r: 8, speed: 80, color: "#eef2f6", drop: 0.35 },
    floss: { name: "floss ghost", hp: 2, r: 10, speed: 28, color: "#ff9fc8", drop: 0.5 },
    boss: { name: "Big Tilly", hp: 18, r: 22, speed: 34, color: "#c23b4f", drop: 1 },
  };
  const PERSONAS = [
    { id: "pennywhistle", name: "Mrs. Pennywhistle", blurb: "Retired headmistress. Counts every penny.", skin: "#f1c7a8", hair: "#d9d4cc", hat: "bun", coat: "#5b4a7a", likes: ["kettle", "apple"], gen: 0.85, patience: 2, weak: "story", hates: "pressure" },
    { id: "dez", name: "Dez", blurb: "Mod with a scooter outside. Loves anything shiny.", skin: "#c58c5c", hair: "#2a1d14", hat: "mop", coat: "#3f6b4f", likes: ["coin", "ribbon", "glass"], gen: 1.15, patience: 1, weak: "flattery", hates: "story" },
    { id: "okafor", name: "Dr. Okafor", blurb: "From the Institute. Wants the strange ones.", skin: "#7a4a2c", hair: "#1a1410", hat: "specs", coat: "#e8e2d4", likes: ["jar", "shell", "key"], gen: 1.05, patience: 3, weak: "story", hates: "insult" },
    { id: "sal", name: "Big Sal", blurb: "Fishmonger. Haggles for sport.", skin: "#e3b08a", hair: "#8a3b22", hat: "cap", coat: "#2f5d73", likes: ["shell", "kettle", "glass"], gen: 0.9, patience: 3, weak: "pressure", hates: "flattery" },
    { id: "ashcombe", name: "Lady Ashcombe", blurb: "Collector from up the hill. Pays for rare things.", skin: "#f3d2bf", hair: "#a87b4f", hat: "hat", coat: "#7a2f45", likes: ["ribbon", "apple", "shell"], gen: 1.3, patience: 2, weak: "flattery", hates: "pressure" },
    { id: "hobbs", name: "Father Hobbs", blurb: "The vicar. Kind, and easily guilted.", skin: "#efc3a4", hair: "#bcb5aa", hat: "collar", coat: "#1f232b", likes: ["jar", "coin", "kettle"], gen: 1.0, patience: 3, weak: "story", hates: "insult" },
    { id: "pattersons", name: "The Pattersons", blurb: "Holidaymakers from Leeds. In a hurry.", skin: "#f0c9a6", hair: "#5a3a22", hat: "sunhat", coat: "#d9a441", likes: ["coin", "glass", "apple"], gen: 1.1, patience: 1, weak: "flattery", hates: "story" },
    { id: "grieve", name: "Mr. Grieve", blurb: "The undertaker. Likes cold things.", skin: "#d9cfc4", hair: "#22201d", hat: "tophat", coat: "#15171c", likes: ["kettle", "key", "jar"], gen: 1.2, patience: 2, weak: "pressure", hates: "flattery" },
  ];
  const UPGRADES = [
    { id: "bag", name: "Bigger bag", text: "One more row of pockets.", cost: 150, max: 2 },
    { id: "hook", name: "Sharper boat hook", text: "Your swing hits harder.", cost: 120, max: 3 },
    { id: "coat", name: "Oilskin coat", text: "One more heart.", cost: 100, max: 3 },
    { id: "stall", name: "Extra display table", text: "Show one more item in the shop.", cost: 180, max: 2 },
  ];
  const RULES = { tideSeconds: 240, lifeboatFee: 15, bagCols: 5, bagRows: 2, hearts: 5, tables: 4, customers: 6 };

  // Item icons, drawn at (cx, cy) with size s, so they look the same in the Fair, the bag and the shop.
  function drawIcon(ctx, key, cx, cy, s) {
    const it = ITEMS[key], k = s / 20;
    ctx.save(); ctx.translate(cx, cy); ctx.scale(k, k);
    ctx.lineWidth = 1.6; ctx.strokeStyle = "#121a26"; ctx.fillStyle = it.color;
    const path = (fn) => { ctx.beginPath(); fn(); ctx.fill(); ctx.stroke(); };
    if (key === "glass") path(() => ctx.ellipse(0, 0, 7, 5, 0.4, 0, Math.PI * 2));
    else if (key === "coin") { path(() => ctx.arc(0, 0, 7, 0, Math.PI * 2)); ctx.beginPath(); ctx.arc(0, 0.5, 3.5, 0.2, Math.PI - 0.2); ctx.stroke(); }
    else if (key === "apple") { path(() => ctx.arc(0, 1, 7, 0, Math.PI * 2)); ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(1.5, -9); ctx.stroke(); }
    else if (key === "jar") { path(() => ctx.rect(-5, -5, 10, 12)); ctx.fillStyle = "#8aa0b8"; path(() => ctx.rect(-6, -8, 12, 3)); }
    else if (key === "key") { path(() => ctx.arc(-4, 0, 4, 0, Math.PI * 2)); path(() => ctx.rect(0, -1.5, 9, 3)); path(() => ctx.rect(6, 1.5, 2, 3)); }
    else if (key === "kettle") { path(() => ctx.ellipse(0, 2, 7, 6, 0, 0, Math.PI * 2)); path(() => ctx.rect(5, -1, 5, 2)); ctx.beginPath(); ctx.arc(0, -3, 4, Math.PI, 0); ctx.stroke(); }
    else if (key === "shell") { path(() => { ctx.moveTo(0, 7); ctx.lineTo(-8, -3); ctx.quadraticCurveTo(0, -10, 8, -3); ctx.closePath(); }); ctx.beginPath(); ctx.moveTo(0, 7); ctx.lineTo(0, -6); ctx.moveTo(0, 7); ctx.lineTo(-4, -5); ctx.moveTo(0, 7); ctx.lineTo(4, -5); ctx.stroke(); }
    else if (key === "ribbon") path(() => { ctx.moveTo(-9, -3); ctx.quadraticCurveTo(-3, -8, 0, -2); ctx.quadraticCurveTo(3, 4, 9, -1); ctx.lineTo(9, 3); ctx.quadraticCurveTo(3, 8, 0, 2); ctx.quadraticCurveTo(-3, -4, -9, 1); ctx.closePath(); });
    ctx.restore();
  }
  function iconCanvas(key, px) {
    const c = document.createElement("canvas"), d = Math.min(2, window.devicePixelRatio || 1);
    c.width = px * d; c.height = px * d; const x = c.getContext("2d"); x.scale(d, d); drawIcon(x, key, px / 2, px / 2, px * 0.9);
    c.setAttribute("aria-hidden", "true"); return c;
  }

  window.GAME = { ITEMS, CHEST, ENEMIES, PERSONAS, UPGRADES, RULES, drawIcon, iconCanvas };
})();
