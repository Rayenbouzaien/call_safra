const entrance = '/src/challenges/defi-04/pushidea/index.html';

export function render({ challenge, returnHref = '/timeline', returnLabel = 'Time Capsule' }) {
  return `
    <section class="challenge--defi-04">
      <header class="casino-nav">
        <a href="${returnHref}" data-return-capsule>‹ &nbsp; ${returnLabel}</a>
        <strong>${challenge.title}</strong>
      </header>
      <iframe src="${entrance}" title="Casino 2046 entrance and game tables"></iframe>
    </section>`;
}
