/**
 * Theme presentation metadata only. Chapter years and challenge ownership live in
 * src/challenges/registry.js to avoid maintaining the same timeline data twice.
 */
export const TIMELINE_THEMES = Object.freeze([
  { id: 'retro-2006', label: 'Retro digital' },
  { id: 'modern-2011', label: 'The connected era' },
  { id: 'future-2021', label: 'Advanced digital' },
  { id: 'immersive-2031', label: 'Immersive intelligence' },
  { id: 'cyberpunk-2041', label: 'Beyond the horizon' },
]);

export function getThemeById(themeId) {
  return TIMELINE_THEMES.find((theme) => theme.id === themeId) ?? TIMELINE_THEMES[0];
}
