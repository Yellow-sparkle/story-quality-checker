# Story Quality Checker

Forge app for Atlassian Codegeist 2026 (Apps for Software Teams, Best Agents bonus). A Rovo agent flags gaps in a Jira story; flags are decided in code (src/checker), Rovo only words the questions. Architecture, rule catalog and eval numbers: README.md.

## Commands
- npm test            (node --test, offline, no Forge needed)
- npm run lint
- forge deploy, then forge install --upgrade only when manifest scopes change
- Golden set, dev split only: node scripts/run-golden-set.js "<csv>" --split dev --runs 3 --out eval-results/dev.csv
- Score vs Kate's labels: node scripts/score-golden-set.js "<csv>"

## Hard rules
- Golden-set labels are written by Kate only. Never create, edit or suggest labels, and never let checker output become a label.
- Never run held-out/sealed splits or pass --allow-sealed without Kate's explicit OK. Never open the "15-key" file.
- Rules are frozen at 0.5.5 (src/checker/wordlists.js) until the fresh held-out set is run. No word list or rule changes without Kate's OK.
- Review, never write: no story rewrites, no generated acceptance criteria, no scores or grades, max 5 flags, each with an exact quote.
- Jira scopes stay read:jira-work, write:jira-work and storage:app. The only Jira write is the clarifying comment, posted after a preview and the author's "post it" (src/comment.js). Never store story text or user IDs.
- Forge action descriptions must stay under 255 characters.
- Test stories use made-up products only (Tobbergate Home, Strydeloft, Varrowmere Bank). Never UBS content.
- The golden set lives outside this repo; eval-results/ is gitignored. Commit neither.
- Never touch the Job Ad Checker folder.
- Must comply with Codegeist 2026 rules. Deadline 22 Dec 2026, 12:00 PT (21:00 Zurich). No changes after submission.

## Working with Kate
- Change main only through a small PR; never push to main directly.
- Explain in plain language: Kate is a BA/PM, not a full-time developer.
- Keep replies short and scannable; lead with the result.
- Ask before anything that can't be undone (deploy to the demo site, sealed runs).
- When there is a small real task Kate could commit by hand, offer it with exact commands (green squares).
