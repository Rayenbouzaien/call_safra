/**
 * Défi 01 · A2TS « Info ou intox ? » — La Bibliothèque oubliée (2006).
 * The library is a self-contained page (musee/frontend/bibliotheque/); the capsule embeds it
 * in a full-height frame so its own scripts, styles and videos stay isolated from the capsule.
 */
const LIBRARY_URL = '/src/challenges/defi-01/musee/frontend/bibliotheque/index.html';

export function render({ challenge }) {
  return `
    <section class="challenge-app challenge--defi-01">
      <header class="challenge--defi-01__bar">
        <a class="challenge--defi-01__back" href="/" data-return-capsule>← Capsule temporelle</a>
        <span class="challenge--defi-01__title">${challenge.yearRange} · ${challenge.title}</span>
        <a class="challenge--defi-01__full" href="${LIBRARY_URL}" target="_blank" rel="noopener">Plein écran ↗</a>
      </header>
      <iframe
        class="challenge--defi-01__frame"
        src="${LIBRARY_URL}"
        title="La Bibliothèque oubliée : vérifier une information avec Minerve"
        allow="autoplay; fullscreen"
      ></iframe>
    </section>
  `;
}

export function mount(root) {
  root.querySelector('.challenge--defi-01__frame')?.focus({ preventScroll: true });
}
