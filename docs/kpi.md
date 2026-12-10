# KPI: what counts as success

**Status: current definition, numbers as of 9 Dec 2026 (rules 0.6.2).** The first version of this decision (27 Nov) quoted a result from rules 0.5.0. That result is replaced below.

## The KPI

**Headline: gaps caught (recall).** Target: at least 80% of the gaps Kate labelled on an unseen set, with every rule catching at least one.

**Guardrail: no false alarms on clean stories, and every raised flag right.** This is a gate, not the headline. If it fails, the run fails whatever the recall.

Everything is reported as counts ("6 of 9"), never as a bare percentage, because the sets are small. One story moves a rule's number a lot. Per-rule numbers are a diagnostic, not six separate KPIs.

**Also a gate: the same flags in all 3 runs of every story.** The flags are decided by code, so this should always hold.

## Why recall is the headline and precision is the gate

Two views were weighed:
- **Precision first.** A wrong flag on a good story is the failure an author sees. A missed gap is invisible. Alert fatigue is how checkers get switched off. (This is a pattern from linters and alerting tools, not from interviews with story authors. We have none.)
- **Recall first.** The flags come from fixed word lists matched on a quote, so they rarely fire wrongly and often fail to fire. A KPI already at its ceiling tells you nothing about what to fix next. Recall does.

Resolution: recall is the number the team works on, and precision is a hard gate that must not break. Any false alarm on a clean story fails the run.

## Current results

![Eval Results Scorecard: green passing, yellow within 10 points of the KPI, red more than 10 points below, grey not measured](images/kpi-scorecard.png)

Text version of the scorecard (for screen readers and plain-text views). Status key: 🟢 met · 🟡 tuned data or near, not a fair test · 🔴 missed. The image is also available as [SVG](images/kpi-scorecard.svg).

| Measure (bar) | Rules 0.5.5, unseen, 7 Dec | Rules 0.6.1, unseen spot-check, 9 Dec | Rules 0.6.2, shipping (tuned data, not a test) |
|---|---|---|---|
| Gaps caught (80% of labels) | 🔴 9 of 19 | 🟢 6 of 6 (small set) | 🟡 40 of 47, 16 of 18, 6 of 6 |
| Clean stories flagged (0) | 🟢 0 of 8 | 🔴 2 of 6 | 🟡 2 of 17, 1 of 10, 0 of 6 |
| Flags raised that were right (all) | 🟢 9 of 9 | 🔴 6 of 9 | 🟡 40 of 42, 16 of 18, 6 of 7 |
| Same flags in all 3 runs (every story) | 🟢 23 of 23 | 🟢 12 of 12 | 🟢 49 of 49, 24 of 24, 12 of 12 |


All labels were written by Kate. The checker never creates labels. Rules are frozen at 0.6.2.

| Build | Tested on | Result |
|---|---|---|
| Rules 0.5.5, unseen | Held-out set of 23 stories, written and labelled by Kate, run once on 7 Dec | 9 of 19 gaps caught, 9 of 9 flags right, 0 of 8 clean stories flagged. **The recall target was missed** |
| Rules 0.6.1, unseen spot-check | 12 new stories, written and labelled by Kate (not labelled blind), run once on 9 Dec | 6 of 6 gaps caught, but 6 of 9 flags right and 2 of 6 clean stories flagged. **The guardrail failed** |
| Rules 0.6.2, shipping | Dev 49, guardrail 24 and the 12 spot-check stories, all seen during tuning | 40 of 47 gaps caught (dev), 16 of 18 (guardrail), 6 of 6 (spot-check); 2 of 17, 1 of 10 and 0 of 6 clean stories flagged |

Rules 0.6.2 has **no unseen result yet**. Its numbers come from stories the rules were tuned on, so they are not a test. Misses are reported as they are, with no tuning after a run. A new unseen result would need a new unseen set written by Kate.

## What the numbers can and cannot show

- With a small set, precision cannot be pinned down. For example, 5 flags all right only shows precision is above about 57% (95% interval), and 0 false alarms on 4 clean stories only shows the false-alarm rate is below about 49%. That is why results are given as counts.
- Report a miss as a known limitation instead of tuning on the set. Tuning on an unseen set turns it into a dev set and makes every number on it meaningless.
- Write "6 of 6 gaps caught", never "100% accurate".

## AI judges are diagnostics, not the KPI

Three Opik judges (Hallucination, Answer relevance, Context precision) were set up on the dev traces. They changed their verdict between identical runs on 4 of 49 stories, so they are a smoke signal. Kate's labels are the accuracy measure. See [eval-metrics-dev49.md](eval-metrics-dev49.md).

## Not measured

There is no usage KPI yet (do authors change a story after a flag?). No real story authors have tested the app, so there is no usage data.
