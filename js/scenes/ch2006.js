/**
 * Step 1 scene fixture. Step 3 replaces this with the real 2006 pop-up triage
 * puzzle; the surrounding manager/transition contract is already final.
 */
export default {
  year: "2006",
  era: "dial-up",
  intro: [
    "A modem sings somewhere in the dark.",
    "Hoot remembers a bedroom, a beige monitor, and a phone line tied up for hours.",
  ],

  mount(root, ctx) {
    root.innerHTML = `
      <div class="scene__card">
        <p class="scene-kicker">2006 · Dial-up</p>
        <h2 class="scene__title">The signal at the edge of sleep</h2>
        <p class="scene__lede">
          Hoot has found the first memory. The full pop-up triage puzzle arrives
          in Step 3; for now this scene proves the timeline hand-off.
        </p>

        <div class="scene__panel" data-status="idle">
          <p class="scene__prompt">The modem is screaming. Do you listen?</p>
          <button class="button" type="button" data-action="complete">
            Remember this moment
          </button>
          <p class="scene__feedback" aria-live="polite" data-feedback></p>
        </div>

        <p class="scene__note">Keyboard: Tab to the button, Enter to confirm.</p>
      </div>
    `;

    const button = root.querySelector('[data-action="complete"]');
    const feedback = root.querySelector("[data-feedback]");
    const panel = root.querySelector(".scene__panel");

    button.addEventListener("click", () => {
      if (button.disabled) return;
      button.disabled = true;
      panel.dataset.status = "done";
      feedback.textContent = "Memory anchored. The timeline is moving.";

      ctx.complete({
        state: { trust: 55 },
        flags: { heardDialup: true },
        card: {
          title: "The dial-up hum",
          body: "Some sounds arrive before the picture does.",
        },
      });
    });
  },

  onComplete(result, ctx) {
    ctx.announce("2006 is anchored. Hoot is moving forward.");
  },

  unmount() {},
};
