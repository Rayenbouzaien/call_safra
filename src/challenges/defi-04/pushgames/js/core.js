(function () {
  const walletKey = "casino2046:wallet:v3";
  const previousWalletKey = "casino2046:wallet:v2";
  const startingBalance = 1000;
  const round2 = (amount) => Math.round(amount * 100) / 100;
  const state = { balance: startingBalance, wagered: 0, symbol: "🪙" };
  const wager = document.querySelector(".house-wager");
  const change = document.querySelector(".change-wager");

  function readWallet() {
    try {
      let wallet = JSON.parse(localStorage.getItem(walletKey));
      if (!wallet) {
        const previousWallet = JSON.parse(localStorage.getItem(previousWalletKey));
        if (previousWallet && Number.isFinite(previousWallet.balance) && previousWallet.balance >= 0 &&
            Number.isFinite(previousWallet.wagered) && previousWallet.wagered >= 0) {
          wallet = {
            balance: Math.max(previousWallet.balance, startingBalance),
            wagered: previousWallet.wagered
          };
          localStorage.setItem(walletKey, JSON.stringify(wallet));
        }
      }
      if (wallet && Number.isFinite(wallet.balance) && wallet.balance >= 0 &&
          Number.isFinite(wallet.wagered) && wallet.wagered >= 0) {
        state.balance = wallet.balance;
        state.wagered = wallet.wagered;
      }
    } catch { /* Private browsing can use the in-memory purse. */ }
  }

  function saveWallet() {
    try {
      localStorage.setItem(walletKey, JSON.stringify({ balance: state.balance, wagered: state.wagered }));
    } catch { /* Keep the current purse in memory. */ }
    updateUI();
  }

  function injectHeader() {
    const mount = document.getElementById("app-header");
    const isLobby = mount.dataset.page === "Lobby";
    mount.innerHTML = `
      <header class="topbar">
        <div class="brand"><span class="brand-title">Casino 2046</span></div>
        <div class="topbar-left">
          ${isLobby ? "" : '<a href="../index.html" class="btn-lobby">Game tables</a>'}
          <div class="currency-widget" aria-label="Virtual coin balance">
            <span aria-hidden="true">🪙</span><strong id="balance-display"></strong><span>coins</span>
          </div>
        </div>
        <div class="session-stats">
          <div class="stat-item"><span class="stat-label">Wagered</span><span id="stat-wagered" class="stat-value"></span></div>
          <div class="stat-item"><span class="stat-label">Net P/L</span><span id="stat-profit" class="stat-value"></span></div>
        </div>
      </header>`;
  }

  function drawWager(available) {
    if (available < 1) return Math.max(0, round2(available));
    return 1 + Math.floor(Math.random() * Math.min(50, Math.floor(available)));
  }

  function setNextWager(available) {
    wager.max = Math.max(0, round2(available));
    wager.value = drawWager(Number(wager.max));
    change.disabled = Number(wager.max) === 0;
  }

  function updateUI() {
    const profit = round2(state.balance - startingBalance);
    document.getElementById("balance-display").textContent = state.balance.toLocaleString("en-US", { maximumFractionDigits: 2 });
    document.getElementById("stat-wagered").textContent = state.wagered.toFixed(2);
    const profitDisplay = document.getElementById("stat-profit");
    profitDisplay.textContent = (profit >= 0 ? "+" : "") + profit.toFixed(2);
    profitDisplay.className = "stat-value " + (profit >= 0 ? "pos" : "neg");
    if (wager && wager.id !== "roulette-chip") {
      wager.max = state.balance;
      change.disabled = state.balance === 0;
      if (!Number(wager.value) || Number(wager.value) > state.balance) setNextWager(state.balance);
    }
    document.dispatchEvent(new Event("casino:balance"));
  }

  function bindWagerEditor() {
    if (!wager) return;
    const dialog = document.createElement("dialog");
    dialog.className = "wager-dialog";
    dialog.setAttribute("aria-labelledby", "wager-title");
    dialog.innerHTML = `
      <form>
        <h2 id="wager-title">Change bet</h2>
        <label for="wager-draft">Amount in virtual coins</label>
        <input id="wager-draft" type="number" min="0.01" step="0.01" required autofocus>
        <p class="wager-limit"></p>
        <div class="wager-actions">
          <button type="submit" class="btn-primary">Use amount</button>
          <button type="button" class="btn-secondary" data-cancel>Cancel</button>
        </div>
      </form>`;
    document.body.append(dialog);
    const draft = dialog.querySelector("input");
    const limit = dialog.querySelector(".wager-limit");
    function updateLimit() {
      draft.max = wager.max;
      limit.textContent = "Available: " + Number(wager.max).toFixed(2) + " coins";
    }
    change.addEventListener("click", () => {
      updateLimit();
      draft.value = wager.value;
      dialog.showModal();
      draft.select();
    });
    dialog.querySelector("[data-cancel]").addEventListener("click", () => dialog.close());
    dialog.querySelector("form").addEventListener("submit", event => {
      event.preventDefault();
      updateLimit();
      if (!draft.reportValidity()) return;
      wager.value = draft.valueAsNumber;
      dialog.close();
    });
  }

  function placeBet(amount) {
    readWallet();
    if (!Number.isFinite(amount) || amount <= 0 || amount > state.balance) {
      updateUI();
      alert(state.balance === 0 ? "Your purse is empty." : "Choose an amount within your available coins.");
      return false;
    }
    state.balance = round2(state.balance - amount);
    state.wagered = round2(state.wagered + amount);
    if (wager && wager.id !== "roulette-chip") setNextWager(state.balance);
    saveWallet();
    return true;
  }

  function creditWin(payout) {
    if (!Number.isFinite(payout) || payout <= 0) return;
    readWallet();
    state.balance = round2(state.balance + payout);
    saveWallet();
  }

  window.VirtuBet = { state, round2, setNextWager, placeBet, creditWin };
  readWallet();
  injectHeader();
  bindWagerEditor();
  updateUI();
  function refreshWallet() { readWallet(); updateUI(); }
  window.addEventListener("pageshow", event => { if (event.persisted) refreshWallet(); });
  window.addEventListener("storage", event => { if (event.key === walletKey) refreshWallet(); });
})();
