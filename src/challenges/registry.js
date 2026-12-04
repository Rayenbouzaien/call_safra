/**
 * Single source of truth for the five challenge slots.
 * Replace placeholder copy only after the official challenge briefs are supplied.
 */
export const CHALLENGES = Object.freeze([
  {
    id: 'defi-01',
    number: 1,
    title: 'Défi 01 · Info ou intox ? La Bibliothèque oubliée',
    description: 'Défi A2TS : vérifier une information avec des probabilités, de la logique, une décision multicritère et une IA sous contrôle.',
    yearRange: '2006–2010',
    timelineStage: 'retro-2006',
    route: '/defi/1',
    chapterRoute: '/chapter/1',
    summary: 'En 2006, la chouette Minerve apprend à poser des questions avant de croire. Apporte-lui un texte : elle raisonne à voix haute et calcule un indice de fiabilité avec son intervalle de confiance.',
    status: 'playable',
    statusMessage: 'Jouable. L\'analyse complète demande le serveur Python du défi (voir son README).',
    load: () => import('./defi-01/entry.js'),
  },
  {
    id: 'defi-02',
    number: 2,
    title: 'Défi 02 · Brief pending',
    description: 'The official challenge description has not been provided yet.',
    yearRange: '2011–2020',
    timelineStage: 'modern-2011',
    route: '/defi/2',
    chapterRoute: '/chapter/2',
    summary: 'The summary and objective for this challenge will be added when its official brief is available.',
    status: 'brief-pending',
    statusMessage: 'Challenge brief not yet supplied. This is an architectural placeholder, not a playable challenge.',
    load: () => import('./defi-02/entry.js'),
  },
  {
    id: 'defi-03',
    number: 3,
    title: 'Défi 03 · Brief pending',
    description: 'The official challenge description has not been provided yet.',
    yearRange: '2021–2030',
    timelineStage: 'future-2021',
    route: '/defi/3',
    chapterRoute: '/chapter/3',
    summary: 'The summary and objective for this challenge will be added when its official brief is available.',
    status: 'brief-pending',
    statusMessage: 'Challenge brief not yet supplied. This is an architectural placeholder, not a playable challenge.',
    load: () => import('./defi-03/entry.js'),
  },
  {
    id: 'defi-04',
    number: 4,
    title: 'Défi 04 · Brief pending',
    description: 'The official challenge description has not been provided yet.',
    yearRange: '2031–2040',
    timelineStage: 'immersive-2031',
    route: '/defi/4',
    chapterRoute: '/chapter/4',
    summary: 'The summary and objective for this challenge will be added when its official brief is available.',
    status: 'brief-pending',
    statusMessage: 'Challenge brief not yet supplied. This is an architectural placeholder, not a playable challenge.',
    load: () => import('./defi-04/entry.js'),
  },
  {
    id: 'defi-05',
    number: 5,
    title: 'Défi 05 · Brief pending',
    description: 'The official challenge description has not been provided yet.',
    yearRange: '2041–2046',
    timelineStage: 'cyberpunk-2041',
    route: '/defi/5',
    chapterRoute: '/chapter/5',
    summary: 'The summary and objective for this challenge will be added when its official brief is available.',
    status: 'brief-pending',
    statusMessage: 'Challenge brief not yet supplied. This is an architectural placeholder, not a playable challenge.',
    load: () => import('./defi-05/entry.js'),
  },
]);

export function getChallengeByNumber(number) {
  return CHALLENGES.find((challenge) => challenge.number === Number(number)) ?? null;
}

export function getChallengeById(id) {
  return CHALLENGES.find((challenge) => challenge.id === id) ?? null;
}
