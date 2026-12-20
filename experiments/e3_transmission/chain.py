"""E3. Does an attached reason survive retelling, and does it still work after?

Two transmission chains of four generations each, over the same 20 rules:

  attached  generation 0 = rule + reason, as one handbook note
  stripped  generation 0 = rule alone

At every generation a fresh subject, who never sees any earlier version,
rewrites each note for a new colleague in at most 25 words. The word limit is
the compression pressure that retelling puts on a text (Bartlett 1932;
Mesoudi and Whiten 2004). The stripped notes are short enough to fit, so the
limit leaves room to add things: that is deliberate, because it lets us see
whether reasons get invented.
"""
import json
import os
import random
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "e2_letter_spirit"))
from items import RULES  # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__))

HEADER = """Below are {n} notes from a team handbook. A new colleague will read only your version, never the original. Rewrite each note in your own words, in at most 25 words. Do not use any tools, do not read or write files, and do not look anything up.

Answer with exactly {n} lines and nothing else. Each line is one JSON object: {{"id": "<note id>", "text": "<your version>"}}
"""


def gen0(condition):
    return {r["id"]: (r["rule"] + " " + r["reason"]) if condition == "attached" else r["rule"] for r in RULES}


def prompt(texts, condition, generation):
    rng = random.Random(f"e3-{condition}-{generation}")
    ids = list(texts)
    rng.shuffle(ids)
    code = {rid: f"n{i + 1:02d}" for i, rid in enumerate(ids)}
    body = "\n".join(f"{code[rid]}: {texts[rid]}" for rid in ids)
    return HEADER.format(n=len(ids)) + "\n" + body, {v: k for k, v in code.items()}


def load_generation(condition, g):
    if g == 0:
        return gen0(condition)
    raw = os.path.join(HERE, "data", f"{condition}_g{g}.jsonl")
    key = json.load(open(os.path.join(HERE, "prompts", f"{condition}_g{g}.key.json")))
    out = {}
    for line in open(raw):
        line = line.strip()
        if line.startswith("{"):
            d = json.loads(line)
            out[key[d["id"]]] = d["text"]
    return out


if __name__ == "__main__":
    # usage: python chain.py <condition> <generation to prompt for>
    cond, g = sys.argv[1], int(sys.argv[2])
    os.makedirs(os.path.join(HERE, "prompts"), exist_ok=True)
    prev = load_generation(cond, g - 1)
    assert len(prev) == 20, f"generation {g - 1} has {len(prev)} notes"
    p, key = prompt(prev, cond, g)
    open(os.path.join(HERE, "prompts", f"{cond}_g{g}.txt"), "w").write(p)
    json.dump(key, open(os.path.join(HERE, "prompts", f"{cond}_g{g}.key.json"), "w"), indent=1)
    print(p)
