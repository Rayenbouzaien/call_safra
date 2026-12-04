const ACTION_BY_CODE = Object.freeze({
  ArrowLeft: "left",
  KeyA: "left",
  ArrowRight: "right",
  KeyD: "right",
  ArrowUp: "up",
  KeyW: "up",
  ArrowDown: "down",
  KeyS: "down",
  Space: "flap",
  KeyE: "interact",
  KeyR: "rewind",
});

const PREVENT_DEFAULT = new Set([
  "ArrowLeft",
  "ArrowRight",
  "ArrowUp",
  "ArrowDown",
  "Space",
]);

const FORM_TAGS = new Set(["INPUT", "TEXTAREA", "SELECT", "BUTTON"]);

function isFormControl(target) {
  if (!(target instanceof Element)) return false;
  if (target.isContentEditable) return true;
  return FORM_TAGS.has(target.tagName) || target.closest('[contenteditable="true"]') !== null;
}

/**
 * Keyboard state with edge-triggered actions.
 *
 * Call endFrame() once at the end of every fixed update. justPressed()
 * is then true for exactly one simulation step.
 */
export function createInput(target = window) {
  const codesDown = new Set();
  const actionCounts = new Map();
  const pressed = new Set();

  function hold(action) {
    const next = (actionCounts.get(action) ?? 0) + 1;
    actionCounts.set(action, next);
    if (next === 1) pressed.add(action);
  }

  function release(action) {
    const current = actionCounts.get(action) ?? 0;
    if (current <= 1) {
      actionCounts.delete(action);
    } else {
      actionCounts.set(action, current - 1);
    }
  }

  function clear() {
    codesDown.clear();
    actionCounts.clear();
    pressed.clear();
  }

  function onKeyDown(event) {
    if (isFormControl(event.target)) return;

    const action = ACTION_BY_CODE[event.code];
    if (!action || event.repeat || codesDown.has(event.code)) return;

    if (PREVENT_DEFAULT.has(event.code)) event.preventDefault();

    codesDown.add(event.code);
    hold(action);
  }

  function onKeyUp(event) {
    const action = ACTION_BY_CODE[event.code];
    if (!action || !codesDown.has(event.code)) return;

    codesDown.delete(event.code);
    release(action);
  }

  function onBlur() {
    clear();
  }

  function onVisibilityChange() {
    if (document.visibilityState === "hidden") clear();
  }

  target.addEventListener("keydown", onKeyDown, { passive: false });
  target.addEventListener("keyup", onKeyUp);
  target.addEventListener("blur", onBlur);
  document.addEventListener("visibilitychange", onVisibilityChange);

  return {
    isDown(action) {
      return (actionCounts.get(action) ?? 0) > 0;
    },
    justPressed(action) {
      return pressed.has(action);
    },
    axisX() {
      return (this.isDown("right") ? 1 : 0) - (this.isDown("left") ? 1 : 0);
    },
    axisY() {
      return (this.isDown("down") ? 1 : 0) - (this.isDown("up") ? 1 : 0);
    },
    get rewindHeld() {
      return this.isDown("rewind");
    },
    endFrame() {
      pressed.clear();
    },
    destroy() {
      target.removeEventListener("keydown", onKeyDown);
      target.removeEventListener("keyup", onKeyUp);
      target.removeEventListener("blur", onBlur);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      clear();
    },
  };
}
