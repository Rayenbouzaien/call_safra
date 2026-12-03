/** Add a one-time reveal when an annotated element enters the viewport. */
export function observeScrollReveal(root = document) {
  const elements = [...root.querySelectorAll('[data-reveal]')];
  if (!elements.length) return () => {};

  if (!('IntersectionObserver' in window)) {
    elements.forEach((element) => element.classList.add('is-revealed'));
    return () => {};
  }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-revealed');
      entry.target.classList.remove('reveal-pending');
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });

  elements.forEach((element) => {
    element.classList.add('reveal-pending');
    observer.observe(element);
  });

  return () => observer.disconnect();
}
