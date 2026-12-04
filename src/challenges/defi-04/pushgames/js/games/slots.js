(function () {
  // Fréquences des symboles configurées pour le jeu.
  const REEL_STRIP = [
    "♥","♥","♥","♥","♥","♥","♥","♥","♥",
    "◆","◆","◆","◆","◆",
    "♣","♣","♣",
    "★","★",
    "♦"
  ];
  const CELL_H = 70;
  const randSym = () => REEL_STRIP[Math.floor(Math.random() * REEL_STRIP.length)];

  let slotsBusy = false;
  let currentTriples = [
    ["◆", "♥", "♣"],
    ["♥", "♦", "◆"],
    ["♣", "★", "♥"],
  ];

  const strips = [0, 1, 2].map((i) => document.getElementById(`strip-${i}`));
  const windows = [0, 1, 2].map((i) => document.getElementById(`win-${i}`));
  const spinBtn = document.getElementById("slots-spin-btn");
  const leverBtn = document.getElementById("slots-lever");
  const paylineBar = document.querySelector(".payline-bar");

  function renderStaticStrip(i) {
    strips[i].style.transition = "none";
    strips[i].style.transform = "translateY(0px)";
    strips[i].innerHTML = currentTriples[i]
      .map((s) => `<div class="reel-cell">${s}</div>`)
      .join("");
  }
  [0, 1, 2].forEach(renderStaticStrip);

  function burstConfetti() {
    const box = document.getElementById("slots-confetti");
    box.innerHTML = "";
    const colors = ["#22c55e", "#f59e0b", "#38bdf8", "#f43f5e", "#eab308"];
    for (let i = 0; i < 28; i++) {
      const p = document.createElement("span");
      p.className = "confetti-piece";
      p.style.left = `${10 + Math.random() * 80}%`;
      p.style.background = colors[i % colors.length];
      p.style.setProperty("--tx", `${(Math.random() - 0.5) * 180}px`);
      p.style.setProperty("--ty", `${-60 - Math.random() * 110}px`);
      p.style.animationDelay = `${Math.random() * 0.15}s`;
      box.appendChild(p);
    }
  }

  function triggerSpin() {
    if (slotsBusy) return;
    const bet = parseFloat(document.getElementById("slots-bet").value);
    if (!VirtuBet.placeBet(bet)) return;

    slotsBusy = true;
    spinBtn.disabled = true;
    paylineBar.classList.remove("win-flash");
    windows.forEach((w) => w.classList.remove("tease-glow"));

    leverBtn.classList.add("pulled");
    setTimeout(() => leverBtn.classList.remove("pulled"), 450);

    const banner = document.getElementById("slots-result");
    banner.textContent = "Les rouleaux tournent…";
    banner.className = "result-banner";

    const res = [0, 1, 2].map(randSym);
    const tease = res[0] === res[1];
    const durations = [1.05, 1.55, tease ? 2.45 : 1.95];

    [0, 1, 2].forEach((i) => {
      const fillerLen = 16 + i * 7 + (i === 2 && tease ? 10 : 0);
      const filler = Array.from({ length: fillerLen }, randSym);
      const newTriple = [randSym(), res[i], randSym()];
      const fullList = [...newTriple, ...filler, ...currentTriples[i]];
      const startOffset = (3 + fillerLen) * CELL_H;

      strips[i].style.transition = "none";
      strips[i].style.transform = `translateY(-${startOffset}px)`;
      strips[i].innerHTML = fullList.map((s) => `<div class="reel-cell">${s}</div>`).join("");

      // Force layout reflow before animating downward
      void strips[i].offsetHeight;

      strips[i].classList.add("spinning-blur");
      strips[i].style.transition = `transform ${durations[i]}s cubic-bezier(0.12, 0.88, 0.22, 1.02)`;
      strips[i].style.transform = "translateY(0px)";

      setTimeout(() => {
        strips[i].classList.remove("spinning-blur");
      }, durations[i] * 820);

      if (i === 1 && tease) {
        setTimeout(() => {
          windows[2].classList.add("tease-glow");
          banner.textContent = "Deux symboles identiques ! Le dernier rouleau ralentit…";
        }, durations[1] * 1000);
      }

      currentTriples[i] = newTriple;
    });

    setTimeout(() => {
      windows[2].classList.remove("tease-glow");
      let mult = 0;
      if (res[0] === res[1] && res[1] === res[2]) {
        if (res[0] === "♦") mult = 800;
        else if (res[0] === "★") mult = 50;
        else if (res[0] === "♣") mult = 20;
        else if (res[0] === "◆") mult = 8;
        else if (res[0] === "♥") mult = 3;
      } else if (res.filter((s) => s === "♥").length === 2) {
        mult = 1;
      }

      if (mult > 0) {
        const payout = VirtuBet.round2(bet * mult);
        VirtuBet.creditWin(payout);
        paylineBar.classList.add("win-flash");
        burstConfetti();
        banner.textContent = `Combinaison gagnante (${mult}×) ! Vous remportez ${payout.toFixed(2)} pièces.`;
        banner.className = "result-banner win";
      } else {
        banner.textContent = "Aucune combinaison. La salle conserve la mise.";
        banner.className = "result-banner loss";
      }

      slotsBusy = false;
      spinBtn.disabled = false;
    }, durations[2] * 1000 + 80);
  }

  spinBtn.addEventListener("click", triggerSpin);
  leverBtn.addEventListener("click", triggerSpin);
})();
