# Défi 05 — Cyber Escape

Visual novel + CTF. Nour explores the looted **Musée de la Civilisation** in 2091; each sealed door is a
cybersecurity puzzle solved in an in-game terminal. All player-facing text is in French.

| Scene | Challenge |
|---|---|
| Prologue · La ville déchue | — |
| 01 · La Salle des Années | Défi 01: the door password (hidden files, EXIF metadata, pattern brute force) |
| 02 · La dernière sauvegarde | Défi 02: Base64 → Vigenère, key recovered by a known-plaintext attack |
| 03 · Le chemin du retour | Défi 03: network (lying DNS, silent host via ARP, `dig @`, `nc` relay) |

## Layout

- `entry.js` renders the challenge shell and embeds `game/game.html` in an iframe.
- `styles/challenge.css` is scoped to `.challenge--defi-05`.
- `game/` is the game itself: static pages, no build step.
  - `game.html` plays the scenes in order (`?scene=story3` starts later; `story3.html?from=challenge` jumps to Défi 03).
  - `terminal/` is the in-game shell and the three challenges.
  - `vendor/` holds xterm.js and its fit addon (MIT, see `LICENSE-xterm`), renamed to `.js` so the dev server
    serves them as JavaScript.
  - `assets/` holds the illustrations and the terminal font.

Answers are checked by SHA-256; the "VOIR LA SOLUTION" walkthroughs are only obfuscated (`terminal/solutions.js`).
Answer checks use Web Crypto, so the page needs `https` or `localhost`.
