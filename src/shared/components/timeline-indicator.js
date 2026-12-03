export function renderTimelineIndicator(activeNumber = 1) {
  return `
    <div class="timeline-indicator" aria-label="Five chapters in the timeline">
      ${[1, 2, 3, 4, 5].map((number) => `
        <span class="timeline-indicator__dot ${number === activeNumber ? 'is-active' : ''}" aria-label="Chapter ${number}"></span>
      `).join('')}
    </div>
  `;
}
