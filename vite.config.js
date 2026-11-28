import { defineConfig } from "vite";
import { copyFile, readdir } from "node:fs/promises";

export default defineConfig({
  root: "prototype",
  publicDir: "../public",
  build: { outDir: "../dist", emptyOutDir: true },
  plugins: [{
    name: "copy-classic-scripts",
    async closeBundle() {
      for (const file of await readdir("prototype")) {
        if (file.endsWith(".js")) await copyFile(`prototype/${file}`, `dist/${file}`);
      }
    },
  }],
});
