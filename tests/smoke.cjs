// Plays one full day headless: register, Gazette, Exchange buy/sell, talk to Marge,
// office, a forced dive, results, next morning. Fails on any page error.
// Usage: node tests/smoke.cjs [screenshot.png]
const { chromium } = require("playwright");

const errors = [];
let step = "start";
let server, browser;
const check = (ok, what) => { if (!ok) throw new Error("check failed: " + what); };

(async () => {
  const { createServer } = await import("vite");
  server = await createServer({ server: { host: "127.0.0.1", port: 0 }, logLevel: "error" });
  await server.listen();
  const PAGE = `http://127.0.0.1:${server.httpServer.address().port}/`;
  browser = await chromium.launch();
  const pg = await browser.newPage({ viewport: { width: 1200, height: 900 } });
  await pg.addInitScript(() => { window.claude = { use: async () => null }; });
  pg.on("pageerror", (e) => errors.push("pageerror: " + e.message));
  pg.on("console", (m) => { if (m.type() === "error") errors.push("console: " + m.text()); });
  // No network: web fonts get an empty stylesheet.
  await pg.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ status: 200, contentType: "text/css", body: "" }));

  const modalHas = (text) => pg.waitForFunction((t) => {
    const m = document.getElementById("modal");
    return m && !m.hidden && m.innerText.includes(t);
  }, text, { timeout: 10000 });
  const num = (id) => pg.evaluate((i) => Number(document.getElementById(i).textContent), id);
  const clickWorld = async (x, y) => {
    const box = await pg.locator("#town").boundingBox();
    await pg.mouse.click(box.x + (x / 480) * box.width, box.y + (y / 320) * box.height);
  };
  const back = () => pg.click('#modal button:has-text("Back to the square")');

  await pg.goto(PAGE + "?2d");
  await pg.evaluate(() => { try { localStorage.clear(); } catch (_) {} });
  await pg.reload();

  step = "register";
  await pg.click('button:has-text("Register the company")');
  await pg.waitForSelector(".gazette", { timeout: 10000 });
  await pg.click('button:has-text("Out into the square")');

  step = "exchange";
  // Corn Exchange: buy one, then sell it back for less.
  await clickWorld(95, 60);
  await modalHas("CORN EXCHANGE");
  const money0 = await num("money");
  await pg.click('#modal button:has-text("Buy £"):not([disabled])');
  const money1 = await num("money"), stock1 = await num("stockCount");
  check(money1 < money0 && stock1 === 1, `buy: £${money0} -> £${money1}, stock ${stock1}`);
  await pg.click('#modal button:has-text("Sell all"):not([disabled])');
  const money2 = await num("money"), stock2 = await num("stockCount");
  check(stock2 === 0 && money2 > money1 && money2 < money0, `sell: £${money1} -> £${money2}, stock ${stock2}`);
  await back();

  step = "talk to Marge";
  // Talk to Marge with a suggested line.
  await clickWorld(122, 114);
  await pg.waitForSelector("#modal .chip", { timeout: 10000 });
  await pg.click("#modal .chip");
  await pg.waitForFunction(() => document.querySelectorAll("#modal .say").length >= 2, null, { timeout: 10000 });
  await back();
  if (process.argv[2]) await pg.screenshot({ path: process.argv[2] });

  step = "office";
  await clickWorld(75, 165);
  await modalHas("YOUR OFFICE");
  await back();

  step = "pier gate";
  // The pier gate, then end the dive at once with a known bag.
  await clickWorld(240, 305);
  await modalHas("THE PIER GATE");
  await pg.click('#modal button:has-text("Go in")');
  await pg.waitForFunction(() => window.DIVE && window.DIVE.S && window.DIVE.S.bag, null, { timeout: 10000 });
  step = "remap controls";
  await pg.click('button:has-text("Controls")');
  await pg.getByRole("button", { name: /Swing, binding 1/ }).click();
  await pg.keyboard.press("h");
  await pg.waitForFunction(() => window.DIVE.input.bindings.attack[0] === "key:KeyH");
  await pg.click('button:has-text("Done")');
  await pg.keyboard.press("h");
  await pg.waitForFunction(() => window.DIVE.S.p.swing > 0, null, { timeout: 3000 });
  await pg.evaluate(() => {
    const S = window.DIVE.S;
    S.bag[0] = "kettle"; S.bag[1] = "shell"; S.bag[2] = "glass";
    window.DIVE.end("out");
  });
  step = "results";
  await modalHas("SAFE OUT");
  const results = await pg.evaluate(() => document.getElementById("modal").innerText);
  check(results.includes("(salted)"), "shell salts its neighbours");
  check((await num("stockCount")) === 3, "three trippings in the warehouse");

  step = "next morning";
  await pg.click('#modal button:has-text("Sleep till morning")');
  await pg.waitForSelector(".gazette", { timeout: 10000 });
  check((await num("day")) === 2, "day 2");

  step = "3D view";
  const view = await browser.newPage({ viewport: { width: 1200, height: 900 } });
  await view.addInitScript(() => { window.claude = { use: async () => null }; });
  view.on("pageerror", (e) => errors.push("3D pageerror: " + e.message));
  await view.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ status: 200, contentType: "text/css", body: "" }));
  const model = view.waitForResponse((r) => r.url().endsWith("/models/adventurers/Rogue_Hooded.glb"));
  const clips = view.waitForResponse((r) => r.url().endsWith("/models/anims/humanoid.glb"));
  await view.goto(PAGE);
  check((await model).ok() && (await clips).ok(), "3D character and animation library load");
  await view.waitForSelector("canvas.dive3d", { state: "attached" });
  await view.waitForFunction(() => document.querySelector("canvas.dive3d")?.dataset.characterReady === "true");
  await view.waitForFunction(() => !!window.DIVE);
  await view.evaluate(() => {
    document.getElementById("modal").hidden = true;
    document.getElementById("dive").hidden = false;
    window.DIVE.start({ night: 1, hearts: 3, dmg: 1, cols: 4, rows: 3, onHud: () => {}, onEnd: () => {}, onBag: () => {}, onLifeboat: () => {} });
  });
  await view.waitForFunction(() => document.querySelector("canvas.dive3d")?.width > 0);
  const projected = await view.evaluate(() => {
    const r = document.querySelector("canvas.dive3d").getBoundingClientRect();
    return window.DIVE_PROJECT_POINTER(r.left + r.width / 2, r.top + r.height / 2);
  });
  check(Math.abs(projected.x - 240) < 1 && Math.abs(projected.y - 160) < 1, "3D pointer projects onto the room");
  await view.close();
  if (errors.length) throw new Error(errors.join("\n"));
  console.log("smoke: ok");
})().catch((e) => { console.error(`smoke: FAILED at "${step}"\n` + e.message + (errors.length ? `\n${errors.join("\n")}` : "")); process.exitCode = 1; }).finally(async () => { if (browser) await browser.close(); if (server) await server.close(); });
