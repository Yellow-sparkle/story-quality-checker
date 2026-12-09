# Story Quality Checker: Opik metrics, dev set, rules 0.5.5

Date: 2026-12-01. Opik project: SQC judge eval rules-0.5.0 (private workspace, link not published)

Scope: 49 dev stories, 3 runs each = 147 traces.
Held-out and sealed stories were not used. Rules, labels and sealed rows unchanged.
These are dev numbers on stories the rules were tuned on. They are not a test result.
Trace input = story text, output = numbered flags with rule name and quote, context = story + AC (every quote appears verbatim in the context, 0 failures).
The output text is built from the action response, not a Rovo transcript.

## Checker vs Kate's labels (computed locally from the same traces)
Micro precision 40/43 (93%), recall 40/47 (85%).
15 of 17 "none" stories got no flags. 3 false alarms: one EDGE-ACCESS and two EDGE-STATE.

| Rule | Flagged | Precision | Recall | Misses / false alarms |
|---|---|---|---|---|
| AC-MISSING | 6 | 6/6 | 6/6 | |
| AC-UNTESTABLE | 7 | 7/7 | 7/10 | 3 missed |
| GOAL-MISSING | 6 | 6/6 | 6/7 | 1 missed |
| EDGE-ACCESS | 7 | 6/7 | 6/7 | 1 false alarm; 1 missed |
| EDGE-STATE | 11 | 9/11 | 9/9 | 2 false alarms |
| VAGUE-WORD | 6 | 6/6 | 6/8 | 2 missed |

## Stability across 3 runs
Flags identical in all 3 runs for 49 of 49 stories (rule-based, deterministic).

## Opik online rules (all 147 traces scored, 100% sampling)
| Rule | Type | Mean |
|---|---|---|
| json_valid | python | 1.00 |
| rule_label_valid | python | 1.00 |
| Context Precision | LLM judge (Sonnet 5.5) | 0.973 (4 of 147 scored 0) |
| Answer relevance | LLM judge (Sonnet 5.5) | 0.891 (16 of 147 scored 0) |
| Hallucination | LLM judge (Sonnet 5.5), inverted: 1 = found | 0.116 (17 of 147 flagged) |

Judge zeros cluster on a handful of dev stories (story IDs left out here).
Judge consistency: the checker output is identical across runs, yet the judge changed its verdict between runs on 4 of 49 stories
(one hallucination, two relevance, one context-precision verdict). That is judge noise, not checker variation.

## Caveats
- Judges were built for chat/RAG. Treat them as a smoke signal. Rule labels and Kate's labels are the real accuracy measure.
- Label scores (label_match, false_alarm, missed_gap, stable_3_runs) are on only the first 25 traces (the first 12 stories) in Opik. The remaining 122 are not yet sent.
- The project also holds one older note trace without scores, so the project shows 148 traces.
