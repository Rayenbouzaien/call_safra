# Défi 5 — Independent mini-application

This folder is the ownership boundary for challenge 5. It is intentionally a placeholder until the official challenge brief is available.

## Entry point

- `entry.js` exports `render()` and optional `mount()` functions.
- `styles/challenge.css` contains styles scoped to `.challenge--defi-05`.
- `pages/` contains challenge-specific screens.
- `components/` contains components used only by this challenge.
- `logic/` contains challenge rules, state, and domain logic.
- `assets/` contains challenge-only images, audio, and other files.

## Contract

The central registry at `src/challenges/registry.js` loads this entry point. Keep the exported `render({ challenge })` function. `mount(root, context)` is optional and is called after the returned markup is inserted into the page.

The shared navigation system handles anchors marked with `data-return-capsule` and returns the visitor to the saved Time Capsule location.

Do not edit another challenge's directory. Do not add global CSS selectors. Do not modify the main router to implement challenge behavior.
