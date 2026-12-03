import { escapeHtml } from '../../shared/utils/dom.js';

export function renderChapterSection(challenge) {
  return `
    <article class="chapter-card" data-reveal data-chapter-card="${challenge.number}">
      <div class="chapter-card__meta">
        <span>CHAPTER 0${challenge.number}</span>
        <span>${escapeHtml(challenge.yearRange)}</span>
      </div>
      <h3>${escapeHtml(challenge.title)}</h3>
      <p>${escapeHtml(challenge.description)}</p>
      <div class="chapter-card__actions">
        <a class="text-link" href="${challenge.chapterRoute}" data-link>Open chapter <span aria-hidden="true">↗</span></a>
        <button class="text-button" type="button" data-open-summary="${challenge.id}">Read summary</button>
      </div>
      <span class="chapter-card__index" aria-hidden="true">0${challenge.number}</span>
    </article>
  `;
}
