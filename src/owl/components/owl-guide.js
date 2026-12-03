import { OWL_STATES } from '../states/owl-states.js';
import { escapeHtml } from '../../shared/utils/dom.js';

export function renderOwlGuide({ state = 'guide', message = '', compact = false } = {}) {
  const owlState = OWL_STATES[state] ?? OWL_STATES.guide;
  return `
    <aside class="owl-guide ${compact ? 'owl-guide--compact' : ''}" data-owl-state="${owlState.pose}" aria-label="Owl guide">
      <div class="owl-guide__avatar" aria-hidden="true">
        <span class="owl-guide__halo"></span>
        <img class="owl-guide__art" src="/assets/owl/owl-placeholder.svg" alt="" />
        <span class="owl-guide__status">${owlState.symbol}</span>
      </div>
      ${message ? `<div class="owl-guide__speech"><span class="owl-guide__name">ORACLE · YOUR GUIDE</span><p>${escapeHtml(message)}</p></div>` : ''}
    </aside>
  `;
}
