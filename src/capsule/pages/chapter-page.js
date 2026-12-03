import { getChallengeByNumber } from '../../challenges/registry.js';
import { renderOwlGuide } from '../../owl/components/owl-guide.js';
import { OWL_DIALOGUE } from '../../owl/dialogue/dialogue.js';
import { renderChapterSummary } from '../chapters/chapter-summary.js';
import { applyTimelineTheme } from '../timeline/theme-controller.js';
import { observeScrollReveal } from '../animations/scroll-reveal.js';

export function render({ params }) {
  const challenge = getChallengeByNumber(params.chapterNumber);
  if (!challenge) throw new Error(`Chapter ${params.chapterNumber} is not registered.`);
  document.title = `Chapter ${challenge.number} — FUTURE 2006–2046`;

  return `
    <section class="chapter-page section-shell">
      <div class="chapter-page__topline">
        <a class="back-link" href="/timeline" data-link>← Back to timeline</a>
        <span class="eyebrow">CHAPTER 0${challenge.number} · ${challenge.yearRange}</span>
      </div>
      <div class="chapter-page__hero" data-reveal>
        <div>
          <p class="eyebrow">THE NEXT POINT IN TIME</p>
          <h1>${challenge.yearRange}<br /><span>Chapter 0${challenge.number}</span></h1>
          <p class="chapter-page__lead">${challenge.description}</p>
        </div>
        ${renderOwlGuide({ state: 'guide', message: OWL_DIALOGUE.chapter })}
      </div>
      ${renderChapterSummary(challenge)}
      <div class="chapter-page__choices">
        <a class="button button--primary button--large" href="${challenge.route}" data-link>Enter the challenge <span aria-hidden="true">↗</span></a>
        <a class="button button--quiet" href="/timeline#era-${challenge.number}" data-link>Stay on the timeline</a>
      </div>
      <p class="chapter-page__footnote">The challenge opens as an independent mini-application. Your place in the timeline is saved for the return journey.</p>
    </section>
  `;
}

export function mount(root, { params }) {
  const challenge = getChallengeByNumber(params.chapterNumber);
  if (challenge) applyTimelineTheme(challenge.timelineStage);
  return observeScrollReveal(root);
}
