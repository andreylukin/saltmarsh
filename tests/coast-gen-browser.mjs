import assert from "node:assert/strict";
import { createServer } from "vite";
import { chromium } from "playwright";
import { generateCoast } from "../prototype/coast-gen.js";

const server = await createServer({ server: { host: "127.0.0.1", port: 0 }, logLevel: "error" });
await server.listen();
let browser;
try {
  browser = await chromium.launch();
  for (const [seed, mode] of [[123, ""], [456, "&2d"], [980, ""]]) {
    const page = await browser.newPage();
    try {
      const errors = [];
      page.on("pageerror", error => errors.push(error.message));
      await page.route(/fonts\.(googleapis|gstatic)\.com/, route => route.fulfill({ status: 200, body: "" }));
      await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/?coast&gen&seed=${seed}${mode}`);
      await page.getByRole("button", { name: "Play coastal expedition" }).click();
      await page.waitForFunction(() => window.DIVE?.S?.floor.generated);
      if (!mode) await page.locator('canvas.dive3d[data-character-model="coastal-sprite"]').waitFor();
      else await page.locator("#cv").waitFor({ state: "visible" });
      assert.deepEqual(await page.evaluate(() => Object.keys(window.DIVE.S.floor.rooms)), Object.keys(generateCoast({ seed }).rooms));
      await page.keyboard.down("ArrowUp");
      await page.waitForFunction(() => window.DIVE.S.room !== window.DIVE.S.floor.start);
      await page.keyboard.up("ArrowUp");
      assert.deepEqual(await page.evaluate(() => {
        const { room, floor } = window.DIVE.S;
        return [room.x - floor.start.x, room.y - floor.start.y, room.seen];
      }), [0, -1, true]);
      assert.deepEqual(errors, [], `page errors for seed ${seed}`);
    } finally {
      await page.close();
    }
  }
  console.log("Generated coast starts and crosses a doorway using keyboard input for three seeds in 2D and 3D.");
} finally {
  await browser?.close();
  await server.close();
}
