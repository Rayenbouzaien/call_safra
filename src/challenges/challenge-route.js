import { getChallengeByNumber } from './registry.js';
import { applyTimelineTheme } from '../capsule/timeline/theme-controller.js';

let activeChallengeModule = null;
let activeChallenge = null;

function loadChallengeStylesheet(challengeId) {
  let link = document.querySelector('#active-challenge-styles');
  if (!link) {
    link = document.createElement('link');
    link.id = 'active-challenge-styles';
    link.rel = 'stylesheet';
    document.head.append(link);
  }
  link.href = `/src/challenges/${challengeId}/styles/challenge.css`;
}

export async function render({ params }) {
  activeChallenge = getChallengeByNumber(params.challengeNumber);
  if (!activeChallenge) throw new Error(`Challenge ${params.challengeNumber} is not registered.`);

  activeChallengeModule = await activeChallenge.load();
  loadChallengeStylesheet(activeChallenge.id);
  applyTimelineTheme(activeChallenge.timelineStage);
  document.title = `${activeChallenge.title} — FUTURE 2006–2046`;

  return activeChallengeModule.render({ challenge: activeChallenge });
}

export function mount(root, context) {
  activeChallengeModule?.mount?.(root, {
    ...context,
    challenge: activeChallenge,
  });
}
