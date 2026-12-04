(function () {
  // Exact Binomial(8, 0.5) calibrated difficulties
  const DIFFICULTIES = {
    low: {
      label: "~3.8% Edge",
      mults: [5.6, 2.1, 1.1, 1.0, 0.4, 1.0, 1.1, 2.1, 5.6],
      colors: ["#f97316", "#eab308", "#22c55e", "#3b82f6", "#64748b", "#3b82f6", "#22c55e", "#eab308", "#f97316"],
    },
    medium: {
      label: "~3.8% Edge",
      mults: [18, 4, 1.3, 0.5, 0.25, 0.5, 1.3, 4, 18],
      colors: ["#ef4444", "#f97316", "#eab308", "#3b82f6", "#64748b", "#3b82f6", "#eab308", "#f97316", "#ef4444"],
    },
    high: {
      label: "~4.6% Edge",
      mults: [31, 5, 1.1, 0.3, 0.1, 0.3, 1.1, 5, 31],
      colors: ["#dc2626", "#ef4444", "#f97316", "#6366f1", "#475569", "#6366f1", "#f97316", "#ef4444", "#dc2626"],
    },
  };

  let currentDiff = "medium";
  const canvas = document.getElementById("plinko-canvas");
  const ctx = canvas.getContext("2d");
  const W = canvas.width;
  const H = canvas.height;

  const ROWS = 8;
  const GAP_X = 48;
  const GAP_Y = 38;
  const START_Y = 58;
  const BUCKET_Y = START_Y + ROWS * GAP_Y + 12;

  const pegs = [];
  for (let r = 0; r < ROWS; r++) {
    const count = r + 3;
    const rowWidth = (count - 1) * GAP_X;
    for (let c = 0; c < count; c++) {
      pegs.push({
        x: W / 2 - rowWidth / 2 + c * GAP_X,
        y: START_Y + r * GAP_Y,
        r: 5,
        flash: 0,
      });
    }
  }

  const bucketFlash = Array(9).fill(0);
  const balls = [];
  const history = [];

  document.querySelectorAll(".plinko-diff-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".plinko-diff-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      currentDiff = btn.dataset.diff;
      document.getElementById("plinko-edge-badge").textContent =
        `House Edge: ${DIFFICULTIES[currentDiff].label}`;
    });
  });

  document.getElementById("plinko-drop-btn").addEventListener("click", () => {
    const bet = parseFloat(document.getElementById("plinko-bet").value);
    if (!VirtuBet.placeBet(bet)) return;

    balls.push({
      x: W / 2 + (Math.random() - 0.5) * 4,
      y: 18,
      vx: (Math.random() - 0.5) * 14,
      vy: 40,
      r: 7,
      bet,
      mults: [...DIFFICULTIES[currentDiff].mults],
      color: currentDiff === "high" ? "#f43f5e" : currentDiff === "low" ? "#38bdf8" : "#22c55e",
    });
  });

  function resolveBucket(ball) {
    const totalW = 9 * GAP_X;
    const leftEdge = W / 2 - totalW / 2;
    let idx = Math.floor((ball.x - leftEdge) / GAP_X);
    idx = Math.max(0, Math.min(8, idx));

    const mult = ball.mults[idx];
    const payout = VirtuBet.round2(ball.bet * mult);
    bucketFlash[idx] = 0.35;

    if (payout > 0) VirtuBet.creditWin(payout);

    const banner = document.getElementById("plinko-result");
    banner.textContent = `Landed in ${mult}x — ${payout >= ball.bet ? "Won" : "Returned"} ${VirtuBet.state.symbol} ${payout.toFixed(2)}!`;
    banner.className = `result-banner ${mult >= 1 ? "win" : "loss"}`;

    history.unshift({ mult });
    if (history.length > 10) history.pop();
    document.getElementById("plinko-history").innerHTML = history
      .map((h) => `<span class="plinko-badge ${h.mult >= 1 ? "win-chip" : "loss-chip"}">${h.mult}x</span>`)
      .join("");
  }

  let last = performance.now();
  function loop(now) {
    const dt = Math.min((now - last) / 1000, 0.04);
    last = now;

    pegs.forEach((p) => { if (p.flash > 0) p.flash -= dt; });
    for (let i = 0; i < 9; i++) if (bucketFlash[i] > 0) bucketFlash[i] -= dt;

    for (let i = balls.length - 1; i >= 0; i--) {
      const b = balls[i];
      b.vy += 580 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;

      for (const p of pegs) {
        const dx = b.x - p.x;
        const dy = b.y - p.y;
        const dist = Math.hypot(dx, dy);
        const minD = b.r + p.r;
        if (dist < minD) {
          let nx = dx / (dist || 1);
          let ny = dy / (dist || 1);
          if (Math.abs(nx) < 0.12) nx = Math.random() < 0.5 ? -0.3 : 0.3;
          const mag = Math.hypot(nx, ny);
          nx /= mag; ny /= mag;

          b.x = p.x + nx * minD;
          b.y = p.y + ny * minD;

          const dot = b.vx * nx + b.vy * ny;
          if (dot < 0) {
            b.vx = (b.vx - 2 * dot * nx) * 0.45 + (Math.random() - 0.5) * 28;
            b.vy = (b.vy - 2 * dot * ny) * 0.45;
            if (Math.abs(b.vx) < 22) b.vx += (nx >= 0 ? 1 : -1) * 26;
          }
          p.flash = 0.2;
        }
      }

      if (b.x < 30) { b.x = 30; b.vx = Math.abs(b.vx) * 0.7; }
      if (b.x > W - 30) { b.x = W - 30; b.vx = -Math.abs(b.vx) * 0.7; }

      if (b.y >= BUCKET_Y) {
        resolveBucket(b);
        balls.splice(i, 1);
      }
    }

    draw();
    requestAnimationFrame(loop);
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "#201813";
    ctx.fillRect(0, 0, W, H);

    for (const p of pegs) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = p.flash > 0 ? "#fde047" : "#cbd5e1";
      ctx.fill();
    }

    const diffData = DIFFICULTIES[currentDiff];
    const totalW = 9 * GAP_X;
    const leftEdge = W / 2 - totalW / 2;
    for (let i = 0; i < 9; i++) {
      const bx = leftEdge + i * GAP_X + 2;
      const bw = GAP_X - 4;
      ctx.fillStyle = bucketFlash[i] > 0 ? "#ffffff" : diffData.colors[i];
      ctx.beginPath();
      ctx.roundRect(bx, BUCKET_Y, bw, 34, 6);
      ctx.fill();

      ctx.fillStyle = bucketFlash[i] > 0 ? "#0f172a" : "#ffffff";
      ctx.font = "bold 11px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(`${diffData.mults[i]}x`, bx + bw / 2, BUCKET_Y + 17);
    }

    for (const b of balls) {
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fillStyle = b.color;
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }

  requestAnimationFrame(loop);
})();