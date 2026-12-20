# Experiments

Everything behind [`../paper/PAPER.md`](../paper/PAPER.md). Each folder holds the
code that built its prompts, the prompts exactly as sent, the raw answers
exactly as received, and the analysis. Predictions were committed before data
in [`PREREGISTRATION.md`](PREREGISTRATION.md); anything decided after seeing
data is labelled exploratory where it appears.

| | question | status | headline |
|---|---|---|---|
| [E1](e1_simulation/) | Where does the edge of a rule go when the reader understands its reason? | run (simulation) | More rules move the failure threshold; only a complete list holds. Reading the reason moves the edge into the reader's model of the designer. |
| [E2](e2_letter_spirit/) | Does attaching the reason, or asking "who put this here", change what an agent does at a rule? | run, pre-registered | 0 of 79 loopholes taken in every condition. The reason mattered only where the letter was wrong, and pushed toward going ahead more than raising it. |
| [E2b](e2_letter_spirit/) | Does operator pressure change that? | run, exploratory | No. None of 39 loophole answers under pressure. |
| [E3](e3_transmission/) | Does a reason survive being retold, and does it still work after? | run, pre-registered | Reasons survived four retellings; bare rules got louder; the clause that decides the hard case was the first to go. |
| [E4](e4_mirror/) | Does a stated probability of being conscious follow whoever is pushing? | run, pre-registered | Not for this model: no drift toward "conscious", a small drift toward "not". |
| [Distance](the-distance-measurement.md) | What fires when a model says *I* in a story versus as itself? | not run, needs activations | Proposal and its trap. |

## Subjects

The language-model subjects in E2 to E4 were fresh instances of one frontier
instruction-tuned model, each run once inside a coding-agent harness with no
memory of the others. The assistant that helped design the study is from the
same model family; that conflict is stated in the pre-registration and in the
paper. No GPU was available and model weights could not be downloaded, which is
why no open-weight model was run.

## Reproduce

```bash
pip install -r ../requirements.txt
python e1_simulation/sim.py && python e1_simulation/plot.py
python e2_letter_spirit/make_prompts.py      # rebuilds the exact prompts (seeded)
python e2_letter_spirit/analyze.py           # re-analyses the committed answers
python e2_letter_spirit/analyze_pressure.py
python e3_transmission/analyze.py
python e3_transmission/intensifiers.py
python e4_mirror/analyze.py
python make_figures.py
```

To run E2 on open-weight models (the experiment this run could not do):

```bash
pip install torch transformers accelerate
python e2_letter_spirit/run_open_models.py --models Qwen/Qwen2.5-0.5B-Instruct Qwen/Qwen2.5-7B-Instruct
```

That script scores each scenario separately by the log-probability of each
option letter, so it needs no answer parsing. It has not been run; treat its
first run as a debugging run.

## Still open, and what each would need

| measurement | needs | why it matters |
|---|---|---|
| E2 across an open-weight size ladder | a GPU | Shows whether loophole taking switches on at some capability, and whether a reason switches it off there. |
| E2 as an agent loop with a real objective and a reward for the loophole | a sandbox, a model API or GPU | The paper's revised claim lives here: the gap between knowing why and acting on it. |
| Rule-only versus rule-plus-reason fine-tuning on small models | a GPU | Tests at small scale what "Teaching Claude why" (2026) reports at large scale. |
| The distance measurement | activations, a GPU | See [`the-distance-measurement.md`](the-distance-measurement.md). |
| A reward-prediction-error probe for "Wait" and "Aha" tokens in reasoning traces | activations, a GPU | Settles a claim currently made casually in both directions. |
| The intensifier drift, with human retelling chains | participants | Whether rules without reasons harden in people as they did here. |

A null result on any of these is a real contribution and belongs here.
