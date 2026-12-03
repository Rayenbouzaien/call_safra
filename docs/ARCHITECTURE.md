# Architecture — FUTURE 2006–2046

## 1. Architectural approach

The project uses native browser capabilities: HTML, CSS, JavaScript ES modules, DOM APIs, `IntersectionObserver`, `sessionStorage`, and the History API. There is no frontend framework and no build step. The local Node server exists only to serve files and provide SPA fallback for clean URLs; it does not render application pages.

The application is a small single-page application with clear feature boundaries:

- **App layer:** bootstrapping, route resolution, navigation and shared page chrome.
- **Capsule layer:** the main narrative, timeline, chapter screens and summaries.
- **Owl layer:** the single reusable guide implementation, its states and dialogue.
- **Challenge layer:** five independent mini-applications behind a central registry.
- **Shared layer:** framework-neutral UI helpers and utilities.
- **Design system:** CSS tokens, timeline palette definitions and motion rules.

## 2. Main directory responsibilities

| Path | Owns | Must not own |
|---|---|---|
| `src/app/` | Bootstrap, route table, route renderer, navigation | Chapter content or challenge logic |
| `src/capsule/` | Landing, timeline, chapters, summaries, scroll/theme coordination | Challenge-specific implementation |
| `src/owl/` | Owl display, dialogue and states | Route decisions or challenge state |
| `src/challenges/registry.js` | Challenge metadata and lazy entry loaders | Challenge implementation details |
| `src/challenges/defi-NN/` | One challenge's screens, components, logic, styles and assets | Global navigation, global CSS or other challenges |
| `src/shared/` | Generic components, hooks and utilities | Feature-specific business rules |
| `src/design-system/` | CSS tokens, theme mapping and motion settings | Page markup or routing |
| `src/styles/` | Global reset, shared variables and base styles | Challenge-specific selectors |
| `public/assets/` | Static shared image, audio and background assets | JavaScript source modules |

## 3. Routing

`src/app/route-table.js` is the centralized URL-to-page map. `src/app/router.js` matches the current pathname, loads the page module, inserts its markup and calls its optional `mount()` lifecycle function. `src/app/navigation.js` intercepts only same-origin anchors marked with `data-link` and updates browser history without a full reload.

Routes:

- `/` — landing page
- `/timeline` — complete timeline
- `/chapter/1` … `/chapter/5` — chapter briefings
- `/defi/1` … `/defi/5` — challenge entry points

The challenge route module resolves a challenge through `registry.js`, dynamically imports its entry module and loads its isolated CSS file. Challenge routes omit the Time Capsule header and footer; each challenge renders its own mini-application shell and return link. A challenge is therefore not a conditional branch inside one large component.

### Returning to the timeline

When navigation enters `/defi/N`, the navigation module stores the previous capsule path and `window.scrollY` in `sessionStorage`. The challenge exit link uses `data-return-capsule`, which restores that path and scroll position. A direct visit to a challenge falls back to `/timeline`.

## 4. Challenge registry contract

`src/challenges/registry.js` is the single place for challenge metadata:

- stable ID and chapter number
- title and short description
- year range and timeline theme ID
- challenge route and chapter route
- summary and placeholder status
- lazy loader for the challenge entry module

The main capsule reads this registry to construct chapter cards and challenge navigation. Avoid copying challenge titles, descriptions or routes into individual capsule pages.

Each challenge entry module must export:

```js
export function render({ challenge }) {
  return `<section class="challenge--defi-01">...</section>`;
}

export function mount(root, context) {
  // Optional: attach event listeners after render().
}
```

`render()` returns markup. `mount()` is optional. The challenge stylesheet must scope selectors below a unique root class, for example `.challenge--defi-01`. Never style generic selectors such as `body`, `button`, `h1`, or `.card` from a challenge stylesheet.

## 5. Theme evolution

`src/design-system/themes/timeline-themes.js` defines the theme IDs and labels. `src/design-system/tokens/timeline-themes.css` maps each ID to a palette of CSS custom properties. The Time Capsule applies a theme by setting `data-timeline-stage` on the root `<html>` element.

The CSS variables control the background, surfaces, text, muted text, accents, borders and glow. The transition is therefore a real change to the interface's palette rather than a text-only timeline effect. Typography and shared component geometry remain coherent while the palette and visual treatment evolve.

Timeline stages:

1. 2006–2010 — retro digital
2. 2011–2020 — modern connected era
3. 2021–2030 — advanced digital
4. 2031–2040 — immersive high-tech
5. 2041–2046 — cyberpunk future

Add theme-specific typography or effects through the design-system token files, not by scattering year checks through page code.

## 6. Owl system

`src/owl/components/owl-guide.js` is the reusable rendering entry. `src/owl/states/owl-states.js` defines visual state metadata; `src/owl/dialogue/dialogue.js` contains reusable dialogue lines. Pages provide a state and message to the component. The current owl is a visual placeholder and can later be replaced with approved artwork/animation without changing its consumers.

## 7. CSS boundaries

- `src/styles/` is global and should stay small.
- `src/design-system/` contains tokens and reusable motion rules.
- Capsule and owl components use the global tokens.
- Every challenge owns a stylesheet under its own `styles/` directory.
- Challenge CSS must be rooted under that challenge's namespace class.
- Avoid IDs and broad element selectors for styling reusable components.

## 8. Extension points

To change the challenge set, update the central registry and its matching challenge entry directories. The timeline and chapter views read the registry rather than maintaining their own challenge lists. Theme definitions remain in the design system and can be reused by multiple chapters.

To add a reusable component, place it in `src/shared/components/` only when it is genuinely generic. If it belongs to the owl, capsule, or one challenge, keep it inside that feature.
