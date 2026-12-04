import { resolve } from "node:path";
import { casinoFiles } from "./casino-files.js";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [casinoFiles()],
  server: { fs: { allow: [resolve(import.meta.dirname, "..")] } },
  build: {
    rollupOptions: {
      input: {
        casino: resolve(import.meta.dirname, "defi/4/index.html"),
        landing: resolve(import.meta.dirname, "index.html"),
        gameverse: resolve(import.meta.dirname, "gameverse.html"),
      },
    },
  },
});
