// Where the analysis API lives.
// - In the museum (Cloudflare, or `wrangler dev`), the pages are under /src/… and the API is
//   the museum's Worker at /defi-01/api/… (worker/defi01).
// - Served by the Python server (uvicorn backend.main:app), the pages and the API share the
//   root, so the prefix is empty.
// To use an API on another site, put its address here and list this site in ALLOWED_ORIGINS there.
window.MUSEE_API = location.pathname.startsWith("/src/") ? "/defi-01" : "";
