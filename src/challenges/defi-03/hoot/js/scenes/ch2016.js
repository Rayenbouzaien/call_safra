import { getPingu } from "../ui/pingu.js";

/**
 * 2016 — a short bridge memory. The full feed puzzle belongs to 2013–15 and
 * the 2020 chapter is already playable, so this scene records the hardening
 * of the feed in one card and hands the player straight to 2020.
 */
const TEXT = {
  kicker: "Memory 04 · Feed",
  title: "The feed hardens.",
  lede:
    "By 2016 the feed was the front page. It decided what was urgent before anyone had time to check.",
  factsLabel: "Three things Hoot remembers about this year",
  facts: [
    {
      text:
        "Most U.S. adults got news on a phone or computer, and platforms chose much of what they saw.",
      source: "Pew Research Center, 2016",
    },
    {
      text:
        "Ranking systems show more of what you click, so two people can see different realities.",
      source: "Eli Pariser, The Filter Bubble, 2011",
    },
    {
      text:
        "In the 2016 campaign, the top fake stories on Facebook drew more engagement than the top real ones.",
      source: "BuzzFeed News analysis, 2016",
    },
  ],
  trained:
    "You taught the feed once. It remembered the lesson better than you did.",
  untrained:
    "No one taught it to prefer outrage. It learned anyway.",
  lostTime: "You lost time here. The feed kept it.",
  next: (label) => `Move on · ${label}`,
  pingu: "The feed did not need you to sort it anymore.",
};

let teardown = () => {};

const escapeHtml = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");

export default {
  year: "2016",
  era: "feed",
  intro: TEXT.lede,

  mount(root, ctx) {
    root.classList.add("scene-2016");

    const flags = ctx.state.flags ?? {};
    const note = flags.feedTrained
      ? TEXT.trained
      : TEXT.untrained;

    root.innerHTML = `
      <div class="scene__card fh-card">
        <p class="scene-kicker">${TEXT.kicker}</p>
        <h2 class="scene__title">${TEXT.title}</h2>
        <p class="scene__lede">${TEXT.lede}</p>

        <div class="scene__panel">
          <p class="scene__prompt">${TEXT.factsLabel}</p>
          <ol class="fh-facts">
            ${TEXT.facts
              .map(
                (fact) =>
                  `<li><span>${escapeHtml(fact.text)}</span><cite>${escapeHtml(fact.source)}</cite></li>`,
              )
              .join("")}
          </ol>
        </div>

        <div class="fh-actions">
          <p class="fh-note">${note}${flags.lostTime ? ` ${TEXT.lostTime}` : ""}</p>
          <button class="button fh-next" type="button" data-action="next">${TEXT.next(
            ctx.next?.label ?? "2020",
          )}</button>
        </div>
      </div>
    `;

    const button = root.querySelector('[data-action="next"]');

    function complete() {
      const truth = Math.max(0, ctx.state.truth - 2);
      ctx.complete({
        state: { truth },
        flags: { feedHardened: true },
        card: {
          title: TEXT.title,
          body: note,
          facts: TEXT.facts,
        },
      });
    }

    button?.addEventListener("click", complete);

    teardown = () => {
      button?.removeEventListener("click", complete);
      root.replaceChildren();
    };
  },

  onComplete() {
    const pingu = getPingu();
    if (!pingu) return;
    pingu.setMood("sad");
    pingu.say(TEXT.pingu, 3400);
    pingu.pulse?.();
  },

  unmount() {
    teardown();
    teardown = () => {};
  },
};
