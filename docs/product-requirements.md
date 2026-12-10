# Story Quality Checker (PRD)

> **Status: historical record (PRD v1.1, last edited 30 Nov 2026). Not the current spec.**
> This document was written before the build was finished. The shipped app is described in the repository [README](../README.md) (rules 0.6.2). Where they differ, the README and the code win. The main differences:
> - **The Confluence Definition of Ready (DoR) layer, sections F2 and H4, was planned and then removed on 2 Dec 2026.** The app reads the one Jira issue you ask it to check, plus its parent epic's summary as context only, and nothing from Confluence. The DoR sections are kept below so the history stays honest.
> - Rule word lists, test-set sizes and result numbers below are from earlier builds. Current numbers are in the README and in [kpi.md](kpi.md).
> - Dates, schedule and "Not yet built" items are from the planning stage. Items marked "Later", "post-hackathon" or "open" were ideas at the time, not plans or commitments.


**Change note, 30 Nov 2026.** File 22 (Review findings plan before submission) supersedes the lines below where they differ:
- **F6.5 and F6.6, trust slide:** the sealed 12 result on rules 0.5.0 is 5 of 9 gaps caught and 5 of 5 flags correct (not 6 of 10). The headline result for the shipped rules 0.5.5 comes from the new held-out set `held-out-dec` (23 stories, written by Kate, run 10 Dec), not from the sealed 12. Dev numbers are tuning numbers only.
- **H2, section 8 metrics and the go/no-go gates:** the pass bar is the 27 Nov KPI: at least 80% of gaps caught, every rule catching at least one, zero false alarms on clean stories, every raised flag right. Plus the same flags in all 3 runs. A miss is reported as it is, with no tuning after the run.
- **Timeline:** DoR layer by 6 Dec (page found by Confluence label, read as the user, code-checked lines only; free-text DoR lines checked by the LLM move to 7 to 13 Dec if time allows). Rovo rewrite test done 30 Nov: pass, 45 of 45 chats (file 24). Clarifying-comment rovo:action (F4) built 7 to 8 Dec, tested 9 Dec. Question-wording check with the Opik judges 3 to 5 Dec. Held-out run 10 Dec. Freeze 14 Dec.
- **Labeling (F6.3 and every other line about a second labeler or labeler agreement):** solo project. Kate writes and labels every story. Those lines no longer apply, and no agreement figure is reported.
- **BA sessions (5 sessions, PMF bar 3 of 5):** dropped for the hackathon on 28 Nov. Moved to after the hackathon.
- **Rule sources in the reply (decided by Kate, 30 Nov):** the chat reply shows no rule source (INVEST, QUS), as in app 3.10.0, for a cleaner reply. Each flag still names its rule in plain words and quotes the story. The sources stay in the README, the rule JSON and the Devpost text. F3.1, user flow step 2 and the coaching use case below are updated to match.
- **Products:** all invented. PaceMate, Kestrel Bank, Lumen Home, Larkfield Market and Hollin Library were renamed on 30 Nov to Strydeloft, Varrowmere Bank, Tobbergate Home, Brindlecove Market and Quillmarsh Library.

**Author:** Kate
**Contributors:** PRD Generator (Claude)
**Version:** v1.1 · first draft 23 Nov 2026, body brought up to date 30 Nov 2026
**Status:** Draft for review. Week 1 of 4 (build starts 23 Nov 2026; submission due 22 Dec 2026, 12:00 PM PT / 9:00 PM Zurich)

> **How AI helps our users:** it reads a Jira story a human wrote, finds the gaps a good QA would find (missing or untestable acceptance criteria, missing goal, vague words, unasked state and access questions), quotes the exact sentence and the rule behind each gap, and drafts the awkward questions. It never writes the story, and a person decides every action.

Conventions: `[ASSUMPTION: ...]` marks an inference not stated in the source files. Items marked (open) were undecided when this version was written. All counts are "x of y" because samples are small.

---

## Relevant Documents

| # | Document | Used for |
|---|---|---|
| 01 | Hackathon rules and project plan | Codegeist 2026 constraints, concept, architecture, evaluation plan |
| 02 | Reddit research: user story pain points (~170 posts, ~1,100 comments, ~45 on-topic threads) | Pain points, use cases, objections, positioning |
| 03 | PMF debate and agreed feature list | MVP scope, decision rules, 4-week plan |
| 04 | Target user persona (Maya Brennan), .md and 9-slide .pptx | Persona, empathy map, use cases, RICE, North Star and guardrails |
| 05 | Competitor analysis | Market map, differentiation |
| 06 | Golden set (as of 30 Nov: 49 dev stories incl. SQC-57 to 73, the sealed 12 run once on 0.5.0, and the `held-out-dec` template for 23 new stories; README, CSV, story cards) | Rule catalog, word lists, eval design, trigger findings |
| Ext | Codegeist 2026 rules (codegeist2026.devpost.com/rules); QUS framework (Lucassen et al.); Dalpiaz (2018) user story dataset, CC BY 4.0; arXiv 2306.12132 (ChatGPT vs. experts on QUS: 73 to 75% agreement) | Compliance, rule basis, eval baseline |

---

## 1. About

**TL;DR.** Story Quality Checker is a Rovo agent on Atlassian Forge that reviews a Jira user story before refinement and flags what is missing: unclear or untestable acceptance criteria (AC), a missing goal ("so that"), vague words such as "fast" or "user-friendly", unasked state-transition and access questions, and gaps against the team's own Definition of Ready (DoR) on Confluence. Each flag quotes the exact text and names its rule. At most 5 flags are shown. The author decides what to fix and which questions to post.

**Problem space.** The top pain in our research is not formatting. It is one-line tickets with missing AC and missing edge cases that QA and developers discover late, while nobody wants to be the person who keeps asking. In 2026 the cost rises: teams feed Jira tickets directly to AI coding agents, so a vague story becomes a wrong pull request faster.

**Positioning in one line.** Review, never write. "The checker asks the awkward questions, so you don't have to."

**Context.** Built for Atlassian Codegeist 2026, category **Apps for Software Teams**, targeting the **Best Agents** bonus (rovo:agent plus rovo:action). Theme fit: uses connected organizational context (the team's Definition of Ready page in Confluence and the story's parent epic in Jira, both read as the user) to help teams ship work with confidence.

---

## 2. Market Insights

The AI story-tool space on the Atlassian Marketplace is crowded with **generators** and nearly empty of **reviewers** with traction. Almost all AI story apps have fewer than 100 installs. The "review a human-written story inside Jira" slot is open.

### Competitor Analysis

| Competitor | Type | Evidence (22 Nov 2026) | Placement | Our answer |
|---|---|---|---|---|
| ChatGPT / Copilot (generic) | Generate and review, no Jira context | Widest reach; BAs say it is "often wrong without context" and lists irrelevant things | Contender: high share, low-mid satisfaction | Runs in Jira, uses team DoR, capped and cited flags |
| Rovo built-in AI, incl. Readiness Checker agent | Mostly rewrite/generate; Readiness Checker scores Completeness, Clarity, Auditability, Estimate | Bundled with Jira Standard and above; "thin wrapper" doubts on Reddit | Contender, mid | Team's own DoR, quoted rule per flag, no score, published eval numbers |
| Checklists for Jira Pro (HeroCoders) | Manual DoR/AC checklists, workflow validators | 7,723 installs, 4.5/5 (264 reviews) | Leader, adjacent (manual, not AI) | Automates the check the checklist only lists |
| AI Scrum Assistant (Agile AI) | Generates story packs, flags missing fields | 65 installs, 3.8/5 (4 reviews) | Niche | Reviews, does not generate |
| StoryCraft / StoryLoop (Formkraft-Digital) | Generates AC and INVEST-scored stories; checks PRs vs AC | 7 installs, 5/5 (2 reviews); skeptical r/agile thread | Small | No generation, no scores, inside Jira |
| Agent Ready (Simplify) | Readiness/AC checks before AI coding agents; Forge, rule checks | 4 installs, no reviews | Small. **Closest concept, watch** | Team DoR context and published eval; "agent-ready" stays a secondary message |
| Also seen | sielTrace (1), Aneto (8), StoryPilot (1), Definition of Ready app (4), QVscribe and Copilot4DevOps (enterprise, outside Jira) | | Not plotted | |

Placements are grounded estimates (installs, weighted rating, Reddit sentiment), not measurements. Story Quality Checker's satisfaction placement is a target.

### Market Analysis

- **Saturation:** high for AI story generation, low for AI story review. Generators draw the strongest objections ("don't outsource thinking", "AI can't know business value").
- **Real competition:** (1) BAs pasting stories into generic chatbots, (2) Atlassian's own Rovo features. Judges will ask "why not Rovo's Readiness Checker?" The answer must be in the demo: team DoR, cited rules, low noise, published numbers.
- **Adjacent demand signal:** a manual checklist app with 7,723 installs shows teams will install tools to enforce story readiness. `[ASSUMPTION: a share of those teams want the check automated rather than ticked by hand.]`
- **Market sizing:** (open) TAM/SAM for Jira Software teams using Rovo. Not required for the hackathon; required for a Marketplace launch.

### Technology Analysis: what AI-specific solutions are competitors using?

| Approach | Who | Weakness we exploit |
|---|---|---|
| LLM generates stories and AC | StoryCraft, Aneto, AI Scrum Assistant, sielTrace | Users distrust generated stories; errors hide in fluent text |
| LLM scores against INVEST or proprietary dimensions | StoryCraft, Rovo Readiness Checker | Scores invite "how can AI judge value?"; results vary per run |
| Rule-based checks | Agent Ready, Definition of Ready app | No judgement on testability; no team context (Agent Ready partly) |
| General chat over pasted text | ChatGPT / Copilot | No Jira/Confluence context, noisy, no cap |
| **Ours: hybrid, code decides, LLM words** | Story Quality Checker | Deterministic flags for all 6 rules (AC testability uses a fixed phrase list since 27 Nov); the LLM writes question wording only |

### Customer Segments

| Segment | Role in product | Main pains (file 02) | What they want |
|---|---|---|---|
| **BA / PO / PM (primary, the user)** | Writes the story, runs the check before refinement | 4, 7, blame after release | Quick pre-refinement check, shared standard, fewer "why does it do this?" surprises |
| QA (beneficiary) | Receives better stories; runs readiness check at sprint start (secondary use case) | 1, 2, 3, 6 | Testable AC, edge cases listed, neutral way to push back |
| Developer (beneficiary) | Receives clearer scope | 1, 3, 5, 6, 8 | Clear scope, behavior not implementation, small stories |
| Tech lead (beneficiary) | Stops writing everyone's AC | 1, 2 | |
| Scrum master / coach (secondary) | Coaching aid, DoR enforcement | 4, 5, 7 | A DoR that is actually checked |

Decision: the target segment is BAs and POs. QA and developer benefit is the impact story: fewer tickets bounced back, fewer bugs after release.

### User Personas

**Maya Brennan, Senior Business Analyst / Product Owner (fictional, built from file 02 and 03).**
- 34, Berlin, mid-size SaaS company, team of 6 developers and 2 QA. MSc Information Systems. Archetype: *The Pre-Refinement Gatekeeper*. Detail-oriented, pragmatic, diplomatic, AI-skeptical.
- Quote: *"I don't need AI to write my stories. I need it to tell me what I forgot, before refinement does."*
- Writes 15 to 20 Jira stories per sprint; spends 30+ minutes refining a single story; rewrites AC after QA bounces a ticket. Her team's DoR on Confluence exists but nobody checks it.
- Goals: stories ready before refinement; AC that dev and QA read the same way; edge cases (states, roles) caught before release; the team's DoR applied every time.
- Frustrations: dev/QA ping-pong over AC; edge cases found after release; no shared standard; asking questions makes her look "difficult"; AI tools that write generic stories or raise a dozen irrelevant flags.
- Motivations (illustrative): staying in control of decisions 95%, fewer bounced tickets 90%, looking prepared 80%, time saved 70%, trying new AI tools 40%.
- Needs: runs inside Jira before refinement; each flag cites the sentence and rule; five flags at most, no scores; she edits and confirms before anything posts.
- Channels: Jira comments 90%, Confluence 75%, team chat 65%, refinement meetings 55%. Tools: Jira, Confluence, Rovo.
- Empathy map: *Says* "Is this story ready, or does it just look ready?" · *Thinks* "If I ask too many questions, I look difficult." · *Feels* exposed when a bug traces back to her spec, wary of AI that sounds confident but is wrong.

Persona percentages are illustrative, not measured.

---

## 3. The Problem

### Use Cases

Ranked per persona deck (slide 4); top 3 are the MVP core.

| # | Use case | Persona story | Phase |
|---|---|---|---|
| 1 | **Pre-refinement check** | I want to check my story for missing or untestable AC before refinement, so the meeting is spent on real questions. | MVP |
| 2 | **Edge-case questions** | I want questions about the states, roles and error cases my story's own wording implies, so unhappy paths are caught before release. | MVP (triggered only) |
| 3 | **Vague-word flags** | I want words like "fast" or "user-friendly" flagged with the exact sentence they sit in, so dev and QA don't read them differently. | MVP |
| 4 | **Team Definition of Ready** | I want my story checked against our team's DoR on Confluence, so our standard is actually applied. | MVP |
| 5 | **Clarifying questions as a comment** | I want the questions I can't answer myself drafted as a Jira comment, which I edit and confirm, so I can raise them without being seen as difficult. | MVP |
| 6 | QA readiness check | QA runs the check when a story enters the sprint. | MVP by reuse (same agent) |
| 7 | Agent-ready stories | I want to know a story is complete before it goes to an AI coding agent. | Later (secondary message) |
| 8 | Split suggestions | Flag stories that are not atomic or are sliced by layer. | Later |
| 9 | Team coaching | A coach shows new writers what good looks like, with the rule behind each flag named in plain words (the QUS and INVEST sources are in the README). | By-product of cited flags |

### Pain Points

Ranked by on-topic Reddit threads (~45 total, count not formal coding).

| # | Pain | Threads | Who feels it |
|---|---|---|---|
| 1 | One-line tickets with no real AC | ~15 | Devs, QA, tech leads |
| 2 | Missing edge cases and unhappy paths ("most bugs come from missing or bad specs") | ~8 | QA, devs, PM after release |
| 4 | No agreed standard for a good story; missing "so that" | ~7 | BAs, new PMs |
| 3 | Dev/QA ping-pong over different readings of AC | ~6 | Devs, QA |
| 5 | Stories too big or not real stories | ~6 | Devs, scrum masters |
| 6 | Asking questions has a social cost (QA labeled "difficult") | ~5 | QA, junior devs |
| 7 | Refinement eats time (30+ min per story); DoR wanted but not enforced | ~5 | SMs, POs |
| 8 | AC prescribe implementation instead of behavior | ~3 | Devs |
| New | AI coding agents take tickets literally (609-upvote thread; top reply: work moves to writing the ticket properly) | 1 high-signal | Whole team |

**Objections to AI reviewers (must be designed against):** AI can't know business value or context; confident slop hides gaps; too much noise / irrelevant items; "we need people, not AI"; don't outsource thinking; "a story is a promise of a conversation"; Rovo is a thin wrapper.

### Problem Statement

> **Maya, a Senior BA who writes 15 to 20 stories a sprint under deadline, cannot tell whether a story is ready before refinement, because nothing checks it against a shared standard and the awkward questions cost her goodwill. Gaps surface in refinement, in QA bounce-backs, or as bugs after release, and with AI coding agents now consuming tickets directly, every gap becomes a wrong change faster.**

### Hypotheses and Mission Statement

**Mission.** By bringing a low-noise, cited, review-only story checker into Jira, we make it easier for BAs and POs to catch their own gaps before refinement, and we make asking the awkward questions socially free.

| ID | Hypothesis | Test | Pass bar |
|---|---|---|---|
| H1 (value) | BAs act on cited flags before refinement | 5 BA sessions on their own stories | ≥ 3 of 5 fix the story or send at least one drafted question with light edits |
| H2 (trust) | A capped, quoted, rule-cited flag set is precise enough to be trusted | Golden set: dev for tuning, then the held-out set `held-out-dec` (23 stories, run 10 Dec) | Zero false alarms on clean stories and every raised flag right (27 Nov KPI); clean-story result reported as x of y |
| H3 (consistency) | Code-decided flags are identical across runs | Repeat-run test, 3 runs per story | 100% identical (rule, quote, order) for code-decided rules. Gate, not a metric |
| H4 (context) | Team DoR from Confluence adds flags users find relevant beyond universal checks | DoR-line flags in BA sessions and demo | (open) bar, e.g. ≥ 1 accepted DoR flag per session |
| H5 (downstream) | Checked stories bounce back from QA less often | Jira transitions (testing → in progress) | Lagging; directional only within the hackathon |

---

## 4. The Solution

### Ideation

Full idea list from files 01 to 03, with disposition:

| Idea | Disposition | Reason |
|---|---|---|
| Missing / untestable AC check | MVP | Pain 1, ~15 threads |
| Missing goal ("so that") check | MVP | Pain 4 |
| Vague-word flags (fixed list) | MVP | Pain 3; deterministic for judge runs |
| Team DoR from one Confluence page + parent epic | MVP | Stage 1 theme gate; pains 4, 7 |
| Quoted, rule-cited, capped (5) flags, ranked | MVP | Noise and slop objections |
| Clarifying questions via rovo:action with edit and confirm | MVP | Pain 6; Best Agents bonus |
| Triggered edge-case questions (state, access words) | MVP, kill-rule protected | Pain 2 |
| Golden-set eval + BA sessions + clean-site install test | MVP | Trust, PMF evidence |
| Linked-issue context | Later | Scope and permissions for a solo builder |
| Story size and slicing warnings | Later | Pain 5; effort |
| Agent-ready story check | Later / secondary message | Agent Ready (Simplify) owns the headline |
| Owner suggestion for @mentions | Later | MVP doesn't guess who owns a gap |
| Quality scores, story generation, business-value judgments, generic edge-case checklists | **Cut** | The core objections; cutting them is the positioning |

### Leveraging AI

AI is needed for exactly one judgement and one writing task, and deliberately kept out of everything else:

1. **Judgement: is an AC line testable?** "Works as expected", "handled properly", "behaves correctly" have endless variants; a word list cannot generalize. Free-text DoR lines ("Story has a UX sign-off note") also need interpretation.
2. **Writing: the clarifying question.** Turning a confirmed flag into a polite, specific question in Maya's voice is a language task where an LLM is strong and the cost of variation is low.

Everything with one right answer is code. Why: LLMs agreed with experts on QUS only 73 to 75% of the time (arXiv 2306.12132), and a judge who sees different flags on the same story breaks the "low noise, runs consistently" claim in one click. Rovo provides the agent runtime, and the app reads Jira and Confluence as the user, with their permissions, which answers the "thin wrapper" objection.

### Feature Prioritization (RICE)

Team scores from persona deck slide 8. Reach = Reddit threads on that pain (~45 total). Impact 1 to 10. Confidence 1 to 10. The deck scores **Ease** (1 = challenging, 10 = simple) instead of Effort, so Score = R × I × (C/10) × (Ease/10). This adapts the template's (R × I × C)/E formula; we keep the team's version for consistency with the deck.

| Feature | Status | Reach | Impact | Confidence | Ease | Score |
|---|---|---|---|---|---|---|
| Missing or untestable AC check | MVP | 15 | 9 | 8 | 8 | **86.4** |
| Vague-word flags (fixed list) | MVP | 6 | 7 | 9 | 9 | 34.0 |
| Team DoR from Confluence + epic | MVP | 12 | 8 | 7 | 5 | 33.6 |
| Edge-case questions (triggered) | MVP | 8 | 8 | 6 | 6 | 23.0 |
| Clarifying comment (rovo:action) | MVP | 5 | 7 | 8 | 7 | 19.6 |
| Story size and slicing warnings | Later | 6 | 6 | 5 | 4 | 7.2 |
| Agent-ready story check | Later | 1 | 6 | 5 | 8 | 2.4 |
| Linked-issue context | Later | 3 | 5 | 5 | 3 | 2.3 |
| Story generation | Cut | 3 | 3 | 3 | 7 | 1.9 |
| Quality score (INVEST points) | Cut | 1 | 2 | 3 | 8 | 0.5 |

The Team DoR stays MVP regardless of rank because it carries the Stage 1 theme. Goal-missing is bundled into the core check (Reach from pain 4, ~7 threads).

### AI MVP

Yes. A hybrid rules-plus-LLM agent. No model training; the "model" is a prompt-constrained LLM inside a deterministic pipeline.

**Pipeline (code decides, the LLM only words the questions; decided 22 Nov 2026):**

1. **Fetch** the Jira issue (summary, description, AC field or AC section), the parent epic, and the team's DoR page from Confluence.
2. **Parse** the story into clauses: "As a [role]", "I want [...]", "so that [...]", and AC lines (Given/When/Then, checklist, or numbered rules).
3. **Fixed checks in code:** GOAL-MISSING, AC-MISSING, VAGUE-WORD, EDGE-STATE, EDGE-ACCESS, and DoR lines that map to Jira fields.
4. **LLM-judged checks with a quote check:** free-text DoR lines. (AC-UNTESTABLE moved to a fixed phrase list in code, decided 27 Nov.) The LLM must return the exact text it flags; code verifies it is a real substring of the story or AC. If not, the flag is dropped and logged.
5. **Rank and cap in code:** sort by fixed priority (draft): AC-MISSING, AC-UNTESTABLE, GOAL-MISSING, DoR lines, EDGE-ACCESS, EDGE-STATE, VAGUE-WORD. Show top 5; collapse "N more, lower priority".
6. **Word the questions (LLM):** one clarifying question per confirmed flag. It cannot add, drop or reorder flags.
7. **Author triage (human):** per flag, "I'll fix it", "I need input" or "Not an issue".
8. **Comment (rovo:action):** only opted-in "need input" items become a draft comment in Maya's voice (no rule names, counts or branding, nothing pre-filled); she @mentions people, edits, and confirms. Never posts without explicit confirmation.

**Rule catalog (MVP):**

| Rule ID | Fires when | Decided by | Cites |
|---|---|---|---|
| AC-MISSING | No acceptance criteria | Code | INVEST "Testable"; team DoR |
| AC-UNTESTABLE | An AC line matches the fixed phrase list (decided 27 Nov) | Code | INVEST "Testable" |
| GOAL-MISSING | No "so that" clause | Code | QUS "well-formed"; Connextra template |
| VAGUE-WORD | Listed word in "I want" clause or an AC line, with no number and unit in the same clause | Code | QUS "unambiguous" |
| EDGE-STATE | State word in "I want" clause and AC miss reverse transition or in-flight records; or an AC line defines a quoted "Not ..."/"Non-..."/"Un..."/"Other"/"All except"/"Everything but" option by an "only" list of states (group sub-check, decided 27 Nov, file 11) | Code | Own rule (labeled as ours) |
| EDGE-ACCESS | Access word in "I want" clause, or a second role named, and AC don't say who can't | Code | Own rule (labeled as ours) |
| DoR-[line] | Story fails a line of the team's DoR page | Code if mapped to a Jira field; else LLM + quote check | Team DoR, line quoted |

QUS has no AC criterion, so AC rules cite INVEST and the DoR. Rules are based on the Quality User Story framework (Lucassen et al., 13 criteria), cited in the README and on Devpost. The "Cites" column is documentation; the chat reply doesn't show it (decided 30 Nov).

**Word lists (draft, fixed in code):**
- Vague: fast, faster, quick, quickly, easy, easily, simple, user-friendly, intuitive, flexible, great, nice, smooth, seamless, sensible, efficient, efficiently, appropriate, appropriately, robust, modern, as needed. (open: confirm)
- State: status, state, pending, active, inactive, suspend(ed), cancel(led), archive(d), enrol/enroll(ed), admitted, approve, reject(ed), publish(ed), public, hidden, hide, complete(d), expire(d), reopen, draft. (open: confirm)
- Access (decided 22 Nov): only, admin, approve, edit, delete, view, access, cannot, can't, permission, restricted. Whole-word, "I want" clause only. Bare "can" excluded. The "As a [role]" opening never triggers.

### Roadmap

| Week | Dates | Focus | Deliverables | Exit check |
|---|---|---|---|---|
| 1 | 23 to 29 Nov | Core checks | Forge app, Rovo agent + rovo:action skeleton, parser, GOAL/AC-MISSING/VAGUE-WORD/EDGE-* in code, quoted flags, cap; installed on a clean second site from day one | Golden-set dev stories run end to end; Kate's 12 sealed stories written and sealed by 30 Nov |
| 2 | 30 Nov to 6 Dec | Context and action | DoR page reader, parent epic, "No DoR found" fallback, sample DoR page, AC-UNTESTABLE phrase list frozen by 30 Nov, comment rovo:action with edit and confirm; start BA sessions | **If DoR reading fails by 6 Dec, drop edge triggers first, keep the theme** |
| 3 | 7 to 13 Dec | Evidence | Kate's labels on the 28 dev stories done by 6 Dec; dev run ×3; priority-order review on SQC-39/40; Kate writes the 23 held-out stories by 8 Dec and labels them 9 Dec with the labeling copy that hides the planted rule; held-out run ×3 on 10 Dec; trigger precision; flag stability (BA sessions moved to after the hackathon) | Rules frozen at 0.5.5 before the held-out run |
| 4 | 14 to 22 Dec | Ship | Sealed-set run ×3 (14 to 18 Dec); fixes; clean-site install test (demo story ×3); video < 5 min; Devpost write-up. Nothing new added | Submit before 22 Dec, 12:00 PM PT |

Later (post-hackathon): linked-issue context, slicing warnings, agent-ready check, owner suggestion, Marketplace publication. (open: post-hackathon intent)

### Technical Architecture

```
Jira issue view / Rovo chat
        │  (Maya invokes the agent on an issue)
        ▼
Rovo agent (rovo:agent) ──── calls ────► rovo:action "check story"
        │                                    │ Forge function (Node 20+)
        │                                    ├─ Jira REST: issue, AC, parent epic
        │                                    ├─ Confluence REST: team DoR page
        │                                    ├─ Parser + fixed rules + word lists
        │                                    ├─ LLM call (free-text DoR) ─► quote check
        │                                    ├─ Rank + cap (5) + "N more"
        │                                    └─ Telemetry events (counts only) ─► Forge storage
        ◄──── confirmed flags (rule, quote, priority) ────┘
        │
        ├─ LLM (Rovo) words one question per confirmed flag
        ▼
Author triage in chat: fix / need input / not an issue
        ▼
rovo:action "post clarifying questions" ─► edit + confirm ─► Jira comment (as the user)
```

- **Platform:** Atlassian Forge (manifest, rovo:agent, rovo:action, Forge functions, Forge storage). No external servers. `[ASSUMPTION: Forge-hosted; keeps data in Atlassian and simplifies the judge install.]`
- **LLM:** Rovo for agent reasoning and question wording. Forge LLMs optional (no credits provided). AC-UNTESTABLE uses no LLM: it is a fixed phrase list in code (decided 27 Nov).
- **Data flow:** story text stays in the Atlassian tenant; telemetry stores counts and IDs only, no story text.

### Assumptions and Constraints

**Constraints (hard):**
- Codegeist 2026: Forge app with ≥ 1 Forge module, integrating Jira and Confluence (and Rovo); code built after 27 Oct 2026; installable on a judge's site via link; runs consistently and matches the video; video < 5 min, English, no unlicensed music or trademarks; one bonus prize max. No changes after submission.
- Solo builder, 4 weeks, Node 20+, Forge CLI, one dev site.
- No real employer or customer data anywhere; test stories use fictional products (Tobbergate Home, Strydeloft, Varrowmere Bank) or Dalpiaz (CC BY 4.0, credited, AC added by us).
- Atlassian dev-site demo data is for the video only, never for testing.

**Assumptions:**
- `[ASSUMPTION: judges' sites have Rovo enabled and Jira Standard or above.]`
- `[ASSUMPTION: the DoR is a single Confluence page, located by a configured page ID/URL or a label; we ship a sample page and a one-step setup note.]`
- `[ASSUMPTION: AC live either in a dedicated custom field or in a recognizable section of the description; the parser supports both.]`
- `[ASSUMPTION: stories are written in English; non-English stories get universal-format checks only, with a notice.]`
- `[ASSUMPTION: "story edited after a check" can be detected from Jira issue-updated events or the changelog on description/AC fields.]`

### Risks

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Fail Stage 1 theme check ("thin wrapper") | Med | Fatal | DoR + epic context in MVP; show the Confluence DoR page and the Jira epic in the video and description; protect it over triggers |
| Flags differ between runs on a judge's site | Med | High | Code decides all 6 rules, ranking and cap; repeat-run gate; unstable flags stay out of the video |
| Noise / false alarms | Med | High | Cap 5, quotes, narrow triggers, zero false alarms on clean stories as the guardrail (27 Nov KPI), kill rule on triggers, "Not an issue" button |
| Access trigger misfires (known: SQC-05 filter "only", SQC-08 and SQC-38 where AC already answer) | Known | Med | Measure on clean stories; AC-coverage rule decided 27 Nov (story role + restriction word + access verb on one AC line); SQC-05 reported as a known false alarm |
| LLM hallucinated quote | Med | Med | Substring check drops flag; log and report drop count |
| Judge install fails or empty site | Med | Fatal | Clean second site from day one; "No DoR found, using universal checks" fallback; sample DoR; 3 demo runs on fresh site |
| rovo:action posts without confirmation | Low | High | Hard confirm step; test on clean site; never auto-post even if Rovo offers |
| Self-graded eval ("grading own exam") | High | Med | Headline numbers only from the 23 held-out stories Kate writes without AI help and labels before any run, using a labeling copy that hides the planted rule and shuffles the order; solo project, so the labels are Kate's alone and this is said on the trust slide; synthetic dev stories used for tuning only and tagged synthetic; Claude's draft labels kept in a separate file; AI never creates labels (file 08) |
| BA sessions miss bar (< 3 of 5) | Med | Med | Pre-committed: report honestly, pivot pitch to the flags |
| Agent Ready (Simplify) converges on our concept | Low | Med | Lead with team DoR and published eval |
| Scope overrun (solo, 4 weeks) | High | High | Week 4 freeze; order of sacrifice: triggers first, then Layer-2 polish, never the theme |

---

## 5. Requirements

### User Journeys

**J1. Pre-refinement check (primary).**
1. Maya opens SHOP-151 and asks the Story Quality Checker agent to check it.
2. The agent returns up to 5 flags, each with the quoted text, the rule name in plain words, what to add, and a clarifying question; DoR flags also name the DoR line ("Team DoR line 3"); "2 more, lower priority" collapsed. The framework sources (QUS, INVEST) are not shown in the reply (decided 30 Nov); they are in the README and on Devpost.
3. For each flag she picks "I'll fix it", "I need input" or "Not an issue".
4. She edits the story for "fix" items. Those flags never appear anywhere else.
5. For "need input" items she opts in one by one; the agent drafts a comment in her voice. She @mentions people, edits and confirms. The rovo:action posts it as her. She can copy the text instead.

**J2. QA readiness check.** QA runs the same agent at sprint start and gets untestable or vague AC with quotes. Same triage, same confirm-before-post.

**J3. First-run setup (judge / new team).** Install via link → agent works immediately with universal checks and the notice "No DoR found, using universal checks" → admin links the DoR page (or imports the sample) → next check includes DoR-line flags.

**J4. Story that fails parsing** (no "As a / I want" format, e.g. SQC-33 "Integrate the payment provider for refunds, see chat thread with the payments team"). The agent still runs: GOAL-MISSING and AC-MISSING fire; clause-dependent triggers are skipped with no false flags.

### Functional Requirements

Each feature lists its Data Requirements (telemetry). Events store IDs, rule IDs, counts and timings only, never story text.

#### F1. Core checks (AC-MISSING, AC-UNTESTABLE, GOAL-MISSING, VAGUE-WORD)
*Justification:* pain 1 (~15 of ~45 threads, the largest single theme) and pain 4 (~7). Highest RICE score (86.4). To move the North Star to ≥ 50% of checked stories improved, the AC check must carry most actions.

| ID | Requirement |
|---|---|
| F1.1 | Parse the story into role, "I want", "so that" and AC lines, supporting Given/When/Then, checklist and numbered-rule AC, and AC in a custom field or a description section. |
| F1.2 | AC-MISSING fires when no AC are found. GOAL-MISSING fires when no "so that" clause is found (case-insensitive, incl. "So that"). |
| F1.3 | VAGUE-WORD fires on a listed word in the "I want" clause or an AC line, only when no number and unit appear in the same clause (e.g. SQC-32 "fast" with a number stays silent). Words in the "so that" clause do not fire (decided 27 Nov). |
| F1.4 | Numbers elsewhere in the AC do not cancel a vague word; only a number and unit in the same clause do (decided 27 Nov). SQC-09 and SQC-17 are flagged. The flag is a fixed template: "'<word>' has no measure in the story sentence. If your AC define it, confirm and dismiss, or move the measure up." "AC define it" dismissals are logged separately. |
| F1.5 | AC-UNTESTABLE fires when an AC line matches the fixed phrase list (decided 27 Nov). "Looks good" added; "etc." and "and so on" only with zero hits on the 28 dev stories; no phrase in two rules. Kate's own off-list line in the sealed 12 is reported separately. |
| F1.6 | Same input produces identical code-decided flags (rule, quote, order) on every run. |

*Data requirements:* `check_started` (issue_id, project_id, template_detected, ac_source, dor_present), `check_completed` (latency_ms, flags_total, flags_shown, flags_collapsed, rules_fired[]), `flag_raised` (check_id, rule_id, decided_by: code|llm, priority, position), `llm_quote_dropped` (rule_id, reason), `parse_result` (clauses_found, format_valid).

#### F2. Team Definition of Ready from Confluence (+ parent epic)
*Justification:* Stage 1 is pass/fail on organizational context; pains 4 and 7 (~12 threads combined). Answers "every team writes them differently" and "a DoR only works if someone checks it".

| ID | Requirement |
|---|---|
| F2.1 | Read one Confluence page as the team's DoR; each list item becomes a DoR line. |
| F2.2 | DoR lines that map to Jira fields (e.g. "has story points", "has an epic") are checked in code. Free-text lines go to the LLM with the quote check. |
| F2.3 | Each DoR flag cites "Team DoR, line N" and quotes the line. |
| F2.4 | Read the parent epic (summary, description) as context for question wording. It does not create flags in the MVP. `[ASSUMPTION]` |
| F2.5 | If no DoR is configured or the page is unreadable (permissions, deleted, archived), fall back to universal checks with a visible notice. Never fail the whole check. |
| F2.6 | Ship a sample DoR page and a one-step setup note. |
| F2.7 | Respect the invoking user's permissions: if Maya can't read the DoR page, fall back rather than reading it as the app. `[ASSUMPTION: asUser calls]` |

*Data requirements:* `dor_loaded` (page_id, version, lines_total, lines_mapped, lines_llm), `dor_fallback` (reason: not_configured|no_permission|not_found|parse_error), `dor_flag_raised` (line_index, decided_by), `epic_context_loaded` (bool).

#### F3. Quoted, capped, ranked flags
*Justification:* answers the two strongest objections (noise, confident slop). Guardrail: zero false alarms on clean stories and every raised flag right (27 Nov KPI).

| ID | Requirement |
|---|---|
| F3.1 | Every flag shows the exact quoted text and the rule in plain words. The framework source (QUS, INVEST) is not shown in the reply (Kate, 30 Nov); it is documented in the README and on Devpost. DoR flags name their DoR line (F2.3). |
| F3.2 | Code sorts by the fixed priority order and shows the top 5; the rest collapse under "N more, lower priority" and can be expanded. |
| F3.3 | No score, grade or percentage is shown on a story. |
| F3.4 | The priority order is reviewed once after the dev run (SQC-39: 8 flags, SQC-40: 6 flags; with the draft order the folded flags are vague words) and frozen before the held-out run (rules frozen at 0.5.5 on 28 Nov). |
| F3.5 | Every flag has "Not an issue" (dismiss), which feeds the false-alarm metric. |

*Data requirements:* `flag_dismissed` (rule_id, priority, position), `collapsed_expanded` (check_id, n_collapsed), `flag_triage` (rule_id, choice: fix|need_input|not_an_issue, time_to_triage_ms).

#### F4. Clarifying questions through a rovo:action
*Justification:* pain 6 (~5 threads, the emotional hook); Best Agents bonus ($1,500). Persona preferred channel: Jira comments 90%.

| ID | Requirement |
|---|---|
| F4.1 | The review is private to the author in Rovo chat. |
| F4.2 | Only "need input" items the author opts in one by one become a draft. Nothing is pre-selected. |
| F4.3 | The draft is written in the author's voice: no rule names, flag counts or tool branding. |
| F4.4 | The author @mentions the people who can answer. The tool doesn't guess owners in the MVP. |
| F4.5 | The rovo:action posts only after the author edits (optional) and explicitly confirms. It never posts on its own, even if Rovo offers. |
| F4.6 | A "copy text" option allows raising the questions elsewhere. |
| F4.7 | The comment is posted as the user, rendered correctly in Jira's rich-text format (ADF), with mentions resolved. |

*Data requirements:* `draft_created` (check_id, items_selected), `draft_edited` (edit_distance_bucket: none|light|heavy), `comment_confirmed` (items_posted, mentions_count), `comment_cancelled`, `draft_copied`, `story_edited_after_check` (issue_id, fields_changed[], minutes_since_check).

#### F5. Triggered edge-case questions (EDGE-STATE, EDGE-ACCESS)
*Justification:* pain 2 (~8 threads; "most bugs come from missing or bad specs"). Kept narrow because generic checklists are the noise users reject.

| ID | Requirement |
|---|---|
| F5.1 | EDGE-STATE fires on a state word in the "I want" clause when the AC miss the reverse transition or in-flight records; the question asks about both. Group sub-check (decided 25 Nov, file 11): when an AC line names a quoted filter option starting with "Not ...", "Non-...", "Un...", "Other", "All except" or "Everything but", followed by "only" and a list of states, the flag quotes that AC line and asks which states belong to neither filter. "Open", "Active", "In progress" and "Pending" are left out on purpose, and a name like "Express" never fires. The sub-check reads the AC only, so it also runs when the "I want" clause has no state word. It is one flag per story, uses no LLM and gives the same result on every run. |
| F5.2 | EDGE-ACCESS fires on an access word (whole word) in the "I want" clause, or when a second role is named, and the AC don't say who can't. The "As a [role]" opening never fires (SQC-10). |
| F5.3 | Words and rules live in code, not the prompt. |
| F5.4 | Both count inside the 5-flag cap. |
| F5.5 | **Kill rule:** if triggers fire wrongly on more than about a third of good stories, cut them before the video. |
| F5.6 | Coverage check (decided 27 Nov): EDGE-ACCESS stays silent when one AC line has the story's role, a restriction word (only, cannot, can't, never) and the "I want" access verb. Two extra unit tests; code frozen before the sealed 12 are scored. |

*Evidence so far:* the first access rule fired on 299 of 567 real Dalpiaz stories (53%) and 27 of 38 golden-set stories (5 expected), because "so that I **can**" appears in about half of all stories. The narrowed rule fires on 8 of 38: 5 correct, 3 known false alarms. That is 3 of 13 clean stories (23%), under the one-third kill line.

*Data requirements:* `trigger_fired` (rule_id, matched_word, clause, second_role: bool), `trigger_dismissed` (rule_id, matched_word). Per-word dismissal rate drives list tuning.

#### F6. Validation and evaluation harness
*Justification:* the trust slide answers the slop objection with numbers, which few entries will have.

| ID | Requirement |
|---|---|
| F6.1 | **Updated 28 Nov (file 12, adopted by Kate): the golden set is 44 stories, and the dev set is 32: the 28 synthetic stories below plus SQC-53 to SQC-56, written by Kate for the EDGE-STATE group sub-check (53 "Other", 54 "All except", 55 "Express" decoy, 56 clean). Dev: 10 of 32 clean (31%); whole set 14 of 44 clean (32%), AC-MISSING 5 times. The retired 12 stay unlabeled.** **Updated 28 Nov (file 18): SQC-57 to SQC-73 became dev stories, so dev is 49 until 22 Dec. The unseen set is `held-out-dec` (23 stories, file 22).** The v0.2 record follows. Golden set v0.2 (adopted by Kate 23 Nov, file 08): 40 stories. **Dev (28, synthetic, tuning only):** SQC-01, 02, 04, 05, 07-09, 11-13, 15, 17-21, 23-25, 27-29, 31, 33-35, 39, 40. Dalpiaz story sentences with AC written by Claude, plus Claude-drafted Maya-style tickets; 7 clean (decoys SQC-05, 08, 09; SQC-31 moved to EDGE-STATE on 25 Nov, file 11, and its clean slot goes to Kate's "Express" near-miss), at least 3 one-flaw cases per rule except AC-MISSING (SQC-34; also in SQC-33, 40). **Sealed (12 stories):** written by Kate without AI help by 30 Nov, fictional products only, templates A, B and C; 4 clean, 6 one-flaw (one per rule, incl. AC-MISSING), 2 multi-flaw (one incl. AC-MISSING). Whole set: 12 of 40 clean (30%), AC-MISSING 5 times. **Retired:** SQC-03, 06, 10, 14, 16, 22, 26, 30, 32, 36, 37, 38 move to a separate extra-dev file, tagged synthetic, never on the trust slide. |
| F6.2 | Claude's `draft_expected_flags` move to a separate file. Kate labels the 28 dev stories in `kate_label` by 6 Dec, then compares with the drafts and logs disagreements; these are reported as "Kate-reviewed", not blind. On her 12 sealed stories Kate records her intended flags before sealing. The checker never creates labels. |
| F6.3 | Solo project: Kate labels every story herself. No agreement figure is reported. (Changed 30 Nov, see file 22, section 8c.) |
| F6.4 | Every story runs 3 times. Code-decided flags, including AC-MISSING, must be identical (gate); AC-MISSING also gets a code unit test. AC-UNTESTABLE reported as "same flags in x of y stories", plus dropped-quote count. |
| F6.5 | Trust-slide headline numbers come only from the 23 held-out stories (`held-out-dec`, run 10 Dec) × 3 runs (updated 30 Nov; the sealed 12 were run on 27 Nov and are reported as a separate, earlier result), as counts (e.g. "3 of 36"), not per-flaw percentages. Dev results (per rule: precision, catch rate, clean-story rate, as x of y) are for tuning; report multi-flaw stories (SQC-33, 39, 40 and Kate's 2) separately. Added 28 Nov (file 12): give each dev "x of y" with its case count and mark each story tuned or untuned for that rule. EDGE-STATE is 2 untuned (SQC-25, 39) plus 3 tuned (SQC-31, 53, 54); AC-MISSING has one single-flaw case (SQC-34) plus a code unit test. The dev set size (32) appears only in the README, this PRD and one Devpost methods sentence, never on the trust slide or in the video. Any tuning after 22 Dec is tested on a new held-out set written by Kate. |
| F6.6 | The 12 sealed stories were run on 27 Nov 2026 with rules 0.5.0 (3 runs each), earlier than the planned 14 Dec. The results stand as recorded in `sealed-scored-vs-kate-2026-11-27-rules-0.5.0.txt`. No rule, phrase or label is tuned until after 22 Dec, and any later tuning is tested on a new held-out set, because these 12 are now seen. [30 Nov: result corrected to 5 of 9 caught, 5 of 5 correct. See the change note at the top.] |
| F6.7 | 5 BA sessions on their own stories by week 3: which flags they'd fix, which they'd send, and to whom. |
| F6.8 | Clean-site install test: fresh site with Rovo, install link, demo story run 3 times, confirmation flow tested. |

*Data requirements:* eval run log per story/run (story_id, run_n, flags[], quotes[], order, dropped_quotes, latency_ms); BA session sheet (participant, stories_checked, flags_fixed, flags_sent, flags_dismissed, would_post_with_light_edits).

### Non-functional Requirements

| Area | Requirement |
|---|---|
| Consistency | 100% identical code-decided flags across 3 runs; demo matches video on a clean site |
| Performance | p95 check latency ≤ 20 s end to end within Forge function limits. `[ASSUMPTION: Forge invocation timeout 25 s; confirm]` |
| Noise | ≤ 5 visible flags; zero false alarms on clean stories, every raised flag right |
| Security and privacy | Forge-hosted; asUser calls respect Jira/Confluence permissions; telemetry has no story text; no data leaves the Atlassian tenant except via Rovo/Forge LLM. Least-privilege scopes (read:jira-work, write:jira-work for comments, read:confluence-content). `[ASSUMPTION: final scope list]` |
| Human control | No write to Jira without explicit confirmation; story text never rewritten by the tool |
| Installability | One link; works with zero configuration (universal checks); DoR setup in one step |
| Usability | Flags readable in under a minute; plain-language rule names; questions free of jargon and branding |
| Accessibility | Follows Atlassian UI Kit defaults. `[ASSUMPTION]` |
| Compliance | Codegeist rules; CC BY 4.0 credit for Dalpiaz; QUS cited; no employer data |
| Localization | English only for the MVP |

### AI & Data Requirements

| Data | Source | Use | Management |
|---|---|---|---|
| Story text, AC | Jira issue (description, AC field) | Input to checks | Read at check time; not stored |
| Team DoR | One Confluence page | DoR-line checks | Read at check time; page version logged |
| Parent epic | Jira | Context for question wording | Read at check time |
| Word lists, priority order, rule catalog | Code (versioned) | Deterministic checks | Changed only via release; frozen at 0.5.5 before the held-out run |
| Telemetry events (above) | Forge app | Metrics | Forge storage; IDs and counts only; (open: retention, e.g. 90 days) |
| Golden set v0.2 | Dalpiaz (CC BY 4.0) + Claude-written AC (dev, tagged synthetic) + Kate (12 sealed) | Offline eval | Folder 06; labels human-only; draft labels in a separate file; sealed 12 run once on 27 Nov (F6.6); held-out set labeled before its 10 Dec run |
| Zenodo AC-UNTESTABLE check (optional) | Zenodo 6460854, Rohmann & Paech 2022 (CC BY 4.0) | Outside check for AC-UNTESTABLE | Separate file of 10-15 rows with attribution; only if Kate's 12 are done by 30 Nov and dev labels by 6 Dec; Kate confirms how "testability" maps to the flag. If dropped, the slide says AC-UNTESTABLE has no outside check |
| BA session results | 5 sessions | PMF evidence | Anonymized sheet |

**Digital-content edge cases and technical constraints** (Jira and Confluence content as published rich text):

| Edge case | Required behavior |
|---|---|
| Description in ADF with tables, panels, macros, emoji, @mentions, code blocks | Flatten to plain text for parsing; keep text spans so quotes match what the user sees |
| Quote matching across formatting (bold, links, smart quotes, non-breaking spaces, line breaks) | Normalize whitespace and quote characters on both sides before the substring check |
| AC in a custom field vs. in the description vs. both | Prefer the field; if both exist, read both and quote the source |
| Very long stories or AC (e.g. pasted specs) | Truncate LLM input at a token budget; code checks run on the full text; notice if truncated |
| Non-standard templates (Jira-style headings, "So that" capitalized, "As an", missing commas, grammar errors as in Dalpiaz) | Tolerant parser; tested on 3 AC templates and 3 Jira layouts |
| Story with no "As a / I want" structure (SQC-33) | Run AC-MISSING and GOAL-MISSING; skip clause-based triggers rather than guess |
| DoR page edited, moved, archived or restricted | Log page version; fall back with a notice; never block the check |
| DoR page in another space the user can't see | Fall back (asUser) |
| Story edited while a check is open | Comment draft references the checked version; warn if the issue changed before posting `[ASSUMPTION]` |
| Duplicate posting (double confirm, retries) | Idempotency key per draft |
| Mentions of deactivated users | Resolve or drop with a warning before posting |
| Non-English or mixed-language stories | Universal format checks only, with a notice |
| Images or attachments carrying the AC | Not read in MVP; AC-MISSING may fire, so the question asks whether AC live in an attachment |

---

## 6. Challenges

- **Enough data?** As of 30 Nov: 49 dev stories for tuning, the sealed 12 (run once), and 23 held-out stories to be written by Kate for the 10 Dec run. The figures that follow are the 28 Nov record: 3 to 10 expected flags per rule in the dev set (AC-MISSING 3, EDGE-STATE 5, of which 3 were tuning targets), one per rule in the sealed set. Enough for "x of y" reporting, not for statistical significance. We will say so on the trust slide.
- **Label quality.** Labels are drafts until Kate confirms them. Solo project: Kate labels every story herself, and the held-out stories are labeled from a copy that hides the planted rule (file 22). No second labeler and no agreement figure. Judgement calls on SQC-05, 09, 17 and 31 decided 27 Nov (files 10 and 11).
- **Golden set size (confirmed by Kate, 23 Nov 2026; split changed 23 Nov, file 08; dev set updated to 32 on 28 Nov, file 12).** The set has 44 stories: 32 dev stories (28 synthetic plus SQC-53 to 56 written by Kate) and 12 sealed stories Kate wrote herself. The original held-out stories were all model-written, so they were retired to an extra-dev file. The earlier "about 50" and "about 20 written by Kate" were planning estimates.
- **User conviction.** Evidence is Reddit and a fictional persona; real conviction comes only from the 5 BA sessions. (open: recruitment list and session dates, ideally week 2)
- **Funding.** Hackathon budget only; no Forge LLM credits provided. Research spend so far about $1 (Apify). (open: LLM cost ceiling if a Forge LLM is used)
- **Solo delivery.** Four weeks, with a strict order of sacrifice.

---

## 7. Positioning

| Use Case | Pain Point | Possible Solutions | Impact of Solution |
|---|---|---|---|
| Pre-refinement check | One-line tickets, missing AC (~15 threads); 30+ min refining one story | Core checks with quoted, capped flags | Refinement spent on real questions; target ≥ 50% of checked stories improved before refinement |
| Edge-case questions | Unhappy paths found after release (~8 threads) | Triggered state and access questions inside the cap | Fewer post-release "why does it do this?" bugs; trigger FA ≤ 1/3 of clean stories |
| Vague-word flags | Dev/QA read AC differently (~6 threads) | Fixed vague-word list with number-and-unit check | Fewer QA bounce-backs (testing → in progress) |
| Team Definition of Ready | No shared standard; DoR not enforced (~12 threads) | DoR from Confluence + epic context, fallback, sample page | The team's own standard, checked every time; Stage 1 theme fit |
| Clarifying questions | Asking costs goodwill (~5 threads) | rovo:action draft, author edits and confirms | Questions raised without social cost; Best Agents bonus |

**Taglines:** "Catch the gaps before refinement, not after release." · "Your Definition of Ready, actually checked." · "The checker asks the awkward questions, so you don't have to."

---

## 8. Measuring Success

### Metrics

| Metric | Definition | Target (hackathon) | Source event |
|---|---|---|---|
| **North Star: stories improved before refinement** | Checked stories where the author acts on ≥ 1 flag: edits the story or confirms the comment | ≥ 50% of checked stories, per week | `story_edited_after_check`, `comment_confirmed` |
| PMF bar | BAs who fix the story or send ≥ 1 drafted question with light edits | ≥ 3 of 5 | BA session sheet |
| Activation | Installs that complete ≥ 1 check | (open) | `check_completed` |
| DoR adoption | Checks with a DoR loaded | (open) | `dor_loaded` / `check_started` |
| Comment rate | Checks that end in a confirmed comment | Tracked, no target | `comment_confirmed` |
| Repeat use | Users with checks in ≥ 2 sprints | Post-hackathon | `check_started` |
| Lagging outcome: QA bounce-backs | Issues moved testing → in progress, checked vs. unchecked | Directional | Jira transitions |

### AI-specific Metrics

| Metric | Definition | Launch bar |
|---|---|---|
| **Guardrail 1: false-alarm rate** | Flags dismissed as wrong ÷ flags raised. Pre-launch: flags on golden-set clean stories, 3 runs | Zero false alarms on clean stories and every raised flag right on the held-out set (27 Nov KPI); a miss is reported as it is, with no tuning after the run |
| **Guardrail 2: flag stability** | Stories with identical code-decided flags across 3 runs | 100% (gate) |
| Precision per rule | Correct flags ÷ flags raised (right rule and right quote) | Reported as x of y |
| Catch rate per rule | Correct flags ÷ expected flags | Reported as x of y |
| Clean-story rate | Clean stories with zero flags ÷ clean stories | Reported; currently 3 of 13 clean stories carry a known access FA |
| Trigger precision | Correct trigger flags ÷ trigger flags; and share of good stories hit | Kill if > ~1/3 of good stories misfire |
| AC-UNTESTABLE stability | Same flags in x of y stories across 3 runs | Reported separately |
| Dropped-quote count | LLM flags dropped by the substring check | Reported; rising count = prompt fix |
| Benchmark context | LLM–expert agreement on QUS is 73 to 75% (arXiv 2306.12132) | Our code-decided rules should beat this |

**Quality definition:** a flag is good only if it names the right rule and quotes the right sentence, would not appear on a well-written story, and appears the same way every time.

### What is your North Star Metric?

**Stories improved before refinement**: the share of checked stories where the author edits the story or posts a drafted question. It measures gaps caught early, not clicks. A check nobody acts on is noise.

---

## 9. Launching

### Stakeholders & Communication

| Stakeholder | Interest | Channel | Cadence |
|---|---|---|---|
| Kate (builder, PM, BA expert) | Owns scope, labels, decisions | Project files, this PRD | Ongoing |
| 5 BA test users | Try it on real stories | 1:1 sessions | Weeks 2 to 3 |
| Codegeist judges | Theme fit, tech, design, impact, innovation, presentation (equal weight) | Devpost, video, install link | Submission |
| Atlassian developer community | Feedback, Marketplace interest | Devpost, community post | Post-submission `[ASSUMPTION]` |

Changes to rules or word lists are logged with a date and reason in files 01, 03 and 06 (current practice), and frozen before the held-out run.

### Roll-out strategy

1. **Dev site (weeks 1 to 3):** build and dev-set eval.
2. **Clean second site (from week 1):** continuous install test; mirrors a judge's empty site.
3. **BA sessions (weeks 2 to 3):** real stories, real feedback; adjust question wording.
4. **Freeze (14 Dec):** no new features; fixes and video (held-out run on 10 Dec).
5. **Submission (by 22 Dec, 12:00 PM PT):** Devpost with:
   - Public YouTube video < 5 min: open on the human cost (QA labeled difficult) → one bad webshop one-liner → missing AC, vague "fast", no error case → drafted comment → Maya decides → trust slide (golden-set precision, false-alarm rate, 3 runs; dev set Kate-reviewed, 23 held-out stories written and labeled by Kate before the run) → Confluence DoR moment → rovo:action confirm (Best Agents).
   - Install link, setup steps, sample DoR page.
   - Feature description, Forge requirement explanation, category (Apps for Software Teams), Best Agents write-up, Dalpiaz CC BY 4.0 credit (AC added by us), QUS citation.
6. **Post-hackathon (optional):** Marketplace listing, linked-issue context, slicing warnings. (open)

**Go/no-go gates before the video:** repeat-run gate passed; zero false alarms on clean stories and every raised flag right on the held-out set (27 Nov KPI); trigger kill rule checked; clean-site install ×3 matches the video; confirm-before-post verified on the clean site.

---

## Open decisions for Kate

1. Done: sealed 12 written and labeled; dev stories labeled. Next: write the 23 held-out stories by 8 Dec and label them on 9 Dec. Confirm the vague-word list and the state-word list.
2. ~~SQC-05: does a vague word in the "so that" clause count?~~ Decided 27 Nov: no.
3. ~~SQC-09 / SQC-17: do numbers in the AC cancel a vague word?~~ Decided 27 Nov: no, both flagged.
4. ~~Add the AC-coverage rule?~~ Decided 27 Nov: yes, role-based.
5. ~~AC-UNTESTABLE via Rovo reasoning or a Forge LLM call?~~ Decided 27 Nov: neither, fixed phrase list.
6. Second labeler and the 5 BA participants, with dates.
7. Bar for H4 (DoR value) and telemetry retention.
