import { renderCurrentRoute } from './router.js';

const RETURN_CONTEXT_KEY = 'future-time-capsule:return-context';

export function navigate(path, options = {}) {
  const destination = new URL(path, window.location.origin);
  if (destination.origin !== window.location.origin) {
    window.location.assign(destination.href);
    return;
  }

  // Preserve the current browser-history position for native Back navigation.
  history.replaceState(
    { ...(history.state ?? {}), scrollY: window.scrollY },
    '',
    window.location.href,
  );

  if (/^\/defi\/\d+\/?$/.test(destination.pathname)) {
    const returnContext = {
      path: `${window.location.pathname}${window.location.search}`,
      scrollY: window.scrollY,
    };
    sessionStorage.setItem(RETURN_CONTEXT_KEY, JSON.stringify(returnContext));
  }

  history.pushState({ scrollY: 0 }, '', `${destination.pathname}${destination.search}${destination.hash}`);
  renderCurrentRoute({ restoreScroll: options.restoreScroll ?? 0 });
}

export function returnToCapsule() {
  let returnContext;
  try {
    returnContext = JSON.parse(sessionStorage.getItem(RETURN_CONTEXT_KEY) ?? 'null');
  } catch {
    returnContext = null;
  }

  sessionStorage.removeItem(RETURN_CONTEXT_KEY);
  const path = returnContext?.path || '/timeline';
  const destination = new URL(path, window.location.origin);
  history.replaceState({ scrollY: returnContext?.scrollY ?? 0 }, '', `${destination.pathname}${destination.search}${destination.hash}`);
  renderCurrentRoute({ restoreScroll: returnContext?.scrollY ?? 0 });
}

export function handleDocumentNavigation(event) {
  const link = event.target.closest('a[data-link], a[data-return-capsule], button[data-navigate]');
  if (!link) return;

  if (link.matches('a') && (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || link.target === '_blank')) {
    return;
  }

  const target = link.getAttribute('href') || link.dataset.navigate;
  if (!target) return;
  const destination = new URL(target, window.location.origin);
  if (destination.origin !== window.location.origin) return;

  event.preventDefault();
  if (link.hasAttribute('data-return-capsule')) {
    returnToCapsule();
    return;
  }

  navigate(`${destination.pathname}${destination.search}${destination.hash}`);
}
