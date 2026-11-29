// Render the adult character into the coastal sprite atlas using the game's clip and camera angles.
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright";
import { createServer } from "vite";

const server = await createServer({ server: { host: "127.0.0.1", port: 0 }, logLevel: "error" });
await server.listen();
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/oilskin-study.html?panels&corrected`);
  const baked = await page.evaluate(async root => {
    const { bakeCoastalSprites } = await import(`/@fs/${root}/scripts/render-coastal-sprites.js`);
    return bakeCoastalSprites();
  }, process.cwd());
  if (!baked.pixels.startsWith("data:image/webp;")) throw new Error("WebP atlas encoding failed");
  const output = new URL("../public/experimental/coastal-sprites/", import.meta.url);
  await mkdir(output, { recursive: true });
  await writeFile(new URL("adult.webp", output), Buffer.from(baked.pixels.split(",")[1], "base64"));
  await writeFile(new URL("adult.json", output), JSON.stringify(baked.manifest, null, 2) + "\n");
  console.log(`Baked ${baked.manifest.rows * baked.manifest.directions * 2} coastal sprite frames.`);
} finally {
  await browser.close();
  await server.close();
}
