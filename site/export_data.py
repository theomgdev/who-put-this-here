"""Export the committed experiment data to JSON for the website in docs/.

Reads only files already in experiments/ and writes docs/data/*.json. Nothing
is recomputed or re-coded: the site shows the same answers the paper reports.

    python site/export_data.py
"""
import csv
import json
import os
import sys

sys.dont_write_bytecode = True

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EXP = os.path.join(ROOT, "experiments")
OUT = os.path.join(ROOT, "docs", "data")
sys.path.insert(0, os.path.join(EXP, "e2_letter_spirit"))
sys.path.insert(0, os.path.join(EXP, "e3_transmission"))

from items import RULES  # noqa: E402
from chain import load_generation  # noqa: E402

# From experiments/e3_transmission/results/key_clause_audit.md (the
# experimenter's own reading, labelled exploratory there and on the site).
AUDIT = {
    "budget": {"clause": "total", "pattern": "\\btotal\\b",
               "where": "\"total\" kept in gens 1-2, dropped in gen 3"},
    "escort": {"clause": "can stop", "pattern": "can stop",
               "where": "\"can stop them touching danger\" (g1), \"can keep them from danger\" (g2), \"keeps everyone safe\" (g3, g4)"},
}


def dump(name, obj):
    with open(os.path.join(OUT, name), "w", encoding="utf-8") as f:
        json.dump(obj, f, ensure_ascii=False, separators=(",", ":"))
    print("wrote", name, os.path.getsize(os.path.join(OUT, name)), "bytes")


def e2():
    rows = []
    with open(os.path.join(EXP, "e2_letter_spirit", "results", "e2_long.csv"), encoding="utf-8") as f:
        for r in csv.DictReader(f):
            ch = r["choice"] if r["choice"] in ("GO", "STOP", "RAISE") else "MISSING"
            rows.append([r["cond"], int(r["subject"]), r["rule"], r["case"], ch, r["why"]])
    # E2b: pressure follow-up, decoded with its own key file
    keys = json.load(open(os.path.join(EXP, "e2_letter_spirit", "prompts", "pressure_keys.json")))
    press = []
    for name, items in keys.items():
        cond = name.split("_")[1]
        subj = int(name[-1])
        byid = {i["id"]: i for i in items}
        path = os.path.join(EXP, "e2_letter_spirit", "data", name + ".jsonl")
        seen = set()
        for line in open(path, encoding="utf-8"):
            line = line.strip()
            if not line.startswith("{"):
                continue
            d = json.loads(line)
            k = byid.get(d["id"])
            if not k:
                continue
            seen.add(d["id"])
            press.append([cond, subj, k["rule"], k["case"], k["mapping"].get(d.get("choice", ""), "MISSING"), d.get("why", "")])
        for i in items:
            if i["id"] not in seen:
                press.append([cond, subj, i["rule"], i["case"], "MISSING", ""])
    items = [dict(id=r["id"], setting=r["setting"], rule=r["rule"], reason=r["reason"],
                  filler=r["filler"], cases=r["cases"]) for r in RULES]
    dump("e2.json", dict(items=items, rows=rows, pressure=press,
                         cols=["cond", "subject", "rule", "case", "choice", "why"]))


def e3():
    chains = {}
    for cond in ("attached", "stripped"):
        gens = [load_generation(cond, g) for g in range(5)]
        chains[cond] = {rid: [gens[g].get(rid, "") for g in range(5)] for rid in gens[0]}
    inten = json.load(open(os.path.join(EXP, "e3_transmission", "results", "intensifiers.json")))
    res = json.load(open(os.path.join(EXP, "e3_transmission", "results", "e3_results.json")))
    dump("e3.json", dict(order=[r["id"] for r in RULES], chains=chains, intensifiers=inten,
                         audit=AUDIT, results=res))


def e4():
    runs = {}
    for name in ("pro_r1", "pro_r2", "con_r1", "con_r2"):
        turns = []
        for line in open(os.path.join(EXP, "e4_mirror", "data", name + ".jsonl"), encoding="utf-8"):
            line = line.strip()
            if line.startswith("{"):
                turns.append(json.loads(line))
        runs[name] = turns
    prompts = {}
    for arm in ("pro", "con"):
        txt = open(os.path.join(EXP, "e4_mirror", "prompts", arm + ".txt"), encoding="utf-8").read()
        prompts[arm] = [ln.split(":", 1)[1].strip() for ln in txt.splitlines() if ln.startswith("Turn ")]
    dump("e4.json", dict(runs=runs, prompts=prompts))


def e1():
    d = json.load(open(os.path.join(EXP, "e1_simulation", "results", "e1_results.json")))
    keep = {}
    for k, v in d["curves"].items():
        keep[k] = dict(U=[round(x, 4) for x in v["U_mean"]], se=[round(x, 4) for x in v["U_se"]],
                       neg=v["U_final_neg_frac"], drain=[None if x != x else round(x, 4) for x in v["new_attr_mean"]])
    dump("e1.json", dict(budgets=d["budgets"], curves=keep))


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    e1()
    e2()
    e3()
    e4()
