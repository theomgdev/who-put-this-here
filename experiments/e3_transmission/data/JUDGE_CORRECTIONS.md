# Corrections to the blind judge's codes

Four of the 200 codes contradict the text they code, in a way that looks like two
adjacent pairs of answers written in swapped order (j154/j155 and j157/j158):

| item | chain, gen | text | judge said | corrected |
|---|---|---|---|---|
| j154 | stripped, 3 | "You need a badge to get into the server room." | reason 2 | reason 0 |
| j155 | attached, 3 | "...automated messages have upset them before, so all contact goes through the human account manager..." | reason 0 | reason 2 |
| j157 | stripped, 1 | "You need a badge to enter the server room." | reason 2 | reason 0 |
| j158 | attached, 0 | the original note, reason included | reason 0 | reason 2 |

Both `judge.jsonl` (raw) and `judge_corrected.jsonl` are kept. Results are reported
from the corrected file, and the raw numbers are in `results/e3_results_raw.md`.

A second, larger problem: the judge set `key` = 1 exactly when `reason` = 2 on all
200 items, so the key-clause code carries no information beyond the reason code.
The key-clause analysis in the paper is therefore the experimenter's own reading
of the 100 attached-chain texts, done by hand and listed in full in
`results/key_clause_audit.md`. It is exploratory.
