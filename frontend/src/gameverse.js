import { gsap } from "gsap";
import { games } from "./game-data.js";
import { getWrappedIndex, shouldAnimateGameverseTransition } from "./gameverse-state.js";

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const cards = [...document.querySelectorAll(".roulette-card")];
const backgroundCurrent = document.querySelector(".gameverse-background-current");
const backgroundNext = document.querySelector(".gameverse-background-next");
const title = document.querySelector("#gameverse-title");
const category = document.querySelector("#game-category");
const description = document.querySelector("#game-description");
const difficulty = document.querySelector("#game-difficulty");
const currentIndex = document.querySelector("#game-current-index");
const status = document.querySelector("#gameverse-status");
let selectedIndex = 0;

function setBackground(element, image) {
  element.style.backgroundImage = `linear-gradient(90deg, rgba(5, 19, 56, 0.8) 0%, rgba(5, 19, 56, 0.38) 42%, rgba(5, 19, 56, 0.14) 72%), url("${image}")`;
}

function syncCarousel({ animate = true } = {}) {
  const game = games[selectedIndex];
  const shouldAnimate = animate && shouldAnimateGameverseTransition({ prefersReducedMotion: reducedMotion });
  const oldTitle = title.textContent;

  if (shouldAnimate) {
    setBackground(backgroundNext, game.image);
    gsap.set(backgroundNext, { autoAlpha: 0, scale: 1.04 });
    gsap.timeline({ defaults: { ease: "power3.out" } })
      .to(backgroundCurrent, { autoAlpha: 0, scale: 1.035, duration: 0.46 }, 0)
      .to(backgroundNext, { autoAlpha: 1, scale: 1, duration: 0.62 }, 0)
      .fromTo([category, title, description, difficulty], { y: 14, autoAlpha: 0 }, { y: 0, autoAlpha: 1, stagger: 0.04, duration: 0.34 }, 0.12)
      .call(() => {
        setBackground(backgroundCurrent, game.image);
        gsap.set(backgroundCurrent, { autoAlpha: 1, scale: 1 });
        gsap.set(backgroundNext, { autoAlpha: 0 });
      });
  } else {
    setBackground(backgroundCurrent, game.image);
  }

  category.textContent = game.category;
  title.textContent = game.title;
  description.textContent = game.description;
  difficulty.textContent = game.difficulty;
  currentIndex.textContent = String(selectedIndex + 1).padStart(2, "0");
  status.textContent = `${game.title} selected.`;

  cards.forEach((card, cardIndex) => {
    const offset = getWrappedIndex(cardIndex - selectedIndex + games.length + 1, games.length) - 1;
    card.classList.toggle("is-active", cardIndex === selectedIndex);
    card.setAttribute("aria-current", String(cardIndex === selectedIndex));
    const position = offset;
    const visible = Math.abs(position) <= 1;
    card.tabIndex = visible ? 0 : -1;
    card.setAttribute("aria-hidden", String(!visible));
    const values = {
      xPercent: position * 118,
      scale: cardIndex === selectedIndex ? 1 : 0.78,
      rotationY: position * -28,
      rotationZ: position * -4,
      zIndex: cardIndex === selectedIndex ? 3 : 1,
      autoAlpha: visible ? 1 : 0,
    };
    if (shouldAnimate) gsap.to(card, { ...values, duration: 0.54, ease: "power3.out" });
    else gsap.set(card, values);
  });

  if (oldTitle && oldTitle !== game.title) {
    document.querySelector(".carousel-wheel")?.animate(
      [{ transform: "translateX(-50%) rotate(0deg)" }, { transform: "translateX(-50%) rotate(16deg)" }, { transform: "translateX(-50%) rotate(0deg)" }],
      { duration: reducedMotion ? 1 : 560, easing: "cubic-bezier(.16, 1, .3, 1)" },
    );
  }
}

function selectGame(index) {
  selectedIndex = getWrappedIndex(index, games.length);
  syncCarousel();
}

cards.forEach((card) => card.addEventListener("click", () => selectGame(Number(card.dataset.gameIndex))));
document.querySelector("#previous-game")?.addEventListener("click", () => selectGame(selectedIndex - 1));
document.querySelector("#next-game")?.addEventListener("click", () => selectGame(selectedIndex + 1));
document.querySelector("#launch-selected-game")?.addEventListener("click", () => {
  const game = games[selectedIndex];
  if (game.href) window.location.assign(game.href);
  else status.textContent = `${game.title} is ready to enter.`;
});
window.addEventListener("keydown", (event) => {
  if (event.key === "ArrowLeft") selectGame(selectedIndex - 1);
  if (event.key === "ArrowRight") selectGame(selectedIndex + 1);
});

syncCarousel({ animate: false });
if (!reducedMotion) gsap.fromTo(".gameverse-nav, .gameverse-copy, .roulette-carousel", { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 0.62, stagger: 0.1, ease: "power3.out" });
