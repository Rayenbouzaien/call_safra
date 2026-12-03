# Team collaboration rules

## 1. Ownership

Each developer or sub-team should be assigned one challenge directory:

- Défi 01 owner: `src/challenges/defi-01/`
- Défi 02 owner: `src/challenges/defi-02/`
- Défi 03 owner: `src/challenges/defi-03/`
- Défi 04 owner: `src/challenges/defi-04/`
- Défi 05 owner: `src/challenges/defi-05/`

Challenge owners should normally modify only their assigned folder. Changes to the central registry, shared UI, global tokens or application routing require coordination with the integration owner.

## 2. Files challenge owners may modify

Inside the assigned directory, the owner may add or change:

- `entry.js` — challenge entry module
- `pages/` — internal screens
- `components/` — challenge-only components
- `logic/` — challenge state and rules
- `styles/` — scoped challenge styles
- `assets/` — challenge-only assets
- `README.md` — challenge implementation notes

The owner may import generic helpers from `src/shared/` and visual tokens from the design system. Do not copy shared code into the challenge folder just to make it work.

## 3. Shared contracts

- The application route is `/defi/N`; the central router owns that URL.
- `src/challenges/registry.js` owns title, description, year range, summary and lazy module loading.
- The challenge entry exports `render({ challenge })` and may export `mount(root, context)`.
- A challenge must return its visitor through a link with `data-return-capsule`.
- Challenge styles must be scoped under `.challenge--defi-NN`.
- Do not edit `src/app/router.js` to add challenge-specific conditions.

Coordinate any requested shared-component change with the integration owner first. Shared component APIs should be agreed before multiple teams depend on them.

## 4. CSS conventions

Use the project's CSS custom properties for color, typography and spacing. Keep challenge styles in the challenge folder. Avoid global selectors, `!important`, and styling by element name. Use a unique root class on the challenge's top-level element.

## 5. JavaScript conventions

- Use native ES modules (`import` / `export`).
- Prefer small modules with one responsibility.
- Avoid globals and inline event-handler attributes.
- Attach event listeners in `mount()` and keep references local to the feature.
- Validate user input where a challenge collects it.
- Avoid dependencies unless the integration owner approves them.
- Respect `prefers-reduced-motion` for non-essential animation.

## 6. Integration workflow

1. Agree on the official challenge brief and the challenge owner.
2. Implement the challenge inside its assigned directory.
3. Keep the `render()` / optional `mount()` entry contract intact.
4. Ask the integration owner to review any registry metadata change.
5. Test direct navigation to `/defi/N` and entry from `/chapter/N`.
6. Test return navigation and confirm the Time Capsule position is restored.
7. Check the browser console and test a narrow mobile viewport.
8. Update the challenge README with setup, rules, and any challenge-specific test steps.

## 7. Git collaboration

Use one feature branch per challenge, for example `feature/defi-03`. Keep commits focused on the assigned challenge. Do not commit another team's work or make opportunistic edits to shared files in a challenge-only pull request.

## 8. Definition of done

A challenge is ready to integrate when it has a working independent entry module, scoped styles, responsive layout, functional internal navigation, an exit path to the capsule, a README, and no console errors. The main timeline and other four challenge routes must continue to work.
