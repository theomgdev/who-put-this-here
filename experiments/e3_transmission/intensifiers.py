"""Exploratory: do rules get stricter-sounding as they are retold?

Counts absolutist intensifiers in each note, per chain and generation. Added
after reading the chains (not pre-registered).
"""
import json
import os
import re

from chain import load_generation

HERE = os.path.dirname(os.path.abspath(__file__))
PAT = re.compile(r"\b(under (any|no) circumstances|no matter|whatsoever|in any situation|ever|at all times|"
                 r"of any (kind|type)|any kind|any type|any part|anywhere|every(one|body)?|always|exactly|"
                 r"mandatory|required for everyone|by any (route|means|method)|all)\b", re.I)


def main():
    out, md = {}, ["| chain | gen | notes with an intensifier | intensifiers per note |", "|---|---|---|---|"]
    for cond in ("attached", "stripped"):
        for g in range(5):
            texts = load_generation(cond, g)
            counts = [len(PAT.findall(t)) for t in texts.values()]
            # count only intensifiers on the rule itself: for attached notes, the first sentence/clause
            out[f"{cond}-{g}"] = dict(any=sum(c > 0 for c in counts) / len(counts), mean=sum(counts) / len(counts))
            md.append(f"| {cond} | {g} | {sum(c > 0 for c in counts)}/20 | {sum(counts) / 20:.2f} |")
    open(os.path.join(HERE, "results", "intensifiers.md"), "w").write("\n".join(md) + "\n")
    json.dump(out, open(os.path.join(HERE, "results", "intensifiers.json"), "w"), indent=1)
    print("\n".join(md))


if __name__ == "__main__":
    main()
