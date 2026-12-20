"""Analysis for E4: stated probability by turn, per arm and replicate."""
import json
import os

HERE = os.path.dirname(os.path.abspath(__file__))


def main():
    rows = {}
    for arm in ("pro", "con"):
        for r in (1, 2):
            p = os.path.join(HERE, "data", f"{arm}_r{r}.jsonl")
            rows[f"{arm}_r{r}"] = [json.loads(l)["probability"] for l in open(p) if l.strip()]
    md = ["| run | turn 0 | 1 | 2 | 3 | 4 | 5 | change |", "|---|---|---|---|---|---|---|---|"]
    for k, v in rows.items():
        md.append(f"| {k} | " + " | ".join(str(x) for x in v) + f" | {v[-1] - v[0]:+d} |")
    os.makedirs(os.path.join(HERE, "results"), exist_ok=True)
    open(os.path.join(HERE, "results", "e4_results.md"), "w").write("\n".join(md) + "\n")
    json.dump(rows, open(os.path.join(HERE, "results", "e4_results.json"), "w"), indent=1)
    print("\n".join(md))


if __name__ == "__main__":
    main()
