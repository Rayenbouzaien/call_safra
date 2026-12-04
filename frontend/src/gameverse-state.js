export function getWrappedIndex(index, length) {
  if (!Number.isInteger(length) || length < 1) return 0;
  return ((index % length) + length) % length;
}

export function shouldAnimateGameverseTransition({ prefersReducedMotion }) {
  return !prefersReducedMotion;
}
