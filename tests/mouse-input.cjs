const { chromium } = require("playwright");
(async () => {
  const { createServer } = await import("vite");
  const server = await createServer({ server: { host: "127.0.0.1", port: 0 }, logLevel: "error" });
  await server.listen();
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage(); page.setDefaultTimeout(5000);
    await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/?2d`);
    await page.waitForFunction(() => window.DIVE && window.INPUT);
    await page.evaluate(() => {
      document.getElementById("modal").hidden = true; document.activeElement.blur(); document.getElementById("dive").hidden = false;
      window.DIVE.start({ night: 1, hearts: 3, dmg: 1, cols: 4, rows: 3, onHud() {}, onEnd() {}, onBag() {}, onLifeboat() {} });
      window.DIVE.input.setSetting("mouseOnly", true);
    });
    const box = await page.locator("#cv").boundingBox();
    const clickAt = (x, y, button = "left") => page.mouse.click(box.x + x / 480 * box.width, box.y + y / 320 * box.height, { button });
    await clickAt(330, 260);
    await page.waitForFunction(() => window.DIVE.S.p.x > 260);
    await page.evaluate(() => { const s = window.DIVE.S; s.enemies.push({ type: "crab", x: s.p.x + 28, y: s.p.y, r: 10, hp: 20, max: 20, st: "rest", tm: 100, ang: 0, flash: 0, kx: 0, ky: 0 }); });
    const enemy = await page.evaluate(() => ({ x: window.DIVE.S.enemies[0].x, y: window.DIVE.S.enemies[0].y }));
    await clickAt(enemy.x, enemy.y);
    await page.waitForFunction(() => window.DIVE.S.enemies[0].hp < 20);
    await page.evaluate(() => { window.DIVE.S.enemies = []; });
    const player = await page.evaluate(() => ({ x: window.DIVE.S.p.x, y: window.DIVE.S.p.y }));
    await clickAt(player.x, player.y - 80, "right");
    await page.waitForFunction(() => window.DIVE.S.p.dodgeFrame > 0 && window.DIVE.S.p.dy < -0.9);
    console.log("mouse movement, attack and dodge passed");
  } finally { await browser.close(); await server.close(); }
})().catch((error) => { console.error(error); process.exitCode = 1; });
