// Where the Python API lives.
// Empty when the pages and the API share a server (uvicorn locally, or the Render service itself).
// On the museum site (Cloudflare), the library calls the API deployed on Render from render.yaml.
// If Render gave the service another address, change it here, and keep ALLOWED_ORIGINS on
// Render set to the museum's address.
(() => {
  const host = location.hostname;
  const sameServer = host === "localhost" || host === "127.0.0.1" || host.endsWith(".onrender.com");
  window.MUSEE_API = sameServer ? "" : "https://minerve-musee-api.onrender.com";
})();
