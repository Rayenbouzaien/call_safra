// Sabliers: the museum's shared currency. Same API for every défi (see developer briefs, section 1).
// Works on its own: the first visit to any section opens a wallet with a starter purse.
(function () {
  const KEY = "ndi2026.sabliers";
  const START = 100;
  let memory = null;

  function fresh() {
    return { balance: START, ledger: [{ t: Date.now(), delta: START, reason: "Bourse de départ", era: "accueil" }] };
  }

  function load() {
    try {
      const raw = window.localStorage.getItem(KEY);
      if (raw) {
        const w = JSON.parse(raw);
        if (w && Number.isFinite(w.balance) && Array.isArray(w.ledger)) return w;
      }
    } catch (_) { /* storage blocked: fall back to memory */ }
    if (!memory) memory = fresh();
    return memory;
  }

  function save(w) {
    memory = w;
    try { window.localStorage.setItem(KEY, JSON.stringify(w)); } catch (_) { /* memory only */ }
    window.dispatchEvent(new CustomEvent("sabliers:change", { detail: { balance: w.balance } }));
  }

  function change(delta, reason, era) {
    const w = load();
    w.balance = Math.max(0, w.balance + delta);
    w.ledger.unshift({ t: Date.now(), delta, reason: String(reason || ""), era: era || "" });
    w.ledger = w.ledger.slice(0, 200);
    save(w);
    return w.balance;
  }

  window.Sabliers = {
    balance: () => load().balance,
    earn(amount, reason, era) {
      const n = Math.max(0, Math.round(Number(amount) || 0));
      return n ? change(n, reason, era) : load().balance;
    },
    spend(amount, reason, era) {
      const n = Math.max(0, Math.round(Number(amount) || 0));
      if (load().balance < n) return false;
      change(-n, reason, era);
      return true;
    },
    history: () => load().ledger.slice(),
  };

  // First visit anywhere: persist the starter purse so every section sees the same wallet.
  const current = load();
  if (current === memory) save(current);
})();
