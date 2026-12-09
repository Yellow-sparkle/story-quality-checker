# RICE scoring of features

**Status: record, written 28 to 30 Nov 2026 for rules 0.5.5.** The shipped rules are 0.6.2; the scoring was not redone. Two features in the table, the Definition of Ready layer and its place in the plan, were later removed (see the [docs README](README.md)). Per-story results are left out on purpose: only counts are shown.

## Scoring system

| Factor | Scale |
|---|---|
| Reach | 1 to 10: how many of the target users the feature touches, and how often. Target users are BAs and product owners who write stories and run the check. QA engineers and developers benefit downstream |
| Impact | 1 = small, 10 = significant |
| Confidence | 1 = high-risk, 10 = completely safe |
| Ease | 1 = challenging, 10 = super simple (higher is easier) |
| Score | **Reach × Impact × (Confidence/10) × (Ease/10)**, maximum 100 |

## RICE table

Sorted by score. (M) = based on measured results, (J) = judgement.

| Rank | Feature | Reach | Impact | Confidence | Ease | Score |
|---|---|---|---|---|---|---|
| 1 | AC-MISSING | 9 (J) | 9 (M) | 8 (M) | 9 (J) | **58.3** |
| 2 | VAGUE-WORD | 7 (J) | 5 (M) | 8 (M) | 9 (J) | **25.2** |
| 3 (tie) | AC-UNTESTABLE | 9 (J) | 6 (M) | 5 (M) | 9 (J) | **24.3** |
| 3 (tie) | GOAL-MISSING | 6 (J) | 5 (M) | 9 (M) | 9 (J) | **24.3** |
| 5 | EDGE-ACCESS | 6 (J) | 7 (M) | 7 (M) | 8 (J) | **23.5** |
| 6 | EDGE-STATE | 6 (J) | 8 (M) | 4 (M) | 8 (J) | **15.4** |
| 7 | Edit-and-confirm comment (rovo:action) | 5 (J) | 7 (J) | 6 (J) | 6 (J) | **12.6** |
| 8 | Definition of Ready layer (Confluence), **later removed** | 7 (J) | 8 (J) | 4 (J) | 3 (J) | **6.7** |

Reading the table:
- The comment action stays in the product regardless of rank, because it is the rovo:action that makes the agent useful beyond a single reply.
- The two EDGE rules are the bottom two built rules. That fits the plan to drop edge triggers first if time ran short.
- Ease is judgement for every feature. The measured evidence sits in Impact and Confidence.
- The measured inputs come from the dev set the rules were tuned on, so they overstate how the rules do on new stories.

## Why the formula multiplies instead of dividing

The first version of the table divided by Effort, as on the original slide. Because Effort ran 10 = super simple, dividing rewarded the hardest features, so the Definition of Ready layer ranked first. Two agents then argued both sides and agreed on multiplying by Ease:

- Dividing by an Effort scale where 10 means "easiest" rewards the hardest work. That alone put the DoR layer first.
- Dividing by (11 − Ease) gives the same ranking as multiplying, but lets one judged number outweigh the measured Impact and Confidence.
- Multiplying keeps the scale as it is, keeps the ranking, and caps scores at 100.

Superseded ranking, for comparison only: DoR layer first (74.7), then AC-MISSING (72.0), EDGE-ACCESS (36.8), comment action (35.0), VAGUE-WORD (31.1), AC-UNTESTABLE and GOAL-MISSING (30.0 each), EDGE-STATE last (24.0).

## Where the measured numbers come from

Dev set, 49 stories, rules 0.5.5, after relabelling two stories:

| Rule | Gaps caught | Flags right | Same flags in all 3 runs |
|---|---|---|---|
| AC-MISSING | 6 of 6 | 6 of 6 | yes |
| AC-UNTESTABLE | 7 of 10 | 7 of 7 | yes |
| GOAL-MISSING | 6 of 7 | 6 of 6 | yes |
| EDGE-ACCESS | 6 of 7 | 6 of 7 | yes |
| EDGE-STATE | 9 of 9 | 9 of 11 | yes |
| VAGUE-WORD | 6 of 8 | 6 of 6 | yes |

An earlier unseen run on rules 0.5.0 (12 stories, 1 or 2 gaps per rule) showed the weak spots that Confidence reflects: AC-UNTESTABLE and EDGE-STATE missed all their unseen cases. Current unseen results are in [kpi.md](kpi.md) and the README.

Caveats:
- Dev numbers come from stories the rules were tuned on. They are not a test.
- Each rule has very few examples, so one story moves a rule's number a lot.

## How each score was set

**Impact** = how serious the gap is if it slips through (judgement, from the Reddit pains and the persona) × the measured dev catch rate, rounded.

| Rule | Severity (J) | Dev catch rate (M) | Impact |
|---|---|---|---|
| AC-MISSING | 9: no AC means QA has nothing to test against | 6/6 = 1.00 | 9 |
| AC-UNTESTABLE | 9: top pain in the research, causes bounced tickets | 7/10 = 0.70 | 6 |
| GOAL-MISSING | 6: matters for prioritization, less for QA and devs | 6/7 = 0.86 | 5 |
| EDGE-ACCESS | 8: missed roles and permissions become bugs after release | 6/7 = 0.86 | 7 |
| EDGE-STATE | 8: missed state changes become bugs after release | 9/9 = 1.00 | 8 |
| VAGUE-WORD | 6: dev and QA read the AC differently, usually caught in refinement | 6/8 = 0.75 | 5 |

**Confidence** starts from dev precision and the early unseen result, then is adjusted for how well the rule is likely to hold on new stories.

| Rule | Confidence | Why |
|---|---|---|
| GOAL-MISSING | 9 | No false alarms. A simple syntax check that generalizes well |
| AC-MISSING | 8 | No false alarms. Lowered because one unseen story with weak but real AC was missed |
| VAGUE-WORD | 8 | No false alarms. A fixed list misses wordings not on it |
| EDGE-ACCESS | 7 | One known false alarm on a clean story |
| AC-UNTESTABLE | 5 | No false alarms, but a fixed phrase list can't cover every untestable wording |
| EDGE-STATE | 4 | The most false alarms on dev, and no unseen catches in the early run |

For the two features not yet built when this was scored (judgement only): the Definition of Ready layer got Impact 8, Confidence 4 and Ease 3, because nothing was built or measured and Confluence page formats vary by team. The comment action got Impact 7, Confidence 6, Ease 6, because a rovo:action is a standard Forge pattern, but the edit-and-confirm step must never post without confirmation.

**Reach (judgement).** BAs and product owners see every check on every run, so Reach reflects how often the gap shows up in real stories and how many people downstream feel it. Evidence is the number of Reddit threads per pain (about 45 threads in total, see the persona deck).

| Feature | Reach | Why |
|---|---|---|
| AC-MISSING, AC-UNTESTABLE | 9 | Applies to every story. QA and devs depend on the AC |
| VAGUE-WORD | 7 | Common in stories; dev and QA disagree on meaning |
| Definition of Ready layer | 7 | Every story, but only for teams with a DoR page |
| GOAL-MISSING | 6 | Mostly matters to the BA and PO |
| EDGE-ACCESS, EDGE-STATE | 6 | Only fires on stories with access or state words |
| Comment action | 5 | Only used when the author opts items in |

**Ease (judgement).** Remaining work before the demo, not work already done. Built and tested rules: 9, EDGE rules 8 (their word lists need the most care), comment action 6, DoR layer 3.

## Eval scorecard on 15 Rovo test stories (rules 0.5.5, dev stories, not a test)

Counted per rule per story, against Kate's labels. These 15 stories were used to tune the rules, so the 100% recall says nothing about new stories.

| Check | Labeled | Flagged | Right | False alarms | Missed |
|---|---|---|---|---|---|
| AC-MISSING | 3 | 3 | 3 | 0 | 0 |
| AC-UNTESTABLE | 3 | 3 | 3 | 0 | 0 |
| GOAL-MISSING | 3 | 3 | 3 | 0 | 0 |
| EDGE-ACCESS | 3 | 3 | 3 | 0 | 0 |
| EDGE-STATE | 2 | 4 | 2 | 2 | 0 |
| VAGUE-WORD | 3 | 3 | 3 | 0 | 0 |
| **All rules** | **17** | **19** | **17** | **2** | **0** |

Flags were identical in all 3 runs for 15 of 15 stories, both in the action and in the Rovo chat. In 45 Rovo chats, Rovo added no flag of its own. EDGE-STATE has the lowest Confidence in the RICE table and the only false alarms here, so the two agree it is the weakest rule.
