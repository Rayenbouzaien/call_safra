import { cinematicShell, createSequencer, makeButton, cinematicsDisabled } from "./engine.js";

const TEXT = {
  lines: ["You came back.", "Do you know what this is?", "This is humanity's failure."],
  lore: "Before the first clock was wound, the sky was a living sea and the earth a sleeping giant. Humanity climbed from ash, built its bright towers, and mistook every warning for a distant star. Now the old dark gathers beneath the world, and every borrowed tomorrow comes due.",
  stop: "Stop. Turn back.",
  continue: "If you want to see it so badly, live the misfortune yourself.",
};
const SEEN_KEY = "hoot-cinematic-prologue-seen";
const params = () => new URLSearchParams(window.location.search);

export function shouldPlayPrologue() {
  if (cinematicsDisabled()) return false;
  if (params().has("prologue")) return true;
  if (params().has("scene")) return false;
  try { return sessionStorage.getItem(SEEN_KEY) !== "1"; } catch { return true; }
}

export async function runPrologue({ force = false } = {}) {
  if (cinematicsDisabled() || (!force && !shouldPlayPrologue())) return;
  const ui = cinematicShell({ label: "Hoot's prologue" });
  const engine = createSequencer(ui);
  const showButton = makeButton("Show me", "cine-button cine-button--float");
  const continueButton = makeButton("Continue anyway");
  let skipped = false;
  document.body.classList.add("cine-running", "cine-dark");

  try {
    const result = await engine.run([
      async () => { await engine.show(ui.owlFrame); await engine.say(TEXT.lines[0]); },
      async () => { await engine.say(TEXT.lines[1]); },
      async () => { await engine.say(TEXT.lines[2]); },
      async () => {
        ui.actions.append(showButton);
        const clicked = engine.waitFor(showButton);
        await engine.show(showButton);
        await clicked;
        showButton.remove();
      },
      async () => { await engine.unroll(ui.scroll); await engine.write(TEXT.lore, { style: "lore", speed: 32 }); },
      async () => {
        await engine.say(TEXT.stop);
        ui.actions.append(continueButton);
        const clicked = engine.waitFor(continueButton);
        await engine.show(continueButton);
        await clicked;
        continueButton.remove();
      },
      async () => {
        await engine.scream("AAAAAAHHHH!");
        engine.lock();
        try {
          const letters = [...ui.output.querySelectorAll(".cine-letter")];
          const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
          if (!reduced) {
            ui.scroll.classList.add("cine-scroll--falling");
            await engine.animate(ui.scroll, [
              { transform: "translateX(0)" },
              { transform: "translateX(-6px)" },
              { transform: "translateX(6px)" },
              { transform: "translateX(0)" },
            ], { duration: 600 });
            await Promise.all(letters.map((letter, index) => {
              const distance = Math.max(40, window.innerHeight - letter.getBoundingClientRect().top - 8);
              const rotation = (Math.random() - 0.5) * 90;
              return engine.sleep(index * 7).then(() => engine.animate(letter, [
                { transform: "translateY(0) rotate(0deg)", opacity: 1 },
                { transform: `translateY(${distance - 20}px) rotate(${rotation}deg)`, opacity: .8, offset: .82 },
                { transform: `translateY(${distance - 8}px) rotate(${rotation * .4}deg)`, opacity: .65, offset: .92 },
                { transform: `translateY(${distance}px) rotate(${rotation * .2}deg)`, opacity: 0 },
              ], { duration: 850, easing: "ease-in" }));
            }));
          }
          ui.scroll.classList.remove("cine-scroll--falling");
          await engine.hide(ui.scroll);
        } finally {
          engine.unlock();
        }
      },
      async () => {
        await engine.write(TEXT.continue, { style: "ending", speed: 14 });
        await engine.show(ui.scroll);
        await engine.sleep(950);
      },
    ]);
    skipped = result.skipped;
  } finally {
    try { sessionStorage.setItem(SEEN_KEY, "1"); } catch {}
    ui.remove();
  }
  return { skipped };
}

export { TEXT as PROLOGUE_TEXT };
