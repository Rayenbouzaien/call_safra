import { renderOwlGuide } from '../../owl/components/owl-guide.js';
import { OWL_DIALOGUE } from '../../owl/dialogue/dialogue.js';
import { observeScrollReveal } from '../animations/scroll-reveal.js';

export function render() {
  document.title = 'FUTURE 2006–2046 — The Interactive Time Capsule';
  return `
    <section class="home-hero">
      <div class="home-hero__grid" aria-hidden="true"></div>
      <div class="home-hero__content">
        <p class="eyebrow"><span class="signal-dot"></span> NUIT DE L’INFO 2026 · A DIGITAL TIME CAPSULE</p>
        <h1>THE FUTURE<br /><span>IS A JOURNEY.</span></h1>
        <p class="home-hero__lead">One timeline. Five chapters. Forty years of possibilities.</p>
        <div class="home-hero__actions">
          <a class="button button--primary button--large" href="/timeline" data-link>Enter the time capsule <span aria-hidden="true">↗</span></a>
          <span class="home-hero__date">2006 <span>—</span> 2046</span>
        </div>
      </div>
      <div class="home-hero__orb" aria-hidden="true"><span>2046</span></div>
      <div class="home-hero__owl">${renderOwlGuide({ state: 'guide', message: OWL_DIALOGUE.welcome })}</div>
      <div class="home-hero__bottomline"><span>SCROLL THROUGH TIME</span><span>EST. 2006 · DESTINATION 2046</span></div>
    </section>
    <section class="home-intro section-shell" data-reveal>
      <div>
        <p class="eyebrow">THE EXPERIENCE</p>
        <h2>A living interface<br />that moves with time.</h2>
      </div>
      <p class="home-intro__copy">Travel from the early web to a cyberpunk future. At every stop, your guide introduces a chapter and lets you choose how to explore it: read the briefing or enter the challenge.</p>
      <a class="text-link" href="/timeline" data-link>Explore the timeline <span aria-hidden="true">↗</span></a>
    </section>
  `;
}

export function mount(root) {
  return observeScrollReveal(root);
}
