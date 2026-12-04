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
    title: "Défi 02 · Le pingouin prend la page !",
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
    title: "Défi 03 · Hoot, la chouette qui se souvient",
    description: "Un jeu narratif de 2006 à 2025 : demander à une IA, puis repérer ce qu'elle invente.",
    yearRange: '2021–2030',
    timelineStage: 'future-2021',
    route: '/defi/3',
    chapterRoute: '/chapter/3',
    summary: "Traverse les souvenirs d'Hoot, de l'internet de 2006 aux réponses trop sûres de 2025. Écris un prompt précis, vérifie chaque phrase et rends un rapport dont tu peux défendre chaque fait.",
    status: 'playable',
    statusMessage: 'Jouable · le chapitre 2022–25 est inclus.',
    load: () => import('./defi-03/entry.js'),
  },
  {
    id: 'defi-04',
    number: 4,
    title: "Défi 04 · Casino 2046",
    description: 'Visit the gaming wing of Minerve’s museum.',
    yearRange: '2031–2040',
    timelineStage: 'immersive-2031',
    route: '/defi/4',
    chapterRoute: '/chapter/4',
    summary: 'Meet Minerve at the entrance, then choose a table and set your wager. Your purse follows you through the game room.',
    status: 'playable',
    statusMessage: 'Open for play · 1,000 virtual coins to start.',
    load: () => import('./defi-04/entry.js'),
  },
  {
    id: 'defi-05',
    number: 5,
    title: "Défi 05 · Cyber Escape",
    description: 'Visual novel + CTF : trois portes scellées, trois défis de cybersécurité dans un terminal (mot de passe, chiffre de Vigenère, réseau).',
    yearRange: '2041–2046',
    timelineStage: 'cyberpunk-2041',
    route: '/defi/5',
    chapterRoute: '/chapter/5',
    summary: 'En 2091, Nour fouille le Musée de la Civilisation. Ouvre la porte 2041, déchiffre le message de la Chouette et retrouve le lien que le Conservateur a perdu dans le réseau.',
    status: 'playable',
    statusMessage: 'Jouable. Prologue, trois scènes et trois défis dans le terminal (environ 45 min).',
    load: () => import('./defi-05/entry.js'),
  },
]);

export function getChallengeByNumber(number) {
  return CHALLENGES.find((challenge) => challenge.number === Number(number)) ?? null;
}

export function getChallengeById(id) {
  return CHALLENGES.find((challenge) => challenge.id === id) ?? null;
}
