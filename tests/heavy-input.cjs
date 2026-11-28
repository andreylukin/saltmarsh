const { chromium } = require("playwright");

(async () => {
  const { createServer } = await import("vite");
  const server = await createServer({ server: { host: "127.0.0.1", port: 0 }, logLevel: "error" });
  await server.listen();
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    page.setDefaultTimeout(5000);
    await page.route(/fonts\.(googleapis|gstatic)\.com/, (route) => route.fulfill({ status: 200, contentType: "text/css", body: "" }));
    await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/`);
    await page.waitForFunction(() => window.DIVE && window.INPUT);
    await page.evaluate(() => {
      document.getElementById("modal").hidden = true;
      document.activeElement.blur();
      document.getElementById("dive").hidden = false;
      window.DIVE.start({ night: 1, hearts: 3, dmg: 1, cols: 4, rows: 3, onHud() {}, onEnd() {}, onBag() {}, onLifeboat() {} });
    });
    await page.keyboard.down("j");
    await page.waitForFunction(() => window.DIVE.S.p.chargeTier === 1);
    await page.keyboard.up("j");
    await page.waitForFunction(() => window.DIVE.S.p.attack?.heavy && window.DIVE.S.p.attack.tier === 1);
    await page.waitForFunction(() => !window.DIVE.S.p.attack);
    const canvas = page.locator("#cv");
    const box = await canvas.boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.waitForFunction(() => window.DIVE.S.p.chargeTier === 2);
    await page.mouse.up();
    await page.waitForFunction(() => window.DIVE.S.p.attack?.heavy && window.DIVE.S.p.attack.tier === 2);
    console.log("heavy keyboard and mouse input passed");
  } finally { await browser.close(); await server.close(); }
})().catch((error) => { console.error(error); process.exitCode = 1; });
