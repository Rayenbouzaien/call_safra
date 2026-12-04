import test from "node:test";
import assert from "node:assert/strict";
import { shouldAnimateLanding } from "../src/landing-motion.js";

test("plays the cinematic landing handoff when motion is allowed", () => {
  assert.equal(shouldAnimateLanding({ prefersReducedMotion: false }), true);
});

test("keeps the final landing state static for reduced motion", () => {
  assert.equal(shouldAnimateLanding({ prefersReducedMotion: true }), false);
});

