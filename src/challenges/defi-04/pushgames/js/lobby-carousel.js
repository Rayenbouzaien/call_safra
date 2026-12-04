(function () {
  const viewport = document.getElementById("carousel-viewport");
  const track = document.getElementById("game-track");
  const previous = document.getElementById("carousel-prev");
  const next = document.getElementById("carousel-next");
  const random = document.getElementById("carousel-random");
  const status = document.getElementById("carousel-status");
  if (!viewport || !track || !previous || !next || !random || !status) return;

  const cards = Array.from(track.querySelectorAll(".game-card"));
  if (!cards.length) return;

  const visibleCount = () => window.matchMedia("(max-width: 540px)").matches
    ? 1
    : window.matchMedia("(max-width: 820px)").matches ? 2 : 3;
  const maxStart = () => Math.max(0, cards.length - visibleCount());
  let currentStart = 0;
  let announcementTimer;
  let dragPointerId = null;
  let pointerStartX = 0;
  let scrollStart = 0;
  let dragStarted = false;
  let suppressClick = false;

  function cardOffset(index) {
    return cards[index].offsetLeft - track.offsetLeft;
  }

  function updateControls() {
    currentStart = Math.max(0, Math.min(maxStart(), currentStart));
    previous.disabled = currentStart === 0;
    next.disabled = currentStart === maxStart();
    status.textContent = `Jeux ${currentStart + 1} à ${Math.min(currentStart + visibleCount(), cards.length)} sur ${cards.length}`;
  }

  function goTo(index, smooth = true) {
    currentStart = Math.max(0, Math.min(maxStart(), index));
    viewport.scrollTo({
      left: cardOffset(currentStart),
      behavior: smooth && !window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "smooth" : "auto"
    });
    updateControls();
  }

  previous.addEventListener("click", () => {
    cards.forEach(card => card.classList.remove("is-random-choice"));
    goTo(currentStart - 1);
  });
  next.addEventListener("click", () => {
    cards.forEach(card => card.classList.remove("is-random-choice"));
    goTo(currentStart + 1);
  });

  random.addEventListener("click", () => {
    const pickedIndex = Math.floor(Math.random() * cards.length);
    const pickedCard = cards[pickedIndex];
    const centeredStart = pickedIndex - Math.floor((visibleCount() - 1) / 2);
    cards.forEach(card => card.classList.remove("is-random-choice"));
    pickedCard.classList.add("is-random-choice");
    goTo(centeredStart);
    window.clearTimeout(announcementTimer);
    announcementTimer = window.setTimeout(() => {
      status.textContent = `Jeu choisi au hasard : ${pickedCard.querySelector("h3").textContent}`;
    }, 450);
  });

  viewport.addEventListener("scroll", () => {
    const step = cards.length > 1 ? cardOffset(1) - cardOffset(0) : 1;
    if (step > 0) currentStart = Math.max(0, Math.min(maxStart(), Math.round(viewport.scrollLeft / step)));
    updateControls();
  }, { passive: true });

  viewport.addEventListener("pointerdown", event => {
    if (event.pointerType !== "mouse" || event.button !== 0) return;
    dragPointerId = event.pointerId;
    pointerStartX = event.clientX;
    scrollStart = viewport.scrollLeft;
    dragStarted = false;
  });
  viewport.addEventListener("dragstart", event => event.preventDefault());

  window.addEventListener("pointermove", event => {
    if (event.pointerId !== dragPointerId) return;
    const distance = event.clientX - pointerStartX;
    if (!dragStarted && Math.abs(distance) > 6) {
      dragStarted = true;
      viewport.classList.add("is-dragging");
      viewport.setPointerCapture(event.pointerId);
    }
    if (dragStarted) {
      event.preventDefault();
      viewport.scrollLeft = scrollStart - distance;
    }
  }, { passive: false });

  function finishDrag(event) {
    if (event.pointerId !== dragPointerId) return;
    if (dragStarted) {
      suppressClick = true;
      viewport.classList.remove("is-dragging");
      window.setTimeout(() => { suppressClick = false; }, 0);
      if (viewport.hasPointerCapture(event.pointerId)) viewport.releasePointerCapture(event.pointerId);
    }
    dragPointerId = null;
    dragStarted = false;
  }

  window.addEventListener("pointerup", finishDrag);
  window.addEventListener("pointercancel", finishDrag);
  track.addEventListener("click", event => {
    if (!suppressClick) return;
    event.preventDefault();
    event.stopPropagation();
    suppressClick = false;
  }, true);
  window.addEventListener("resize", () => goTo(currentStart, false));
  updateControls();
})();
