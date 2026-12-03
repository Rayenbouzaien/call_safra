import { getThemeById } from '../../design-system/themes/timeline-themes.js';

export function applyTimelineTheme(themeId) {
  const theme = getThemeById(themeId);
  document.documentElement.dataset.timelineStage = theme.id;
  window.dispatchEvent(new CustomEvent('timeline:themechange', { detail: theme }));
}

export function observeTimelineThemes(root = document) {
  const sections = [...root.querySelectorAll('[data-timeline-stage]')];
  if (!sections.length) return () => {};

  if (!('IntersectionObserver' in window)) {
    applyTimelineTheme(sections[0].dataset.timelineStage);
    return () => {};
  }

  const observer = new IntersectionObserver((entries) => {
    const visible = entries
      .filter((entry) => entry.isIntersecting)
      .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
    if (visible) applyTimelineTheme(visible.target.dataset.timelineStage);
  }, {
    root: null,
    rootMargin: '-28% 0px -48% 0px',
    threshold: [0, 0.15, 0.35, 0.6, 0.85],
  });

  sections.forEach((section) => observer.observe(section));
  applyTimelineTheme(sections[0].dataset.timelineStage);
  return () => observer.disconnect();
}
