export function renderSiteHeader() {
  const onChallengeRoute = /^\/defi\/\d+\/?$/.test(window.location.pathname);
  const capsuleHref = onChallengeRoute ? '/timeline' : '/';
  const returnAttribute = onChallengeRoute ? 'data-return-capsule' : 'data-link';
  const chapterAttribute = onChallengeRoute ? 'data-return-capsule' : 'data-link';

  return `
    <header class="site-header">
      <a class="brand" href="${capsuleHref}" ${returnAttribute} aria-label="FUTURE 2006–2046 home">
        <span class="brand__symbol" aria-hidden="true">F/46</span>
        <span class="brand__name">FUTURE <span>2006—2046</span></span>
      </a>
      <nav class="site-nav" aria-label="Main navigation">
        <a class="site-nav__link" href="/timeline" ${returnAttribute}>${onChallengeRoute ? 'Return to capsule' : 'Timeline'}</a>
        <a class="site-nav__link site-nav__link--accent" href="/timeline#chapters" ${chapterAttribute}>Chapters <span aria-hidden="true">↗</span></a>
      </nav>
    </header>
  `;
}
