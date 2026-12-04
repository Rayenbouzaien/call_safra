import { CHALLENGES, getChallengeById } from '../../challenges/registry.js';
import { renderOwlGuide } from '../../owl/components/owl-guide.js';
import { OWL_DIALOGUE } from '../../owl/dialogue/dialogue.js';
import { renderChapterSection } from '../chapters/chapter-section.js';
import { renderSummaryDialog, bindSummaryDialog } from '../../shared/components/modal.js';
import { observeTimelineThemes } from '../timeline/theme-controller.js';
import { getThemeById } from '../../design-system/themes/timeline-themes.js';
import { observeScrollReveal } from '../animations/scroll-reveal.js';

export function render() {
  document.title = 'Timeline — FUTURE 2006–2046';
  const totalChapters = String(CHALLENGES.length).padStart(2, '0');
  return `
    <section class="timeline-intro section-shell">
      <div class="timeline-intro__copy">
        <p class="eyebrow"><span class="signal-dot"></span> THE TIME CAPSULE IS OPEN</p>
        <h1>Forty years.<br /><span>${CHALLENGES.length} turning points.</span></h1>
        <p>Move through the timeline. The atmosphere changes with every era, while the owl keeps you oriented.</p>
      </div>
      <div class="timeline-intro__aside">
        ${renderOwlGuide({ state: 'guide', message: OWL_DIALOGUE.timeline, compact: true })}
        <div class="timeline-range"><span>2006</span><div class="timeline-range__line"></div><span>2046</span></div>
      </div>
    </section>
    <div class="timeline-track" id="chapters">
      ${CHALLENGES.map((challenge, index) => {
        const theme = getThemeById(challenge.timelineStage);
        const [startYear, endYear] = challenge.yearRange.split('–');
        return `
          <section class="timeline-era timeline-era--${index + 1}" data-timeline-stage="${theme.id}" id="era-${challenge.number}">
            <div class="timeline-era__backdrop" aria-hidden="true"><span>${startYear}</span></div>
            <div class="timeline-era__inner">
              <div class="timeline-era__heading" data-reveal>
                <span class="timeline-era__number">0${challenge.number} / ${totalChapters}</span>
                <span class="timeline-era__years">${challenge.yearRange}</span>
              </div>
              <div class="timeline-era__story" data-reveal>
                <p class="eyebrow">${theme.label.toUpperCase()}</p>
                <h2>${startYear}<br /><span>to ${endYear}</span></h2>
                <p class="timeline-era__description">${challenge.status === 'playable' ? challenge.summary : 'A new era on the journey. The official challenge briefing will define what this chapter explores.'}</p>
              </div>
              ${renderChapterSection(challenge)}
              <div class="timeline-era__footer">
                <span>SCROLL TO CONTINUE</span>
                ${index < CHALLENGES.length - 1 ? `<a href="#era-${CHALLENGES[index + 1].number}" class="text-link">Next era ↓</a>` : '<span>END OF TIMELINE</span>'}
              </div>
            </div>
          </section>
        `;
      }).join('')}
    </div>
    ${renderSummaryDialog()}
  `;
}

export function mount(root) {
  const disconnectTheme = observeTimelineThemes(root);
  const disconnectReveal = observeScrollReveal(root);
  bindSummaryDialog(root, getChallengeById);
  return () => {
    disconnectTheme();
    disconnectReveal();
  };
}
