import { renderCurrentRoute } from './router.js';
import { handleDocumentNavigation } from './navigation.js';

export function startApp() {
  const appRoot = document.querySelector('#app');
  if (!appRoot) throw new Error('The application root #app was not found.');

  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

  document.addEventListener('click', handleDocumentNavigation);
  window.addEventListener('popstate', (event) => {
    renderCurrentRoute({ restoreScroll: event.state?.scrollY ?? 0, scrollToHash: false });
  });

  renderCurrentRoute();
}
