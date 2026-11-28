// Plays one full day headless: register, Gazette, Exchange buy/sell, talk to Marge,
// office, a forced dive, results, next morning. Fails on any page error.
// Usage: node tests/smoke.cjs [screenshot.png]
const path = require("path");
const { chromium } = require("playwright");

const PAGE = "file://" + path.resolve(__dirname, "../prototype/index.html");
const errors = [];
let step = "start";
const check = (ok, what) => { if (!ok) throw new Error("check failed: " + what); };

(async () => {
  const browser = await chromium.launch();
  const pg = await browser.newPage({ viewport: { width: 1200, height: 900 } });
  pg.on("pageerror", (e) => errors.push("pageerror: " + e.message));
  pg.on("console", (m) => { if (m.type() === "error") errors.push("console: " + m.text()); });
  // No network: web fonts get an empty stylesheet.
  await pg.route(/^https?:/, (r) => r.fulfill({ status: 200, contentType: "text/css", body: "" }));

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

  await pg.goto(PAGE);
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

  await browser.close();
  if (errors.length) throw new Error(errors.join("\n"));
  console.log("smoke: ok");
})().catch((e) => { console.error(`smoke: FAILED at "${step}"\n` + e.message); process.exit(1); });
