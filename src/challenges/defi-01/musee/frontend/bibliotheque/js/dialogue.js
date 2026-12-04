// Minerve's dialogue box: types each line, waits for the visitor, offers choices.
// A new scene calls begin(), which cancels whatever Minerve was saying before,
// so clicking another object interrupts the current narration cleanly.
import { h, reducedMotion } from "./util.js";

export class Cancelled extends Error {}

export class Dialogue {
  constructor({ line, lineSr, choices, next, who, box, owl }) {
    Object.assign(this, { line, lineSr, choices, next, who, box, owl });
    this.instant = reducedMotion;
    this.skipping = false;
    this.gen = 0;
    this.pending = null;
    this.typing = null;
    this.busy = false;

    next.addEventListener("click", (e) => { e.stopPropagation(); this.advance(); });
    box.addEventListener("click", (e) => { if (!e.target.closest("button, a, input, textarea")) this.advance(); });
    document.addEventListener("keydown", (e) => {
      const t = e.target;
      if (t && t.closest && (t.closest("textarea, input, select, [contenteditable]") || (t.closest("button, a") && t !== next))) return;
      if (["Enter", " ", "ArrowRight"].includes(e.key) && this.pending && !this.pending.choice) { e.preventDefault(); this.advance(); }
    });
  }

  // Starts a new scene and cancels the previous one. Returns the scene token.
  begin() {
    this.gen += 1;
    this.skipping = false;
    if (this.typing) this.typing.stop();
    if (this.pending) { const p = this.pending; this.pending = null; p.reject(new Cancelled()); }
    this.choices.replaceChildren();
    this.next.hidden = true;
    this.owl.talk(false);
    return this.gen;
  }

  // Runs a scene; a Cancelled error just means another scene took over.
  run(scene) {
    const token = this.begin();
    this.busy = true;
    return Promise.resolve()
      .then(() => scene(token))
      .catch((err) => { if (!(err instanceof Cancelled)) console.error(err); })
      .finally(() => { if (this.gen === token) this.busy = false; });
  }

  check(token) { if (token !== this.gen) throw new Cancelled(); }

  advance() {
    if (this.typing && !this.typing.done) { this.typing.finish(); return; }
    if (this.pending && !this.pending.choice) { const p = this.pending; this.pending = null; this.next.hidden = true; p.resolve(); }
  }

  type(text, who = "Minerve") {
    if (this.typing) this.typing.stop();
    this.who.textContent = who;
    this.lineSr.textContent = `${who} : ${text}`;
    const owlTalks = who === "Minerve";
    const done = { done: false };
    let i = 0, timer = 0, resolveDone;
    const finished = new Promise((r) => { resolveDone = r; });
    const end = () => {
      clearInterval(timer);
      this.line.textContent = text;
      if (owlTalks) this.owl.talk(false);
      done.done = true;
      resolveDone();
    };
    done.finish = end;
    done.stop = () => { clearInterval(timer); if (owlTalks) this.owl.talk(false); done.done = true; resolveDone(); };
    done.finished = finished;
    this.typing = done;
    if (this.instant || this.skipping) { end(); return done; }
    this.line.textContent = "";
    if (owlTalks) this.owl.talk(true);
    timer = setInterval(() => {
      i += 2;
      this.line.textContent = text.slice(0, i);
      if (i >= text.length) end();
    }, 24);
    return done;
  }

  // Says a line and waits for the visitor to continue.
  async say(text, { who, token } = {}) {
    if (token != null) this.check(token);
    this.choices.replaceChildren();
    const typing = this.type(text, who);
    await typing.finished;
    if (token != null) this.check(token);
    if (this.skipping) return;
    this.next.hidden = false;
    await new Promise((resolve, reject) => { this.pending = { resolve, reject }; });
    if (token != null) this.check(token);
  }

  // Says a line without waiting (used for remarks while the visitor explores).
  remark(text, who) {
    this.choices.replaceChildren();
    this.next.hidden = true;
    this.type(text, who);
  }

  async ask(text, options, { who, token } = {}) {
    if (token != null) this.check(token);
    const typing = this.type(text, who);
    await typing.finished;
    if (token != null) this.check(token);
    this.next.hidden = true;
    const value = await new Promise((resolve, reject) => {
      this.pending = { resolve, reject, choice: true };
      this.choices.replaceChildren(...options.map((o) => h("button", {
        type: "button",
        onclick: () => { this.pending = null; this.choices.replaceChildren(); resolve(o.value); },
      }, o.label)));
      this.choices.querySelector("button")?.focus({ preventScroll: true });
    });
    if (token != null) this.check(token);
    return value;
  }
}
