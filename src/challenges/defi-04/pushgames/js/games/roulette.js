(function () {
  // Authentic European single-zero wheel sequence (clockwise)
  const WHEEL_ORDER = [
    0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10,
    5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26,
  ];
  const RED_NUMBERS = new Set([1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36]);

  const canvas = document.getElementById("roulette-canvas");
  const ctx = canvas.getContext("2d");
  const cx = canvas.width / 2;
  const cy = canvas.height / 2;
  const R = 175;
  const SLICE = (Math.PI * 2) / 37;

  let wheelRot = -Math.PI / 2;
  let ballAngle = -Math.PI / 2;
  let ballRadius = R * 0.62;
  let isSpinning = false;

  const chip = document.getElementById("roulette-chip");
  let bets = {}; // { "red": 10, "num:17": 5 }
  let betHistoryStack = [];
  let lastBets = {};
  const recentNumbers = [];

  // ================= BUILD NUMBERS TABLE (3x12) =================
  const numbersGrid = document.getElementById("felt-numbers-grid");
  // Row 0: 3,6..36 | Row 1: 2,5..35 | Row 2: 1,4..34
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 12; col++) {
      const num = col * 3 + (3 - row);
      const btn = document.createElement("button");
      btn.className = `felt-cell ${RED_NUMBERS.has(num) ? "felt-red" : "felt-black"}`;
      btn.dataset.bet = `num:${num}`;
      btn.textContent = num;
      numbersGrid.appendChild(btn);
    }
  }

  // ================= CHIP & TABLE INTERACTION =================
  function getTotalBet() {
    return VirtuBet.round2(Object.values(bets).reduce((sum, v) => sum + v, 0));
  }

  function renderTableChips() {
    drawNextChip();
    document.querySelectorAll(".felt-cell").forEach((cell) => {
      const key = cell.dataset.bet;
      const existing = cell.querySelector(".bet-chip-badge");
      if (existing) existing.remove();
      if (bets[key] > 0) {
        const badge = document.createElement("span");
        badge.className = "bet-chip-badge";
        badge.textContent = bets[key];
        cell.appendChild(badge);
      }
    });
    document.getElementById("roulette-total-bet").textContent =
      `Total : ${getTotalBet().toFixed(2)} pièces`;
  }

  function drawNextChip() {
    VirtuBet.setNextWager(isSpinning ? 0 : VirtuBet.state.balance - getTotalBet());
  }
  document.addEventListener("casino:balance", drawNextChip);

  document.querySelectorAll(".felt-cell").forEach((cell) => {
    cell.addEventListener("click", () => {
      if (isSpinning) return;
      const selectedChip = Number(chip.value);
      if (!selectedChip || VirtuBet.round2(getTotalBet() + selectedChip) > VirtuBet.state.balance) {
        alert("Votre solde ne permet pas d’ajouter ce jeton.");
        return;
      }
      const key = cell.dataset.bet;
      bets[key] = VirtuBet.round2((bets[key] || 0) + selectedChip);
      betHistoryStack.push({ key, amount: selectedChip });
      clearWinnerGlow();
      renderTableChips();
    });
  });

  document.getElementById("btn-roulette-undo").addEventListener("click", () => {
    if (isSpinning || betHistoryStack.length === 0) return;
    const last = betHistoryStack.pop();
    bets[last.key] = VirtuBet.round2(bets[last.key] - last.amount);
    if (bets[last.key] <= 0) delete bets[last.key];
    renderTableChips();
  });

  document.getElementById("btn-roulette-clear").addEventListener("click", () => {
    if (isSpinning) return;
    bets = {};
    betHistoryStack = [];
    clearWinnerGlow();
    renderTableChips();
  });

  document.getElementById("btn-roulette-rebet").addEventListener("click", () => {
    if (isSpinning) return;
    const needed = Object.values(lastBets).reduce((s, v) => s + v, 0);
    if (needed === 0) return;
    if (needed > VirtuBet.state.balance) {
      alert("Votre solde ne permet pas de rejouer ces mises.");
      return;
    }
    bets = { ...lastBets };
    betHistoryStack = Object.entries(bets).map(([key, amount]) => ({ key, amount }));
    clearWinnerGlow();
    renderTableChips();
  });

  function clearWinnerGlow() {
    document.querySelectorAll(".felt-cell.winner-glow").forEach((el) =>
      el.classList.remove("winner-glow")
    );
  }

  // ================= DRAW CANVAS WHEEL =================
  function drawWheel() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Brushed steel outer rim
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    const rim = ctx.createLinearGradient(cx - R, cy - R, cx + R, cy + R);
    rim.addColorStop(0, "#93aebc");
    rim.addColorStop(0.22, "#304a5b");
    rim.addColorStop(0.52, "#142332");
    rim.addColorStop(0.78, "#607d8d");
    rim.addColorStop(1, "#1b2e3d");
    ctx.fillStyle = rim;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#9deaf6";
    ctx.stroke();

    // Ball track groove
    ctx.beginPath();
    ctx.arc(cx, cy, R * 0.85, 0, Math.PI * 2);
    ctx.fillStyle = "#0a1520";
    ctx.fill();

    // Rotating wheel pockets
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(wheelRot);

    for (let i = 0; i < 37; i++) {
      const num = WHEEL_ORDER[i];
      const startA = i * SLICE - SLICE / 2;
      const endA = i * SLICE + SLICE / 2;

      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, R * 0.81, startA, endA);
      ctx.closePath();

      if (num === 0) ctx.fillStyle = "#286d87";
      else if (RED_NUMBERS.has(num)) ctx.fillStyle = "#71394a";
      else ctx.fillStyle = "#132235";

      ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = "#789aaa";
      ctx.stroke();

      // Number label
      ctx.save();
      ctx.rotate(i * SLICE);
      ctx.fillStyle = "#f8fafc";
      ctx.font = "bold 10px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(num.toString(), R * 0.72, 0);
      ctx.restore();
    }

    // Inner pocket ring
    ctx.beginPath();
    ctx.arc(0, 0, R * 0.56, 0, Math.PI * 2);
    ctx.fillStyle = "#263d4e";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#9deaf6";
    ctx.stroke();

    // Silver-blue center turret and spokes
    for (let s = 0; s < 4; s++) {
      ctx.save();
      ctx.rotate((s * Math.PI) / 2);
      ctx.fillStyle = "#9deaf6";
      ctx.fillRect(-R * 0.35, -3, R * 0.7, 6);
      ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(0, 0, R * 0.14, 0, Math.PI * 2);
    ctx.fillStyle = "#b4edfa";
    ctx.fill();

    ctx.restore();

    // Diamond deflectors on outer rim
    for (let d = 0; d < 8; d++) {
      const a = (d * Math.PI) / 4;
      const dx = cx + Math.cos(a) * (R * 0.92);
      const dy = cy + Math.sin(a) * (R * 0.92);
      ctx.beginPath();
      ctx.arc(dx, dy, 3.5, 0, Math.PI * 2);
      ctx.fillStyle = "#9deaf6";
      ctx.fill();
    }

    // Ivory ball
    const bx = cx + Math.cos(ballAngle) * ballRadius;
    const by = cy + Math.sin(ballAngle) * ballRadius;
    ctx.beginPath();
    ctx.arc(bx, by, 7, 0, Math.PI * 2);
    const grad = ctx.createRadialGradient(bx - 2, by - 2, 1, bx, by, 7);
    grad.addColorStop(0, "#ffffff");
    grad.addColorStop(1, "#cbd5e1");
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = "#475569";
    ctx.stroke();
  }

  // ================= PAYOUT EVALUATION =================
  function getBetMultiplier(betKey, n) {
    if (betKey.startsWith("num:")) {
      return parseInt(betKey.split(":")[1], 10) === n ? 36 : 0;
    }
    if (n === 0) return 0; // Single zero clears all outside/dozen/column bets!
    const isRed = RED_NUMBERS.has(n);
    if (betKey === "red" && isRed) return 2;
    if (betKey === "black" && !isRed) return 2;
    if (betKey === "even" && n % 2 === 0) return 2;
    if (betKey === "odd" && n % 2 === 1) return 2;
    if (betKey === "low" && n >= 1 && n <= 18) return 2;
    if (betKey === "high" && n >= 19 && n <= 36) return 2;
    if (betKey === "dozen1" && n <= 12) return 3;
    if (betKey === "dozen2" && n >= 13 && n <= 24) return 3;
    if (betKey === "dozen3" && n >= 25) return 3;
    if (betKey === "col1" && n % 3 === 1) return 3;
    if (betKey === "col2" && n % 3 === 2) return 3;
    if (betKey === "col3" && n % 3 === 0) return 3;
    return 0;
  }

  // ================= SPIN ANIMATION =================
  const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
  const easeOutQuart = (t) => 1 - Math.pow(1 - t, 4);

  document.getElementById("roulette-spin-btn").addEventListener("click", () => {
    if (isSpinning) return;
    const totalBet = getTotalBet();
    if (totalBet <= 0) {
      alert("Placez au moins un jeton sur la table.");
      return;
    }
    if (!VirtuBet.placeBet(totalBet)) return;

    lastBets = { ...bets };
    isSpinning = true;
    drawNextChip();
    clearWinnerGlow();
    document.getElementById("roulette-spin-btn").disabled = true;
    const banner = document.getElementById("roulette-result");
    banner.textContent = "Les mises sont fermées. La roulette tourne…";
    banner.className = "result-banner";

    const winIdx = Math.floor(Math.random() * 37);
    const winNum = WHEEL_ORDER[winIdx];

    const startWheel = wheelRot;
    const deltaWheel = Math.PI * 2 * 4 + Math.random() * Math.PI * 2;
    const twoPi = Math.PI * 2;

    // Relative angle between ball and target pocket settles cleanly to 0 at t=1
    const relStart = (((ballAngle - (startWheel + winIdx * SLICE)) % twoPi) + twoPi) % twoPi;
    const relTotalStart = relStart + 10 * twoPi;

    const duration = 4200;
    const startTime = performance.now();

    function frame(now) {
      const t = Math.min((now - startTime) / duration, 1);

      wheelRot = startWheel + deltaWheel * easeOutCubic(t);
      const relAngle = relTotalStart * (1 - easeOutQuart(t));
      ballAngle = wheelRot + winIdx * SLICE + relAngle;

      if (t < 0.65) {
        ballRadius = R * 0.87;
      } else {
        const u = (t - 0.65) / 0.35;
        const drop = R * 0.87 - (R * 0.87 - R * 0.62) * easeOutCubic(u);
        const bounce = Math.abs(Math.sin(u * Math.PI * 2.5)) * (1 - u) * 10;
        ballRadius = drop + bounce;
      }

      drawWheel();

      if (t < 1) {
        requestAnimationFrame(frame);
      } else {
        finishSpin(winNum, totalBet);
      }
    }

    requestAnimationFrame(frame);
  });

  function finishSpin(winNum, totalBet) {
    const color = winNum === 0 ? "green" : RED_NUMBERS.has(winNum) ? "red" : "black";
    const colorLabel = color === "green" ? "vert" : color === "red" ? "rouge" : "noir";

    // Update badge & history
    const badge = document.getElementById("roulette-last-badge");
    badge.textContent = winNum;
    badge.className = `callout-badge ${color}-bg`;

    recentNumbers.unshift({ num: winNum, color });
    if (recentNumbers.length > 12) recentNumbers.pop();
    document.getElementById("roulette-history").innerHTML = recentNumbers
      .map((h) => `<span class="hist-chip ${h.color}-bg">${h.num}</span>`)
      .join("");

    // Calculate payouts & highlight winning spots
    let totalPayout = 0;
    document.querySelectorAll(".felt-cell").forEach((cell) => {
      const mult = getBetMultiplier(cell.dataset.bet, winNum);
      if (mult > 0) {
        cell.classList.add("winner-glow");
        if (bets[cell.dataset.bet]) {
          totalPayout += bets[cell.dataset.bet] * mult;
        }
      }
    });
    totalPayout = VirtuBet.round2(totalPayout);

    const banner = document.getElementById("roulette-result");
    if (totalPayout > 0) {
      VirtuBet.creditWin(totalPayout);
      banner.textContent = `La bille tombe sur ${winNum} (${colorLabel}). Vous remportez ${totalPayout.toFixed(2)} pièces.`;
      banner.className = "result-banner win";
    } else {
      banner.textContent = `La bille tombe sur ${winNum} (${colorLabel}). La salle conserve ${totalBet.toFixed(2)} pièces.`;
      banner.className = "result-banner loss";
    }
    bets = {};
    betHistoryStack = [];
    isSpinning = false;
    renderTableChips();
    document.getElementById("roulette-spin-btn").disabled = false;
  }

  drawWheel();
  renderTableChips();
})();
