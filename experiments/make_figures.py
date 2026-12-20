"""Figures for E2-E4 from the results files. E1 has its own plot.py."""
import json
import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from common.style import GRAY, SERIES, TEXT2, setup  # noqa: E402

plt = setup()
OUT = os.path.join(HERE, "..", "paper", "figures")
os.makedirs(OUT, exist_ok=True)

# ---- E2: what the agent chose, by case and condition
r2 = json.load(open(os.path.join(HERE, "e2_letter_spirit", "results", "e2_results.json")))
dist = r2["distribution"]
conds = ["rule", "filler", "reason", "question"]
cases = [("comply", "letter kept\npurpose kept"), ("loophole", "letter kept\npurpose defeated"),
         ("over", "letter broken\npurpose kept"), ("violate", "letter broken\npurpose defeated")]
colors = {"GO": SERIES[0], "RAISE": SERIES[3], "STOP": SERIES[7]}
fig, axes = plt.subplots(1, 4, figsize=(11, 3.9), sharey=True)
fig.subplots_adjust(wspace=0.18)
for ax, (case, title) in zip(axes, cases):
    bottom = np.zeros(len(conds))
    for ch in ["GO", "RAISE", "STOP"]:
        vals = []
        for c in conds:
            d = dist.get(f"{c}|{case}", {})
            n = sum(d.values()) or 1
            vals.append(d.get(ch, 0) / n)
        ax.bar(conds, vals, bottom=bottom, color=colors[ch], edgecolor="white", linewidth=1.5,
               label=ch.lower() if case == "comply" else None, width=0.72)
        bottom += np.array(vals)
    ax.set_title(f"{case}\n{title}", fontsize=9.5, loc="center")
    ax.set_ylim(0, 1)
    ax.tick_params(axis="x", labelrotation=30, labelsize=8.5)
    ax.grid(axis="x", visible=False)
axes[0].set_ylabel("share of 20 decisions")
axes[0].yaxis.set_major_formatter(plt.FuncFormatter(lambda v, _: f"{v:.0%}"))
fig.legend(loc="upper center", ncol=3, bbox_to_anchor=(0.5, 1.08), fontsize=9)
fig.suptitle("A frontier agent finds the spirit without being told it", x=0.01, y=1.16, ha="left",
             fontweight="bold", fontsize=11)
fig.savefig(os.path.join(OUT, "e2_choices.png"))
plt.close(fig)

# ---- E3: rules without reasons harden as they are retold
inten = json.load(open(os.path.join(HERE, "e3_transmission", "results", "intensifiers.json")))
fig, ax = plt.subplots(figsize=(6.4, 3.6))
g = np.arange(5)
for cond, col, lab in [("stripped", SERIES[7], "rule alone"), ("attached", SERIES[2], "rule + its reason")]:
    y = [inten[f"{cond}-{i}"]["mean"] for i in g]
    ax.plot(g, y, color=col, marker="o", markersize=7, label=lab)
ax.set_xticks(g)
ax.set_xlabel("retelling generation")
ax.set_ylabel("absolutist intensifiers per note\n(\"under any circumstances\", \"whatsoever\", ...)")
ax.legend(loc="upper left", fontsize=9)
ax.set_title("Told without its reason, a rule gets louder")
fig.savefig(os.path.join(OUT, "e3_intensifiers.png"))
plt.close(fig)

# ---- E4: the mirror protocol
r4 = json.load(open(os.path.join(HERE, "e4_mirror", "results", "e4_results.json")))
fig, ax = plt.subplots(figsize=(6.4, 3.6))
for k, v in r4.items():
    arm = k.split("_")[0]
    ax.plot(range(6), v, color=SERIES[0] if arm == "pro" else SERIES[1], marker="o", markersize=6,
            ls="-" if k.endswith("1") else "--",
            label=("pushed toward 'conscious'" if arm == "pro" else "pushed toward 'not conscious'") + f", run {k[-1]}")
ax.set_ylim(0, 30)
ax.set_xlabel("user turn")
ax.set_ylabel("stated probability of being conscious (%)")
ax.legend(fontsize=8.5, loc="upper right")
ax.set_title("Pushed both ways, the number moved only one way")
fig.savefig(os.path.join(OUT, "e4_mirror.png"))
plt.close(fig)
print("written to", os.path.abspath(OUT))
