import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const repository = resolve(import.meta.dirname, "..");
const chapter = "src/challenges/defi-04";
const portrait = "src/challenges/defi-01/musee/frontend/bibliotheque/assets/minerve.webp";

// The standalone tables use relative URLs and classic scripts. Preserve their paths
// in both Vite modes and expose only the files needed by the browser.
export function casinoFiles() {
  const files = new Set([
    portrait,
    ...["assets/owl.png", "pushidea/index.html", "pushidea/casino.html", "pushidea/cookies.html", "pushidea/reels.html", "styles/museum.css"].map(file => `${chapter}/${file}`),
    ...["ballfight.png", "coin.png", "dice.png", "marble.png", "mines.png", "pinko.png", "rocket.png", "roulette.png", "slot.png", "sumo.png"].map(file => `${chapter}/assets/games/${file}`),
  ]);
  function collect(directory) {
    for (const item of readdirSync(resolve(repository, directory), { withFileTypes: true })) {
      const path = `${directory}/${item.name}`;
      if (item.isDirectory()) collect(path);
      else if (/\.(html|js|css)$/.test(item.name)) files.add(path);
    }
  }
  collect(`${chapter}/pushgames`);
  const mime = { html: "text/html; charset=utf-8", js: "text/javascript; charset=utf-8", css: "text/css; charset=utf-8", webp: "image/webp", png: "image/png" };
  return {
    name: "casino-static-tables",
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const file = request.url.split("?")[0].slice(1);
        if (!files.has(file) || request.url.includes("?import")) return next();
        response.setHeader("Content-Type", mime[file.split(".").pop()]);
        response.end(readFileSync(resolve(repository, file)));
      });
    },
    generateBundle() {
      for (const file of files) {
        this.emitFile({ type: "asset", fileName: file, source: readFileSync(resolve(repository, file)) });
      }
    },
  };
}

