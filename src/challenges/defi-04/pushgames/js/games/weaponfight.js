(function () {
  const WEAPONS = {
    sword:   { id: "sword",   name: "⚔️ Sword",         desc: "+10% spin speed per hit",      hp: 100, speed: 255, reach: 45, spin: 3.8, dmg: 10, cd: 0.26, wRadius: 10 },
    daggers: { id: "daggers", name: "🗡️ Twin Daggers",  desc: "Dual blades + 15% speed",      hp: 100, speed: 295, reach: 34, spin: 4.8, dmg: 6,  cd: 0.18, wRadius: 8, dual: true },
    spear:   { id: "spear",   name: "🔱 Spear",         desc: "Longest reach poke",           hp: 100, speed: 250, reach: 62, spin: 2.9, dmg: 11, cd: 0.31, wRadius: 9 },
    axe:     { id: "axe",     name: "🪓 Heavy Axe",     desc: "16 dmg + big knockback",       hp: 100, speed: 245, reach: 47, spin: 2.6, dmg: 16, cd: 0.39, wRadius: 12, knockback: 180 },
    shield:  { id: "shield",  name: "🛡️ Spiked Shield", desc: "Tank: starts with 120 HP",     hp: 120, speed: 245, reach: 39, spin: 3.4, dmg: 9,  cd: 0.27, wRadius: 12 },
    scythe:  { id: "scythe",  name: "🌙 Scythe",        desc: "Lifesteal: +3 HP per hit",     hp: 100, speed: 255, reach: 51, spin: 3.2, dmg: 10, cd: 0.30, wRadius: 10, lifesteal: 3 },
    shock:   { id: "shock",   name: "⚡ Shock Orb",     desc: "Every 3rd hit zaps +7 dmg",    hp: 100, speed: 260, reach: 48, spin: 4.0, dmg: 8,  cd: 0.26, wRadius: 10, zapEvery: 3 },
  };
  const WEAPON_KEYS = Object.keys(WEAPONS);

  const FIGHTER_SLOTS = [
    { side: "red",   label: "🔴 Red",   color: "#ef4444", glow: "rgba(239,68,68,0.45)",  defWeapon: "sword" },
    { side: "blue",  label: "🔵 Blue",  color: "#3b82f6", glow: "rgba(59,130,246,0.45)", defWeapon: "scythe" },
    { side: "green", label: "🟢 Green", color: "#22c55e", glow: "rgba(34,197,94,0.45)",  defWeapon: "axe" },
    { side: "gold",  label: "🟡 Gold",  color: "#eab308", glow: "rgba(234,179,8,0.45)",  defWeapon: "shock" },
  ];

  const canvas = document.getElementById("arena-canvas");
  const ctx = canvas.getContext("2d");
  const W = canvas.width;
  const H = canvas.height;

  const startBtn = document.getElementById("wf-start-btn");
  const resetBtn = document.getElementById("wf-reset-btn");
  const randomBtn = document.getElementById("wf-random-btn");
  const speedBtn = document.getElementById("wf-speed-btn");

  let ballCount = 2;
  let pickedSide = "red";
  let speedMult = 1;
  let fighting = false;
  let animId = null;
  let activeBet = 0;

  let chosenWeapons = { red: "sword", blue: "scythe", green: "axe", gold: "shock" };
  let fighters = [];
  let particles = [];
  let floatingTexts = [];
  let elapsed = 0;
  let arenaMargin = 10;
  let clashCd = 0;

  function getMultiplier() {
    // Exact 4.0% House Edge across 2, 3, and 4 ball modes: (1/N) * (0.96 * N) = 0.96
    return VirtuBet.round2(0.96 * ballCount);
  }

  function rebuildControls() {
    const activeSlots = FIGHTER_SLOTS.slice(0, ballCount);
    if (!activeSlots.some((s) => s.side === pickedSide)) pickedSide = "red";

    const mult = getMultiplier();
    document.getElementById("wf-edge-badge").textContent = `House Edge: 4.0% (Pays ${mult.toFixed(2)}x)`;

    // Pick buttons
    const pickGrid = document.getElementById("wf-pick-grid");
    pickGrid.innerHTML = activeSlots
      .map((s) => `<button class="wf-pick-btn ${s.side}-pick ${s.side === pickedSide ? "active" : ""}" data-side="${s.side}">${s.label} (${mult.toFixed(2)}x)</button>`)
      .join("");

    pickGrid.querySelectorAll(".wf-pick-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (fighting) return;
        pickGrid.querySelectorAll(".wf-pick-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        pickedSide = btn.dataset.side;
      });
    });

    // Weapon dropdowns
    const wConfig = document.getElementById("wf-weapons-config");
    wConfig.innerHTML = activeSlots
      .map((s) => {
        const opts = WEAPON_KEYS.map(
          (k) => `<option value="${k}" ${chosenWeapons[s.side] === k ? "selected" : ""}>${WEAPONS[k].name}</option>`
        ).join("");
        return `<div class="form-group"><label>${s.label} Weapon</label><select class="wf-weapon-sel" data-side="${s.side}">${opts}</select></div>`;
      })
      .join("");

    wConfig.querySelectorAll(".wf-weapon-sel").forEach((sel) => {
      sel.addEventListener("change", () => {
        chosenWeapons[sel.dataset.side] = sel.value;
        if (!fighting) resetPreview(false);
      });
    });

    // HUD bars
    document.getElementById("wf-hud-grid").innerHTML = activeSlots
      .map((s) => `
        <div class="hud-side">
          <div class="hud-top">
            <span id="hud-name-${s.side}">${WEAPONS[chosenWeapons[s.side]].name}</span>
            <span id="hud-hp-${s.side}">100/100</span>
          </div>
          <div class="hp-bar-wrap">
            <div id="hud-bar-${s.side}" class="hp-bar-fill" style="width:100%; background:${s.color};"></div>
          </div>
        </div>
      `)
      .join("");
  }

  document.querySelectorAll(".wf-mode-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (fighting) return;
      document.querySelectorAll(".wf-mode-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      ballCount = parseInt(btn.dataset.count, 10);
      rebuildControls();
      resetPreview(true);
    });
  });

  speedBtn.addEventListener("click", () => {
    speedMult = speedMult === 1 ? 2 : 1;
    speedBtn.textContent = `⚡ Speed: ${speedMult}x`;
  });

  randomBtn.addEventListener("click", () => {
    if (fighting) return;
    FIGHTER_SLOTS.slice(0, ballCount).forEach((s) => {
      chosenWeapons[s.side] = WEAPON_KEYS[Math.floor(Math.random() * WEAPON_KEYS.length)];
    });
    rebuildControls();
    resetPreview(false);
  });

  resetBtn.addEventListener("click", () => {
    if (!fighting) resetPreview(true);
  });

  function createFighter(slot, x, y, moveAngle) {
    const w = WEAPONS[chosenWeapons[slot.side]];
    return {
      side: slot.side,
      label: slot.label,
      color: slot.color,
      glow: slot.glow,
      weapon: w,
      x, y,
      r: ballCount >= 3 ? 20 : 23,
      vx: Math.cos(moveAngle) * w.speed,
      vy: Math.sin(moveAngle) * w.speed,
      speed: w.speed,
      hp: w.hp,
      maxHp: w.hp,
      wAngle: Math.random() * Math.PI * 2,
      spinRate: w.spin,
      spinDir: Math.random() < 0.5 ? 1 : -1,
      hitCd: 0,
      flash: 0,
      hitsLanded: 0,
      alive: true,
    };
  }

  function resetPreview(clearBanner = true) {
    if (animId) cancelAnimationFrame(animId);
    animId = null;
    fighting = false;
    particles = [];
    floatingTexts = [];
    arenaMargin = 10;
    elapsed = 0;
    clashCd = 0;

    const spawns = {
      2: [[W * 0.25, H * 0.5], [W * 0.75, H * 0.5]],
      3: [[W * 0.5, H * 0.24], [W * 0.25, H * 0.72], [W * 0.75, H * 0.72]],
      4: [[W * 0.25, H * 0.28], [W * 0.75, H * 0.28], [W * 0.25, H * 0.72], [W * 0.75, H * 0.72]],
    };

    const activeSlots = FIGHTER_SLOTS.slice(0, ballCount);
    fighters = activeSlots.map((slot, i) =>
      createFighter(slot, spawns[ballCount][i][0], spawns[ballCount][i][1], Math.random() * Math.PI * 2)
    );

    document.getElementById("wf-weapon-info").innerHTML = activeSlots
      .map((s) => {
        const w = WEAPONS[chosenWeapons[s.side]];
        return `<div><strong>${s.label} (${w.name}):</strong> ${w.desc}</div>`;
      })
      .join("");

    const vs = document.getElementById("hud-vs-badge");
    vs.textContent = "READY";
    vs.classList.remove("sudden-death");

    if (clearBanner) {
      const banner = document.getElementById("wf-result");
      banner.textContent = `Choose mode (${ballCount} Balls), pick your fighter, and start!`;
      banner.className = "result-banner";
    }

    updateHUD();
    drawArena();
  }

  function updateHUD() {
    fighters.forEach((f) => {
      const nameEl = document.getElementById(`hud-name-${f.side}`);
      const hpEl = document.getElementById(`hud-hp-${f.side}`);
      const barEl = document.getElementById(`hud-bar-${f.side}`);
      if (nameEl) nameEl.textContent = f.weapon.name;
      if (hpEl) hpEl.textContent = `${Math.max(0, Math.ceil(f.hp))}/${f.maxHp}`;
      if (barEl) barEl.style.width = `${Math.max(0, (f.hp / f.maxHp) * 100)}%`;
    });
  }

  function drawWeaponShape(ball, angle) {
    const w = ball.weapon;
    ctx.save();
    ctx.translate(ball.x, ball.y);
    ctx.rotate(angle);

    if (w.id === "sword") {
      ctx.fillStyle = "#92400e"; ctx.fillRect(ball.r - 2, -3, 8, 6);
      ctx.fillStyle = "#fbbf24"; ctx.fillRect(ball.r + 4, -9, 4, 18);
      ctx.fillStyle = "#e2e8f0";
      ctx.beginPath(); ctx.moveTo(ball.r + 8, -4); ctx.lineTo(w.reach + 4, 0); ctx.lineTo(ball.r + 8, 4); ctx.closePath(); ctx.fill();
    } else if (w.id === "daggers") {
      [0, Math.PI].forEach((offset) => {
        ctx.save(); ctx.rotate(offset);
        ctx.fillStyle = "#fbbf24"; ctx.fillRect(ball.r - 2, -5, 4, 10);
        ctx.fillStyle = "#cbd5e1";
        ctx.beginPath(); ctx.moveTo(ball.r + 2, -3.5); ctx.lineTo(w.reach + 2, 0); ctx.lineTo(ball.r + 2, 3.5); ctx.closePath(); ctx.fill();
        ctx.restore();
      });
    } else if (w.id === "spear") {
      ctx.fillStyle = "#b45309"; ctx.fillRect(ball.r - 4, -2.5, w.reach - ball.r - 4, 5);
      ctx.fillStyle = "#38bdf8";
      ctx.beginPath(); ctx.moveTo(w.reach - 8, -6); ctx.lineTo(w.reach + 7, 0); ctx.lineTo(w.reach - 8, 6); ctx.closePath(); ctx.fill();
    } else if (w.id === "axe") {
      ctx.fillStyle = "#78350f"; ctx.fillRect(ball.r - 2, -3, w.reach - ball.r, 6);
      ctx.fillStyle = "#94a3b8";
      ctx.beginPath(); ctx.arc(w.reach - 6, 0, 14, -Math.PI * 0.45, Math.PI * 0.45); ctx.lineTo(w.reach - 10, 0); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "#f8fafc"; ctx.lineWidth = 2; ctx.stroke();
    } else if (w.id === "shield") {
      ctx.beginPath(); ctx.arc(0, 0, w.reach, -0.55, 0.55); ctx.lineWidth = 8; ctx.strokeStyle = "#cbd5e1"; ctx.stroke();
      [-0.35, 0, 0.35].forEach((a) => {
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * (w.reach + 3), Math.sin(a) * (w.reach + 3) - 3);
        ctx.lineTo(Math.cos(a) * (w.reach + 11), Math.sin(a) * (w.reach + 11));
        ctx.lineTo(Math.cos(a) * (w.reach + 3), Math.sin(a) * (w.reach + 3) + 3);
        ctx.fillStyle = "#f59e0b"; ctx.fill();
      });
    } else if (w.id === "scythe") {
      ctx.fillStyle = "#475569"; ctx.fillRect(ball.r - 2, -2.5, w.reach - ball.r, 5);
      ctx.beginPath();
      ctx.moveTo(w.reach - 2, -2);
      ctx.quadraticCurveTo(w.reach + 10, 14, w.reach - 14, 22);
      ctx.quadraticCurveTo(w.reach - 2, 10, w.reach - 6, 2);
      ctx.closePath(); ctx.fillStyle = "#c084fc"; ctx.fill();
    } else if (w.id === "shock") {
      ctx.strokeStyle = "#fde047"; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(ball.r, 0); ctx.lineTo(w.reach - 6, 0); ctx.stroke();
      ctx.beginPath(); ctx.arc(w.reach, 0, 9, 0, Math.PI * 2); ctx.fillStyle = "#facc15"; ctx.fill();
      ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2; ctx.stroke();
    }
    ctx.restore();
  }

  function drawArena() {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "#201813";
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "rgba(148, 163, 184, 0.08)";
    ctx.lineWidth = 1;
    for (let x = 0; x < W; x += 30) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = 0; y < H; y += 30) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

    ctx.strokeStyle = elapsed > 20 ? "#ef4444" : "#42647a";
    ctx.lineWidth = 4;
    ctx.strokeRect(arenaMargin, arenaMargin, W - arenaMargin * 2, H - arenaMargin * 2);

    fighters.filter((f) => f.alive).forEach((ball) => {
      drawWeaponShape(ball, ball.wAngle);
      ctx.save();
      ctx.beginPath();
      ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
      ctx.fillStyle = ball.flash > 0 ? "#ffffff" : ball.color;
      ctx.shadowColor = ball.glow;
      ctx.shadowBlur = 14;
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#f8fafc";
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = ball.flash > 0 ? "#0f172a" : "#ffffff";
      ctx.font = "bold 12px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(Math.max(0, Math.ceil(ball.hp)), ball.x, ball.y);
    });

    particles.forEach((p) => {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
    });
    ctx.globalAlpha = 1;

    floatingTexts.forEach((ft) => {
      ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
      ctx.fillStyle = ft.color;
      ctx.font = "bold 14px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(ft.text, ft.x, ft.y);
    });
    ctx.globalAlpha = 1;
  }

  function spawnSparks(x, y, color, count = 8) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 60 + Math.random() * 160;
      particles.push({ x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, size: 2 + Math.random() * 2.5, color, life: 0.35, maxLife: 0.35 });
    }
  }
  function spawnText(x, y, text, color) {
    floatingTexts.push({ x, y, text, color, life: 0.7, maxLife: 0.7 });
  }
  function normalizeVel(ball) {
    const mag = Math.hypot(ball.vx, ball.vy) || 1;
    ball.vx = (ball.vx / mag) * ball.speed;
    ball.vy = (ball.vy / mag) * ball.speed;
  }

  function stepFighter(ball, dt) {
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    ball.wAngle += ball.spinRate * ball.spinDir * dt;
    if (ball.hitCd > 0) ball.hitCd -= dt;
    if (ball.flash > 0) ball.flash -= dt;

    const minX = arenaMargin + ball.r, maxX = W - arenaMargin - ball.r;
    const minY = arenaMargin + ball.r, maxY = H - arenaMargin - ball.r;
    const jitter = () => (Math.random() - 0.5) * 28;

    if (ball.x < minX) { ball.x = minX; ball.vx = Math.abs(ball.vx); ball.vy += jitter(); normalizeVel(ball); }
    else if (ball.x > maxX) { ball.x = maxX; ball.vx = -Math.abs(ball.vx); ball.vy += jitter(); normalizeVel(ball); }
    if (ball.y < minY) { ball.y = minY; ball.vy = Math.abs(ball.vy); ball.vx += jitter(); normalizeVel(ball); }
    else if (ball.y > maxY) { ball.y = maxY; ball.vy = -Math.abs(ball.vy); ball.vx += jitter(); normalizeVel(ball); }
  }

  function getWeaponPoints(ball) {
    const angles = ball.weapon.dual ? [ball.wAngle, ball.wAngle + Math.PI] : [ball.wAngle];
    const pts = [];
    angles.forEach((a) => {
      pts.push({ x: ball.x + Math.cos(a) * (ball.weapon.reach * 0.7), y: ball.y + Math.sin(a) * (ball.weapon.reach * 0.7) });
      pts.push({ x: ball.x + Math.cos(a) * ball.weapon.reach, y: ball.y + Math.sin(a) * ball.weapon.reach });
    });
    return pts;
  }

  function applyWeaponHit(attacker, defender) {
    if (!attacker.alive || !defender.alive || attacker.hitCd > 0) return;
    const pts = getWeaponPoints(attacker);
    let hitPt = null;
    for (const p of pts) {
      if (Math.hypot(p.x - defender.x, p.y - defender.y) < defender.r + attacker.weapon.wRadius) {
        hitPt = p; break;
      }
    }
    if (!hitPt) return;

    attacker.hitCd = attacker.weapon.cd;
    attacker.hitsLanded++;
    const sdMult = elapsed > 20 ? 1.35 : 1;
    let dmg = Math.round(attacker.weapon.dmg * sdMult);

    if (attacker.weapon.zapEvery && attacker.hitsLanded % attacker.weapon.zapEvery === 0) {
      dmg += 7;
      spawnSparks(defender.x, defender.y, "#facc15", 14);
      spawnText(defender.x, defender.y - 26, `⚡ZAP -${dmg}`, "#facc15");
    } else {
      spawnSparks(hitPt.x, hitPt.y, "#ffffff", 8);
      spawnText(defender.x, defender.y - 22, `-${dmg}`, "#ffffff");
    }

    defender.hp -= dmg;
    defender.flash = 0.1;

    if (attacker.weapon.id === "sword") attacker.spinRate = Math.min(9.5, attacker.spinRate * 1.1);
    if (attacker.weapon.lifesteal) {
      const heal = Math.min(attacker.maxHp - attacker.hp, attacker.weapon.lifesteal);
      if (heal > 0) { attacker.hp += heal; spawnText(attacker.x, attacker.y - 22, `+${heal}`, "#4ade80"); }
    }
    if (attacker.weapon.knockback) {
      const dx = defender.x - attacker.x, dy = defender.y - attacker.y, d = Math.hypot(dx, dy) || 1;
      defender.vx += (dx / d) * attacker.weapon.knockback;
      defender.vy += (dy / d) * attacker.weapon.knockback;
      normalizeVel(defender);
    }

    if (defender.hp <= 0) {
      defender.hp = 0;
      defender.alive = false;
      spawnSparks(defender.x, defender.y, defender.color, 24);
      spawnText(defender.x, defender.y, "KO!", defender.color);
    }
  }

  function setControlsDisabled(disabled) {
    startBtn.disabled = disabled;
    resetBtn.disabled = disabled;
    randomBtn.disabled = disabled;
    document.querySelectorAll(".wf-mode-btn, .wf-weapon-sel").forEach((el) => { el.disabled = disabled; });
  }

  startBtn.addEventListener("click", () => {
    if (fighting) return;
    const bet = parseFloat(document.getElementById("wf-bet").value);
    if (!VirtuBet.placeBet(bet)) return;

    resetPreview(false);
    activeBet = bet;
    fighting = true;
    setControlsDisabled(true);

    document.getElementById("hud-vs-badge").textContent = `${ballCount}-BALL FIGHT`;
    const banner = document.getElementById("wf-result");
    banner.textContent = `Fight in progress! You backed ${pickedSide.toUpperCase()}...`;
    banner.className = "result-banner";

    let last = performance.now();
    function loop(now) {
      const dt = Math.min((now - last) / 1000, 0.05) * speedMult;
      last = now;
      elapsed += dt;
      if (clashCd > 0) clashCd -= dt;

      if (elapsed > 20) {
        const badge = document.getElementById("hud-vs-badge");
        badge.textContent = "SUDDEN DEATH";
        badge.classList.add("sudden-death");
        arenaMargin = Math.min(85, 10 + (elapsed - 20) * 4.5);
      }

      const alive = fighters.filter((f) => f.alive);
      alive.forEach((f) => stepFighter(f, dt));

      for (let i = 0; i < alive.length; i++) {
        for (let j = i + 1; j < alive.length; j++) {
          const a = alive[i], b = alive[j];
          // Body collision
          const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), minD = a.r + b.r;
          if (d < minD && d > 0.001) {
            const nx = dx / d, ny = dy / d, ov = (minD - d) / 2;
            a.x -= nx * ov; a.y -= ny * ov; b.x += nx * ov; b.y += ny * ov;
            const rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
            if (rel < 0) {
              a.vx += rel * nx; a.vy += rel * ny; b.vx -= rel * nx; b.vy -= rel * ny;
              normalizeVel(a); normalizeVel(b);
            }
          }
          // Weapon clash
          if (clashCd <= 0) {
            const ptsA = getWeaponPoints(a), ptsB = getWeaponPoints(b);
            outer: for (const pa of ptsA) {
              for (const pb of ptsB) {
                if (Math.hypot(pa.x - pb.x, pa.y - pb.y) < 15) {
                  clashCd = 0.2;
                  a.spinDir *= -1; b.spinDir *= -1;
                  spawnSparks((pa.x + pb.x) / 2, (pa.y + pb.y) / 2, "#fde047", 8);
                  spawnText((pa.x + pb.x) / 2, (pa.y + pb.y) / 2 - 10, "CLANK!", "#fde047");
                  break outer;
                }
              }
            }
          }
          // Hits
          applyWeaponHit(a, b);
          applyWeaponHit(b, a);
        }
      }

      particles.forEach((p) => { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; });
      particles = particles.filter((p) => p.life > 0);
      floatingTexts.forEach((ft) => { ft.y -= 28 * dt; ft.life -= dt; });
      floatingTexts = floatingTexts.filter((ft) => ft.life > 0);

      updateHUD();
      drawArena();

      const survivors = fighters.filter((f) => f.alive);
      if (survivors.length <= 1) {
        finishFight(survivors[0] || alive[0]);
      } else {
        animId = requestAnimationFrame(loop);
      }
    }

    animId = requestAnimationFrame(loop);
  });

  function finishFight(winner) {
    fighting = false;
    setControlsDisabled(false);
    drawArena();

    const mult = getMultiplier();
    const banner = document.getElementById("wf-result");
    if (winner && winner.side === pickedSide) {
      const payout = VirtuBet.round2(activeBet * mult);
      VirtuBet.creditWin(payout);
      banner.textContent = `${winner.label} (${winner.weapon.name}) WINS! You won ${VirtuBet.state.symbol} ${payout.toFixed(2)}!`;
      banner.className = "result-banner win";
    } else {
      banner.textContent = `${winner ? `${winner.label} (${winner.weapon.name})` : "No one"} WINS! House takes the bet.`;
      banner.className = "result-banner loss";
    }
  }

  rebuildControls();
  resetPreview(true);
})();
