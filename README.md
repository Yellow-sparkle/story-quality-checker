# Story Quality Checker

**Status**

Rovo check: 45 of 45 test chats matched the expected flags.
Open: merge PR 5 and grade the Rovo questions.

A Rovo agent for Jira, built on Atlassian Forge, that reviews a user story before refinement and flags what is missing. Each flag quotes the exact sentence and names the rule behind it. At most five flags are shown. The checker never rewrites the story: the author decides what to change.

> The checker asks the awkward questions, so you don't have to.

Built for Atlassian Codegeist 2026, category Apps for Software Teams.

## What it checks (layer 1, rules 0.5.0)

| Rule | Fires when | Source |
| --- | --- | --- |
| AC-MISSING | The story has no acceptance criteria (no AC field, no "Acceptance criteria" section, no Given/When/Then lines). | INVEST "Testable" |
| AC-UNTESTABLE | An AC line contains a phrase from a fixed list with no observable outcome, such as "works as expected", "handled properly" or "looks good". | INVEST "Testable" |
| GOAL-MISSING | There is no "so that ..." clause. | QUS "well-formed"; Connextra template |
| EDGE-ACCESS | An access word (only, admin, approve, edit, delete, view, access, cannot, can't, permission, restricted) is in the "I want" clause, and no AC line names the story's role, a restriction word (only, cannot, can't, never) and the access verb together. | Own rule |
| EDGE-STATE | A state word (cancel, approve, publish, complete, ...) is in the "I want" clause, and the AC mention neither the reverse step nor items already in progress. Also fires when an AC line defines a quoted "Not ...", "Non-...", "Un...", "Other", "All except" or "Everything but" option as "only" a list of states, and asks which states belong to neither filter ("All except" and "Everything but" also fire on "except" and a list). A state word right after "by" ("filter by status") does not count. | Own rule |
| VAGUE-WORD | A listed vague word (fast, easy, intuitive, flexible, properly, correctly, ...) is in the "I want" clause or an AC line, with no number and unit in the same clause. Numbers elsewhere in the AC do not cancel it. | QUS "unambiguous" |

## Team Definition of Ready (layer 2)

If your team keeps its Definition of Ready (DoR) on a Confluence page with the label `story-dor`, the checker reads it as the person running the check and checks the story against it. Setup is one step: create the page and add the label. A sample page and the full line mapping are in [docs/sample-dor-page.md](docs/sample-dor-page.md).

- Each list item on the page is one numbered line. Six kinds of line are checked in code, matched by keywords on the line: story points set, a parent epic, a component, no "TBD" / "TODO" / "to be agreed", a "so that", and acceptance criteria. Any other line is listed as "Not checked automatically", so nothing is guessed.
- Each DoR flag cites "Team DoR, line N". One flag per phrase: when a layer 1 flag already covers the line (GOAL-MISSING for "so that", AC-MISSING for acceptance criteria or a "TBD" placeholder), that flag gets "also Team DoR, line N" instead of a second flag.
- DoR flags rank after GOAL-MISSING and before EDGE-ACCESS, inside the same cap of five.
- The reply always says which page drove the flags ("Using DoR: <page title>"). With two labeled pages, the most recently edited one is used and the reply says so.
- No page, a page you can't open, a page with no list items, or a Confluence error: the reply says "No DoR found, using universal checks." and the flags are exactly the rules 0.5.5 flags. `scripts/dor-equality.js` checks this against the frozen commit c7d4c66.
- The parent epic's summary and description are read too, only to make the clarifying questions more specific. They never raise a flag.

Words in the "so that" clause are not checked, because that clause states the benefit, which is not built or tested.

Every rule is decided in code, so the same story gets the same flags in the same order on every run. Flags are ranked in a fixed order (AC-MISSING, AC-UNTESTABLE, GOAL-MISSING, EDGE-ACCESS, EDGE-STATE, VAGUE-WORD) and capped at five; the rest fold under "N more, lower priority". There is no score, grade or story generation.

Rovo's language model does two things only: it presents the flags in the order the code returned them, and it words one clarifying question per flag.

## How we measured it

**Dev set (49 stories, 3 runs each, rules 0.5.5).** Labels were written by Kate, not by the checker.

| Measure | Result |
|---|---|
| Precision (flags that were right) | 93% (40 of 43) |
| Recall (gaps found) | 85% (40 of 47) |
| Stable flags across 3 runs | 49 of 49 stories |
| Clean stories with no flags | 15 of 17 |
| False alarms | SQC-05, SQC-40, SQC-59 |

Per rule (precision / recall):

| Rule | Precision | Recall |
|---|---|---|
| AC-MISSING | 6/6 | 6/6 |
| AC-UNTESTABLE | 7/7 | 7/10 |
| GOAL-MISSING | 6/6 | 6/7 |
| EDGE-ACCESS | 6/7 | 6/7 |
| EDGE-STATE | 9/11 | 9/9 |
| VAGUE-WORD | 6/6 | 6/8 |

**Opik online evaluation (all 147 traces, judge model Claude Sonnet 5.5):**
- json_valid: 1.00
- rule_label_valid: 1.00
- Context Precision: 0.97
- Answer relevance: 0.89
- Hallucination: flagged 17 of 147 traces

The AI judges changed their verdict on 4 stories between identical runs, so treat them as a smoke signal, not as accuracy.

**Unseen held-out test:** not run yet. It will be reported separately once the sealed stories are labeled.

## How it fits together

```
Rovo chat (on a Jira issue)
   -> rovo:agent "Story Quality Checker"
      -> action "check-story" (Forge function, src/index.js)
           -> Jira REST, as the user: issue summary, description, "Acceptance criteria" field
           -> src/checker: parse -> rules -> quote check -> rank -> cap at 5
      <- flags: rule, quote, location, source, why it matters, suggestion
   -> agent shows the flags, asks one question per flag, and the author decides
   -> action "record-decision" (Forge function, src/decisions.js)
           -> saves the author's answer per flag in app storage:
              "I'll fix it", "I need input" or "Not an issue"
```

| Path | What it is |
| --- | --- |
| `manifest.yml` | Forge manifest: `rovo:agent`, two `action`s, `function`, scopes `read:jira-work`, `storage:app`, `search:confluence` and `read:page:confluence` (all read only, apart from app storage) |
| `src/index.js` | The check-story action handler. Reads the issue with `asUser()`, never writes to Jira. |
| `src/decisions.js` | The record-decision action handler. Saves the author's answer to one flag in Forge storage (KVS), keyed by issue and rule: issue key, rule ID, decision, rules version and time. No story text, quotes or user IDs are saved. A new answer for the same flag replaces the old one. |
| `src/dor/` | Team DoR: find the `story-dor` page as the user (`confluence.js`), split it into numbered lines (`lines.js`) and check them (`checks.js`). |
| `docs/sample-dor-page.md` | The 8-line Brindlecove Market sample DoR page and the one-step setup note. |
| `scripts/dor-equality.js` | No-DoR equality test: with no DoR page, the dev stories must give exactly the flags of frozen rules 0.5.5. |
| `src/checker/` | Parser, rules, word lists and rule catalog. Plain JavaScript, no Forge dependency, so it can be tested offline. |
| `test/` | Unit tests on made-up stories (`npm test`). |
| `scripts/run-golden-set.js` | Runs the checker over the golden-set CSV, 3 runs per story, and checks the flags are identical across runs. Only the dev split runs by default. It refuses any run that would include a row whose split is not `dev` (`--split sealed`, `--split holdout`, `--split all` or any other name) unless `--allow-sealed` is given, and it flags Dalpiaz stories found outside the dev split. It never writes labels. |
| `scripts/splits.js` | Which splits count as tuning (`dev` only) and which rows are Dalpiaz stories. |

## Run it

```
npm install
npm test
forge deploy
forge install --upgrade   # once per site, because the app now also asks for the Confluence read scopes
```

Then open a Jira story, open Rovo chat, pick the Story Quality Checker agent and ask it to check the story.

To run the golden set (kept outside this repository):

```
node scripts/run-golden-set.js "path/to/golden-set.csv" --split dev --runs 3 --out eval-results/dev.csv
```

To run the no-DoR equality test on the dev stories:

```
node scripts/dor-equality.js "path/to/dev stories.csv"
```

Held-out stories (any split other than `dev`) run only once, on the agreed sealed run date, with `--allow-sealed`. Until then the script refuses them, whatever `--split` says.

## Not in this version yet

- Free-text DoR lines (for example "UI stories link their design") are listed as not checked; an LLM check for them is not built.
- The "post clarifying questions" action with edit and confirm (week 2).
- AC-UNTESTABLE stays a fixed phrase list for the hackathon (decided 25 Nov), so it is stable across runs and needs no LLM credits.

## Credits and sources

The rules are based on the two frameworks below. Each rule keeps its source in the action's JSON, but the chat reply leaves it out to keep the answer short.

- Rules are based on the Quality User Story (QUS) framework: Lucassen, G., Dalpiaz, F., van der Werf, J. M. E. M., and Brinkkemper, S. (2016). Improving agile requirements: the Quality User Story framework and tool. *Requirements Engineering*, 21(3), 383-403.
- INVEST: Wake, B. (2003). INVEST in Good Stories, and SMART Tasks.
- Part of the evaluation set uses story sentences from Dalpiaz, F. (2018). *Requirements data sets (user stories)*. Mendeley Data, v1, doi:10.17632/7zbk8zsd8y.1, licensed CC BY 4.0. Acceptance criteria for those stories were added by us. Dalpiaz stories are for tuning only: they belong in the dev split and are not used to report held-out results. If a Dalpiaz story is found in a held-out split, `scripts/run-golden-set.js` warns and marks it `dalpiaz_tuning_only = yes` in its output, so it can be left out of any held-out number.
- All other test stories are about made-up products (Tobbergate Home, Strydeloft, Varrowmere Bank).
