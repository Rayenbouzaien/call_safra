import minerve from '../../src/challenges/defi-01/musee/frontend/bibliotheque/assets/minerve.webp';

export const games = [
  {
    title: "Orbital Run",
    category: "Sector 01 · Navigation",
    description: "Chart the outer rim and keep the expedition moving through a field of shifting light.",
    difficulty: "● ● ○  Guided",
    image: new URL("../assets/game-orbital-run.png", import.meta.url).href,
  },
  {
    title: "Neon Drift",
    category: "Sector 02 · Reflex",
    description: "Read the city current, clear the route, and time each brilliant exit from the storm.",
    difficulty: "● ● ●  Responsive",
    image: new URL("../assets/game-neon-drift.png", import.meta.url).href,
  },
  {
    title: "Ruin Protocol",
    category: "Sector 03 · Strategy",
    description: "Reconnect an ancient intelligence by placing every signal in the pattern it belongs.",
    difficulty: "● ● ●  Thoughtful",
    image: new URL("../assets/game-ruin-protocol.png", import.meta.url).href,
  },
  {
    title: "Salle de jeux 2046",
    category: "Défi 04 · Games of chance",
    description: "Enter Minerve’s gaming room and choose a table for a virtual game.",
    difficulty: "Virtual coins",
    image: minerve,
    href: "defi/4/index.html",
  },
];
