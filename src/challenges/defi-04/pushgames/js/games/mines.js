// js/games/mines.js
(function () {
  const minesState = {
    active: false,
    bet: 0,
    minesCount: 3,
    revealed: 0,
    bombs: new Set(),
  };

  function calcMinesMultiplier(revealedCount, minesCount) {
    if (revealedCount === 0) return 1.0;
    let survivalProb = 1;
    for (let i = 0; i < revealedCount; i++) {
      survivalProb *= (25 - minesCount - i) / (25 - i);
    }
    return Math.floor((0.97 / survivalProb) * 100) / 100;
  }

  function buildMinesGrid() {
    const grid = document.getElementById("mines-grid");
    grid.innerHTML = "";
    for (let i = 0; i < 25; i++) {
      const tile = document.createElement("button");
      tile.className = "mine-tile";
      tile.dataset.index = i;
      tile.disabled = !minesState.active;
      tile.addEventListener("click", () => handleMineClick(i, tile));
      grid.appendChild(tile);
    }
  }

  function updateMinesInfo() {
    const curr = calcMinesMultiplier(minesState.revealed, minesState.minesCount);
    const next = calcMinesMultiplier(minesState.revealed + 1, minesState.minesCount);
    document.getElementById("mines-current-mult").textContent = `${curr.toFixed(2)}x`;
    document.getElementById("mines-next-mult").textContent =
      minesState.revealed < 25 - minesState.minesCount ? `${next.toFixed(2)}x` : "MAX";
    document.getElementById("mines-payout").textContent = `${VirtuBet.state.symbol} ${VirtuBet.round2(
      minesState.bet * curr
    ).toFixed(2)}`;
  }

  document.getElementById("mines-start-btn").addEventListener("click", () => {
    const bet = parseFloat(document.getElementById("mines-bet").value);
    const count = parseInt(document.getElementById("mines-count").value, 10);
    if (!VirtuBet.placeBet(bet)) return;

    minesState.active = true;
    minesState.bet = bet;
    minesState.minesCount = count;
    minesState.revealed = 0;
    minesState.bombs.clear();

    while (minesState.bombs.size < count) {
      minesState.bombs.add(Math.floor(Math.random() * 25));
    }

    document.getElementById("mines-start-btn").classList.add("hidden");
    document.getElementById("mines-cashout-btn").classList.remove("hidden");
    document.getElementById("mines-cashout-btn").disabled = true;
    document.getElementById("mines-result").textContent = "Pick a tile!";
    document.getElementById("mines-result").className = "result-banner";

    buildMinesGrid();
    updateMinesInfo();
  });

  function handleMineClick(index, tile) {
    if (!minesState.active || tile.disabled) return;
    tile.disabled = true;

    if (minesState.bombs.has(index)) {
      minesState.active = false;
      revealAllBombs();
      document.getElementById("mines-start-btn").classList.remove("hidden");
      document.getElementById("mines-cashout-btn").classList.add("hidden");
      const banner = document.getElementById("mines-result");
      banner.textContent = "💥 BOOM! You hit a mine.";
      banner.className = "result-banner loss";
    } else {
      tile.textContent = "💎";
      tile.classList.add("safe");
      minesState.revealed++;
      document.getElementById("mines-cashout-btn").disabled = false;
      updateMinesInfo();

      if (minesState.revealed === 25 - minesState.minesCount) {
        cashOutMines();
      }
    }
  }

  function revealAllBombs() {
    document.querySelectorAll(".mine-tile").forEach((t) => {
      const idx = parseInt(t.dataset.index, 10);
      t.disabled = true;
      if (minesState.bombs.has(idx)) {
        t.textContent = "💣";
        t.classList.add("bomb");
      }
    });
  }

  function cashOutMines() {
    if (!minesState.active || minesState.revealed === 0) return;
    const mult = calcMinesMultiplier(minesState.revealed, minesState.minesCount);
    const payout = VirtuBet.round2(minesState.bet * mult);
    minesState.active = false;
    VirtuBet.creditWin(payout);
    revealAllBombs();

    document.getElementById("mines-start-btn").classList.remove("hidden");
    document.getElementById("mines-cashout-btn").classList.add("hidden");
    const banner = document.getElementById("mines-result");
    banner.textContent = `Cashed out at ${mult.toFixed(2)}x — Won ${VirtuBet.state.symbol} ${payout.toFixed(2)}!`;
    banner.className = "result-banner win";
  }

  document.getElementById("mines-cashout-btn").addEventListener("click", cashOutMines);
  buildMinesGrid();
})();