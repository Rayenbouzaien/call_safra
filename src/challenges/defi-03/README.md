# Défi 3 — Hoot, la chouette qui se souvient

An independent narrative mini-application embedded at `/defi/3` (and in the museum's challenge layer).

The player travels through the Internet memories of Hoot, an owl who remembers every era. The final chapter (2022–2025) is the playable one: a confident AI assistant drafts an answer about penguins, and the player has to ask a better prompt, then catch the sentences the assistant got wrong.

## What the chapter teaches

- A confident answer is not the same as a correct answer.
- A prompt that names an audience and asks for sources produces a shorter, more careful draft.
- Every sentence can be verified; fixing a wrong sentence raises accuracy, while "correcting" a true one lowers it.

## Entry point

- `entry.js` exports `render({ challenge })` and `mount(root)`. It renders a small navigation bar and embeds `hoot/index.html` in a full-height iframe.
- `styles/challenge.css` is scoped to `.challenge--defi-03`.
- `hoot/` is the self-contained game: `index.html`, `css/`, `js/` and `assets/`. It uses native ES modules and has no build step.
- `pages/`, `components/`, `logic/` and `assets/` remain available for challenge-specific additions.

## Run it

```bash
npm run dev
```

Then open:

- `http://localhost:5175/defi/3` — the challenge on its own
- `http://localhost:5175/timeline` — the museum timeline that links to it

Add `?debug=1` to the iframe URL directly (`/src/challenges/defi-03/hoot/index.html?debug=1`) to expose the story's debug helpers.

## Contract

The central registry at `src/challenges/registry.js` loads this entry point. Keep the exported `render({ challenge })` function and the `.challenge--defi-03` root class. `mount(root, context)` is optional and runs after the markup is inserted.

The shared navigation system handles anchors marked with `data-return-capsule` and returns the visitor to the saved Time Capsule location.

Do not edit another challenge's directory. Do not add global CSS selectors. Do not modify the main router to implement challenge behavior.
