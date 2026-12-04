// The timelapse bar at the bottom: 2006 → 2046, one segment per era, a knob that follows
// the story, markers for each challenge, and the owl's memory fragments.
import { CHAPTERS, YEAR_START, YEAR_END } from "./story.js";
import { icon } from "./atmosphere.js";

const span = YEAR_END - YEAR_START;
const pct = (year) => ((year - YEAR_START) / span) * 100;

export function createTimelapse(root, { onJump }) {
  root.innerHTML = `
    <div class="tl__year" aria-live="off"><span id="tl-year">2006</span></div>
    <div class="tl__track" role="slider" tabindex="0" aria-label="Frise du temps, de 2006 à 2046" aria-valuemin="${YEAR_START}" aria-valuemax="${YEAR_END}" aria-valuenow="${YEAR_START}">
      ${CHAPTERS.map((c) => `<button type="button" class="tl__seg tl__seg--${c.n}" data-jump="${c.n}" style="left:${pct(c.years[0])}%;width:${pct(Math.min(c.years[1] + 1, YEAR_END)) - pct(c.years[0])}%" aria-label="Chapitre ${c.n} · ${c.name} · ${c.years[0]}–${c.years[1]}"><span>${c.name}</span></button>`).join("")}
      ${CHAPTERS.filter((c) => c.defi).map((c) => `<span class="tl__defi" style="left:${(pct(c.years[0]) + pct(Math.min(c.years[1] + 1, YEAR_END))) / 2}%" title="Défi : ${c.defiTitle}">${icon("lock")}</span>`).join("")}
      <span class="tl__fill"></span>
      <span class="tl__knob"><i></i></span>
    </div>
    <div class="tl__frags" aria-label="Fragments de mémoire de Minerve">
      ${CHAPTERS.map((c) => `<span class="tl__frag" data-frag="${c.n}" title="Fragment ${c.n}">${icon("shard")}</span>`).join("")}
      <b id="tl-frag-count">0/5</b>
    </div>`;

  const track = root.querySelector(".tl__track");
  const fill = root.querySelector(".tl__fill");
  const knob = root.querySelector(".tl__knob");
  const yearEl = root.querySelector("#tl-year");
  let current = YEAR_START;

  const yearFromX = (clientX) => {
    const r = track.getBoundingClientRect();
    return Math.round(YEAR_START + Math.min(1, Math.max(0, (clientX - r.left) / r.width)) * span);
  };

  root.querySelectorAll("[data-jump]").forEach((b) => b.addEventListener("click", (e) => {
    e.stopPropagation();
    onJump({ chapter: Number(b.dataset.jump), year: yearFromX(e.clientX) });
  }));
  track.addEventListener("keydown", (e) => {
    const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const target = Math.min(YEAR_END, Math.max(YEAR_START, current + step));
    onJump({ year: target, chapter: chapterOf(target) });
  });

  // Dragging the knob scrubs through the story.
  if (window.Draggable) {
    Draggable.create(knob, {
      type: "x", bounds: track, inertia: false,
      onDrag() { const y = yearFromX(this.pointerX); set(y); },
      onDragEnd() { const y = yearFromX(this.pointerX); onJump({ year: y, chapter: chapterOf(y) }); },
    });
  }

  function set(year) {
    current = Math.round(year);
    const p = pct(Math.min(YEAR_END, Math.max(YEAR_START, year)));
    gsap.set(fill, { width: `${p}%` });
    gsap.set(knob, { left: `${p}%`, x: 0 });
    yearEl.textContent = current;
    track.setAttribute("aria-valuenow", String(current));
    root.querySelectorAll(".tl__seg").forEach((s) => s.classList.toggle("is-on", Number(s.dataset.jump) === chapterOf(current)));
  }

  function setFragments(list) {
    root.querySelectorAll("[data-frag]").forEach((f) => f.classList.toggle("is-got", list.includes(Number(f.dataset.frag))));
    root.querySelector("#tl-frag-count").textContent = `${list.length}/5`;
  }

  function pulseFragment(n) {
    const f = root.querySelector(`[data-frag="${n}"]`);
    if (f) gsap.fromTo(f, { scale: 2.4, rotation: -30 }, { scale: 1, rotation: 0, duration: 0.8, ease: "elastic.out(1, 0.4)" });
  }

  return { set, setFragments, pulseFragment };
}

export function chapterOf(year) {
  return (CHAPTERS.find((c) => year >= c.years[0] && year <= c.years[1]) || CHAPTERS[CHAPTERS.length - 1]).n;
}
