// js/games/coinflip.js
(function () {
  let coinChoice = "heads";
  let coinBusy = false;

  document.querySelectorAll(".coin-choice-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".coin-choice-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      coinChoice = btn.dataset.side;
    });
  });

  document.getElementById("coin-flip-btn").addEventListener("click", () => {
    if (coinBusy) return;
    const bet = parseFloat(document.getElementById("coin-bet").value);
    if (!VirtuBet.placeBet(bet)) return;

    coinBusy = true;
    const visual = document.getElementById("coin-visual");
    const banner = document.getElementById("coin-result");
    visual.classList.add("spinning");
    banner.textContent = "La pièce tourne…";
    banner.className = "result-banner";

    setTimeout(() => {
      visual.classList.remove("spinning");
      const result = Math.random() < 0.5 ? "heads" : "tails";
      visual.textContent = result === "heads" ? "PILE" : "FACE";

      if (result === coinChoice) {
        const payout = VirtuBet.round2(bet * 1.92);
        VirtuBet.creditWin(payout);
        banner.textContent = `${result === "heads" ? "Pile" : "Face"} ! Vous gagnez ${payout.toFixed(2)} pièces.`;
        banner.className = "result-banner win";
      } else {
        banner.textContent = `${result === "heads" ? "Pile" : "Face"} ! La salle remporte cette manche.`;
        banner.className = "result-banner loss";
      }
      coinBusy = false;
    }, 600);
  });
})();
