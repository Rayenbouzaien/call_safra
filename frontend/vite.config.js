import { resolve } from "node:path";
import { defineConfig } from "vite";

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        landing: resolve(import.meta.dirname, "index.html"),
        gameverse: resolve(import.meta.dirname, "gameverse.html"),
      },
    },
  },
});
