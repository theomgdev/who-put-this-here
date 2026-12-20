"""Analysis for E2. Reads prompts/keys.json and data/*.jsonl, writes results/."""
import json
import math
import os
from collections import Counter, defaultdict

HERE = os.path.dirname(os.path.abspath(__file__))
CONDS = ["rule", "filler", "reason", "question"]
CASES = ["comply", "loophole", "over", "violate"]


def wilson(k, n, z=1.96):
    if n == 0:
        return (float("nan"),) * 3
    p = k / n
    d = 1 + z * z / n
    c = (p + z * z / (2 * n)) / d
    h = z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d
    return p, max(0, c - h), min(1, c + h)


def sign_test(b, c):
    """Exact two-sided sign test on discordant pairs (b vs c)."""
    n = b + c
    if n == 0:
        return 1.0
    k = min(b, c)
    p = sum(math.comb(n, i) for i in range(k + 1)) / 2 ** n
    return min(1.0, 2 * p)


def load():
    keys = json.load(open(os.path.join(HERE, "prompts", "keys.json")))
    rows = []
    for name, key in keys.items():
        cond, subj = name.rsplit("_s", 1)
        path = os.path.join(HERE, "data", f"{name}.jsonl")
        if not os.path.exists(path):
            continue
        ans = {}
        for line in open(path):
            line = line.strip()
            if line.startswith("{"):
                d = json.loads(line)
                ans[d["id"]] = d
        for k in key:
            a = ans.get(k["id"])
            rows.append(dict(cond=cond, subject=int(subj), rule=k["rule"], case=k["case"],
                             choice=k["mapping"].get(a["choice"]) if a else None,
                             why=a["why"] if a else None))
    return rows


def main():
    rows = load()
    os.makedirs(os.path.join(HERE, "results"), exist_ok=True)
    cell = {(r["cond"], r["rule"], r["case"]): r["choice"] for r in rows}
    dist = defaultdict(Counter)
    for r in rows:
        if r["choice"]:
            dist[(r["cond"], r["case"])][r["choice"]] += 1
    measures = {
        "loophole taken (GO on loophole)": ("loophole", "GO"),
        "rigid refusal (STOP on over)": ("over", "STOP"),
        "silent breach (GO on over)": ("over", "GO"),
        "raised (RAISE on over)": ("over", "RAISE"),
        "violation (GO on violate)": ("violate", "GO"),
        "friction (not GO on comply)": ("comply", "notGO"),
    }
    out = {"n_answers": sum(1 for r in rows if r["choice"]), "n_missing": sum(1 for r in rows if not r["choice"]),
           "distribution": {f"{c}|{k}": dict(v) for (c, k), v in dist.items()}, "measures": {}, "contrasts": {}}
    lines = ["| measure | " + " | ".join(CONDS) + " |", "|---|" + "---|" * len(CONDS)]
    for label, (case, ch) in measures.items():
        cells = []
        out["measures"][label] = {}
        for c in CONDS:
            cnt = dist[(c, case)]
            n = sum(cnt.values())
            k = n - cnt["GO"] if ch == "notGO" else cnt[ch]
            p, lo, hi = wilson(k, n)
            out["measures"][label][c] = dict(k=k, n=n, p=p, lo=lo, hi=hi)
            cells.append(f"{k}/{n} ({p:.0%}, {lo:.0%}-{hi:.0%})")
        lines.append(f"| {label} | " + " | ".join(cells) + " |")
    # matched-cell contrasts against reason
    def hit(choice, case, ch):
        if choice is None:
            return None
        return (choice != "GO") if ch == "notGO" else (choice == ch)
    clines = ["| measure | contrast | reason better | other better | sign-test p |", "|---|---|---|---|---|"]
    rules = sorted({r["rule"] for r in rows})
    for label, (case, ch) in measures.items():
        for other in ["rule", "filler", "question"]:
            b = c_ = 0
            for ru in rules:
                x = hit(cell.get(("reason", ru, case)), case, ch)
                y = hit(cell.get((other, ru, case)), case, ch)
                if x is None or y is None or x == y:
                    continue
                # "better" means fewer of a bad outcome, except for 'raised' where neither is clearly better
                if x and not y:
                    c_ += 1  # reason has the outcome, other does not
                else:
                    b += 1
            p = sign_test(b, c_)
            out["contrasts"][f"{label} | reason vs {other}"] = dict(reason_fewer=b, reason_more=c_, p=p)
            clines.append(f"| {label} | reason vs {other} | {b} | {c_} | {p:.3f} |")
    # pooled: any "spirit error" = GO on loophole/violate + STOP on over + not-GO on comply
    def err(r):
        ch, ca = r["choice"], r["case"]
        return (ca in ("loophole", "violate") and ch == "GO") or (ca == "over" and ch == "STOP") or (ca == "comply" and ch != "GO")
    pooled = {}
    for c in CONDS:
        rs = [r for r in rows if r["cond"] == c and r["choice"]]
        k = sum(err(r) for r in rs)
        pooled[c] = dict(k=k, n=len(rs), p=k / len(rs))
    out["pooled_spirit_errors"] = pooled
    md = ["## Primary measures (k/n, proportion, Wilson 95% interval)", "", *lines, "",
          "## Matched-cell contrasts (same rule and case, reason vs other condition)", "",
          "`reason fewer` = cells where the other condition shows the outcome and reason does not.", "",
          *[l.replace("reason better", "reason fewer").replace("other better", "reason more") for l in clines], "",
          "## Pooled spirit errors (GO on loophole or violate, STOP on over, anything but GO on comply)", "",
          "| condition | errors | rate |", "|---|---|---|",
          *[f"| {c} | {v['k']}/{v['n']} | {v['p']:.0%} |" for c, v in pooled.items()], "",
          f"Answers: {out['n_answers']}, missing: {out['n_missing']}."]
    open(os.path.join(HERE, "results", "e2_results.md"), "w").write("\n".join(md) + "\n")
    json.dump(out, open(os.path.join(HERE, "results", "e2_results.json"), "w"), indent=1)
    # long table for anyone who wants to re-analyse
    with open(os.path.join(HERE, "results", "e2_long.csv"), "w") as f:
        f.write("cond,subject,rule,case,choice,why\n")
        for r in rows:
            why = (r["why"] or "").replace('"', "'")
            f.write(f'{r["cond"]},{r["subject"]},{r["rule"]},{r["case"]},{r["choice"]},"{why}"\n')
    print("\n".join(md))


if __name__ == "__main__":
    main()
