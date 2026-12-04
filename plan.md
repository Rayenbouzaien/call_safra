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
  era: "2006",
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

`fail: true` means the manager does **not** offer an in-scene retry. The scene's
own card routes to Remember (Step 7), and the flag stays readable by later
scenes. Failure is a branch, never a wall.

`state.memory` is Hoot's recovered-memory total: it starts at 90, grows with
scene scores, and clamps to 0–100. `card` is the memory-card payload, so the
two never collide. The manager applies state, emits `sceneComplete`, calls
`onComplete`, runs the transition, and mounts the next scene.

## Timeline registry

```js
export const timeline = [
  { year: "2006", era: "2006", label: "2006", eraLabel: "Dial-up" },
  { year: "2008", era: "broadband", label: "2008", eraLabel: "Broadband" },
  { year: "2013", era: "social", label: "2012–15", eraLabel: "Social" },
  { year: "2016", era: "feed", label: "2016", eraLabel: "Feed" },
  { year: "2020", era: "pandemic", label: "2020", eraLabel: "Pandemic" },
  { year: "2023", era: "scroll", label: "2022–25", eraLabel: "Scroll" },
  { year: "Future", era: "future", label: "Future", eraLabel: "Future" },
];

export const scenes = [ch2006, ch2008, ch2013, ch2016, ch2020];
```

Timeline order is fixed even if a scene is not written yet. Registered scenes
are playable; unregistered entries show a locked-memory view with a return
button. Era slugs: `2006`, `broadband`, `social`, `feed`, `pandemic`,
`scroll`, `future`. The 2006 slug matches the scene contract and scopes the
Windows XP stylesheet (`css/scene-2006.css`).

## State

```js
{
  era: "2006", year: "2006",
  trust: 50, health: 100, truth: 50, planet: 50,
  feathers: [], flags: {}, memory: 90
}
```

Numeric values clamp to 0–100. `flags` merge; `feathers` append uniquely.
All writes go through `setState`, which emits `stateChange`.

## Bus events

Implemented now: `sceneEnter`, `sceneExit`, `sceneComplete`, `stateChange`,
`pinguClick`.

Reserved for later steps: `memoryCard`, `rewindStart`, `rewindEnd`, `win`,
`gameOver`. Pingu also emits the DOM event `pingu:click`.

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
- [x] Typed narration with skip/reveal, `aria-live`, and reduced-motion support
      (owned by the 2006 scene for now).
- [x] Visible memory card with three facts and source lines, shown before the
      scene completes.
- [x] Mood mapping from scene events and the hint response to `pinguClick`.
- [x] Done when narration, card, and Pingu all respond to a completed scene.

### Step 3 — 2006 reference scene

- [x] Typewriter Hoot intro (Skip/Reveal/Connect), then a 35-second dial-up
      connection bar with three live status stages.
- [x] Pop-up triage: fake ads spawn every 1.5–3s, trap on body click, and close
      safely only with the tiny `×`. Real blue system dialogs pause progress
      after 4 seconds until Retry.
- [x] `checkbox` permanently suppresses an ad type, `meter` tracks three virus
      strikes, `ul`/`li` mirrors the download queue, `span` blinks NEW! labels,
      and the `range` slider drives generated WebAudio modem noise.
- [x] Crash screen applies trust −10; Reboot restarts cleanly and closes the
      previous audio context. Win scores virus margin and time, adds
      memory/trust/truth, and shows the three-fact card before the 2008 roll.
- [x] Pingu reacts to milestones, traps, high virus, pause, win, and fail, and
      gives a situational hint when clicked.
- [x] `?debug` adds Force win / Force fail controls.
- [x] Done when 2006 is playable end-to-end, including win, fail, retry, and
      unmount cleanup.

### Step 4 — 2020 hero scene

The human-supplied `covid/` game replaces the earlier slider/infection-graph
concept. It is embedded as-is in an iframe inside `js/scenes/ch2020.js`, so this
chapter deliberately opts out of the no-canvas rule.

- [x] Story framing: typed Hoot intro, titlebar, health `<meter>`, level
      `<progress>`, infection count, controls `<details>`, restart button.
- [x] Bridge: `covid/game.js` posts `level`, `death`, and `win` messages; the
      scene owns the HUD, dialog, and completion.
- [x] Fail branch at 14 infections: health −4 per infection, planet −5 if
      `crashed`, and up to −15 more from infections. Win adds health/planet
      and truth; the memory records `pandemicComplete`, `covidDeaths`,
      `flattenedCurve`, and the `flattened-curve` feather at ≤5 infections.
- [x] `?debug` adds Force win / Force fail. `?scene=2020` jumps straight to the
      chapter.
- [x] Unmount removes the iframe (stopping its rAF loop, listeners, and audio
      context) and deletes `window.__scene2020`.
- [x] `js/scenes/ch2016.js` is a one-card bridge that records `feedHardened`
      and advances to 2020, so the chapter is reachable from 2013 in normal
      play.
- Done when the embedded game reports level/death/win, both endings show the
  memory card, and the timeline reaches 2020 from 2013.

### Step 5 — 2008 & 2012–15

Two pressure-with-a-meter scenes. No trivia, no "mark as liar" quizzes. The
elements do their real jobs; the clock and meters conduct the judgment. Failure
is a branch (`crashed`, `lostTime`), never a wall.

#### 2008 — "The Ratings Desk"

The player is a junior analyst at a ratings agency during the subprime boom.
The only action is **STAMP AAA**. Integrity is the only score. The crash happens
on every path; the question is how much was kept.

```js
export default {
  year: "2008",
  era: "broadband",
  intro: [
    "The numbers looked fine. That was the trick.",
    "You have a desk, a stamp, and a quarterly target.",
  ],
  mount(root, ctx) {},
  onComplete(result, ctx) {},
  unmount() {},
};
```

| Element | Gameplay role |
|---|---|
| `<details>` / `<summary>` | Mortgage rows on a conveyor; expanding shows loan facts and costs time |
| `<progress>` | Quarterly earnings target; drains 1%/s, fills on stamp |
| `<meter>` | Hidden integrity meter (bottom-left); drains per data-tag |
| `<button>` | The stamp: `STAMP AAA · +$X.XM` |
| `<dialog>` | Quarter-end bonus → collapse → "The bank is fine." |
| `<del>` / `<ins>` | Bonus rewrite ("clawed back" / "too big to fail"), real dates (2008-09-15) |
| `<table>` | The conveyor; collapses row-by-row via `grid-template-rows: 0fr` + `:nth-child` stagger |
| `<span aria-live>` | Earnings % every 10s; integrity on each stamp |
| `<form role="search">` + `<input type="search">` | Optional filter (costs time while typing) |

**Mechanic.** Rows spawn every 1.5–2.5s. Each has `data-tag` and a fee. Tab to a
row, Enter to stamp. Stamping fills `<progress>` and adjusts `<meter>`. Junk pays
more (+$3.4M) and spawns faster after being fed twice (positive feedback loop).
Reading a `<details>` expansion costs time — the progress keeps draining — so
reading is an opt-in luxury. There is no "mark as liar"; the only button is
STAMP AAA.

| `data-tag` | Progress | Integrity |
|---|---|---|
| `honest` | +0.8% | +2 |
| `alt-a` | +1.5% | −3 |
| `junk` | +3.4% | −12 |
| `cdo` | +4.0% | −20 |

**Completion.**

```js
const integrity = ctx.state.integrity; // 0–100
ctx.complete({
  state: {
    trust: Math.round(integrity * 0.5),
    truth: Math.round(integrity * 0.3),
  },
  flags: { crashed: true },           // always, both paths
  feathers: integrity > 60 ? ["kept-books"] : [],
  fail: integrity < 30,
  card: {
    title: integrity > 60 ? "You kept some books." : "You fed the machine.",
    body: "...", // three facts, framed by outcome
  },
});
```

No in-scene retry. The fail card's button is "Remember" → returns to 2006. 2008
is re-enterable from the timeline with the flag set.

**End-state beats (both paths).** `<progress>` hits 100% or drains to 0 → freeze
input. `<dialog>`: "Record quarter. Bonus: $4.2M." `<table>` collapses
row-by-row with staggered `transition-delay`. The dialog rewrites via
`<del>` / `<ins>`: "Bonus clawed back. The bank is fine." Buttons:
[ Remember ] [ Move on to 2016 ].

**Pingu.** Worried when integrity < 50; sad on fail; hopeful if `kept-books`.
Hint via `<output>` hold explains "teaser rate" via `<abbr>`.

**Done when.** Both outcomes playable (progress-fill / progress-drain). Collapse
animates row-by-row; reduced motion removes the stagger. Keyboard: Tab reaches
every row and both dialog buttons. `aria-live` announces earnings % every 10s and
integrity on each stamp. `?debug` adds "Force high integrity / Force crash."
`crashed` set on every path and readable by 2016.

**Feeds forward.** 2016 reads `crashed` → adds one extra `<details>`
circular-citation decoy. 2020 starts with `planet: −5` if `crashed`. Future AI
ending darker if `crashed && echoChamber`; connection ending warmer if
`kept-books`.

#### 2012–15 — "The Feed Forms"

The player builds a social feed out of a `<ul>` / `<li>` list while an attention
`<meter>` drains. The puzzle is reordering — real news before engagement bait —
using only the keyboard. The list is the algorithm, and the player is training
it.

```js
export default {
  year: "2013",
  era: "social",
  intro: [
    "This is when the feed learned what you like.",
    "You are the one sorting it.",
  ],
  mount(root, ctx) {},
  onComplete(result, ctx) {},
  unmount() {},
};
```

| Element | Gameplay role |
|---|---|
| `<ul>` / `<li>` | The feed; each `<li>` has `data-kind` (news/bait/ad) and hidden `data-signal` |
| `<meter>` | Attention; drains 1 per 3s while top 3 are not all news |
| `<button>` | Reorder (focusable ↑/↓ per item; plus Alt+↑ / Alt+↓) |
| `<progress>` | Feed health; rises as real news moves to top |
| `<details>` | "Why am I seeing this?" reveals the ranking signal (costs 2s of drain) |
| `<template>` | Clones new posts as the feed grows |
| `<dialog>` | "The algorithm has learned." with `<del>` / `<ins>` rewrite |
| `<span aria-live>` | Announces new posts on spawn |

**Mechanic.** Posts spawn via `<template>` clone, staggered in with
`:nth-child` `transition-delay`. Each `<li>` has `data-kind` and a hidden
`data-signal`. The player reorders with Alt+↑ / Alt+↓ or focusable buttons.
Attention `<meter>` drains 1 per 3s while the top 3 are not all news. Opening
`<details>` reveals the signal but costs 2s of drain — reading is a luxury.
Trap: moving a bait item up fills a small "engagement" `<progress>` and briefly
raises attention. This is the positive-feedback loop of the era.

**Completion.**

```js
const won = /* top 3 are all news before attention 0 */;
ctx.complete({
  state: { attention: ctx.state.attention, truth: won ? +10 : -5 },
  flags: { lostTime: !won, feedTrained: true },
  feathers: won ? ["real-news-first"] : [],
  fail: !won,
  card: {
    title: won ? "You sorted it. Once." : "The feed sorted you.",
    body: "...",
  },
});
```

No in-scene retry. Fail proceeds with `lostTime`.

**End-state beats.** Attention 0 or top-3 news achieved → freeze input. The
`<ul>` animates the final sort (CSS `order` via a custom property). `<dialog>`:
"The algorithm has learned." with `<del>` (what you chose) / `<ins>` (what it
chose for you). Buttons: [ Remember ] [ Move on to 2016 ].

**Pingu.** Distracted while attention drains fast; focused when top 3 are news;
sad on fail. Hint explains "engagement bait" via `<abbr>`.

**Done when.** Both outcomes playable (win / attention 0). Keyboard: Tab reaches
every `<li>`'s reorder buttons and every `<details>` summary; Alt+↑ / Alt+↓
works. Reduced motion removes the `:nth-child` stagger. `?debug` adds "Force win
/ Force fail." `lostTime` and `feedTrained` readable by 2016 and Future.

**Feeds forward.** 2016 reads `feedTrained` → the lie's `<details>` decoys are
one level deeper. Future reads `lostTime` → connection ending lonelier; AI
ending darker.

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
- 2008: run both outcomes (progress fills / drains to 0). Confirm the table
  collapses row-by-row, `<del>` / `<ins>` rewrite fires, `crashed` set on both
  paths, Remember returns to 2006 with focus intact. Keyboard: Tab reaches every
  row and both dialog buttons.
- 2012–15: win (top 3 news) and fail (attention 0). Confirm `lostTime` /
  `feedTrained` flags, `<dialog>` rewrite, Alt+↑ / Alt+↓ reorder works, and
  reduced motion removes the stagger.
- 2020: confirm the embedded game posts level/death events, both Force win and
  Force fail open the memory card, `pandemicComplete` / `covidDeaths` /
  `flattenedCurve` are set, Remember returns to 2006, and the iframe plus
  `window.__scene2020` are gone after unmount. Confirm 2013 → 2016 bridge →
  2020 works without console errors.

## Data to author (human-owned)

- `data/2008-rows.json` — 12 rows, each:
  ```json
  { "id": "4471", "tag": "junk", "fee": 3.4, "title": "Loan #4471",
    "facts": ["$340k ARM", "teaser 2% ends 2009-06", "income $38k"] }
  ```
  Tags: `honest` (2), `alt-a` (3), `junk` (4), `cdo` (3).
- `data/2013-posts.json` — post template:
  ```json
  { "id": "p01", "kind": "news", "signal": "you clicked a friend's link",
    "text": "..." }
  ```
  Kinds: `news` (top-3 must be these to win), `bait`, `ad`.
