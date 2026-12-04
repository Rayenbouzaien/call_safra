/**
 * Fixed-timestep game loop.
 *
 * update(step) runs at a stable 1/60s. render(alpha) runs once per frame.
 * A long frame is clamped so returning from a background tab never causes
 * a physics spiral.
 */
export function createLoop({
  update,
  render = () => {},
  step = 1 / 60,
  maxFrame = 0.1,
} = {}) {
  if (typeof update !== "function") {
    throw new TypeError("createLoop: update must be a function");
  }

  const maxSteps = Math.ceil(maxFrame / step);
  let rafId = 0;
  let running = false;
  let lastTime = 0;
  let accumulator = 0;

  function frame(now) {
    if (!running) return;

    const elapsed = Math.min((now - lastTime) / 1000, maxFrame);
    lastTime = now;
    accumulator += elapsed;

    let steps = 0;
    while (accumulator >= step && steps < maxSteps) {
      update(step);
      accumulator -= step;
      steps += 1;
    }

    // Drop any residual backlog if the frame budget was exceeded.
    if (steps === maxSteps) accumulator = 0;

    render(accumulator / step);
    rafId = requestAnimationFrame(frame);
  }

  function start() {
    if (running) return;
    running = true;
    lastTime = performance.now();
    accumulator = 0;
    rafId = requestAnimationFrame(frame);
  }

  function stop() {
    if (!running) return;
    running = false;
    cancelAnimationFrame(rafId);
    rafId = 0;
  }

  return {
    start,
    stop,
    get running() {
      return running;
    },
  };
}
