export function shouldAnimateLanding({ prefersReducedMotion }) {
  return !prefersReducedMotion;
}

export function shouldRunScrollSequence({ prefersReducedMotion }) {
  return !prefersReducedMotion;
}
