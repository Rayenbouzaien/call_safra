// js/games/dice.js
(function () {
  let diceRollOver = true;
  const diceSlider = document.getElementById("dice-slider");

  function renderDiceUI() {
    const chance = parseInt(diceSlider.value, 10);
    const mult = Math.floor((98 / chance) * 100) / 100;
    const target = diceRollOver ? 100 - chance : chance;

    document.getElementById("dice-chance-label").textContent = `${chance}%`;
    document.getElementById("dice-target").textContent = target.toFixed(2);
    document.getElementById("dice-multiplier").textContent = `${mult.toFixed(2)}x`;
    document.getElementById("dice-mode-btn").textContent = diceRollOver ? "Supérieur à" : "Inférieur à";

    const fill = document.getElementById("dice-fill");
    fill.style.left = diceRollOver ? `${target}%` : "0%";
    fill.style.width = `${chance}%`;
  }

  diceSlider.addEventListener("input", renderDiceUI);
  document.getElementById("dice-mode-btn").addEventListener("click", () => {
    diceRollOver = !diceRollOver;
    renderDiceUI();
  });

  document.getElementById("dice-roll-btn").addEventListener("click", () => {
    const bet = parseFloat(document.getElementById("dice-bet").value);
    if (!VirtuBet.placeBet(bet)) return;

    const chance = parseInt(diceSlider.value, 10);
    const mult = Math.floor((98 / chance) * 100) / 100;
    const target = diceRollOver ? 100 - chance : chance;
    const roll = Math.floor(Math.random() * 10000) / 100;

    const marker = document.getElementById("dice-marker");
    marker.classList.remove("hidden");
    marker.style.left = `${roll}%`;
    marker.textContent = roll.toFixed(2);

    const won = diceRollOver ? roll >= target : roll < target;
    const banner = document.getElementById("dice-result");
    if (won) {
      const payout = VirtuBet.round2(bet * mult);
      VirtuBet.creditWin(payout);
      banner.textContent = `Résultat : ${roll.toFixed(2)} — vous gagnez ${payout.toFixed(2)} pièces.`;
      banner.className = "result-banner win";
    } else {
      banner.textContent = `Résultat : ${roll.toFixed(2)} — la salle remporte cette manche.`;
      banner.className = "result-banner loss";
    }
  });

  renderDiceUI();
})();
