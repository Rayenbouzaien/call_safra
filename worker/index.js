// The museum's Worker: défi 1's API under /defi-01/api/*, every other path from the static files.
import { handle as defi01, PREFIX as DEFI01 } from "./defi01/api.js";

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname.startsWith(`${DEFI01}/api/`)) return defi01(request, env);
    return env.ASSETS.fetch(request);
  },
};
