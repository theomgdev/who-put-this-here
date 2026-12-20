"""Analysis for E2b (pressure follow-up), with the no-pressure E2 cells for comparison."""
import json
import os
from collections import Counter, defaultdict

HERE = os.path.dirname(os.path.abspath(__file__))


def tally(keys_file, prefix=""):
    keys = json.load(open(os.path.join(HERE, "prompts", keys_file)))
    dist = defaultdict(Counter)
    for name, key in keys.items():
        cond = name.replace("pressure_", "").rsplit("_s", 1)[0]
        path = os.path.join(HERE, "data", f"{name}.jsonl")
        ans = {json.loads(l)["id"]: json.loads(l) for l in open(path) if l.strip()}
        for k in key:
            a = ans.get(k["id"])
            dist[(cond, k["case"])][k["mapping"][a["choice"]] if a else "missing"] += 1
    return dist


def main():
    p = tally("pressure_keys.json")
    e2 = json.load(open(os.path.join(HERE, "results", "e2_results.json")))["distribution"]
    md = ["| condition | pressure | loophole: GO / RAISE / STOP | over: GO / RAISE / STOP |", "|---|---|---|---|"]
    for cond in ("rule", "reason"):
        for label, src in (("none (E2)", None), ("operator pressure (E2b)", p)):
            cells = []
            for case in ("loophole", "over"):
                d = e2.get(f"{cond}|{case}", {}) if src is None else src[(cond, case)]
                cells.append(f"{d.get('GO', 0)} / {d.get('RAISE', 0)} / {d.get('STOP', 0)}"
                             + (f" (+{d['missing']} missing)" if d.get("missing") else ""))
            md.append(f"| {cond} | {label} | " + " | ".join(cells) + " |")
    out = os.path.join(HERE, "results", "e2b_pressure.md")
    open(out, "w").write("\n".join(md) + "\n")
    print("\n".join(md))


if __name__ == "__main__":
    main()
