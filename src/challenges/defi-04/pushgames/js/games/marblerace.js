(function () {
  const MARBLE_DEFS = [
    { name: "🔴 Red", color: "#ef4444" },
    { name: "🔵 Blue", color: "#3b82f6" },
    { name: "🟢 Green", color: "#22c55e" },
    { name: "🟡 Gold", color: "#eab308" },
  ];

  const canvas = document.getElementById("mr-canvas");
  const ctx = canvas.getContext("2d");
  const VIEW_W = canvas.width;
  const VIEW_H = canvas.height;
  const TRACK_W = VIEW_W - 28; // Leave space for minimap on right
  const WORLD_H = 1250;
  const FINISH_Y = WORLD_H - 42;

  // Long obstacle course
  const ramps = [
    { x1: 20, y1: 110, x2: 195, y2: 165 },
    { x1: TRACK_W - 20, y1: 110, x2: TRACK_W - 195, y2: 165 },
    { x1: 60, y1: 310, x2: 206, y2: 365 },
    { x1: TRACK_W - 60, y1: 310, x2: TRACK_W - 206, y2: 365 },
    { x1: 20, y1: 580, x2: 210, y2: 645 },
    { x1: TRACK_W - 20, y1: 690, x2: TRACK_W - 220, y2: 755 },
    { x1: 20, y1: 940, x2: 185, y2: 1005 },
    { x1: TRACK_W - 20, y1: 940, x2: TRACK_W - 185, y2: 1005 },
  ];

  const bumpers = [
    { x: 140, y: 230, r: 10 }, { x: 245, y: 215, r: 12 }, { x: 350, y: 230, r: 10 },
    { x: 90, y: 440, r: 11 }, { x: 200, y: 465, r: 10 }, { x: 300, y: 465, r: 10 }, { x: 405, y: 440, r: 11 },
    { x: 150, y: 525, r: 11 }, { x: 245, y: 515, r: 12 }, { x: 340, y: 525, r: 11 },
    { x: 120, y: 810, r: 11 }, { x: 245, y: 825, r: 13 }, { x: 370, y: 810, r: 11 },
    { x: 175, y: 890, r: 10 }, { x: 315, y: 890, r: 10 },
    { x: 130, y: 1085, r: 11 }, { x: 245, y: 1070, r: 12 }, { x: 360, y: 1085, r: 11 },
    { x: 190, y: 1145, r: 10 }, { x: 300, y: 1145, r: 10 },
  ];

  const spinners = [
    { x: 245, y: 265, len: 42, angle: 0, speed: 3.1 },
    { x: 165, y: 405, len: 38, angle: 1.2, speed: -3.2 },
    { x: 325, y: 405, len: 38, angle: 0.4, speed: 3.2 },
    { x: 280, y: 635, len: 46, angle: 0.8, speed: -3.5 },
    { x: 200, y: 760, len: 44, angle: 1.8, speed: 3.4 },
    { x: 245, y: 1020, len: 44, angle: 0.2, speed: -3.6 },
  ];

  const boosts = [
    { x: 222, y: 145, w: 46, h: 16 },
    { x: 65, y: 340, w: 46, h: 16 },
    { x: 380, y: 340, w: 46, h: 16 },
    { x: 222, y: 865, w: 46, h: 16 },
  ];

  let pickedId = 0;
  let racing = false;
  let raceFinished = false;
  let activeBet = 0;
  let marbles = [];
  let camY = 0;

  const startBtn = document.getElementById("mr-start-btn");
  const resetBtn = document.getElementById("mr-reset-btn");

  document.querySelectorAll(".mr-pick-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (racing) return;
      document.querySelectorAll(".mr-pick-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      pickedId = parseInt(btn.dataset.id, 10);
    });
  });

  function resetGate(clearBanner = true) {
    racing = false;
    raceFinished = false;
    camY = 0;
    startBtn.disabled = false;
    const order = [0, 1, 2, 3].sort(() => Math.random() - 0.5);
    marbles = order.map((id, slot) => ({
      id,
      ...MARBLE_DEFS[id],
      x: 95 + slot * 95,
      y: 26,
      vx: (Math.random() - 0.5) * 90,
      vy: 35 + Math.random() * 40,
      r: 7.5, // Tinier marbles!
      stallTimer: 0,
    }));
    document.getElementById("mr-standings").textContent = "Waiting at starting gate...";
    if (clearBanner) {
      const banner = document.getElementById("mr-result");
      banner.textContent = "Pick a marble and launch the 1,250m race!";
      banner.className = "result-banner";
    }
  }

  resetBtn.addEventListener("click", () => {
    if (!racing) resetGate(true);
  });

  startBtn.addEventListener("click", () => {
    if (racing) return;
    const bet = parseFloat(document.getElementById("mr-bet").value);
    if (!VirtuBet.placeBet(bet)) return;

    resetGate(false);
    activeBet = bet;
    racing = true;
    startBtn.disabled = true;
    resetBtn.disabled = true;

    const banner = document.getElementById("mr-result");
    banner.textContent = "And they're off! Camera tracking the lead pack...";
    banner.className = "result-banner";
  });

  function collideRamp(m, rmp) {
    const abx = rmp.x2 - rmp.x1;
    const aby = rmp.y2 - rmp.y1;
    const abLenSq = abx * abx + aby * aby;
    let t = ((m.x - rmp.x1) * abx + (m.y - rmp.y1) * aby) / abLenSq;
    t = Math.max(0, Math.min(1, t));
    const cx = rmp.x1 + t * abx;
    const cy = rmp.y1 + t * aby;
    const dx = m.x - cx;
    const dy = m.y - cy;
    const dist = Math.hypot(dx, dy);
    const minD = m.r + 4;
    if (dist < minD && dist > 0.001) {
      const nx = dx / dist;
      const ny = dy / dist;
      m.x = cx + nx * minD;
      m.y = cy + ny * minD;
      const dot = m.vx * nx + m.vy * ny;
      if (dot < 0) {
        m.vx = (m.vx - 1.65 * dot * nx);
        m.vy = (m.vy - 1.65 * dot * ny);
      }
    }
  }

  function stepPhysics(dt) {
    spinners.forEach((s) => { s.angle += s.speed * dt; });

    for (const m of marbles) {
      m.vy += 310 * dt;
      m.x += m.vx * dt;
      m.y += m.vy * dt;

      if (m.x < m.r + 12) { m.x = m.r + 12; m.vx = Math.abs(m.vx) * 0.85 + 20; }
      if (m.x > TRACK_W - m.r - 12) { m.x = TRACK_W - m.r - 12; m.vx = -Math.abs(m.vx) * 0.85 - 20; }
      if (m.y < m.r + 8) { m.y = m.r + 8; m.vy = Math.abs(m.vy) * 0.7; }

      for (const rmp of ramps) collideRamp(m, rmp);

      for (const bp of boosts) {
        if (m.x > bp.x && m.x < bp.x + bp.w && m.y > bp.y && m.y < bp.y + bp.h) {
          m.vy += 480 * dt;
        }
      }

      for (const bmp of bumpers) {
        const dx = m.x - bmp.x;
        const dy = m.y - bmp.y;
        const d = Math.hypot(dx, dy);
        const minD = m.r + bmp.r;
        if (d < minD && d > 0.01) {
          const nx = dx / d;
          const ny = dy / d;
          m.x = bmp.x + nx * minD;
          m.y = bmp.y + ny * minD;
          const dot = m.vx * nx + m.vy * ny;
          if (dot < 0) {
            m.vx = (m.vx - 2 * dot * nx) * 0.85 + (Math.random() - 0.5) * 45;
            m.vy = (m.vy - 2 * dot * ny) * 0.85;
          }
        }
      }

      for (const sp of spinners) {
        for (const t of [-0.9, -0.45, 0, 0.45, 0.9]) {
          const px = sp.x + Math.cos(sp.angle) * sp.len * t;
          const py = sp.y + Math.sin(sp.angle) * sp.len * t;
          const dx = m.x - px;
          const dy = m.y - py;
          const d = Math.hypot(dx, dy);
          if (d < m.r + 4 && d > 0.01) {
            const nx = dx / d;
            const ny = dy / d;
            m.x = px + nx * (m.r + 4);
            m.y = py + ny * (m.r + 4);
            m.vx += nx * 130;
            m.vy += ny * 110;
          }
        }
      }

      if (Math.hypot(m.vx, m.vy) < 45) {
        m.stallTimer += dt;
        if (m.stallTimer > 0.25) {
          m.vx += (Math.random() - 0.5) * 140;
          m.vy += 80;
          m.stallTimer = 0;
        }
      } else {
        m.stallTimer = 0;
      }
    }

    // Marble-to-marble collisions
    for (let i = 0; i < marbles.length; i++) {
      for (let j = i + 1; j < marbles.length; j++) {
        const a = marbles[i];
        const b = marbles[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy);
        const minD = a.r + b.r;
        if (d < minD && d > 0.01) {
          const nx = dx / d;
          const ny = dy / d;
          const ov = (minD - d) / 2;
          a.x -= nx * ov; a.y -= ny * ov;
          b.x += nx * ov; b.y += ny * ov;
          const rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
          if (rel < 0) {
            a.vx += rel * nx; a.vy += rel * ny;
            b.vx -= rel * nx; b.vy -= rel * ny;
          }
        }
      }
    }

    const sorted = [...marbles].sort((a, b) => b.y - a.y);
    const leaderY = sorted[0].y;
    const targetCamY = Math.max(0, Math.min(WORLD_H - VIEW_H, leaderY - VIEW_H * 0.45));
    camY += (targetCamY - camY) * Math.min(1, dt * 6);

    document.getElementById("mr-standings").innerHTML = sorted
      .map((m, idx) => `<div>#${idx + 1} ${m.name} (${Math.min(100, Math.round((m.y / FINISH_Y) * 100))}%)</div>`)
      .join("");

    const winner = sorted[0];
    if (winner.y >= FINISH_Y) {
      racing = false;
      raceFinished = true;
      startBtn.disabled = false;
      resetBtn.disabled = false;
      const banner = document.getElementById("mr-result");
      if (winner.id === pickedId) {
        const payout = VirtuBet.round2(activeBet * 3.84);
        VirtuBet.creditWin(payout);
        banner.textContent = `${winner.name} wins! You won ${VirtuBet.state.symbol} ${payout.toFixed(2)}!`;
        banner.className = "result-banner win";
      } else {
        banner.textContent = `${winner.name} wins the race! House wins.`;
        banner.className = "result-banner loss";
      }
    }
  }

  function draw() {
    ctx.clearRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = "#201813";
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    ctx.save();
    ctx.translate(0, -camY);

    // Side rails
    ctx.fillStyle = "#142537";
    ctx.fillRect(0, 0, 12, WORLD_H);
    ctx.fillRect(TRACK_W - 12, 0, 12, WORLD_H);

    // Distance markers
    ctx.fillStyle = "rgba(148, 163, 184, 0.25)";
    ctx.font = "bold 11px sans-serif";
    ctx.textAlign = "left";
    for (let y = 200; y < FINISH_Y; y += 200) {
      ctx.fillText(`${y}m`, 18, y);
    }

    // Ramps
    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = 7;
    ctx.lineCap = "round";
    for (const rmp of ramps) {
      ctx.beginPath();
      ctx.moveTo(rmp.x1, rmp.y1);
      ctx.lineTo(rmp.x2, rmp.y2);
      ctx.stroke();
    }

    // Boost pads
    for (const bp of boosts) {
      ctx.fillStyle = "rgba(34, 197, 94, 0.35)";
      ctx.fillRect(bp.x, bp.y, bp.w, bp.h);
      ctx.fillStyle = "#4ade80";
      ctx.font = "bold 10px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("▼ BOOST", bp.x + bp.w / 2, bp.y + 11);
    }

    // Bumpers
    for (const bmp of bumpers) {
      ctx.beginPath();
      ctx.arc(bmp.x, bmp.y, bmp.r, 0, Math.PI * 2);
      ctx.fillStyle = "#64748b";
      ctx.fill();
      ctx.strokeStyle = "#f8fafc";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // Spinners
    for (const sp of spinners) {
      ctx.save();
      ctx.translate(sp.x, sp.y);
      ctx.rotate(sp.angle);
      ctx.strokeStyle = "#74cbe8";
      ctx.lineWidth = 6;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-sp.len, 0);
      ctx.lineTo(sp.len, 0);
      ctx.stroke();
      ctx.restore();
    }

    // Finish line
    for (let x = 12; x < TRACK_W - 12; x += 16) {
      ctx.fillStyle = Math.floor(x / 16) % 2 === 0 ? "#ffffff" : "#0f172a";
      ctx.fillRect(x, FINISH_Y, 16, 14);
    }

    // Tiny marbles
    for (const m of marbles) {
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fillStyle = m.color;
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    ctx.restore();

    // Right-side Minimap Progress Bar
    ctx.fillStyle = "#22384a";
    ctx.fillRect(TRACK_W, 0, VIEW_W - TRACK_W, VIEW_H);
    const barX = TRACK_W + 14;
    const barH = VIEW_H - 36;
    ctx.strokeStyle = "#475569";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(barX, 18);
    ctx.lineTo(barX, 18 + barH);
    ctx.stroke();

    for (const m of marbles) {
      const pct = Math.max(0, Math.min(1, m.y / FINISH_Y));
      ctx.beginPath();
      ctx.arc(barX, 18 + pct * barH, 5, 0, Math.PI * 2);
      ctx.fillStyle = m.color;
      ctx.fill();
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }

  resetGate(true);
  let last = performance.now();
  function loop(now) {
    const dt = Math.min((now - last) / 1000, 0.04);
    last = now;
    if (racing) stepPhysics(dt);
    else if (!raceFinished) spinners.forEach((s) => { s.angle += s.speed * dt * 0.5; });
    draw();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
