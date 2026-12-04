"""The jury: AHP weights, Beta-Binomial scores and 20,000 Monte Carlo deliberations.

Each register brings evidence as (k favourable, n checked). Its credibility is
Beta(k+1, n-k+1); the weights are drawn from a Dirichlet centred on the AHP
weights; the index is the median of the weighted sums, the interval runs from
the 5th to the 95th percentile. A register with n = 0 withdraws and the others
share its weight.
"""
import numpy as np

# AHP (Saaty) on the pairwise matrix of the game plan: lambda_max = 6.089, CR = 0.014.
WEIGHTS = {"C1": 0.428, "C2": 0.178, "C3": 0.164, "C4": 0.084, "C5": 0.089, "C6": 0.056}
N_DRAWS = 20_000
DIRICHLET_CONCENTRATION = 200
FIABLE_FROM, INTOX_UNDER = 60, 40

SHELVES = {"fiable": "Les Rayons du Savoir", "doute": "La Réserve", "intox": "L'Enfer"}


def verdict_of(lo: float, hi: float) -> str:
    if lo >= FIABLE_FROM:
        return "fiable"
    if hi <= INTOX_UNDER:
        return "intox"
    return "doute"


def deliberate(evidence: dict[str, tuple[float, float] | None], seed: int) -> dict:
    present = [c for c in WEIGHTS if evidence.get(c) and evidence[c][1] > 0]
    rng = np.random.default_rng(seed)
    w = np.array([WEIGHTS[c] for c in present])
    w_eff = w / w.sum()

    scores = np.column_stack([
        rng.beta(evidence[c][0] + 1, evidence[c][1] - evidence[c][0] + 1, N_DRAWS) for c in present
    ])
    weights = rng.dirichlet(w_eff * DIRICHLET_CONCENTRATION, N_DRAWS)
    index_draws = 100 * (scores * weights).sum(axis=1)

    lo, med, hi = np.percentile(index_draws, [5, 50, 95])
    verdict = verdict_of(lo, hi)

    per = {}
    for i, c in enumerate(present):
        k, n = evidence[c]
        mean = (k + 1) / (n + 2)
        per[c] = {"k": round(float(k), 2), "n": round(float(n), 2), "poids_effectif": round(float(w_eff[i]), 3),
                  "score": round(float(mean), 3), "contribution": round(float(100 * w_eff[i] * mean), 1)}

    sample = rng.choice(index_draws, size=300, replace=False)
    return {"index": round(float(med), 1), "lo": round(float(lo), 1), "hi": round(float(hi), 1),
            "verdict": verdict, "shelf": SHELVES[verdict], "par_registre": per,
            "tirages": [round(float(x), 1) for x in sample]}
