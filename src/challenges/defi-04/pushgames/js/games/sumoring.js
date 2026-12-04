(function () {
  const DEFS = [
    { name: "Rouge", color: "#ef4444" },
    { name: "Bleu", color: "#3b82f6" },
    { name: "Vert", color: "#22c55e" },
    { name: "Jaune", color: "#eab308" },
  ];

  const canvas = document.getElementById("sumo-canvas");
  const ctx = canvas.getContext("2d");
  const cx = canvas.width / 2;
  const cy = canvas.height / 2;

  let ringR = 175;
  let pickedId = 0;
  let active = false;
  let activeBet = 0;
  let balls = [];
  let sparks = [];

  document.querySelectorAll(".sumo-pick-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (active) return;
      document.querySelectorAll(".sumo-pick-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      pickedId = parseInt(btn.dataset.id, 10);
    });
  });

  function setupMatch() {
    ringR = 175;
    sparks = [];
    const rotOffset = Math.random() * Math.PI * 2;
    balls = DEFS.map((d, i) => {
      const a = rotOffset + (i * Math.PI) / 2;
      return {
        id: i,
        ...d,
        x: cx + Math.cos(a) * 95,
        y: cy + Math.sin(a) * 95,
        vx: (Math.random() - 0.5) * 140,
        vy: (Math.random() - 0.5) * 140,
        r: 22,
        alive: true,
      };
    });
  }

  document.getElementById("sumo-start-btn").addEventListener("click", () => {
    if (active) return;
    const bet = parseFloat(document.getElementById("sumo-bet").value);
    if (!VirtuBet.placeBet(bet)) return;

    activeBet = bet;
    active = true;
    document.getElementById("sumo-start-btn").disabled = true;
    document.getElementById("sumo-result").textContent = "Le combat est lancé !";
    document.getElementById("sumo-result").className = "result-banner";
    setupMatch();
    const sumoStartBtn = document.getElementById("sumo-start-btn");
  const sumoResetBtn = document.getElementById("sumo-reset-btn");

  sumoResetBtn.addEventListener("click", () => {
    if (active) return;
    setupMatch();
    const banner = document.getElementById("sumo-result");
    banner.textContent = "La dernière bille dans le cercle rétrécissant gagne.";
    banner.className = "result-banner";
  });
  });

  function addSparks(x, y, color) {
    for (let i = 0; i < 10; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 60 + Math.random() * 140;
      sparks.push({ x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, color, life: 0.35 });
    }
  }

  function step(dt) {
    ringR = Math.max(55, ringR - 6.5 * dt);

    const aliveBalls = balls.filter((b) => b.alive);
    for (const b of aliveBalls) {
      // Gently pull toward center + random aggressive dashes
      const dxC = cx - b.x;
      const dyC = cy - b.y;
      const distC = Math.hypot(dxC, dyC) || 1;
      b.vx += (dxC / distC) * 165 * dt + (Math.random() - 0.5) * 280 * dt;
      b.vy += (dyC / distC) * 165 * dt + (Math.random() - 0.5) * 280 * dt;

      // Speed cap
      const spd = Math.hypot(b.vx, b.vy);
      if (spd > 280) { b.vx = (b.vx / spd) * 280; b.vy = (b.vy / spd) * 280; }

      b.x += b.vx * dt;
      b.y += b.vy * dt;
    }

    // Heavy Sumo collisions
    for (let i = 0; i < aliveBalls.length; i++) {
      for (let j = i + 1; j < aliveBalls.length; j++) {
        const a = aliveBalls[i];
        const b = aliveBalls[j];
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
            const impulse = rel * 1.35 - 55; // Extra knockback!
            a.vx += impulse * nx; a.vy += impulse * ny;
            b.vx -= impulse * nx; b.vy -= impulse * ny;
            addSparks((a.x + b.x) / 2, (a.y + b.y) / 2, "#fde047");
          }
        }
      }
    }

    // Check ring-outs
    for (const b of aliveBalls) {
      if (Math.hypot(b.x - cx, b.y - cy) > ringR) {
        b.alive = false;
        addSparks(b.x, b.y, b.color);
      }
    }

    sparks.forEach((s) => { s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt; });
    sparks = sparks.filter((s) => s.life > 0);

    const remaining = balls.filter((b) => b.alive);
    if (remaining.length <= 1) {
      active = false;
      document.getElementById("sumo-start-btn").disabled = false;
      const winner = remaining[0] || aliveBalls[0];
      const banner = document.getElementById("sumo-result");
      if (winner && winner.id === pickedId) {
        const payout = VirtuBet.round2(activeBet * 3.84);
        VirtuBet.creditWin(payout);
        banner.textContent = `${winner.name} est championne du cercle ! Vous remportez ${payout.toFixed(2)} pièces.`;
        banner.className = "result-banner win";
      } else {
        banner.textContent = `${winner ? winner.name : "Match nul"} remporte le cercle. La salle conserve la mise.`;
        banner.className = "result-banner loss";
      }
    }
  }

  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#201813";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Arena ring
    ctx.beginPath();
    ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
    ctx.fillStyle = "#1a2d3f";
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = ringR < 100 ? "#ef4444" : "#74cbe8";
    ctx.stroke();

    for (const b of balls) {
      if (!b.alive) continue;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fillStyle = b.color;
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#ffffff";
      ctx.stroke();
    }

    for (const s of sparks) {
      ctx.globalAlpha = Math.max(0, s.life / 0.35);
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  setupMatch();
  let last = performance.now();
  function loop(now) {
    const dt = Math.min((now - last) / 1000, 0.04);
    last = now;
    if (active) step(dt);
    draw();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
