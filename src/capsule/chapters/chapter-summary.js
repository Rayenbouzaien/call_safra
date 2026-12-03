import { escapeHtml } from '../../shared/utils/dom.js';

export function renderChapterSummary(challenge) {
  return `
    <section class="chapter-summary" data-reveal>
      <p class="eyebrow">THE BRIEFING · ${escapeHtml(challenge.yearRange)}</p>
      <h2>${escapeHtml(challenge.title)}</h2>
      <p>${escapeHtml(challenge.summary)}</p>
      <p class="chapter-summary__status">${escapeHtml(challenge.statusMessage)}</p>
    </section>
  `;
}
