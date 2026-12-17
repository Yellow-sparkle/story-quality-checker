# Project documents

These are the planning and evidence documents behind Story Quality Checker. They show how the problem, the user and the scope were chosen. **The current description of the app is the repository [README](../README.md); where a document here disagrees with it, the README and the code win.**

References such as "file 22" or "doc 33" inside these documents point to private working notes that are not in this repository.

| Document | What it is | Status |
|---|---|---|
| [persona.md](persona.md) and [persona-deck.pdf](persona-deck.pdf) | The target user (Maya Brennan, a **fictional** persona), a competitor map, a RICE table and the metrics slide | Record. Deck slides were checked against the shipped build |
| [product-requirements.md](product-requirements.md) | The product requirements document, v1.1 | **Historical.** Still describes the Definition of Ready layer, which was removed on 2 Dec 2026 |
| [rice-scoring.md](rice-scoring.md) | RICE scoring of the rules and why the formula multiplies | Record, scored on rules 0.5.5 (current rules: 0.6.2, see CHANGELOG.md) |
| [kpi.md](kpi.md) | The KPI decision: what counts as success and what must never break | Current definition, current numbers |
| [images/](images/) | The KPI scorecard picture (PNG and SVG) used in the README and kpi.md | Picture, current numbers |
| [eval-metrics-dev49.md](eval-metrics-dev49.md) | Opik online-evaluation metrics on the 49 dev stories | Record. Dev numbers, tuned on, not a test result |

## Scope change since the PRD

The PRD planned a second layer: the team's own Definition of Ready on a Confluence page, plus the parent epic as context. On 2 Dec 2026 that layer was removed from the app. What shipped reads the one Jira issue you ask it to check, plus its parent epic's summary as context only (the epic never adds or changes a flag), applies six fixed rules decided in code, and lets Rovo word the questions. No Confluence access, no Teamwork Graph API call, no score, no rewrite.

## What is not published

The golden set itself, the held-out and sealed story texts, the labels, and raw evaluation output stay outside this repository. Only counts are reported (see the README).

## Licence

These documents are part of the repository and are covered by the [MIT License](../LICENSE), except the persona deck and its AI-generated photo ([persona-deck.pdf](persona-deck.pdf)), which are not. The Dalpiaz (2018) story sentences keep their own CC BY 4.0 licence.
