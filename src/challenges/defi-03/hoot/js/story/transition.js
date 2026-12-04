const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

const isFourDigitYear = (value) => /^\d{4}$/.test(String(value));

/**
 * Full-screen year-roll transition: dark curtain, rolling year, era label,
 * and a Hoot fly-by. Scenes are mounted only after run() resolves.
 *
 * A timeout mirrors the animation so a background tab (where rAF may pause)
 * can never strand the story between scenes.
 */
export function createTransition({
  overlay,
  duration = 1200,
  reducedDuration = 160,
  fadeDuration = 240,
} = {}) {
  if (!overlay) {
    return {
      run: () => Promise.resolve(),
      destroy() {},
    };
  }

  const fromEl = overlay.querySelector("[data-transition-from]");
  const yearEl = overlay.querySelector("[data-transition-year]");
  const toEl = overlay.querySelector("[data-transition-to]");
  const eraEl = overlay.querySelector("[data-transition-era]");

  let token = 0;
  let timer = 0;

  function setText(el, value) {
    if (el) el.textContent = value;
  }

  function run(from, to) {
    const reduced = window.matchMedia(REDUCED_MOTION).matches;
    const total = reduced ? reducedDuration : duration;
    const currentToken = ++token;

    setText(fromEl, from.label);
    setText(yearEl, from.label);
    setText(toEl, to.label);
    setText(eraEl, to.eraLabel);

    overlay.hidden = false;
    // Force a reflow so the Hoot fly-by animation restarts every transition.
    void overlay.offsetWidth;
    overlay.classList.add("is-active");

    return new Promise((resolve) => {
      const numericRoll = isFourDigitYear(from.year) && isFourDigitYear(to.year);
      const fromYear = Number(from.year);
      const toYear = Number(to.year);
      let finished = false;
      let frameId = 0;

      function finish() {
        if (finished) return;
        finished = true;
        cancelAnimationFrame(frameId);
        clearTimeout(timer);
        setText(yearEl, to.label);

        if (currentToken !== token) {
          resolve();
          return;
        }

        window.setTimeout(() => {
          overlay.classList.remove("is-active");
          overlay.hidden = true;
          resolve();
        }, reduced ? 0 : fadeDuration);
      }

      function frame(now) {
        if (finished) return;
        if (currentToken !== token) return finish();

        const progress = total <= 0 ? 1 : Math.min((now - startedAt) / total, 1);
        const eased = 1 - Math.pow(1 - progress, 3);

        if (numericRoll) {
          setText(yearEl, String(Math.round(fromYear + (toYear - fromYear) * eased)));
        } else {
          setText(yearEl, progress < 0.5 ? from.label : to.label);
        }

        if (progress >= 1) finish();
        else frameId = requestAnimationFrame(frame);
      }

      const startedAt = performance.now();
      timer = window.setTimeout(finish, total + 400);
      frameId = requestAnimationFrame(frame);
    });
  }

  return {
    run,
    destroy() {
      token += 1;
      clearTimeout(timer);
      overlay.classList.remove("is-active");
      overlay.hidden = true;
    },
  };
}
