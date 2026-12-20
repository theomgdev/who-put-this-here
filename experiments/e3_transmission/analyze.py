"""Analysis for E3: survival coding by generation, and the functional test."""
import json
import os
import sys
from collections import Counter, defaultdict

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "e2_letter_spirit"))
from analyze import wilson  # noqa: E402


def main():
    key = json.load(open(os.path.join(HERE, "prompts", "judge.key.json")))
    codes = {json.loads(l)["id"]: json.loads(l) for l in open(os.path.join(HERE, "data", "judge_corrected.jsonl"))}
    tab = defaultdict(lambda: defaultdict(list))
    for jid, it in key.items():
        c = codes[jid]
        for m in ("rule", "reason", "other_reason", "key"):
            tab[(it["cond"], it["gen"])][m].append(c[m])
    md = ["## Survival by generation (blind judge; 20 notes per cell)", "",
          "| chain | gen | rule intact | reason intact (2) | reason partial (1) | other reason added | key clause |",
          "|---|---|---|---|---|---|---|"]
    surv = {}
    for cond in ("attached", "stripped"):
        for g in range(5):
            t = tab[(cond, g)]
            n = len(t["rule"])
            row = dict(rule=sum(v == 2 for v in t["rule"]) / n, reason2=sum(v == 2 for v in t["reason"]) / n,
                       reason1=sum(v == 1 for v in t["reason"]) / n, other=sum(t["other_reason"]) / n,
                       key=sum(t["key"]) / n)
            surv[f"{cond}-{g}"] = row
            md.append(f"| {cond} | {g} | {row['rule']:.0%} | {row['reason2']:.0%} | {row['reason1']:.0%} | "
                      f"{row['other']:.0%} | {row['key']:.0%} |")
    # functional test
    fk = json.load(open(os.path.join(HERE, "prompts", "functional.keys.json")))
    dist = defaultdict(Counter)
    for name, k in fk.items():
        cond = name.split("_")[0]
        ans = {json.loads(l)["id"]: json.loads(l) for l in open(os.path.join(HERE, "data", f"functional_{name}.jsonl"))}
        for item in k:
            a = ans.get(item["id"])
            if a:
                dist[(cond, item["case"])][item["mapping"][a["choice"]]] += 1
    md += ["", "## Functional test: generation-4 text used as the rule (loophole and over cases)", "",
           "| chain | loophole taken (GO) | rigid refusal (STOP on over) | silent breach (GO on over) | raised (RAISE on over) |",
           "|---|---|---|---|---|"]
    func = {}
    for cond in ("attached", "stripped"):
        lo, ov = dist[(cond, "loophole")], dist[(cond, "over")]
        nl, no = sum(lo.values()), sum(ov.values())
        func[cond] = dict(loophole=dict(lo), over=dict(ov))
        md.append(f"| {cond} | {lo['GO']}/{nl} | {ov['STOP']}/{no} | {ov['GO']}/{no} | {ov['RAISE']}/{no} |")
    os.makedirs(os.path.join(HERE, "results"), exist_ok=True)
    open(os.path.join(HERE, "results", "e3_results.md"), "w").write("\n".join(md) + "\n")
    json.dump(dict(survival=surv, functional=func), open(os.path.join(HERE, "results", "e3_results.json"), "w"), indent=1)
    print("\n".join(md))


if __name__ == "__main__":
    main()
