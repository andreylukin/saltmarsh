import { defineConfig } from "vite";
import { copyFile, readdir } from "node:fs/promises";
import { resolve } from "node:path";

export default defineConfig({
  root: "prototype",
  publicDir: "../public",
  build: { outDir: "../dist", emptyOutDir: true, rollupOptions: { input: { main: resolve("prototype/index.html"), coastKit: resolve("prototype/coast-kit.html"), characterStudies: resolve("prototype/character-studies.html"), oilskinStudy: resolve("prototype/oilskin-study.html"), coatCompare: resolve("prototype/coat-compare.html") } } },
  plugins: [{
    name: "copy-classic-scripts",
    async closeBundle() {
      for (const file of await readdir("prototype")) {
        if (file.endsWith(".js")) await copyFile(`prototype/${file}`, `dist/${file}`);
      }
    },
  }],
});
