import test from "node:test";
import assert from "node:assert/strict";
import { shouldPlayIntro } from "../src/intro-state.js";

test("plays the opening sequence only for a new session when motion is allowed", () => {
  assert.equal(shouldPlayIntro({ hasSeenIntro: false, prefersReducedMotion: false }), true);
  assert.equal(shouldPlayIntro({ hasSeenIntro: true, prefersReducedMotion: false }), false);
});

test("skips the opening sequence when reduced motion is preferred", () => {
  assert.equal(shouldPlayIntro({ hasSeenIntro: false, prefersReducedMotion: true }), false);
});
