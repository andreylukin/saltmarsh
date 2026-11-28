import assert from "node:assert/strict";
import { createServer } from "vite";
import { chromium } from "playwright";

const server = await createServer({ server: { host: "127.0.0.1", port: 0 }, logLevel: "error" });
await server.listen();
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/?2d`);
  const result = await page.evaluate(async () => {
    const { createLookdev } = await import("/lookdev.js");
    const scene = { add(object) { this.group = object; object.parent = this; }, remove(object) { object.parent = null; } }, visual = createLookdev(scene);
    await visual.ready;
    let signs = 0;
    scene.group.traverse((node) => { if (node.name === "weathered fair lettering") signs++; });
    visual.dispose();
    return { signs, removed: scene.group.parent === null };
  });
  assert.deepEqual(result, { signs: 2, removed: true });
  console.log("Period fair lettering appears on both stalls and is disposed.");
} finally { await browser.close(); await server.close(); }
