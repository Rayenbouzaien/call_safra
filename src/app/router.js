import { routeTable } from './route-table.js';
import { renderSiteHeader } from '../shared/components/site-header.js';
import { renderSiteFooter } from '../shared/components/site-footer.js';

let renderSequence = 0;
let activePageCleanup = null;

function findRoute(pathname) {
  for (const route of routeTable) {
    const match = pathname.match(route.pattern);
    if (match) return { ...route, routeParams: route.params?.(match) ?? {} };
  }
  return null;
}

export async function renderCurrentRoute({ restoreScroll = 0, scrollToHash = true } = {}) {
  const currentSequence = ++renderSequence;
  activePageCleanup?.();
  activePageCleanup = null;

  const appRoot = document.querySelector('#app');
  const pathname = window.location.pathname;
  const route = findRoute(pathname);
  if (!/^\/defi\/\d+\/?$/.test(pathname)) {
    document.querySelector('#active-challenge-styles')?.remove();
  }

  const isChallengeRoute = /^\/defi\/\d+\/?$/.test(pathname);
  const footer = isChallengeRoute ? '' : renderSiteFooter();

  appRoot.innerHTML = `
    <div class="app-shell ${isChallengeRoute ? 'app-shell--challenge' : ''}">
      ${isChallengeRoute ? '' : renderSiteHeader()}
      <main id="page-view" class="page-view" tabindex="-1">
        <div class="page-loading" role="status">Opening the time capsule…</div>
      </main>
      ${footer}
    </div>
  `;

  const pageRoot = appRoot.querySelector('#page-view');
  document.body.dataset.route = pathname;

  try {
    if (!route) {
      document.title = 'Page not found — FUTURE 2006–2046';
      pageRoot.innerHTML = `
        <section class="not-found section-shell">
          <p class="eyebrow">SIGNAL LOST · 404</p>
          <h1>This destination is outside the timeline.</h1>
          <p>The address may be incorrect, or this chapter has not been created.</p>
          <a class="button button--primary" href="/timeline" data-link>Return to the timeline</a>
        </section>
      `;
      return;
    }

    const page = await route.load();
    if (currentSequence !== renderSequence) return;

    const context = { params: route.routeParams, pathname };
    const markup = await page.render(context);
    if (currentSequence !== renderSequence) return;

    pageRoot.innerHTML = markup;
    const cleanup = page.mount?.(pageRoot, context);
    if (typeof cleanup === 'function') activePageCleanup = cleanup;

    await new Promise((resolve) => requestAnimationFrame(resolve));
    if (currentSequence !== renderSequence) return;

    const hashTarget = scrollToHash && window.location.hash ? document.querySelector(window.location.hash) : null;
    if (hashTarget) {
      hashTarget.scrollIntoView({ behavior: 'auto', block: 'start' });
    } else {
      window.scrollTo({ top: Math.max(0, restoreScroll), left: 0, behavior: 'auto' });
    }
    pageRoot.focus({ preventScroll: true });
  } catch (error) {
    console.error('[Time Capsule] Route rendering failed:', error);
    if (currentSequence !== renderSequence) return;
    pageRoot.innerHTML = `
      <section class="error-state section-shell">
        <p class="eyebrow">SYSTEM ERROR</p>
        <h1>This part of the timeline could not be loaded.</h1>
        <p>Refresh the page. If the problem continues, check the browser console.</p>
        <a class="button button--primary" href="/timeline" data-link>Return to the timeline</a>
      </section>
    `;
  }
}
