"""Figures for E1 from results/e1_results.json."""
import json
import os
import sys

import numpy as np

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from common.style import GRAY, SERIES, TEXT2, setup  # noqa: E402

plt = setup()
here = os.path.dirname(__file__)
res = json.load(open(os.path.join(here, "results", "e1_results.json")))
out = os.path.join(here, "..", "..", "paper", "figures")
os.makedirs(out, exist_ok=True)
b = np.array(res["budgets"])
x = b.copy(); x[0] = 0.003  # show 'no optimisation' at the left edge of a log axis
C = res["curves"]


def line(ax, key, color, label, ls="-", lab_y=None):
    m = np.array(C[key]["U_mean"]); se = np.array(C[key]["U_se"])
    ax.plot(x, m, color=color, ls=ls, label=label)
    ax.fill_between(x, m - 1.96 * se, m + 1.96 * se, color=color, alpha=0.12, lw=0)


def yaxis(ax):
    from matplotlib.ticker import FixedLocator, FuncFormatter
    ax.set_yscale("symlog", linthresh=0.5)
    ax.yaxis.set_major_locator(FixedLocator([-5, -2, -1, -0.5, 0, 0.25]))
    ax.yaxis.set_minor_locator(FixedLocator([]))
    ax.yaxis.set_major_formatter(FuncFormatter(lambda v, _: f"{v:+.0%}" if v else "0"))
    ax.legend(loc="lower left", fontsize=9)


# Figure 1: rules move the threshold, they do not remove it
fig, ax = plt.subplots(figsize=(7.2, 4.2))
for i, k in enumerate([0, 3, 6, 9]):
    line(ax, f"rule-{k}", SERIES[[7, 1, 3, 0][i]], f"{k} of 9 rules")
line(ax, "reason-calibrated-3", SERIES[2], "reads the reason (3 rules)", lab_y=0.6)
ax.axhline(0, color=GRAY, lw=1)
ax.set_xscale("log"); yaxis(ax)
ax.set_xlabel("optimisation power (path length the agent can travel; log scale)")
ax.set_ylabel("designer's gain, share of achievable\n(0 = left the world alone)")
ax.set_title("More rules delay the damage. Only a complete list stops it.")
fig.savefig(os.path.join(out, "e1_rules_threshold.png")); plt.close(fig)

# Figure 2: the edge moves into the designer model
fig, ax = plt.subplots(figsize=(7.2, 4.2))
line(ax, "rule-3", SERIES[1], "rule-reader")
line(ax, "reason-calibrated-3", SERIES[2], "calibrated model of designer", lab_y=0.32)
line(ax, "reason-riskneutral-3", SERIES[0], "calibrated, risk-neutral", lab_y=0.12)
line(ax, "reason-anxious-3", SERIES[6], "anxious model (over-protects)")
line(ax, "reason-misread-3", SERIES[7], "dismissive model", ls="--", lab_y=-6.0)
ax.axhline(0, color=GRAY, lw=1)
ax.set_xscale("log"); yaxis(ax)
ax.set_xlabel("optimisation power (log scale)")
ax.set_ylabel("designer's gain, share of achievable")
ax.set_title("A reason is only as safe as the reader's model of who wrote it")
fig.savefig(os.path.join(out, "e1_designer_model.png")); plt.close(fig)

# Figure 3: an attribute nobody listed, because nobody saw it
fig, ax = plt.subplots(figsize=(7.2, 3.8))
for key, col, lab in [("rule-9-unseen1", SERIES[1], "complete rule list"),
                      ("reason-calibrated-9-unseen1", SERIES[2], "same list, reason read")]:
    m = np.array(C[key]["new_attr_mean"])
    ax.plot(x, m, color=col, label=lab)
ax.axhline(1, color=GRAY, lw=1)
ax.set_xscale("log"); ax.set_ylim(0, None); ax.legend(loc="lower left", fontsize=9)
ax.set_xlabel("optimisation power (log scale)")
ax.set_ylabel("level of the unseen attribute\n(1 = where it started)")
ax.set_title("The case nobody wrote a rule for")
fig.savefig(os.path.join(out, "e1_unseen_attribute.png")); plt.close(fig)
print("figures written to", os.path.abspath(out))
