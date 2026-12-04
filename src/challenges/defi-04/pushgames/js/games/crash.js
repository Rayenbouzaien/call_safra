(function () {
  const canvas = document.getElementById("crash-canvas");
  const ctx = canvas.getContext("2d");
  const W = canvas.width;
  const H = canvas.height;

  const launchBtn = document.getElementById("crash-launch-btn");
  const cashoutBtn = document.getElementById("crash-cashout-btn");
  const history = [];

  let flying = false;
  let crashed = false;
  let cashedOut = false;
  let activeBet = 0;
  let autoTarget = null;
  let crashPoint = 1.0;
  let currentMult = 1.0;
  let startTime = 0;

  function rollCrashPoint() {
    const u = Math.random();
    if (u < 0.03) return 1.0; // 3% house instant-crash edge
    return Math.max(1.01, Math.floor((0.97 / (1 - u)) * 100) / 100);
  }

  launchBtn.addEventListener("click", () => {
    if (flying) return;
    const bet = parseFloat(document.getElementById("crash-bet").value);
    if (!VirtuBet.placeBet(bet)) return;

    const autoVal = parseFloat(document.getElementById("crash-auto").value);
    autoTarget = Number.isFinite(autoVal) && autoVal >= 1.01 ? autoVal : null;

    activeBet = bet;
    flying = true;
    crashed = false;
    cashedOut = false;
    currentMult = 1.0;
    crashPoint = rollCrashPoint();
    startTime = performance.now();

    launchBtn.classList.add("hidden");
    cashoutBtn.classList.remove("hidden");
    const banner = document.getElementById("crash-result");
    banner.textContent = "Rocket ascending...";
    banner.className = "result-banner";

    if (crashPoint === 1.0) {
      triggerCrash();
    } else {
      requestAnimationFrame(tick);
    }
  });

  function doCashOut() {
    if (!flying || crashed || cashedOut) return;
    cashedOut = true;
    flying = false;

    const mult = currentMult;
    const payout = VirtuBet.round2(activeBet * mult);
    VirtuBet.creditWin(payout);

    cashoutBtn.classList.add("hidden");
    launchBtn.classList.remove("hidden");
    const banner = document.getElementById("crash-result");
    banner.textContent = `Cashed out at ${mult.toFixed(2)}x — Won ${VirtuBet.state.symbol} ${payout.toFixed(2)}!`;
    banner.className = "result-banner win";

    addHistory(crashPoint, true);
    drawGraph();
  }

  cashoutBtn.addEventListener("click", doCashOut);

  function triggerCrash() {
    crashed = true;
    flying = false;
    currentMult = crashPoint;

    cashoutBtn.classList.add("hidden");
    launchBtn.classList.remove("hidden");
    const banner = document.getElementById("crash-result");
    banner.textContent = `💥 CRASHED at ${crashPoint.toFixed(2)}x! House wins.`;
    banner.className = "result-banner loss";

    addHistory(crashPoint, false);
    drawGraph();
  }

  function addHistory(pt, won) {
    history.unshift({ pt, won });
    if (history.length > 10) history.pop();
    document.getElementById("crash-history").innerHTML = history
      .map((h) => `<span class="plinko-badge ${h.pt >= 2 ? "win-chip" : "loss-chip"}">${h.pt.toFixed(2)}x</span>`)
      .join("");
  }

  function tick(now) {
    if (!flying) return;
    const sec = (now - startTime) / 1000;
    currentMult = Math.floor(Math.exp(0.115 * sec) * 100) / 100;

    if (autoTarget && currentMult >= autoTarget && currentMult < crashPoint) {
      currentMult = autoTarget;
      doCashOut();
      return;
    }

    if (currentMult >= crashPoint) {
      triggerCrash();
      return;
    }

    cashoutBtn.textContent = `Cash Out (${VirtuBet.state.symbol} ${VirtuBet.round2(activeBet * currentMult).toFixed(2)})`;
    drawGraph(sec);
    requestAnimationFrame(tick);
  }

  function drawGraph(sec = 0) {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "#201813";
    ctx.fillRect(0, 0, W, H);

    // Subtle grid
    ctx.strokeStyle = "rgba(148, 163, 184, 0.1)";
    ctx.lineWidth = 1;
    for (let y = 40; y < H; y += 50) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }

    // Exponential curve
    const progress = Math.min(1, sec / 14);
    const endX = 30 + progress * (W - 70);
    const heightRatio = Math.min(1, (currentMult - 1) / 5);
    const endY = H - 30 - heightRatio * (H - 80);

    ctx.beginPath();
    ctx.moveTo(30, H - 30);
    ctx.quadraticCurveTo(endX * 0.6, H - 30, endX, endY);
    ctx.lineWidth = 4;
    ctx.strokeStyle = crashed ? "#ef4444" : "#22c55e";
    ctx.stroke();

    // Rocket / Explosion icon
    ctx.font = "24px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(crashed ? "💥" : "🚀", endX, endY);

    // Big Multiplier readout
    ctx.fillStyle = crashed ? "#ef4444" : cashedOut ? "#22c55e" : "#f8fafc";
    ctx.font = "800 44px sans-serif";
    ctx.fillText(`${currentMult.toFixed(2)}x`, W / 2, H / 2 - 15);
  }

  drawGraph();
})();