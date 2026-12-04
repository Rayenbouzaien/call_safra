// The jury: AHP weights, Beta-Binomial scores and 20,000 Monte Carlo deliberations
// (port of fusion.py).
//
// Each register brings evidence as [k favourable, n checked]. Its credibility is
// Beta(k+1, n-k+1); the weights are drawn from a Dirichlet centred on the AHP weights;
// the index is the median of the weighted sums, the interval runs from the 5th to the
// 95th percentile. A register with n = 0 withdraws and the others share its weight.
//
// The random draws come from a seeded generator of our own, not NumPy's: for the same text
// the result is stable, but the last decimal can differ from the Python server's.
import { round } from "./textutil.js";

// AHP (Saaty) on the pairwise matrix of the game plan: lambda_max = 6.089, CR = 0.014.
export const WEIGHTS = { C1: 0.428, C2: 0.178, C3: 0.164, C4: 0.084, C5: 0.089, C6: 0.056 };
const N_DRAWS = 20_000;
const DIRICHLET_CONCENTRATION = 200;
const FIABLE_FROM = 60;
const INTOX_UNDER = 40;

const SHELVES = { fiable: "Les Rayons du Savoir", doute: "La Réserve", intox: "L'Enfer" };

/** xoshiro128** seeded through splitmix32, with the samplers the jury needs. */
function rngFrom(seed) {
  let x = seed >>> 0;
  const split = () => {
    x = (x + 0x9e3779b9) >>> 0;
    let z = x;
    z = Math.imul(z ^ (z >>> 16), 0x85ebca6b) >>> 0;
    z = Math.imul(z ^ (z >>> 13), 0xc2b2ae35) >>> 0;
    return (z ^ (z >>> 16)) >>> 0;
  };
  let a = split(); let b = split(); let c = split(); let d = split();
  // Uniform in (0, 1). 32 bits are plenty for 20,000 draws and twice as fast as 53.
  const uniform = () => {
    const b5 = Math.imul(b, 5);
    const r = Math.imul((b5 << 7) | (b5 >>> 25), 9) >>> 0;
    const t = b << 9;
    c ^= a; d ^= b; b ^= c; a ^= d; c ^= t;
    d = (d << 11) | (d >>> 21);
    return (r + 0.5) * 2.3283064365386963e-10;
  };
  let spare = 0;
  let hasSpare = false;
  const normal = () => {
    if (hasSpare) {
      hasSpare = false;
      return spare;
    }
    let u; let v; let s;
    do {
      u = 2 * uniform() - 1;
      v = 2 * uniform() - 1;
      s = u * u + v * v;
    } while (s >= 1 || s === 0);
    const f = Math.sqrt(-2 * Math.log(s) / s);
    spare = v * f;
    hasSpare = true;
    return u * f;
  };

  /**
   * Gamma(shape, 1) samplers for a fixed list of shapes, drawn by index. Whole shapes up to 3
   * use −ln of a product of uniforms (exact, and cheaper than rejection at that size); other
   * shapes use Marsaglia and Tsang (2000), boosted by U^(1/shape) below 1.
   * Everything stays in one monomorphic function: the jury calls it 360,000 times.
   */
  const gammas = (shapes) => {
    const count = shapes.length;
    const whole = new Int32Array(count);
    const dd = new Float64Array(count);
    const cc = new Float64Array(count);
    const invShape = new Float64Array(count);
    shapes.forEach((shape, i) => {
      if (Number.isInteger(shape) && shape >= 1 && shape <= 3) {
        whole[i] = shape;
      } else {
        dd[i] = (shape < 1 ? shape + 1 : shape) - 1 / 3;
        cc[i] = 1 / Math.sqrt(9 * dd[i]);
        invShape[i] = shape < 1 ? 1 / shape : 0;
      }
    });
    return (i) => {
      const m = whole[i];
      if (m > 0) {
        let prod = uniform();
        for (let r = 1; r < m; r += 1) prod *= uniform();
        return -Math.log(prod);
      }
      const d0 = dd[i];
      const c0 = cc[i];
      for (;;) {
        let xn; let v;
        do {
          xn = normal();
          v = 1 + c0 * xn;
        } while (v <= 0);
        v = v * v * v;
        const u = uniform();
        const x2 = xn * xn;
        if (u < 1 - 0.0331 * x2 * x2 || Math.log(u) < 0.5 * x2 + d0 * (1 - v + Math.log(v))) {
          return invShape[i] ? d0 * v * uniform() ** invShape[i] : d0 * v;
        }
      }
    };
  };
  return { uniform, gammas };
}

/** NumPy's default percentile (linear interpolation) on a sorted array. */
function percentile(sorted, p) {
  const pos = (p / 100) * (sorted.length - 1);
  const lo = Math.floor(pos);
  const hi = Math.min(lo + 1, sorted.length - 1);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
}

export function verdictOf(lo, hi) {
  if (lo >= FIABLE_FROM) return "fiable";
  if (hi <= INTOX_UNDER) return "intox";
  return "doute";
}

export function deliberate(evidence, seed) {
  const present = Object.keys(WEIGHTS).filter((c) => evidence[c] && evidence[c][1] > 0);
  const rng = rngFrom(seed);
  const w = present.map((c) => WEIGHTS[c]);
  const wSum = w.reduce((s, x) => s + x, 0);
  const wEff = w.map((x) => x / wSum);
  const alphas = wEff.map((x) => x * DIRICHLET_CONCENTRATION);
  const m = present.length;

  // Shapes 0…m−1: Dirichlet weights; m…2m−1 and 2m…3m−1: the two Gammas of each Beta score.
  const gamma = rng.gammas([
    ...alphas,
    ...present.map((c) => evidence[c][0] + 1),
    ...present.map((c) => evidence[c][1] - evidence[c][0] + 1),
  ]);

  const draws = new Float64Array(N_DRAWS);
  const g = new Float64Array(m);
  for (let i = 0; i < N_DRAWS; i += 1) {
    let gSum = 0;
    for (let j = 0; j < m; j += 1) {
      g[j] = gamma(j);
      gSum += g[j];
    }
    let total = 0;
    for (let j = 0; j < m; j += 1) {
      const xa = gamma(m + j);
      total += (xa / (xa + gamma(2 * m + j))) * g[j];
    }
    draws[i] = (100 * total) / gSum;
  }

  const sorted = Float64Array.from(draws).sort();
  const lo = percentile(sorted, 5);
  const med = percentile(sorted, 50);
  const hi = percentile(sorted, 95);
  const verdict = verdictOf(lo, hi);

  const per = {};
  present.forEach((c, i) => {
    const [k, n] = evidence[c];
    const mean = (k + 1) / (n + 2);
    per[c] = {
      k: round(k, 2), n: round(n, 2), poids_effectif: round(wEff[i], 3),
      score: round(mean, 3), contribution: round(100 * wEff[i] * mean, 1),
    };
  });

  // 300 draws without replacement (partial Fisher–Yates), for the histogram in the UI.
  const pool = Array.from(draws);
  const sample = [];
  for (let i = 0; i < Math.min(300, pool.length); i += 1) {
    const j = i + Math.floor(rng.uniform() * (pool.length - i));
    [pool[i], pool[j]] = [pool[j], pool[i]];
    sample.push(round(pool[i], 1));
  }

  return {
    index: round(med, 1), lo: round(lo, 1), hi: round(hi, 1),
    verdict, shelf: SHELVES[verdict], par_registre: per, tirages: sample,
  };
}
