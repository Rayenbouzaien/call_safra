import { escapeHtml } from '../utils/dom.js';

export function renderSummaryDialog() {
  return `
    <dialog class="summary-dialog" id="summary-dialog" aria-labelledby="summary-dialog-title">
      <div class="summary-dialog__topline">
        <span class="eyebrow">CHAPTER BRIEFING</span>
        <button class="icon-button" type="button" data-close-summary aria-label="Close summary">✕</button>
      </div>
      <h2 id="summary-dialog-title">Challenge summary</h2>
      <div id="summary-dialog-content" class="summary-dialog__content"></div>
      <div class="summary-dialog__actions">
        <button class="button button--quiet" type="button" data-close-summary>Close briefing</button>
        <a class="button button--primary" id="summary-enter-link" href="/timeline" data-link>Enter challenge <span aria-hidden="true">↗</span></a>
      </div>
    </dialog>
  `;
}

export function bindSummaryDialog(root, getChallenge) {
  const dialog = root.querySelector('#summary-dialog');
  if (!dialog) return;

  root.querySelectorAll('[data-open-summary]').forEach((trigger) => {
    trigger.addEventListener('click', () => {
      const challenge = getChallenge(trigger.dataset.openSummary);
      if (!challenge) return;
      dialog.querySelector('#summary-dialog-title').textContent = challenge.title;
      dialog.querySelector('#summary-dialog-content').innerHTML = `
        <p>${escapeHtml(challenge.summary)}</p>
        <p class="summary-dialog__note">${escapeHtml(challenge.statusMessage)}</p>
      `;
      const enterLink = dialog.querySelector('#summary-enter-link');
      enterLink.href = challenge.route;
      enterLink.dataset.link = '';
      dialog.showModal();
    });
  });

  dialog.querySelectorAll('[data-close-summary]').forEach((button) => {
    button.addEventListener('click', () => dialog.close());
  });
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
}
