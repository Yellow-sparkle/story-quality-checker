# Story Quality Checker

**Status**

Shipped: rules 0.6.2, deployed to the Forge production environment on 10 Dec 2026 (app version 2.3.0 there) and shared with an installation link for Jira.
Rovo check: 45 of 45 test chats matched the expected flags (development build 3.10.0, rules 0.5.5, 30 Nov). On rules 0.6.2, 0 of 15 prompt-injection chats followed the hidden instruction and 15 of 15 showed exactly the flags from code (9 Dec).
Rovo questions: 20 of 20 graded acceptable by Kate (development build 7.7.0, rules 0.6.2, 9 Dec, on stories she had seen before).
Version numbers: the rules version (0.6.2, also in package.json) is what the results below refer to. Forge numbers each environment's builds separately, so the development builds above (3.10.0, 7.7.0) and the production build (2.3.0) are counted on different scales.

A Rovo agent for Jira, built on Atlassian Forge, that reviews a user story before refinement and flags what is missing. Each flag quotes the exact sentence and names the rule behind it. At most five flags are shown. The checker never rewrites the story: the author decides what to change.

> The checker asks the awkward questions, so you don't have to.

Built for Atlassian Codegeist 2026: category Apps for Software Teams, bonus prize Best Agents.

## Setup and install instructions for judges

You need a Jira Cloud site where **Rovo** is available, and you need to be a site admin to install apps. The agent runs inside Rovo, so on a site without Rovo the app installs but there is no agent to talk to.

**Where Rovo was and wasn't available in our testing:** the agent works on an Atlassian Forge demo site (made with `forge site provision`), where Rovo is included. On a fresh Jira Standard trial site (9 Dec 2026) Rovo never appeared, even after switching it on before installing, reinstalling and redeploying, so the agent could not be listed there. We believe this is Atlassian's open bug ROVO-1239 or a plan limit, not an app fault, so please use a site where Rovo is available.

### 1. Switch Rovo on first

Switch Rovo on for the site **before** you install the app. In Jira, check that Rovo (or Chat) appears in the navigation. If it doesn't, a site or organization admin can switch Rovo on in Atlassian Administration (admin.atlassian.com), then reload Jira.

The order matters because of an open Atlassian bug, [ROVO-1239](https://jira.atlassian.com/browse/ROVO-1239): if an app is installed before Rovo is on, its agent may not show up.

### 2. Install from the installation link

Open the installation link from our Devpost submission, pick your site and **Jira**, and accept. The permissions screen lists three permissions:

| Permission on the screen | Scope | Why the app needs it |
| --- | --- | --- |
| View Jira issue data | `read:jira-work` | Reads the one story you ask it to check (title, description, acceptance criteria and the parent epic's summary), as you, so it only sees what you can see. |
| Create and manage issues | `write:jira-work` | Used for one thing only: posting a clarifying comment on the story, after you have seen a preview of the exact text and replied "post it". |
| App Storage scope | `storage:app` | Saves your answer to each flag (issue key, flag number, rule, answer). No story text and no user IDs are stored. |

**If the agent is missing after install** (see step 4): uninstall the app (Jira settings > Apps > Manage apps, or admin.atlassian.com > Connected apps), make sure Rovo is on, then install again from the same link. This is the workaround for ROVO-1239. If it still doesn't appear, open an issue in this repository.

### 3. Create a sample epic with a child story

The reply names the story's parent epic, so create one story under an epic:

1. In a Jira project, create an **Epic** called `Order management`.
2. Create a **Story** called `Cancel an order`, and set its **Parent** to that epic. (Older company-managed projects use the **Epic Link** field instead; both work.)
3. Put this in the story's description:

   ```
   As a customer, I want to cancel my order quickly, so that I don't pay for things I no longer need.

   Acceptance criteria
   1. Cancelling works as expected.
   2. The customer gets a confirmation email.
   ```

   If your project has a field named "Acceptance criteria", you can put the two criteria there instead.

### 4. Run a check

1. Open the story.
2. Open Rovo, go to **Agents** and pick **Story Quality Checker**.
3. Click the starter **Check this story before refinement** (or type "check" and the story's key, for example "check SHOP-142").

With rules 0.6.2 the reply for the sample story starts with the flag count and the line `Checked in the context of epic <KEY>: Order management`, then shows 3 flags:

1. Acceptance criterion has no observable outcome: "Cancelling works as expected."
2. Reverse step or in-flight records not covered: "cancel my order quickly"
3. Vague word without a measure: "cancel my order quickly" (the word "quickly")

Each flag has the exact quote, why it matters, one question for the team and what to add. A story with no parent epic simply has no epic line. A good story (a clear goal and testable Given/When/Then criteria) gets "No flags were found". For the no-goal, no-acceptance-criteria, untestable-criteria and vague-word rules the question is written in code (`fixedQuestion` in `src/index.js`); Rovo words only the edge-case questions.

### 5. Answer the flags

Reply in one line with the flag number and your answer, for example:

```
1 fix, 2 input, 3 not an issue
```

`fix` = I'll fix it, `input` = I need input, `not an issue` = Not an issue. The agent saves each answer.

Then you can ask it to **draft a comment**. It drafts questions to the team from the flags you marked "input", shows a preview, and posts the comment on the story only after you reply **post it** and confirm Rovo's own confirm card. Nothing is written to Jira before that.

## What it checks (rules 0.6.2)

Rules 0.6.2 fixes two false alarms found by a 12-story spot-check: "unactivate" now counts as the undo step for "activate", and a vague word the acceptance criteria define with a number and unit ("When the sender chooses the quick delivery option, Then the parcel comes in 1 day") no longer raises VAGUE-WORD. Rules 0.6.1 adds more EDGE-STATE state words (lock, disable, ban, renew, refund, void and others, each as a word family; see CHANGELOG.md). Rules 0.6.0 tightens EDGE-STATE only (word families, field and condition skips, a stricter in-flight check; see CHANGELOG.md). Rules 0.5.6 is a parsing fix on top of 0.5.5, with the same word lists and rule logic: the story sentence is also found when "As a", "I want" and "so that" are on separate lines. Before, a story written that way was treated as having no story sentence, so the state and access checks were skipped.

| Rule | Fires when | Source |
| --- | --- | --- |
| AC-MISSING | The story has no acceptance criteria (no AC field, no "Acceptance criteria" section, no Given/When/Then lines). | INVEST "Testable" |
| AC-UNTESTABLE | An AC line contains a phrase from a fixed list with no observable outcome, such as "works as expected", "handled properly" or "looks good". | INVEST "Testable" |
| GOAL-MISSING | There is no "so that ..." clause. | QUS "well-formed"; Connextra template |
| EDGE-ACCESS | An access word (only, admin, approve, edit, delete, view, access, cannot, can't, permission, restricted) is in the "I want" clause, and no AC line names the story's role, a restriction word (only, cannot, can't, never) and the access verb together. | Own rule |
| EDGE-STATE | A state word (cancel, approve, publish, complete, ...) is in the "I want" clause, and the AC mention neither the reverse step nor what happens to items already in progress. Word families count (deactivate/deactivated, complete/completed, verify/verified). It is skipped when there are no AC, for "status"/"state" after a reading verb ("see the status"), and for a state word inside a condition ("as long as ..."). Also fires when an AC line defines a quoted "Not ...", "Non-...", "Un...", "Other", "All except" or "Everything but" option as "only" a list of states, and asks which states belong to neither filter ("All except" and "Everything but" also fire on "except" and a list). A state word right after "by" ("filter by status") does not count. | Own rule |
| VAGUE-WORD | A listed vague word (fast, easy, intuitive, flexible, properly, correctly, ...) is in the "I want" clause or an AC line, with no number and unit in the same clause. Numbers elsewhere in the AC do not cancel it. | QUS "unambiguous" |

Words in the "so that" clause are not checked, because that clause states the benefit, which is not built or tested.

Every rule is decided in code, so the same story gets the same flags in the same order on every run. Flags are ranked in a fixed order (AC-MISSING, AC-UNTESTABLE, GOAL-MISSING, EDGE-ACCESS, EDGE-STATE, VAGUE-WORD) and capped at five; the rest fold under "N more, lower priority". There is no score, grade or story generation.

If the story has a parent epic, the reply names it under the count line: "Checked in the context of epic SHOP-10: Checkout redesign". The epic's summary is read as the user with the same `read:jira-work` scope. It is context only and never adds or changes a flag. A story with no parent epic gets no such line.

Rovo's language model does two things only: it presents the flags in the order the code returned them, and it words one clarifying question per flag.

## How we measured it

**Dev set (49 stories, 3 runs each, rules 0.5.5).** Labels were written by Kate, not by the checker. Most dev stories are Dalpiaz story sentences or made-up tickets whose acceptance criteria were drafted with AI help; Kate wrote 4 of them, and every unseen, guardrail and prompt-injection story. Re-run on rules 0.5.6 (7 Dec): the same flags on all 49 stories, so the numbers below hold for 0.5.6 too.

| Measure | Result |
|---|---|
| Precision (flags that were right, rules 0.5.5) | 93% (40 of 43) |
| Recall (gaps found) | 85% (40 of 47) |
| Stable flags across 3 runs | 49 of 49 stories |
| Clean stories with no flags | 15 of 17 |
| Wrong flags | SQC-05 and SQC-59 (clean stories), SQC-40 (an extra flag on a story with other gaps) |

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

On rules 0.6.2 the extra flag on SQC-40 is gone, so the dev set reads 40 of 42 flags right (95% precision). Recall and the clean-story numbers above are unchanged (see [docs/kpi.md](docs/kpi.md)).

The AI judges changed their verdict on 4 stories between identical runs, so treat them as a smoke signal, not as accuracy.

**Three builds, reported separately.** No number mixes unseen and tuned stories. The scorecard's "All unseen" column adds the two unseen results together (rules 0.5.5 and 0.6.1: 15 of 25 gaps caught, 15 of 18 flags right, 2 of 14 clean stories flagged).

| Build | What it was tested on | Result |
|---|---|---|
| Rules 0.5.5, unseen | Held-out set, 23 stories written and labeled by Kate, run once on 7 Dec | 9 of 9 flags right, 0 of 8 clean stories flagged, 9 of 19 gaps caught |
| Rules 0.6.1, unseen spot-check | 12 new stories written and labeled by Kate (not labeled blind), run once on 9 Dec | 6 of 6 gaps caught, 6 of 9 flags right, 2 of 6 clean stories flagged |
| Rules 0.6.2, shipping, tuned, no unseen result yet | Dev 49, guardrail 24 and the 12 spot-check stories, all seen during tuning | 40 of 47 gaps caught (dev), 16 of 18 (guardrail), 6 of 6 (spot-check); 2 of 17, 1 of 10 and 0 of 6 clean stories flagged |

Most unseen misses came from a story sentence written over three lines, which 0.5.5 could not read. 0.5.6 fixed that.

**Known limit:** the word "edit" can raise an EDGE-ACCESS flag on a clean story (SQC-99). It is not fixed, because any fix would be tuned on stories we have already seen.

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
   -> on request, action "get-decisions" (src/decisions.js, read-only)
           -> reads which flags are saved as "I need input"
   -> agent drafts a comment from those flags only; the author edits it
   -> action "preview-clarifying-comment" (src/comment.js, read-only)
           -> checks the draft, returns the exact text and a confirm code
   -> author replies "post it"; Rovo shows its own confirm card
   -> action "post-clarifying-comment" (src/comment.js)
           -> posts that exact text as a Jira comment, as the user
```

### The clarifying comment: nothing posts on its own

Three locks, all in place before anything reaches Jira:

1. **Preview first.** The post action needs the confirm code from the preview of that exact text and issue. If the text changes after the preview, it refuses, so the comment in Jira is always the text the author saw.
2. **The author says "post it".** The post action gets the author's reply and refuses anything other than an explicit "post it".
3. **Rovo's confirm card.** Posting is a write action, so Rovo asks the user to confirm before it runs.

The preview also refuses a draft when no flag on the story is marked "I need input", or when the draft names a rule ID or the tool. Nothing is stored: the confirm code is a hash of the text. @mentions stay plain text: the author types the name, and it is not turned into a Jira mention.

| Path | What it is |
| --- | --- |
| `manifest.yml` | Forge manifest: `rovo:agent`, five `action`s, five `function`s, scopes `read:jira-work`, `write:jira-work` (to post the confirmed comment) and `storage:app` |
| `src/index.js` | The check-story action handler. Reads the issue with `asUser()`, never writes to Jira. |
| `src/decisions.js` | The record-decision and get-decisions action handlers. record-decision saves the author's answer to one flag in Forge storage (KVS), keyed by issue, rule and flag number: issue key, rule ID, flag number, decision, rules version and time. No story text, quotes or user IDs are saved. A new answer for the same flag replaces the old one. get-decisions reads back the flags saved as "I need input", so a draft comment is built from what is saved, not from chat memory. |
| `src/comment.js` | The preview-clarifying-comment and post-clarifying-comment action handlers. Posts one comment as the user, only after a matching preview and the author's "post it". Stores nothing. |
| `src/checker/` | Parser, rules, word lists and rule catalog. Plain JavaScript, no Forge dependency, so it can be tested offline. |
| `test/` | Unit tests on made-up stories (`npm test`). |
| `scripts/run-golden-set.js` | Runs the checker over the golden-set CSV, 3 runs per story, and checks the flags are identical across runs. Only the dev split runs by default. It refuses any run that would include a row whose split is not `dev` (`--split sealed`, `--split holdout`, `--split all` or any other name) unless `--allow-sealed` is given, and it flags Dalpiaz stories found outside the dev split. It never writes labels. |
| `scripts/splits.js` | Which splits count as tuning (`dev` only) and which rows are Dalpiaz stories. |

## Run it

```
npm install
npm test
forge deploy
forge install --upgrade   # only needed when the scopes in manifest.yml change
```

Then open a Jira story, open Rovo chat, pick the Story Quality Checker agent and ask it to check the story.

To run the golden set (kept outside this repository):

```
node scripts/run-golden-set.js "path/to/golden-set.csv" --split dev --runs 3 --out eval-results/dev.csv
```
To score the dev split against Kate’s labels (3 runs per story, per rule):

```
node scripts/score-golden-set.js "path/to/golden-set.csv"
```

Held-out stories (any split other than `dev`) run only once, with `--allow-sealed`. Without that flag the script refuses them, whatever `--split` says.

## Known limits

- @mentions in the clarifying comment are plain text, not resolved to Jira users (that needs another scope).
- AC-UNTESTABLE is a fixed phrase list (decided 25 Nov), so it is stable across runs and needs no LLM credits.

## Project documents and licence

The planning documents behind the app (persona, research-based scoring, the KPI decision and the original product requirements) are in [docs/](docs/README.md).

[![KPI scorecard](docs/images/kpi-scorecard.png)](docs/kpi.md) The PRD is a historical record; this README describes what shipped.

The code and documents in this repository are licensed under the [MIT License](LICENSE), Copyright (c) 2026 Kate. Third-party material keeps its own terms: the Dalpiaz (2018) story sentences stay under their own CC BY 4.0 licence (credited below), and the persona deck and its AI-generated photo ([docs/persona-deck.pdf](docs/persona-deck.pdf)) are not covered by the MIT licence. Third-party credits are below.

## Credits and sources

The rules are based on the two frameworks below. Each rule keeps its source in the action's JSON, but the chat reply leaves it out to keep the answer short.

- Rules are based on the Quality User Story (QUS) framework: Lucassen, G., Dalpiaz, F., van der Werf, J. M. E. M., and Brinkkemper, S. (2016). Improving agile requirements: the Quality User Story framework and tool. *Requirements Engineering*, 21(3), 383-403.
- INVEST: Wake, B. (2003). INVEST in Good Stories, and SMART Tasks.
- Part of the evaluation set uses story sentences from Dalpiaz, F. (2018). *Requirements data sets (user stories)*. Mendeley Data, v1, doi:10.17632/7zbk8zsd8y.1, licensed CC BY 4.0. The sentences are used word for word; their acceptance criteria were added by us, drafted with AI help. Dalpiaz stories are for tuning only: they belong in the dev split and are not used to report held-out results. If a Dalpiaz story is found in a held-out split, `scripts/run-golden-set.js` warns and marks it `dalpiaz_tuning_only = yes` in its output, so it can be left out of any held-out number.
- Why each story runs 3 times and flags are decided in code: ChatGPT agreed with experts on QUS only 73 to 75% of the time (arXiv 2306.12132).
- All other test stories are about made-up products (Tobbergate Home, Strydeloft, Varrowmere Bank), and the demo video uses another made-up shop, Brindlecove Market. Kate wrote every unseen, guardrail and prompt-injection story and every label.
