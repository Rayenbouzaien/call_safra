/**
 * Independent entry point for Défi 05.
 * Implement this challenge here and inside its own pages/components/logic folders.
 * Do not place challenge-specific functionality in the Time Capsule or shared folders.
 */
export function render({ challenge }) {
  return `
    <section class="challenge-app challenge--defi-05">
      <header class="challenge-app__header">
        <a class="challenge-app__brand" href="/timeline" data-return-capsule>FUTURE <span>2006—2046</span></a>
        <span class="challenge-app__label">INDEPENDENT WORLD · CHAPTER 05</span>
      </header>
      <div class="challenge-app__main">
        <p class="challenge-app__eyebrow">${challenge.yearRange} · NUIT DE L’INFO 2026</p>
        <h1>${challenge.title}</h1>
        <p class="challenge-app__description">The architecture is ready. The official challenge brief has not been supplied yet, so no challenge mechanics have been invented.</p>
        <div class="challenge-app__status">
          <span class="challenge-app__status-dot"></span>
          <div>
            <strong>Waiting for the challenge brief</strong>
            <p>Build this mini-application inside <code>src/challenges/defi-05/</code>.</p>
          </div>
        </div>
        <a class="challenge-app__exit" href="/timeline" data-return-capsule>← Return to the Time Capsule</a>
      </div>
      <footer class="challenge-app__footer"><span>WORLD 05</span><span>CONNECTED TO THE TIME CAPSULE</span></footer>
    </section>
  `;
}

export function mount(_root, { challenge }) {
  // Add challenge-specific event listeners here when the official brief is available.
  console.info(`[${challenge.id}] placeholder mounted`);
}
