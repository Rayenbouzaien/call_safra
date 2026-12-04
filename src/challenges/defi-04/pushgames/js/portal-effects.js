const portalOverlay = document.createElement("div");
portalOverlay.className = "portal-overlay";
portalOverlay.setAttribute("aria-hidden", "true");
document.body.append(portalOverlay);

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
if (!reduceMotion) {
  document.documentElement.classList.add("portal-entering");
  window.setTimeout(() => document.documentElement.classList.remove("portal-entering"), 680);
}

document.addEventListener("click", event => {
  if (reduceMotion || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  if (!(event.target instanceof Element)) return;
  const anchor = event.target.closest("a[href]");
  if (!anchor || anchor.target && anchor.target !== "_self" || anchor.hasAttribute("download")) return;

  const destination = new URL(anchor.href, location.href);
  if (destination.origin !== location.origin) return;
  if (destination.pathname === location.pathname && destination.search === location.search && destination.hash) return;

  event.preventDefault();
  document.documentElement.classList.remove("portal-entering");
  document.documentElement.classList.add("portal-exiting");
  const restNoticeDelay = anchor.matches(".btn-lobby") ? 1250 : 300;
  window.setTimeout(() => location.assign(destination.href), restNoticeDelay);
});
