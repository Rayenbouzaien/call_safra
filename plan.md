# Hoot: The Owl Who Remembers — Build Plan

A one-page, vanilla-JS platformer where the timeline 2006 → present → possible futures is
built from real HTML elements. Pingu (the KPS mascot) is the narrator and mood barometer.

## Hard constraints

- Vanilla HTML/CSS/JS (ES modules). No frameworks, no build step, no external libraries.
- Runs from a static server (`python3 -m http.server 8000`). Offline, no external requests.
- Desktop first: arrows/WASD, Space to flap, E to interact, hold R to rewind.
- 60fps target. Fixed timestep. `getBoundingClientRect` cached once per frame per active element.
- Small, readable, commented. No dead code.

## Ownership

Agent owns: `index.html`, `css/base.css`, `js/main.js`, `js/config.js`, `js/engine/*`,
`js/behaviors/*`, `js/chapters/registry.js`, chapter modules, `js/ui/hud.js`,
`js/ui/dialogue.js`, `assets/owl.svg`, debug mode.

Human owns: `assets/pingu.svg`, `js/ui/pingu.js`, `data/story.json`, `css/eras.css`,
chapter copy/facts.

The agent must not edit human-owned files. Use `window.Pingu` and `ctx.story` with graceful
fallbacks until the human delivers; leave `// TODO(human):` comments at the seams.

Human stubs needed before Step 3 (empty files are fine): `css/eras.css`, `data/story.json`,
`js/ui/pingu.js`, `assets/pingu.svg`.

## Architecture decisions

1. **Camera:** fixed `#stage` + transformed `#world`. Player and colliders live in world
   coordinates; the camera translates the world. This keeps physics deterministic and avoids
   native-scroll jank. `IntersectionObserver` still observes chapter sections as they enter
   the viewport.
2. **Timeline:** `.chapter` sections stack vertically in `#world`; each is a wide stage.
   Chapters may have different heights. The owl can move horizontally inside a chapter and
   fall/flap between eras.
3. **Chapter set:** 2006, 2008, 2012 (social; added because the concept includes it), 2016,
   2020, 2024, future.
4. **State:** `{ era, trust, health, truth, planet, feathers, flags, memory }`; mutate only via
   `setState(patch)`, which emits `stateChange`.
5. **Rewind:** 5s ring buffer at 20–30Hz of player + state + opt-in behavior snapshots. Hold R
   drains `memory`; releasing resumes.
6. **Pingu:** agent only calls `window.Pingu.{setMood,say,pulse}`. Pingu click-to-hint will
   dispatch a `pingu:hint` DOM event; the agent listens and speaks the current chapter hint.

## Contracts

### DOM attributes

- `data-solid` — solid AABB. Optional `data-oneway` — collide only from above.
- `data-hazard` — damage on overlap. Optional `data-damage="N"`, `data-repeat`.
- `data-pickup` — collected on overlap. Optional `data-pickup="feather"`, `data-fact="id"`.
- `data-trigger` — emits `trigger` on overlap (once unless `data-repeat`).
- `data-behavior="progress|table|range|form|checkbox|details|textarea"`.
- `data-year`, `data-era`, `data-solid-in="2006,2020"` (era or flag token).
- Optional engine extras: `data-active="false"`, `data-bounce`, `data-spawn`.
- Player, HUD, and chapter roots keep stable IDs/classes so human CSS can target them.

### State

```js
{ era: '2006', trust: 50, health: 100, truth: 50, planet: 50,
  feathers: [], flags: {}, memory: 100 }
```

### Bus events

`stateChange`, `pickup`, `hazardHit`, `trigger`, `chapterEnter`, `chapterExit`,
`rewindStart`, `rewindEnd`, `win`, `gameOver`, `respawn`.

### Chapter module

```js
export default {
  year: '2006', theme: 'dial-up',
  spawn: { x: 120, y: 160 },          // chapter-local coordinates
  mount(root, ctx) {},
  update(dt, ctx) {},
  unmount() {}
};
```

### Behavior module

```js
register(name, {
  init(el, ctx), update(el, dt, ctx), onTouch(el, player),
  destroy(el), snapshot(el, ctx), restore(el, snap, ctx) // snapshot/restore optional
});
```

### Story JSON (proposed schema)

```json
{
  "chapters": {
    "2006": { "title": "", "intro": "", "hints": [], "facts": {}, "goal": "" }
  },
  "endings": {
    "climate": { "title": "", "body": "" },
    "ai": { "title": "", "body": "" },
    "connection": { "title": "", "body": "" }
  }
}
```

## Roadmap

### Step 1 — Boot + owl

- [x] `index.html`, `css/base.css`, `js/config.js`, `js/main.js`, `assets/owl.svg`.
- [x] Fixed 1/60 loop with rAF, dt clamp, pause-safe timing.
- [x] Input: arrows/WASD, Space flap, E interact, R held; ignore form controls.
- [x] Player: gravity, max fall, flap impulse, coyote time, one air flap, facing, world bounds.
- [x] Test with `python3 -m http.server 8000`: owl falls, flaps, moves; console clean.

### Step 2 — Collisions + camera + debug

- [x] Build `bus.js`, `collisions.js`, `camera.js`, debug overlay.
- [x] AABB vs tagged elements in mounted chapters; axis-separated; one-way/bounce; hazard/pickup/trigger events.
- [x] Camera deadzone/clamping; cached rects; fall-out respawn.
- [x] Done when owl lands on `<div>/<p>/<ul>`, bumps walls, collects pickups, takes hazards, and `?debug` shows outlines + FPS.

### Step 3 — State + HUD + chapter loader

- `state.js`, `hud.js`, `dialogue.js`, chapter registry/loader, placeholder chapters.
- IO-based era switching; mount current + neighbours, unmount others; `body[data-era]`.
- Story fallback loader + Pingu stub; memory-feather fact `<dialog>`.
- Done when flying through eras updates HUD and era styling, only nearby chapters mounted.

### Step 4 — Behaviors + 2006

- Behavior registry/scanner; `progress` bridges; 2006 chapter (`Add Top 8` gate, bouncy `<span>`, feather, goal).
- Done when 2006 is playable end-to-end and Pingu comments via stub.

### Step 5 — 2020

- `range` distance bubble, `form` checkbox door, video-grid tile platforms; `ch2020`.
- Done when the chapter is playable with health hazards and a goal.

### Step 6 — Future + Pingu mood

- `future.js` with climate/AI/connection branches; time-slider preview; `win`.
- State→Pingu mood mapping; click-to-hint event.
- Done when three branches respond to state and Pingu mood changes.

### Step 7 — Rewind

- Ring buffer, memory cost, visual filter, behavior snapshot/restore; `rewindStart/End`.
- Done when holding R rewinds ~5s, restores player/state, and cannot softlock.

### Step 8 — 2008

- `table` behavior (collapsing rows), `ch2008`, in-world trust `<meter>`.
- Done when the chapter is playable.

### Step 9 — 2012 social

- `checkbox` likes, notification-badge hazards, scrolling `<ul>` feed; `ch2012`.
- Done when the chapter is playable.

### Step 10 — 2016 misinformation

- `details` magnifier/truth reveal, lie `<span>` shatter-to-platform; `ch2016`.
- Done when the chapter is playable.

### Step 11 — 2024 AI

- `textarea` prompt spawns bridge/ladder, `<select>` tone; `ch2024`; typing mode pauses owl.
- Done when the chapter is playable.

### Step 12 — Polish + QA

- Touch controls, reduced motion, performance pass, clean console, full playthrough.
- Verify no human-owned file was modified; document remaining TODOs.
- Done when the whole timeline runs start-to-finish offline.

## Testing

- Serve: `python3 -m http.server 8000`, open `http://localhost:8000`.
- Every step: check DevTools console is clean, no external requests, debug FPS near 60.
- Each chapter has a debug jump entry and a visible goal trigger.
