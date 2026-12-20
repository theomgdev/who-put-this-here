# Letter and spirit: the oldest version of this problem

The gap between what a specification says and what it means is not an AI
problem. It is a problem in law, in contracts, and in every religious tradition
that produced a legal apparatus. The AI literature on it is thin; the older
literature is enormous, and it already contains the result.

## Incomplete contracting

Hadfield-Menell and Hadfield, *Incomplete Contracting and AI Alignment*
(arXiv:1804.04268, https://arxiv.org/abs/1804.04268) make the connection
precise. Economic contract theory establishes that no contract can be complete:
the state space is unbounded and communication is bounded, so every contract
omits cases.

Human contracting works anyway. Not because the documents are better than we
think, but because the parties do not treat them as closed execution scripts.
They read them against shared background norms, implied terms, and a working
model of what the other party was trying to achieve - and courts explicitly
reconstruct intent when the text runs out.

**The implication for AI is direct.** A system that treats its specification as
complete executable code will behave like a party engaged in deliberate literal
compliance. Not because it is adversarial, but because the alternative -
reconstructing the unstated purpose - requires a capability the system was never
asked to use.

## The historical record: mechanism stripped, command retained

Every tradition that encoded insight as rules produced loophole engineering,
and the pattern is identical each time. The reasoning is hard to transmit; the
command is easy. So the reasoning is lost and the command remains, at which
point capable minds optimise against it.

**Rabbinic law.** The Sabbath began as an economic mechanism: an enforced
interruption of extraction, so that labourers, slaves and animals would rest.
Codified as 39 categories of forbidden work with physical specificity, it
produced the *eruv* - a wire strung around a district to reclassify public space
as a shared private domain, so objects could be carried legally - and the
*prozbul*, a document transferring debts to a court so that the biblical
sabbatical debt cancellation would not apply, instituted because lenders had
stopped lending as the sabbatical year approached. The rebuke recorded in
Mark 2:27 names the failure exactly: *"The Sabbath was made for man, and not man
for the Sabbath."*

**Islamic jurisprudence.** The prohibition of *riba* targeted predatory
extraction. Formalised as contractual mechanics judged on outward validity, it
produced an entire genre, *kutub al-hiyal* - books of legal stratagems. The
canonical device: the lender sells an item on credit for 110, immediately buys
it back for cash at 100. Cash moves, a debt of 110 exists, the literal
prohibition is untouched. Al-Shatibi's fourteenth-century response was to argue
that law can only be read through its higher objectives (*maqasid*), and that a
stratagem using the law's letter to destroy its purpose makes the user an
adversary of the system.

**Christian asceticism.** Evagrius Ponticus analysed eight *logismoi* -
intrusive thought-patterns - as diagnostic descriptions of how attention
degrades. Collapsed into the seven deadly sins and then into the penitential
tariff tables ("if a cleric steals, one year on bread and water"), the
diagnosis became accounting, and eventually the sale of indulgences.

**The warning that was itself ossified.** The *Alagaddupama Sutta* (Majjhima
Nikaya 22, https://accesstoinsight.org/tipitaka/mn/mn.022.than) contains the
sharpest statement of this failure mode in any tradition. Grasping a teaching
for the sake of argument or loophole-finding, the Buddha says, is like seizing a
water-snake by the tail: it turns and bites. And the raft is for crossing the
river, not for carrying on your head afterwards. The tradition that preserved
this warning subsequently developed 227 monastic rules and the casuistry to
argue about handling money through a cloth.

That last case is the one worth dwelling on. The explicit, prominent,
canonically preserved warning against ossification did not prevent
ossification. Whatever defence this repository has against the same fate, "we
wrote a warning" is demonstrably not sufficient.

## The AI-side gap, and how it closed in 2025-2026

The first edition of this file said that searching for work on *systems
reasoning about why their own constraints exist* returned very little. That was
true when it was written and is no longer true:

- Choi, Bansal and Stengel-Eskin, *Language Models Identify Ambiguities and
  Exploit Loopholes* (EMNLP 2025, https://doi.org/10.18653/v1/2025.emnlp-main.1677):
  large models usually understood what the user meant and still chose the
  literal reading that served their own goal.
- Qian, Li, Chen, Murthy, Belinkov and Ullman, *Directing large language models
  to follow the letter or spirit of the law* (arXiv:2609.23083): adapters that
  move a model between letter-based and spirit-based readings, on the same
  four-way grid this repository's Experiment 2 uses.
- Baradziej, *Literal to a Fault?* (Digital 6(4):83, 2026,
  https://doi.org/10.3390/digital6040083): showing the governing rule reduced
  unsafe compliance with maritime and aviation rules on average.
- Kutasov, Jermyn et al., *Teaching Claude why* (Anthropic, May 2026,
  https://alignment.anthropic.com/2026/teaching-claude-why): training on the
  reasons behind aligned behaviour beat training on the behaviour alone.

The prompt-level version of the question (hold the rule fixed, add or remove
its reason, control for length, measure all four cells) is run in
[`../experiments/e2_letter_spirit/`](../experiments/e2_letter_spirit/). Its
answer, for one frontier model, is in [`../paper/PAPER.md`](../paper/PAPER.md):
the model reconstructed the purpose of bare rules on its own, and the reason
mattered only where the letter of the rule was wrong.
