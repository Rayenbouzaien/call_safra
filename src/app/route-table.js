export const routeTable = [
  {
    pattern: /^\/$/,
    load: () => import('../capsule/pages/home-page.js'),
  },
  {
    pattern: /^\/timeline\/?$/,
    load: () => import('../capsule/pages/timeline-page.js'),
  },
  {
    pattern: /^\/chapter\/(\d+)\/?$/,
    load: () => import('../capsule/pages/chapter-page.js'),
    params: (match) => ({ chapterNumber: Number(match[1]) }),
  },
  {
    pattern: /^\/defi\/(\d+)\/?$/,
    load: () => import('../challenges/challenge-route.js'),
    params: (match) => ({ challengeNumber: Number(match[1]) }),
  },
];
