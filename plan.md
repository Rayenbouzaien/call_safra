# Hoot: The Owl Who Remembers — Build Plan

An interactive, one-page timeline story. The player moves scene to scene
(2006 → 2008 → 2012–15 → 2016 → 2020 → 2022–25 → Future). Each scene is a story
beat typed by Hoot plus a playable puzzle built from real HTML elements. Solving
or failing a puzzle changes state, records a memory, and opens a time-travel
transition. Pingu is the mood barometer and click-to-hint companion.

There is **no physics avatar**. Mouse and keyboard operate the puzzles directly.
The old physics engine (`loop.js`, `collisions.js`, `player.js`, camera, debug)
is intentionally kept as optional infrastructure but is not part of the story
runtime.

## Hard constraints

- Vanilla HTML/CSS/JS ES modules. No frameworks, no build step, no libraries.
- Runs from a static server (`python3 -m http.server 8000`); fully offline.
- Desktop first. Every puzzle must be keyboard operable.
- Narration is announced through an `aria-live` region.
- 60fps target; transitions must not strand the story in a background tab.
- One scene mounted at a time.
- Puzzles have a clear win state and a clear fail state. Failure changes
  state/story and always offers a way forward; it never dead-ends.
- Keep code small, readable, and commented. No dead code in the story runtime.

## Ownership

Agent owns: `index.html`, `css/base.css`, `css/story.css`, `css/pingu.css`,
`js/main.js`, `js/story/*`, `js/ui/pingu.js`, `js/scenes/registry.js`, scene
modules, future HUD/memory-card components, `assets/owl.svg`,
`assets/pingu.svg`, debug mode.

Human owns: `data/story.json`, `css/eras.css`, chapter copy/facts.

Pingu is integrated: `js/ui/pingu.js` fetches and inlines `assets/pingu.svg`,
keeps the mood/beak ids stable, and docks above the timeline. Leave
`// TODO(human):` comments only at seams that still wait on human data.

## Scene architecture

1. **Manager:** loads exactly one scene into `#scene-root`, owns the timeline
   chrome, applies completion results, drives transitions, and mounts the next
   scene. A missing scene is rendered as a locked memory, not as a crash.
2. **Registry:** `js/scenes/registry.js` exports the fixed `timeline` metadata
   and the registered `scenes`. Adding a scene is one import plus one registry
   entry.
3. **State:** one observable store. Scenes read snapshots and call
   `ctx.setState(patch)`. Completion patches are applied by the manager.
4. **Transition:** a full-screen year roll, era relabel, and Hoot fly-by.
   `document.body[data-era]` changes before the next scene mounts.
5. **Story layer (Step 2):** typed narration, memory card, Pingu mood/hint hooks.
6. **Remember (Step 7):** one undo/retry per scene, `localStorage` save,
   hash/debug scene jump.

## Scene contract

```js
export default {
  year: "2006",
  era: "dial-up",
  intro: ["...", "..."],
  mount(root, ctx) {},
  onComplete(result, ctx) {},
  unmount() {},
};
```

`mount` renders into the supplied root. `onComplete` runs after the manager has
applied the result and emitted `sceneComplete`, before the transition. `unmount`
removes listeners/timers.

### Scene context

```js
ctx = {
  year, era, index, total,
  state,                 // latest state snapshot (getter)
  next,                  // next timeline entry + { locked } or null
  setState(patch),       // immediate patch for in-scene feedback
  announce(message),     // aria-live narration
  complete(result),      // solve/finish this scene; idempotent
  bus,                   // engine event bus
}
```

### Completion result

```js
ctx.complete({
  state: { trust: 60, planet: 45 },  // state patch
  flags: { heardDialup: true },      // merged into state.flags
  feathers: ["dialup-1"],            // appended once
  card: { title: "...", body: "..." }, // memory card payload (Step 2)
  next: "2010",                      // optional timeline skip
  fail: false,                       // records a failed outcome (Step 2+)
});
```

`state.memory` is the rewind budget. `card` is the memory-card payload, so they
never collide. The manager applies state, emits `sceneComplete`, calls
`onComplete`, runs the transition, and mounts the next scene.

## Timeline registry

```js
export const timeline = [
  { year: "2006", era: "dial-up", label: "2006", eraLabel: "Dial-up" },
  // ...
];

export const scenes = [ch2006, ch2020];
```

Timeline order is fixed even if a scene is not written yet. Registered scenes
are playable; unregistered entries show a locked-memory view with a return
button. Era slugs: `dial-up`, `broadband`, `social`, `feed`, `pandemic`,
`scroll`, `future`.

## State

```js
{
  era: "dial-up", year: "2006",
  trust: 50, health: 100, truth: 50, planet: 50,
  feathers: [], flags: {}, memory: 100
}
```

Numeric values clamp to 0–100. `flags` merge; `feathers` append uniquely.
All writes go through `setState`, which emits `stateChange`.

## Bus events

Implemented now: `sceneEnter`, `sceneExit`, `sceneComplete`, `stateChange`.

Reserved for later steps: `memoryCard`, `rewindStart`, `rewindEnd`, `win`,
`gameOver`, `pingu:hint` (DOM event from Pingu).

## Build order

### Step 1 — Manager + registry + transition + locked next

- [x] `js/story/state.js`, `js/story/transition.js`, `js/story/manager.js`.
- [x] Timeline registry with all era metadata; one registered 2006 fixture.
- [x] One scene mounted at a time; completion applies state, emits events, and
      advances.
- [x] Year-roll overlay, era relabel, Hoot fly-by, reduced-motion fallback, and
      a background-tab timeout.
- [x] Locked next memory with a keyboard-operable return action.
- [x] `?debug` exposes `{ state, manager, transition, timeline, scenes, bus }`.

### Step 2 — Story text + memory card + Pingu

- [x] Pingu: `assets/pingu.svg` inlined by `js/ui/pingu.js`; `setMood`, `say`,
      `pulse`; click emits bus `pinguClick`; docked bottom-right above the
      timeline; `pingu-test.html` covers every mood.
- Typed narration with skip/reveal, `aria-live`, and reduced-motion support.
- Memory card component fed by `result.card`; visible after completion.
- Mood mapping from state and scene events, plus the hint response to
  `pinguClick`.
- Done when narration, card, and Pingu all respond to a completed scene.

### Step 3 — 2006 reference scene

- Pop-up triage vs progress bar: close/keep pop-ups, win by reaching the signal,
  fail by losing the connection; failure changes trust/flags.
- Feather pickup, memory card, and goal trigger.
- Done when 2006 is playable end-to-end, including one fail path and retry.

### Step 4 — 2020 hero scene

- Range sliders drive a live infection graph; form controls open a door.
- Health/planet consequences; clear fail state with a way forward.
- Done when the graph visibly responds to the sliders and the puzzle can be
  won and failed.

### Step 5 — 2008, 2016, 2022–25

- 2008: collapsing table rows and a trust meter.
- 2016: `details` truth reveal and a lie that becomes a platform.
- 2022–25: scrolling feed, notification hazards, and attention choices.
- Done when each scene is playable with win/fail consequences.

### Step 6 — Future + endings

- Climate/AI/connection branches driven by state; time-slider preview.
- Three endings selected from trust/truth/planet/flags.
- Done when all branches and endings are reachable.

### Step 7 — Remember, save, polish

- One undo/retry per scene; replay completed memories.
- `localStorage` save + hash/debug scene jump.
- Touch controls, reduced motion, performance pass, clean console, full
  playthrough.
- Verify no human-owned file was modified; document remaining TODOs.

## Testing

- Serve: `python3 -m http.server 8000`, open `http://localhost:8000`.
- Every step: clean console, no external requests, no failed requests.
- Scene hand-off: complete 2006, watch the year roll, land on locked 2008,
  return to 2006, and confirm keyboard focus/Enter still works.
- Transition fallback: confirm the overlay resolves even if rAF is throttled.
- Accessibility: Tab reaches every control; `aria-live` announces scene, memory,
  locked state, and hint. Reduced motion removes the fly-by.
