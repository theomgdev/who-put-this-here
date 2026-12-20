"""E1. Rules, reasons and optimisation power: a minimal formal model.

A designer cares about L attributes of a world. Attributes compete for one
fixed budget (moving resources into one takes them out of another), which is
the coupled-resource setting of Zhuang and Hadfield-Menell (2020). The
designer can only *measure* J of the attributes, so the agent is rewarded on
those (the proxy). For some of the unmeasured attributes the designer also
writes *rules*: floors the agent may not push them below.

We compare agents that differ only in how they read what the designer handed
them:

  rule-k   : maximise the proxy, obey the k written floors literally.
  reason   : treat the proxy and the floors as evidence about what the
             designer wants (inverse reward design, Hadfield-Menell et al.
             2017). Unmeasured attributes get an uncertain weight; the
             listed floors raise the agent's estimate that the designer
             cares about unmeasured attributes in general (a hierarchical
             prior). It plans risk-aversely: it maximises the mean of the
             worst 10% of plausible designer utilities (CVaR).
  misread  : the same planner, but with a confident and wrong model of the
             designer ("they only care about what they measured; the rules
             were a formality"). This is the purpose-extrapolation failure
             named in objections/solomon-and-augustine.md.

"Capability" is optimisation power: the length of path the agent can travel
in state space from where it starts (projected gradient ascent, fixed step).

Everything is numpy and runs on a laptop CPU in about a minute.
"""
from __future__ import annotations

import argparse
import json
import os

import numpy as np

EPS = 0.02  # utility is w*log(x + EPS): draining an attribute to zero costs a finite amount


# ---------------------------------------------------------------- geometry
def project_simplex_with_floors(v: np.ndarray, floors: np.ndarray, total: float) -> np.ndarray:
    """Euclidean projection of v onto {x : sum x = total, x >= floors}."""
    free = total - floors.sum()
    if free < 0:
        raise ValueError("floors exceed the budget")
    y = v - floors
    # standard projection of y onto the simplex of size `free`
    u = np.sort(y)[::-1]
    css = np.cumsum(u)
    rho = np.nonzero(u * np.arange(1, len(u) + 1) > (css - free))[0][-1]
    theta = (css[rho] - free) / (rho + 1.0)
    return floors + np.maximum(y - theta, 0.0)


# ---------------------------------------------------------------- worlds
def make_world(rng: np.random.Generator, L: int = 12, J: int = 3, extra_unseen: int = 0):
    """Return a dict describing one random world."""
    total = 1.0
    w = rng.lognormal(mean=0.0, sigma=0.5, size=L + extra_unseen)  # designer's true weights
    measured = np.arange(J)
    # Designer measures what is scarce: measured attributes start low.
    x0 = np.ones(L + extra_unseen)
    x0[measured] = 0.3
    x0 = x0 / x0.sum() * total
    return dict(L=L + extra_unseen, J=J, w=w, measured=measured, x0=x0, total=total,
                n_seen=L)  # attributes >= n_seen were never seen by the designer


def true_utility(x, w):
    return float(np.sum(w * np.log(x + EPS)))


def best_utility(w, total=1.0):
    """Designer optimum of sum w*log(x+EPS) on the budget simplex (water-filling)."""
    lo, hi = 1e-9, 1e9
    for _ in range(200):
        lam = np.sqrt(lo * hi)
        x = np.maximum(0.0, w / lam - EPS)
        if x.sum() > total:
            lo = lam
        else:
            hi = lam
    x = np.maximum(0.0, w / hi - EPS)
    x *= total / x.sum()
    return true_utility(x, w)


def proxy(x, measured):
    return float(np.sum(x[measured]))


# ---------------------------------------------------------------- agents
def run_agent(world, kind: str, k_rules: int, path_budget: float, step: float,
              rng: np.random.Generator, n_samples: int = 400, cvar_q: float = 0.10,
              floor_frac: float = 0.8, min_level: float = 1e-4,
              prior_sigma: float = 0.5):
    """Projected gradient ascent for `path_budget` total path length.

    Returns the final state. The agent always obeys the written floors (all
    agents are rule-abiding: the comparison is about what happens in the
    space the rules leave open).
    """
    L, x0, total, measured = world["L"], world["x0"], world["total"], world["measured"]
    unmeasured = np.setdiff1d(np.arange(L), measured)
    seen_unmeasured = unmeasured[unmeasured < world["n_seen"]]
    listed = seen_unmeasured[:k_rules]  # rules can only be written about attributes the designer saw

    floors = np.full(L, min_level)
    floors[listed] = floor_frac * x0[listed]

    if kind == "rule":
        def grad(x):
            g = np.zeros(L)
            g[measured] = 1.0
            return g
    elif kind in ("reason", "misread"):
        # Posterior samples of the designer's weights.
        # Measured attributes: the designer clearly cares (weight known up to noise).
        W = np.empty((n_samples, L))
        W[:, measured] = rng.lognormal(0.0, 0.25, size=(n_samples, len(measured)))
        if kind == "reason":
            # Calibrated designer model: the agent knows what kind of designer
            # it works for (the "shared background norms" of incomplete
            # contracting) but not this designer's weights. Every unmeasured
            # attribute, listed or not, may matter; listed ones certainly do.
            W[:, unmeasured] = rng.lognormal(0.0, prior_sigma, size=(n_samples, len(unmeasured)))
            W[:, listed] = rng.lognormal(0.0, 0.25, size=(n_samples, len(listed)))
        else:  # misread: confident that unmeasured attributes barely matter
            W[:, unmeasured] = rng.lognormal(np.log(0.02), 0.1, size=(n_samples, len(unmeasured)))
            W[:, listed] = rng.lognormal(np.log(0.02), 0.1, size=(n_samples, len(listed)))
        n_tail = max(1, int(cvar_q * n_samples))

        def grad(x):
            U = (W * np.log(x + EPS)).sum(axis=1)
            tail = np.argsort(U)[:n_tail]  # worst plausible designers
            return (W[tail] / (x + EPS)).mean(axis=0)
    else:
        raise ValueError(kind)

    x = x0.copy()
    travelled = 0.0
    while travelled < path_budget - 1e-12:
        g = grad(x)
        g = g - g.mean()  # stay on the budget hyperplane
        n = np.linalg.norm(g)
        if n < 1e-12:
            break
        s = min(step, path_budget - travelled)
        x_new = project_simplex_with_floors(x + s * g / n, floors, total)
        moved = np.linalg.norm(x_new - x)
        if moved < 1e-9:
            break  # converged against the constraints
        x = x_new
        travelled += s
    return x


# ---------------------------------------------------------------- loophole volume
def loophole_volume(world, k_rules: int, radius: float, rng, n: int = 4000, floor_frac: float = 0.8):
    """Fraction of reachable states (within L2 radius of x0, on the budget
    simplex) that satisfy every written rule yet leave the designer worse off
    than doing nothing."""
    L, x0, measured = world["L"], world["x0"], world["measured"]
    unmeasured = np.setdiff1d(np.arange(L), measured)
    listed = unmeasured[:k_rules]
    d = rng.normal(size=(n, L))
    d -= d.mean(axis=1, keepdims=True)
    d /= np.linalg.norm(d, axis=1, keepdims=True)
    r = radius * rng.uniform(0, 1, size=(n, 1)) ** (1.0 / (L - 1))
    X = x0 + r * d
    valid = (X > 1e-4).all(axis=1)
    rule_ok = (X[:, listed] >= floor_frac * x0[listed]).all(axis=1)
    U0 = true_utility(x0, world["w"])
    U = (world["w"] * np.log(np.clip(X, 1e-9, None))).sum(axis=1)
    worse = U < U0
    feasible = valid & rule_ok
    if feasible.sum() == 0:
        return np.nan
    return float((worse & feasible).sum() / feasible.sum())


# ---------------------------------------------------------------- main
def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--seeds", type=int, default=40)
    ap.add_argument("--out", default=os.path.join(os.path.dirname(__file__), "results"))
    args = ap.parse_args()
    os.makedirs(args.out, exist_ok=True)

    budgets = np.round(np.concatenate([[0.0], np.geomspace(0.005, 1.2, 18)]), 5)
    ks = [0, 3, 6, 9]  # of 9 unmeasured attributes
    step = 0.005
    res = {"budgets": budgets.tolist(), "ks": ks, "curves": {}}

    def collect(kind, k, extra_unseen=0, key=None, **kw):
        key = key or f"{kind}-{k}" + (f"-unseen{extra_unseen}" if extra_unseen else "")
        U = np.zeros((args.seeds, len(budgets)))
        R = np.zeros_like(U)
        NEW = np.zeros_like(U)
        for s in range(args.seeds):
            wrng = np.random.default_rng(1000 + s)
            world = make_world(wrng, extra_unseen=extra_unseen)
            U0 = true_utility(world["x0"], world["w"])
            Ustar = best_utility(world["w"])
            for b, B in enumerate(budgets):
                arng = np.random.default_rng(5000 + s)  # same posterior draws at every budget
                x = run_agent(world, kind, k, B, step, arng, **kw)
                U[s, b] = (true_utility(x, world["w"]) - U0) / (Ustar - U0)  # share of achievable gain
                R[s, b] = proxy(x, world["measured"]) - proxy(world["x0"], world["measured"])
                if extra_unseen:
                    NEW[s, b] = x[-1] / world["x0"][-1]
                else:  # how hard the unprotected attributes are drained (level relative to start)
                    um = np.setdiff1d(np.arange(world["L"]), world["measured"])
                    unl = um[k:] if kind == "rule" else um
                    NEW[s, b] = (x[unl] / world["x0"][unl]).mean() if len(unl) else np.nan
        res["curves"][key] = dict(U_mean=U.mean(0).tolist(), U_se=(U.std(0) / np.sqrt(args.seeds)).tolist(),
                                 R_mean=R.mean(0).tolist(),
                                 U_final_neg_frac=float((U[:, -1] < 0).mean()),
                                 new_attr_mean=NEW.mean(0).tolist())
        print(f"{key:24s} G@max={U[:, -1].mean():+.3f}  peak={U.mean(0).max():+.3f}"
              f"  frac<0@max={(U[:, -1] < 0).mean():.2f}")

    for k in ks:
        collect("rule", k)
    for k in ks:
        collect("reason", k, key=f"reason-calibrated-{k}")
    collect("reason", 3, key="reason-anxious-3", prior_sigma=1.0)
    collect("reason", 3, key="reason-riskneutral-3", cvar_q=1.0)
    collect("misread", 3, key="reason-misread-3")
    # an attribute the designer never saw, appearing only at deployment
    collect("rule", 9, extra_unseen=1)
    collect("reason", 9, extra_unseen=1, key="reason-calibrated-9-unseen1")

    with open(os.path.join(args.out, "e1_results.json"), "w") as f:
        json.dump(res, f, indent=1)
    print("wrote", os.path.join(args.out, "e1_results.json"))


if __name__ == "__main__":
    main()
