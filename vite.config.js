import { defineConfig } from "vite";

export default defineConfig({
  root: "prototype",
  publicDir: ".",
  build: { outDir: "../dist", emptyOutDir: true },
});
