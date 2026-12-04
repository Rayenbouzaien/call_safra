/**
 * Défi 03 · Hoot, la chouette qui se souvient.
 *
 * The story is a self-contained vanilla HTML/CSS/JS application in
 * `defi-03/hoot/`. It is embedded in a full-height iframe so its own global
 * styles, era markers and Pixi-free canvas-free runtime stay isolated from the
 * Time Capsule.
 */
const GAME_URL = '/src/challenges/defi-03/hoot/index.html';

export function render({ challenge, returnHref = '/timeline', returnLabel = 'Time Capsule' }) {
  return `
    <section class="challenge--defi-03">
      <header class="hoot-nav">
        <a class="hoot-nav__back" href="${returnHref}" data-return-capsule>‹ &nbsp; ${returnLabel}</a>
        <span class="hoot-nav__title">${challenge.title}</span>
        <a class="hoot-nav__full" href="${GAME_URL}" target="_blank" rel="noopener">Plein écran ↗</a>
      </header>
      <iframe
        class="challenge--defi-03__frame"
        src="${GAME_URL}"
        title="Hoot: The Owl Who Remembers — choose a prompt, then catch what the AI got wrong"
        allow="fullscreen"
      ></iframe>
    </section>
  `;
}

export function mount(root) {
  root.querySelector('.challenge--defi-03__frame')?.focus({ preventScroll: true });
}
