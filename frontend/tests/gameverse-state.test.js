import test from "node:test";
import assert from "node:assert/strict";
import { getWrappedIndex, shouldAnimateGameverseTransition } from "../src/gameverse-state.js";

test("wraps carousel navigation at both ends", () => {
  assert.equal(getWrappedIndex(-1, 3), 2);
  assert.equal(getWrappedIndex(3, 3), 0);
  assert.equal(getWrappedIndex(4, 3), 1);
});

test("disables the cinematic page handoff for reduced motion", () => {
  assert.equal(shouldAnimateGameverseTransition({ prefersReducedMotion: false }), true);
  assert.equal(shouldAnimateGameverseTransition({ prefersReducedMotion: true }), false);
});
