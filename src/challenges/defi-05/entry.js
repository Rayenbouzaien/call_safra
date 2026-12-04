/**
 * Défi 05 · Cyber Escape: a visual novel + three terminal challenges (password door, Vigenère cipher, network).
 * The game is a set of static pages in ./game/ (game.html plays prologue → scenes 01–03 and keeps fullscreen
 * across scene changes). It runs in its own iframe, like the other self-contained défis.
 */
const GAME = '/src/challenges/defi-05/game/game.html';

export function render({ challenge, returnHref = '/timeline', returnLabel = 'Time Capsule' }) {
  return `
    <section class="challenge--defi-05">
      <header class="cyber-nav">
        <a href="${returnHref}" data-return-capsule>‹ &nbsp; ${returnLabel}</a>
        <strong>${challenge.title}</strong>
      </header>
      <iframe src="${GAME}" title="Cyber Escape : le Musée de la Civilisation"
        allow="fullscreen; autoplay; clipboard-read; clipboard-write" allowfullscreen></iframe>
    </section>`;
}

export function mount(root) {
  // Give the keyboard to the game (it starts on Enter).
  const frame = root.querySelector('.challenge--defi-05 iframe');
  frame?.addEventListener('load', () => frame.focus(), { once: true });
}
