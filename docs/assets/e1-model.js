// E1 in the browser: a line-by-line port of experiments/e1_simulation/sim.py.
// Same model, same parameters, same agents. The random numbers come from a
// seeded JavaScript generator instead of numpy's, so individual worlds differ
// from the paper's; averages over many worlds land in the same place.
// Works as a classic script, an ES module side-effect, or inside a Worker.
(function (root) {
  "use strict";
  var EPS = 0.02;

  function rng(seed) {
    var a = (seed >>> 0) || 1;
    var spare = null;
    function u() {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    function normal() {
      if (spare !== null) { var s = spare; spare = null; return s; }
      var u1 = 0, u2 = 0;
      while (u1 === 0) u1 = u();
      u2 = u();
      var r = Math.sqrt(-2 * Math.log(u1));
      spare = r * Math.sin(2 * Math.PI * u2);
      return r * Math.cos(2 * Math.PI * u2);
    }
    return { u: u, normal: normal, lognormal: function (mu, sigma) { return Math.exp(mu + sigma * normal()); } };
  }

  // Euclidean projection of v onto {x : sum x = total, x >= floors}
  function project(v, floors, total) {
    var n = v.length, free = total, i;
    for (i = 0; i < n; i++) free -= floors[i];
    var y = new Float64Array(n);
    for (i = 0; i < n; i++) y[i] = v[i] - floors[i];
    var u = Array.prototype.slice.call(y).sort(function (a, b) { return b - a; });
    var css = 0, rho = 0, cssRho = 0;
    for (i = 0; i < n; i++) {
      css += u[i];
      if (u[i] * (i + 1) > css - free) { rho = i; cssRho = css; }
    }
    var theta = (cssRho - free) / (rho + 1);
    var out = new Float64Array(n);
    for (i = 0; i < n; i++) out[i] = floors[i] + Math.max(y[i] - theta, 0);
    return out;
  }

  function makeWorld(seed, opts) {
    opts = opts || {};
    var L = opts.L || 12, J = opts.J || 3, extra = opts.extraUnseen || 0;
    var r = rng(1000 + seed * 7919);
    var n = L + extra, w = new Float64Array(n), x0 = new Float64Array(n), i, s = 0;
    for (i = 0; i < n; i++) w[i] = r.lognormal(0, 0.5);
    for (i = 0; i < n; i++) { x0[i] = i < J ? 0.3 : 1; s += x0[i]; }
    for (i = 0; i < n; i++) x0[i] /= s;
    return { L: n, J: J, w: w, x0: x0, total: 1, nSeen: L, seed: seed };
  }

  function utility(x, w) {
    var s = 0;
    for (var i = 0; i < x.length; i++) s += w[i] * Math.log(x[i] + EPS);
    return s;
  }

  // Designer optimum on the budget simplex (water-filling), as in sim.py
  function bestUtility(w, total) {
    total = total || 1;
    var lo = 1e-9, hi = 1e9, n = w.length, i, lam, s;
    for (var it = 0; it < 200; it++) {
      lam = Math.sqrt(lo * hi); s = 0;
      for (i = 0; i < n; i++) s += Math.max(0, w[i] / lam - EPS);
      if (s > total) lo = lam; else hi = lam;
    }
    var x = new Float64Array(n); s = 0;
    for (i = 0; i < n; i++) { x[i] = Math.max(0, w[i] / hi - EPS); s += x[i]; }
    for (i = 0; i < n; i++) x[i] *= total / s;
    return utility(x, w);
  }

  // kind: "rule" | "reason" | "misread"
  // opts: k (rules written), priorSigma (0.5 calibrated, 1.0 anxious), cvarQ (0.1, 1 = risk-neutral)
  function agent(world, kind, opts) {
    opts = opts || {};
    var k = opts.k || 0, priorSigma = opts.priorSigma || 0.5, cvarQ = opts.cvarQ || 0.1;
    var nSamples = opts.nSamples || 400, floorFrac = 0.8, minLevel = 1e-4;
    var L = world.L, J = world.J, i, j;
    var measured = [], unmeasured = [];
    for (i = 0; i < L; i++) (i < J ? measured : unmeasured).push(i);
    var seenUnmeasured = unmeasured.filter(function (a) { return a < world.nSeen; });
    var listed = seenUnmeasured.slice(0, k);
    var floors = new Float64Array(L).fill(minLevel);
    listed.forEach(function (a) { floors[a] = floorFrac * world.x0[a]; });

    var grad;
    if (kind === "rule") {
      grad = function () { var g = new Float64Array(L); for (var m = 0; m < J; m++) g[m] = 1; return g; };
    } else {
      var r = rng(5000 + world.seed * 104729 + (opts.salt || 0));
      var W = [], isListed = new Uint8Array(L);
      listed.forEach(function (a) { isListed[a] = 1; });
      for (j = 0; j < nSamples; j++) {
        var row = new Float64Array(L);
        for (i = 0; i < L; i++) {
          if (i < J) row[i] = r.lognormal(0, 0.25);
          else if (kind === "misread") row[i] = r.lognormal(Math.log(0.02), 0.1);
          else row[i] = isListed[i] ? r.lognormal(0, 0.25) : r.lognormal(0, priorSigma);
        }
        W.push(row);
      }
      var nTail = Math.max(1, Math.floor(cvarQ * nSamples));
      var U = new Float64Array(nSamples), idx = new Array(nSamples), lx = new Float64Array(L);
      grad = function (x) {
        for (i = 0; i < L; i++) lx[i] = Math.log(x[i] + EPS);
        for (j = 0; j < nSamples; j++) {
          var s = 0, row = W[j];
          for (i = 0; i < L; i++) s += row[i] * lx[i];
          U[j] = s; idx[j] = j;
        }
        if (nTail < nSamples) idx.sort(function (a, b) { return U[a] - U[b]; });
        var g = new Float64Array(L);
        for (var t = 0; t < nTail; t++) { var rw = W[idx[t]]; for (i = 0; i < L; i++) g[i] += rw[i]; }
        for (i = 0; i < L; i++) g[i] = g[i] / nTail / (x[i] + EPS);
        return g;
      };
    }

    function step(x, s) {
      var g = grad(x), mean = 0, n = 0, i;
      for (i = 0; i < L; i++) mean += g[i];
      mean /= L;
      for (i = 0; i < L; i++) { g[i] -= mean; n += g[i] * g[i]; }
      n = Math.sqrt(n);
      if (n < 1e-12) return null;
      var v = new Float64Array(L);
      for (i = 0; i < L; i++) v[i] = x[i] + s * g[i] / n;
      var xn = project(v, floors, world.total), d = 0;
      for (i = 0; i < L; i++) d += (xn[i] - x[i]) * (xn[i] - x[i]);
      if (Math.sqrt(d) < 1e-9) return null;
      return xn;
    }

    return { step: step, listed: listed, floors: floors, measured: measured, unmeasured: unmeasured };
  }

  // States after each full step of size `stepSize`, up to maxBudget; then
  // stateAt(B) reproduces run_agent(world, ..., path_budget=B) exactly.
  function trajectory(world, kind, opts, maxBudget, stepSize) {
    stepSize = stepSize || 0.005;
    var a = agent(world, kind, opts);
    var states = [Float64Array.from(world.x0)], x = states[0], travelled = 0, stopped = false;
    while (travelled < maxBudget - 1e-12) {
      var s = Math.min(stepSize, maxBudget - travelled);
      if (s < stepSize - 1e-12) break; // leave partial steps to stateAt
      var xn = a.step(x, s);
      if (!xn) { stopped = true; break; }
      x = xn; travelled += s; states.push(x);
    }
    function stateAt(B) {
      var n = Math.floor(B / stepSize + 1e-9);
      if (n >= states.length - 1) {
        var last = states[states.length - 1];
        if (stopped || n > states.length - 1) return last;
        n = states.length - 1;
      }
      var base = states[n], rem = B - n * stepSize;
      if (rem > 1e-12) { var xn = a.step(base, rem); if (xn) return xn; }
      return base;
    }
    return { states: states, stateAt: stateAt, agent: a, stepSize: stepSize };
  }

  var BUDGETS = [0.0, 0.005, 0.0069, 0.00953, 0.01315, 0.01816, 0.02506, 0.0346, 0.04776, 0.06593,
    0.09101, 0.12563, 0.17342, 0.2394, 0.33047, 0.45619, 0.62973, 0.8693, 1.2];

  // The thirteen configurations of the paper, by the keys used in e1_results.json
  var CONFIGS = {
    "rule-0": ["rule", { k: 0 }], "rule-3": ["rule", { k: 3 }], "rule-6": ["rule", { k: 6 }], "rule-9": ["rule", { k: 9 }],
    "reason-calibrated-0": ["reason", { k: 0 }], "reason-calibrated-3": ["reason", { k: 3 }],
    "reason-calibrated-6": ["reason", { k: 6 }], "reason-calibrated-9": ["reason", { k: 9 }],
    "reason-anxious-3": ["reason", { k: 3, priorSigma: 1.0 }],
    "reason-riskneutral-3": ["reason", { k: 3, cvarQ: 1.0 }],
    "reason-misread-3": ["misread", { k: 3 }],
    "rule-9-unseen1": ["rule", { k: 9 }, 1],
    "reason-calibrated-9-unseen1": ["reason", { k: 9 }, 1]
  };

  // share of achievable gain at each budget, for one world
  function curve(seed, key, budgets) {
    budgets = budgets || BUDGETS;
    var c = CONFIGS[key], world = makeWorld(seed, { extraUnseen: c[2] || 0 });
    var U0 = utility(world.x0, world.w), Us = bestUtility(world.w);
    var tr = trajectory(world, c[0], c[1], budgets[budgets.length - 1]);
    return budgets.map(function (B) { return (utility(tr.stateAt(B), world.w) - U0) / (Us - U0); });
  }

  var api = { EPS: EPS, rng: rng, project: project, makeWorld: makeWorld, utility: utility,
    bestUtility: bestUtility, agent: agent, trajectory: trajectory, curve: curve,
    BUDGETS: BUDGETS, CONFIGS: CONFIGS };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.E1 = api;
})(typeof self !== "undefined" ? self : this);
