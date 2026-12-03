export const CONFIG = Object.freeze({
  loop: Object.freeze({
    step: 1 / 60,
    maxFrame: 0.1,
  }),

  physics: Object.freeze({
    gravity: 2400,
    maxFall: 1100,
    moveSpeed: 380,
    groundAccel: 3200,
    airAccel: 1900,
    groundFriction: 2800,
    airFriction: 650,
    flapImpulse: -740,
    coyoteTime: 0.1,
    airFlaps: 1,
  }),

  player: Object.freeze({
    width: 56,
    height: 56,
    startXRatio: 0.5,
    startYRatio: 0.2,
  }),
});
