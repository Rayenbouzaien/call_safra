export function shouldPlayIntro({ hasSeenIntro, prefersReducedMotion }) {
  return !hasSeenIntro && !prefersReducedMotion;
}
